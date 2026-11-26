import {
  cabecalhosSeguros,
  chaveCliente,
  encaminharWebhook,
  limitarTaxa,
  numeroEnv,
  verificarOrigem,
  verificarTurnstile,
} from "./_lib/seguranca.js";
import { tabelaPrecos } from "./_lib/precos.js";

/**
 * POST /api/pedido — registro OPCIONAL e ANÔNIMO da intenção de pedido.
 *
 * O pedido em si vai do navegador direto para o WhatsApp da loja; esta rota
 * existe para métricas e para demonstrar o padrão correto: qualquer segredo
 * (Turnstile, Upstash, webhook) fica aqui, em process.env.
 *
 * Política de dados: a rota aceita apenas uma lista fechada de campos sem
 * dados pessoais. Nome, telefone, endereço, e-mail etc. são REJEITADOS.
 * Nada é persistido; o IP só existe como hash temporário no limitador.
 */

const CAMPOS_PERMITIDOS = new Set([
  "codigo",
  "total",
  "itens",
  "entrega",
  "pagamento",
  "website",
  "tempo",
  "turnstileToken",
]);
const CAMPOS_PESSOAIS =
  /^(nome|name|telefone|phone|celular|whatsapp|email|e-?mail|endereco|address|cpf|rg|cep|ip|observac(ao|oes)|obs)$/i;

const MAX_BYTES = 8 * 1024;
const MAX_LINHAS = 40;
const MAX_QTD_LINHA = 20;
const MAX_QTD_TOTAL = 200;
const TEMPO_MINIMO_MS = 1500;

const round2 = (v) => Math.round((v + Number.EPSILON) * 100) / 100;
const erro = (res, status, mensagem) => res.status(status).json({ erro: mensagem });

export default async function handler(req, res) {
  cabecalhosSeguros(res);

  if (!verificarOrigem(req, res)) return erro(res, 403, "Origem não permitida.");

  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
    res.setHeader("Access-Control-Max-Age", "600");
    return res.status(204).end();
  }
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST, OPTIONS");
    return erro(res, 405, "Método não permitido.");
  }

  const tipo = String(req.headers?.["content-type"] ?? "").toLowerCase();
  if (!tipo.startsWith("application/json")) return erro(res, 415, "Envie application/json.");
  if (Number(req.headers?.["content-length"] ?? 0) > MAX_BYTES) {
    return erro(res, 413, "Requisição grande demais.");
  }

  /* --------------------------- limite de taxa ---------------------------- */
  const limite = await limitarTaxa(chaveCliente(req));
  res.setHeader("X-RateLimit-Remaining", String(limite.restante));
  if (!limite.ok) {
    res.setHeader("Retry-After", String(limite.retryAfter));
    return erro(res, 429, "Muitas requisições. Tente novamente em instantes.");
  }

  /* ------------------------------- corpo --------------------------------- */
  let corpo = req.body;
  if (typeof corpo === "string") {
    if (corpo.length > MAX_BYTES) return erro(res, 413, "Requisição grande demais.");
    try {
      corpo = JSON.parse(corpo);
    } catch {
      return erro(res, 400, "JSON inválido.");
    }
  }
  if (!corpo || typeof corpo !== "object" || Array.isArray(corpo)) {
    return erro(res, 400, "Corpo da requisição inválido.");
  }

  const chaves = Object.keys(corpo);
  if (chaves.some((k) => CAMPOS_PESSOAIS.test(k))) {
    return erro(res, 422, "Esta rota não aceita dados pessoais.");
  }
  if (chaves.some((k) => !CAMPOS_PERMITIDOS.has(k))) {
    return erro(res, 400, "Campos não permitidos na requisição.");
  }

  /* ------------------------------ anti-bot ------------------------------- */
  if (corpo.website !== undefined && corpo.website !== "") {
    return erro(res, 400, "Requisição bloqueada.");
  }
  const tempo = Number(corpo.tempo);
  if (!Number.isFinite(tempo) || tempo < TEMPO_MINIMO_MS || tempo > 86400000) {
    return erro(res, 400, "Requisição bloqueada.");
  }
  const captcha = await verificarTurnstile(corpo.turnstileToken);
  if (!captcha.ok) return erro(res, 400, "Falha na verificação anti-bot.");

  /* ------------------------- validação estrita --------------------------- */
  const codigo = typeof corpo.codigo === "string" ? corpo.codigo : "";
  if (!/^BRV-[A-HJ-NP-Z2-9]{5}$/.test(codigo)) return erro(res, 400, "Código inválido.");
  if (corpo.entrega !== "retirada" && corpo.entrega !== "entrega") {
    return erro(res, 400, "Forma de entrega inválida.");
  }
  if (!["pix", "cartao", "dinheiro"].includes(corpo.pagamento)) {
    return erro(res, 400, "Forma de pagamento inválida.");
  }
  if (!Array.isArray(corpo.itens) || corpo.itens.length < 1 || corpo.itens.length > MAX_LINHAS) {
    return erro(res, 400, "Lista de itens inválida.");
  }

  let tabela;
  try {
    tabela = tabelaPrecos();
  } catch {
    return erro(res, 503, "Cardápio indisponível no momento.");
  }

  const agregados = new Map();
  let qtdTotal = 0;
  for (const item of corpo.itens) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return erro(res, 400, "Item inválido.");
    }
    if (Object.keys(item).some((k) => k !== "id" && k !== "qtd")) {
      return erro(res, 400, "Item com campos não permitidos.");
    }
    if (typeof item.id !== "string" || !tabela.has(item.id)) {
      return erro(res, 400, "Item inexistente no cardápio.");
    }
    if (!Number.isInteger(item.qtd) || item.qtd < 1 || item.qtd > MAX_QTD_LINHA) {
      return erro(res, 400, "Quantidade inválida.");
    }
    agregados.set(item.id, (agregados.get(item.id) ?? 0) + item.qtd);
    qtdTotal += item.qtd;
  }
  if (qtdTotal > MAX_QTD_TOTAL) return erro(res, 400, "Quantidade total acima do limite.");

  /* ------------------- total recalculado no servidor --------------------- */
  const subtotal = round2([...agregados].reduce((acc, [id, qtd]) => acc + tabela.get(id) * qtd, 0));
  let taxa = 0;
  if (corpo.entrega === "entrega") {
    // Mesmas variáveis usadas pelo front-end (na Vercel ficam visíveis aqui também).
    const taxaCfg = numeroEnv("VITE_DELIVERY_FEE", 0, 100);
    const minimo = numeroEnv("VITE_MIN_ORDER_DELIVERY", 0, 1000);
    if (taxaCfg === null || minimo === null) return erro(res, 503, "Entrega não configurada.");
    if (subtotal < minimo) return erro(res, 400, "Pedido abaixo do mínimo para entrega.");
    taxa = taxaCfg;
  }
  const total = round2(subtotal + taxa);
  const informado = Number(corpo.total);
  if (!Number.isFinite(informado) || Math.abs(informado - total) > 0.009) {
    return erro(res, 400, "Total divergente do cardápio oficial.");
  }

  const registro = {
    codigo,
    subtotal,
    taxa,
    total,
    entrega: corpo.entrega,
    pagamento: corpo.pagamento,
    itens: [...agregados].map(([id, qtd]) => ({ id, qtd })),
    recebidoEm: new Date().toISOString(),
  };
  await encaminharWebhook(registro);

  return res.status(200).json({ ok: true, codigo, total });
}