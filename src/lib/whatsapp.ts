import { config } from "@/lib/config";
import { brl, round2 } from "@/lib/format";
import { sanitizarNome, sanitizarTexto, sanitizarTelefone } from "@/lib/sanitize";
import {
  ROTULOS_ENTREGA,
  ROTULOS_PAGAMENTO,
  type FormaEntrega,
  type FormaPagamento,
  type ItemCarrinho,
} from "@/lib/schemas";

export type DadosMensagem = {
  itens: ItemCarrinho[];
  nome: string;
  telefone: string;
  entrega: FormaEntrega;
  pagamento: FormaPagamento;
  endereco?: string;
  troco?: string;
  observacoesGerais?: string;
  subtotal: number;
  taxa: number;
  total: number;
  codigo: string;
};

/** Gera um código curto e legível para o atendente localizar o pedido. */
export function gerarCodigoPedido() {
  const alfabeto = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  const rnd = new Uint32Array(5);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(rnd);
    for (let i = 0; i < 5; i++) s += alfabeto[rnd[i] % alfabeto.length];
  } else {
    for (let i = 0; i < 5; i++)
      s += alfabeto[Math.floor(Math.random() * alfabeto.length)];
  }
  return `BRV-${s}`;
}

const linha = "────────────────────";

/**
 * Monta a mensagem final. Todo texto livre passa novamente por sanitização
 * aqui, na última fronteira antes de sair do navegador.
 */
export function montarMensagem(d: DadosMensagem): string {
  const nome = sanitizarNome(d.nome, 60) || "Cliente";
  const fone = sanitizarTelefone(d.telefone);
  const obs = sanitizarTexto(d.observacoesGerais ?? "", 240);
  const endereco = sanitizarTexto(d.endereco ?? "", 160);

  const partes: string[] = [];
  partes.push(`*NOVO PEDIDO — ${config.nomeLoja.toUpperCase()}*`);
  partes.push(`Código: *${d.codigo}*`);
  partes.push(linha);

  d.itens.forEach((item, idx) => {
    const nomeItem = sanitizarTexto(item.nome, 90);
    const subtotalItem = round2(item.preco * item.qtd);
    partes.push(
      `${idx + 1}. *${item.qtd}x* ${nomeItem}`,
      `    ${brl(item.preco)} un.  →  *${brl(subtotalItem)}*`,
    );
    const obsItem = sanitizarTexto(item.obs, 240);
    if (obsItem) partes.push(`    Obs.: ${obsItem}`);
  });

  partes.push(linha);
  partes.push(`Subtotal: ${brl(d.subtotal)}`);
  if (d.entrega === "entrega") partes.push(`Taxa de entrega: ${brl(d.taxa)}`);
  partes.push(`*TOTAL: ${brl(d.total)}*`);
  partes.push(linha);
  partes.push(`*Entrega:* ${ROTULOS_ENTREGA[d.entrega]}`);
  if (d.entrega === "entrega" && endereco) partes.push(`Endereço: ${endereco}`);
  partes.push(`*Pagamento:* ${ROTULOS_PAGAMENTO[d.pagamento]}`);
  if (d.pagamento === "dinheiro") {
    const troco = sanitizarTexto(d.troco ?? "", 20);
    partes.push(troco ? `Troco para: ${troco}` : "Troco: não precisa");
  }
  partes.push(linha);
  partes.push(`*Cliente:* ${nome}`);
  if (fone) partes.push(`*Contato:* ${fone}`);
  if (obs) partes.push(`*Observações gerais:* ${obs}`);
  partes.push("");
  partes.push("_Pedido gerado pelo cardápio digital. Nenhum dado foi armazenado em servidor._");

  return partes.join("\n");
}

/** URL do WhatsApp com a mensagem já codificada. */
export function linkWhatsapp(mensagem: string) {
  return `https://wa.me/${config.whatsappNumero}?text=${encodeURIComponent(mensagem)}`;
}

/**
 * Registro opcional do pedido na função serverless (rate-limited, honeypot).
 * Falha silenciosamente: o WhatsApp continua sendo o canal principal e o
 * pedido nunca é bloqueado por indisponibilidade da API.
 */
export async function registrarPedido(payload: Record<string, unknown>) {
  // Sem endpoint configurado não há chamada alguma: o WhatsApp é o canal único.
  if (!config.apiPedidos) return { ok: false, status: -1 };
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 6000);
    const r = await fetch(config.apiPedidos, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: ctrl.signal,
    });
    clearTimeout(t);
    return { ok: r.ok, status: r.status };
  } catch {
    return { ok: false, status: 0 };
  }
}