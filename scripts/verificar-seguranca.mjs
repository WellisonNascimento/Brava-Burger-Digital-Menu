#!/usr/bin/env node
/**
 * Auditoria de segurança do projeto Brava Burger.
 *
 *   node scripts/verificar-seguranca.mjs
 *
 * Verifica as 12 regras obrigatórias com testes reais: varredura de segredos
 * no código e no bundle, cabeçalhos, .gitignore, variáveis de ambiente, APIs
 * perigosas, validação/sanitização do front-end e ataques contra a função
 * serverless (honeypot, rate limiting, dados pessoais, preço adulterado...).
 * Sai com código 1 se qualquer verificação falhar.
 */
import { createHash, createHmac } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";

const RAIZ = process.cwd();
const ESTE = "scripts/verificar-seguranca.mjs";
let total = 0;
let falhas = 0;

const cor = (c, t) => (process.stdout.isTTY ? `\x1b[${c}m${t}\x1b[0m` : t);
const secao = (t) => console.log(`\n${cor("1", t)}`);
const info = (t) => console.log(`  ${cor("36", "ℹ")} ${t}`);
function check(ok, msg, extra = "") {
  total++;
  if (!ok) falhas++;
  console.log(`  ${ok ? cor("32", "✔") : cor("31", "✖")} ${msg}${extra ? cor("2", `  ${extra}`) : ""}`);
}
const ler = (p) => readFileSync(join(RAIZ, p), "utf8");
const existe = (p) => existsSync(join(RAIZ, p));

function listar(dir, filtro) {
  const base = join(RAIZ, dir);
  if (!existsSync(base)) return [];
  const saida = [];
  for (const nome of readdirSync(base)) {
    const caminho = join(base, nome);
    if (statSync(caminho).isDirectory()) saida.push(...listar(relative(RAIZ, caminho), filtro));
    else if (filtro.test(nome)) saida.push(relative(RAIZ, caminho));
  }
  return saida;
}

function lerEnv(p) {
  if (!existe(p)) return null;
  const vars = {};
  for (const linha of ler(p).split(/\r?\n/)) {
    const m = linha.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m) vars[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return vars;
}

/* ======================================================================== */
secao("Regra 1 · Nenhum segredo no código nem no bundle");

const PADROES = [
  ["chave AWS", /AKIA[0-9A-Z]{16}/],
  ["chave Google", /AIza[0-9A-Za-z\-_]{35}/],
  ["token GitHub", /gh[pousr]_[0-9A-Za-z]{36}/],
  ["token Slack", /xox[baprs]-[0-9A-Za-z-]{10,}/],
  ["chave Stripe", /sk_(live|test)_[0-9a-zA-Z]{16,}/],
  ["chave privada", /-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/],
  ["JWT", /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/],
  ["segredo atribuído", /(api[_-]?key|secret|token|password|senha)["']?\s*[:=]\s*["'][^"'\s]{16,}["']/i],
  ["chave de teste Turnstile", /[123]x0{20,}A[ABF]/],
];
const fontes = [
  ...listar("src", /\.(ts|tsx|css)$/),
  ...listar("api", /\.js$/),
  ...listar("scripts", /\.mjs$/).filter((f) => f.replace(/\\/g, "/") !== ESTE),
  ...listar("shared", /\.json$/),
  ...["index.html", "vercel.json", "README.md", ".env.example"].filter(existe),
];
const achados = [];
for (const f of fontes) {
  const conteudo = ler(f);
  for (const [nome, re] of PADROES) if (re.test(conteudo)) achados.push(`${f} (${nome})`);
}
check(achados.length === 0, `${fontes.length} arquivos-fonte sem padrões de segredo`, achados.join(", "));

if (existe("dist/index.html")) {
  // data URIs (fontes/imagens em base64) são removidas para evitar falso positivo
  const bundle = ler("dist/index.html").replace(/data:[a-z0-9.+/-]+;base64,[A-Za-z0-9+/=]+/gi, "");
  const noBundle = PADROES.filter(([, re]) => re.test(bundle)).map(([n]) => n);
  check(noBundle.length === 0, "bundle final (dist) sem padrões de segredo", noBundle.join(", "));
  const env = lerEnv(".env") ?? {};
  const privados = Object.entries(env).filter(([k, v]) => !k.startsWith("VITE_") && v.length >= 6);
  const vazados = privados.filter(([, v]) => bundle.includes(v)).map(([k]) => k);
  check(vazados.length === 0, "nenhum valor de variável privada aparece no bundle", vazados.join(", "));
  check(!/fonts\.(googleapis|gstatic)\.com/.test(bundle), "bundle sem Google Fonts (IP do visitante não vai a terceiros)");
} else {
  info("dist/ ausente — rode `npm run build` para varrer também o bundle.");
}

/* ======================================================================== */
secao("Regras 2 e 11 · Variáveis de ambiente");

const exemplo = lerEnv(".env.example");
check(exemplo !== null, ".env.example existe");
if (exemplo) {
  const segredosPreenchidos = Object.entries(exemplo).filter(
    ([k, v]) => !k.startsWith("VITE_") && /SECRET|TOKEN|SALT|PASSWORD|_KEY$/.test(k) && v !== "",
  );
  check(segredosPreenchidos.length === 0, "segredos do .env.example estão vazios (nenhuma chave real ou de teste)",
    segredosPreenchidos.map(([k]) => k).join(", "));
  const numero = (exemplo.VITE_WHATSAPP_NUMBER ?? "").replace(/\D/g, "");
  check(numero.startsWith("5500"), "WhatsApp do exemplo é fictício e impossível (DDD 00)");
}
for (const arquivo of [".env.example", ".env"]) {
  const vars = lerEnv(arquivo);
  if (!vars) continue;
  const perigosas = Object.keys(vars).filter((k) => k.startsWith("VITE_") && /SECRET|TOKEN|PASSWORD|PRIVATE|SALT/.test(k));
  check(perigosas.length === 0, `${arquivo}: nenhuma variável VITE_ com nome de segredo`, perigosas.join(", "));
}
const config = ler("src/lib/config.ts");
check(!/["'`]55\d{10,11}["'`]/.test(config), "nenhum número de WhatsApp fixo no código (só via .env)");
check(existe("README.md") && /VITE_/.test(ler("README.md")) && /process\.env/.test(ler("README.md")),
  "README explica variáveis públicas x privadas");

/* ======================================================================== */
secao("Regra 3 · .gitignore");

const gitignore = existe(".gitignore") ? ler(".gitignore").split(/\r?\n/).map((l) => l.trim()) : [];
for (const [rotulo, re] of [
  [".env", /^\.env$/],
  ["node_modules", /^\/?node_modules\/?$/],
  ["dist", /^\/?dist\/?$/],
  [".DS_Store", /^\.DS_Store$/],
  ["*.log", /^\*\.log$/],
]) check(gitignore.some((l) => re.test(l)), `.gitignore ignora ${rotulo}`);
check(gitignore.includes("!.env.example"), ".env.example continua versionado (!.env.example)");

/* ======================================================================== */
secao("Regra 6 · XSS — APIs perigosas e eval");

const PERIGOSAS = [
  ["innerHTML", /\.innerHTML\s*=/],
  ["outerHTML", /\.outerHTML\s*=/],
  ["dangerouslySetInnerHTML", /dangerouslySetInnerHTML/],
  ["insertAdjacentHTML", /insertAdjacentHTML/],
  ["document.write", /document\.write\s*\(/],
  ["eval", /(^|[^.\w])eval\s*\(/],
  ["new Function", /new\s+Function\s*\(/],
];
const tsx = listar("src", /\.(ts|tsx)$/);
const usos = [];
for (const f of tsx) for (const [n, re] of PERIGOSAS) if (re.test(ler(f))) usos.push(`${f}: ${n}`);
check(usos.length === 0, `nenhum uso de innerHTML/eval em ${tsx.length} arquivos do front-end`, usos.join(", "));
const zodDireto = tsx.filter((f) => f !== join("src", "lib", "zod.ts") && /from\s+["']zod["']/.test(ler(f)));
check(zodDireto.length === 0 && /jitless:\s*true/.test(ler("src/lib/zod.ts")),
  "Zod em modo jitless (sem new Function) e importado só via src/lib/zod.ts", zodDireto.join(", "));

/* ======================================================================== */
secao("Regra 9 · Cabeçalhos de segurança (vercel.json)");

const vercel = JSON.parse(ler("vercel.json"));
const globais = Object.fromEntries(
  (vercel.headers.find((h) => h.source === "/(.*)")?.headers ?? []).map((h) => [h.key.toLowerCase(), h.value]),
);
const csp = globais["content-security-policy"] ?? "";
check(Boolean(csp), "Content-Security-Policy presente");
check(/object-src 'none'/.test(csp) && /frame-ancestors 'none'/.test(csp) && /base-uri 'self'/.test(csp),
  "CSP bloqueia plugins, iframes de terceiros e <base> injetado");
check(!/unsafe-eval/.test(csp), "CSP não permite 'unsafe-eval'");
check(!/googleapis|gstatic/.test(csp), "CSP sem hosts de fontes de terceiros");
check(globais["x-frame-options"] === "DENY", "X-Frame-Options: DENY");
check(globais["x-content-type-options"] === "nosniff", "X-Content-Type-Options: nosniff");
const hsts = Number((globais["strict-transport-security"] ?? "").match(/max-age=(\d+)/)?.[1] ?? 0);
check(hsts >= 31536000, "Strict-Transport-Security com max-age ≥ 1 ano", `max-age=${hsts}`);
check(/csp-hash\.mjs/.test(vercel.buildCommand ?? ""), "deploy injeta CSP por hash após o build");
check(vercel.functions?.["api/pedido.js"]?.includeFiles === "shared/**", "função recebe a tabela de preços (includeFiles)");

if (existe("dist/index.html")) {
  const html = ler("dist/index.html");
  const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  if (meta) {
    const hashes = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
      .filter(([, a]) => !/\bsrc\s*=/.test(a))
      .map(([, , c]) => `'sha256-${createHash("sha256").update(c, "utf8").digest("base64")}'`);
    check(hashes.length > 0 && hashes.every((h) => meta[1].includes(h)), "meta CSP autoriza exatamente os scripts embutidos (hash confere)");
    check(!/'unsafe-inline'[^;]*;/.test(meta[1].split("script-src")[1]?.split(";")[0] + ";"), "meta CSP não usa 'unsafe-inline' para scripts");
    check(html.indexOf("Content-Security-Policy") < html.indexOf("<script"), "meta CSP vem antes do primeiro <script>");
  } else {
    info("dist sem meta CSP — no deploy ela é injetada por `node scripts/csp-hash.mjs`.");
  }
}

/* ======================================================================== */
secao("Regras 5 e 6 · Validação e sanitização no front-end");

const { build } = await import("esbuild");
const pacote = await build({
  stdin: {
    contents: 'export * from "@/lib/sanitize"; export * from "@/lib/schemas"; export { montarMensagem } from "@/lib/whatsapp";',
    resolveDir: RAIZ,
    loader: "ts",
    sourcefile: "auditoria.ts",
  },
  bundle: true,
  format: "esm",
  platform: "node",
  write: false,
  logLevel: "silent",
  alias: { "@": "./src" },
  define: {
    "import.meta.env": JSON.stringify({
      VITE_WHATSAPP_NUMBER: "5500000000000",
      VITE_DELIVERY_FEE: "9.90",
      VITE_MIN_ORDER_DELIVERY: "40",
      DEV: false,
    }),
  },
});
const front = await import(`data:text/javascript;base64,${Buffer.from(pacote.outputFiles[0].text).toString("base64")}`);
const servidor = await import(pathToFileURL(join(RAIZ, "api/_lib/seguranca.js")).href);

const VETORES = [
  "<script>alert(1)</script>Sem cebola",
  '<img src=x onerror="alert(1)">Ponto da carne',
  "javascript:alert(document.cookie)",
  "Veja https://golpe.example/pix agora",
  "fale em www.golpe.com.br ou golpe.com/x",
  "*negrito* _itálico_ ~risco~ `code`",
  "sem\u200bcebola\u0000\u202e",
  "&lt;b&gt;oi&#x3C;",
  "<svg/onload=alert(1)>",
  "a".repeat(600),
];
const limpo = (s) => !/[<>]|script|javascript:|onerror|onload|https?:|www\./i.test(s) && s.length <= 240;
check(VETORES.every((v) => limpo(front.sanitizarTexto(v))), `${VETORES.length} vetores de XSS/phishing neutralizados no navegador`);
check(VETORES.every((v) => front.sanitizarTexto(v) === servidor.sanitizarTexto(v)), "sanitização idêntica no navegador e no servidor");
check(front.sanitizarTexto("<script>alert(1)</script>Sem cebola") === "Sem cebola", "texto legítimo é preservado", "→ “Sem cebola”");

const telValidos = ["41912345678", "4132345678", "5541912345678", "11987654321"];
const telInvalidos = ["00912345678", "20912345678", "41812345678", "4112345678", "11111111111", "41999999999", "123"];
check(telValidos.every(front.telefoneBRValido) && !telInvalidos.some(front.telefoneBRValido),
  "telefone: DDD existente, celular com 9, sem sequências repetidas");

const baseCheckout = { nome: "Ana Souza", telefone: "(41) 91234-5678", entrega: "retirada", pagamento: "pix", website: "" };
check(front.checkoutSchema.safeParse(baseCheckout).success, "checkout válido é aceito");
check(!front.checkoutSchema.safeParse({ ...baseCheckout, website: "http://spam" }).success, "honeypot preenchido é bloqueado");
check(!front.checkoutSchema.safeParse({ ...baseCheckout, nome: "12345" }).success, "nome sem letras é recusado");
check(!front.checkoutSchema.safeParse({ ...baseCheckout, entrega: "entrega", endereco: "" }).success, "entrega exige endereço");
check(!front.checkoutSchema.safeParse({ ...baseCheckout, telefone: "(00) 91234-5678" }).success, "telefone com DDD inexistente é recusado");
const nomeLimpo = front.checkoutSchema.safeParse({ ...baseCheckout, nome: "Ana <script>x</script> Souza" });
check(nomeLimpo.success && nomeLimpo.data.nome === "Ana Souza", "nome com HTML é higienizado", nomeLimpo.success ? `→ “${nomeLimpo.data.nome}”` : "");

const item = { uid: "u1", itemId: "lan-classico", nome: "Brava Clássico", preco: 34.9, qtd: 2, obs: "" };
check(front.itemCarrinhoSchema.safeParse(item).success, "item do carrinho com preço oficial é aceito");
check(!front.itemCarrinhoSchema.safeParse({ ...item, preco: 1 }).success, "preço adulterado no localStorage é rejeitado");
check(!front.itemCarrinhoSchema.safeParse({ ...item, qtd: 999 }).success, "quantidade fora de 1–20 é rejeitada");
const adulterado = front.itemCarrinhoSchema.safeParse({ ...item, nome: "GRÁTIS <b>", obs: "<img src=x onerror=1>sem sal" });
check(adulterado.success && adulterado.data.nome === "Brava Clássico" && adulterado.data.obs === "sem sal",
  "nome volta ao do cardápio e observação é higienizada ao carregar");
const msg = front.montarMensagem({
  itens: [{ ...item, obs: "<b>x</b> https://golpe.example" }], nome: "Ana <img src=x onerror=alert(1)>",
  telefone: "41912345678", entrega: "retirada", pagamento: "pix", subtotal: 69.8, taxa: 0, total: 69.8, codigo: "BRV-ABCDE",
});
check(!/[<>]|onerror|https?:/.test(msg), "mensagem do WhatsApp sai sem HTML nem links");

/* ======================================================================== */
secao("Regras 4, 5, 7, 8 e 10 · Função serverless sob ataque");

Object.assign(process.env, { VITE_DELIVERY_FEE: "9.90", VITE_MIN_ORDER_DELIVERY: "40", RATE_LIMIT_MAX: "100" });
for (const k of ["ALLOWED_ORIGIN", "TURNSTILE_SECRET_KEY", "UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "ORDERS_WEBHOOK_URL", "ORDERS_WEBHOOK_SECRET"]) {
  delete process.env[k];
}
const { default: handler } = await import(pathToFileURL(join(RAIZ, "api/pedido.js")).href);

let seq = 0;
function resposta() {
  return {
    statusCode: 200, headers: {}, body: undefined,
    setHeader(k, v) { this.headers[k.toLowerCase()] = String(v); return this; },
    status(c) { this.statusCode = c; return this; },
    json(o) { this.body = o; return this; },
    end() { return this; },
  };
}
async function chamar({ method = "POST", headers = {}, body, ip } = {}) {
  const res = resposta();
  await handler({
    method,
    headers: { "content-type": "application/json", "x-real-ip": ip ?? `203.0.113.${(seq++ % 250) + 1}`, ...headers },
    body,
    socket: { remoteAddress: "127.0.0.1" },
  }, res);
  return res;
}
const pedido = (extra = {}) => ({
  codigo: "BRV-ABCDE", total: 69.8, itens: [{ id: "lan-classico", qtd: 2 }],
  entrega: "retirada", pagamento: "pix", website: "", tempo: 4200, ...extra,
});

let r = await chamar({ body: pedido() });
check(r.statusCode === 200 && r.body?.total === 69.8, "pedido legítimo aceito com total recalculado", `status ${r.statusCode}`);
check(r.headers["x-content-type-options"] === "nosniff" && /no-store/.test(r.headers["cache-control"] ?? ""), "respostas da API com nosniff e no-store");
r = await chamar({ body: pedido({ entrega: "entrega", total: 79.7 }) });
check(r.statusCode === 200, "entrega soma a taxa do .env no servidor", `status ${r.statusCode}`);

const ataques = [
  ["GET em rota de formulário", { method: "GET" }, 405],
  ["Content-Type diferente de JSON", { headers: { "content-type": "text/plain" }, body: "x" }, 415],
  ["corpo acima de 8 KB", { headers: { "content-length": "9000" }, body: pedido() }, 413],
  ["JSON malformado", { body: "{oops" }, 400],
  ["total adulterado (R$ 1,00)", { body: pedido({ total: 1 }) }, 400],
  ["entrega abaixo do mínimo", { body: pedido({ itens: [{ id: "beb-refri", qtd: 1 }], entrega: "entrega", total: 18.8 }) }, 400],
  ["honeypot preenchido", { body: pedido({ website: "http://spam" }) }, 400],
  ["envio instantâneo (robô)", { body: pedido({ tempo: 200 }) }, 400],
  ["campo nome (dado pessoal)", { body: pedido({ nome: "Ana" }) }, 422],
  ["campo telefone (dado pessoal)", { body: pedido({ telefone: "41912345678" }) }, 422],
  ["campo endereço (dado pessoal)", { body: pedido({ endereco: "Rua X" }) }, 422],
  ["campo desconhecido", { body: pedido({ cupom: "GRATIS" }) }, 400],
  ["item inexistente", { body: pedido({ itens: [{ id: "lanche-hacker", qtd: 1 }] }) }, 400],
  ["quantidade 0", { body: pedido({ itens: [{ id: "lan-classico", qtd: 0 }] }) }, 400],
  ["quantidade fracionada", { body: pedido({ itens: [{ id: "lan-classico", qtd: 1.5 }] }) }, 400],
  ["preço enviado junto do item", { body: pedido({ itens: [{ id: "lan-classico", qtd: 2, preco: 0.01 }] }) }, 400],
  ["código com HTML", { body: pedido({ codigo: "<script>" }) }, 400],
  ["chamada de outro site", { headers: { "sec-fetch-site": "cross-site" }, body: pedido() }, 403],
  ["Origin diferente do host", { headers: { origin: "https://golpe.example", host: "brava.exemplo" }, body: pedido() }, 403],
];
for (const [rotulo, req, esperado] of ataques) {
  r = await chamar(req);
  check(r.statusCode === esperado, `bloqueia ${rotulo}`, `→ ${r.statusCode}`);
}
r = await chamar({ headers: { origin: "https://brava.exemplo", host: "brava.exemplo" }, body: pedido() });
check(r.statusCode === 200, "aceita a própria origem");

process.env.ALLOWED_ORIGIN = "https://brava.exemplo";
r = await chamar({ headers: { origin: "https://outra.exemplo" }, body: pedido() });
const r2 = await chamar({ headers: { origin: "https://brava.exemplo" }, body: pedido() });
check(r.statusCode === 403 && r2.statusCode === 200 && r2.headers["access-control-allow-origin"] === "https://brava.exemplo",
  "ALLOWED_ORIGIN restringe o CORS a uma única origem");
delete process.env.ALLOWED_ORIGIN;

// Rate limiting em memória
process.env.RATE_LIMIT_MAX = "3";
const ipFixo = "198.51.100.77";
const status = [];
for (let i = 0; i < 4; i++) status.push((await chamar({ ip: ipFixo, body: pedido() })).statusCode);
const ultimo = await chamar({ ip: ipFixo, body: pedido() });
check(status.join(",") === "200,200,200,429" && Number(ultimo.headers["retry-after"]) > 0,
  "rate limiting: 4ª requisição do mesmo IP recebe 429 + Retry-After", status.join(","));
process.env.RATE_LIMIT_MAX = "100";

const chave = servidor.chaveCliente({ headers: { "x-real-ip": ipFixo } });
check(/^[0-9a-f]{32}$/.test(chave) && !chave.includes("198"), "IP vira hash SHA-256 com sal (nunca guardado em claro)");

// Serviços externos simulados (nenhuma chamada real de rede)
const fetchOriginal = globalThis.fetch;
const capturas = [];
function simular(fn) {
  globalThis.fetch = async (url, init = {}) => {
    capturas.push({ url: String(url), init });
    const corpo = fn(String(url), init);
    return { ok: true, status: 200, json: async () => corpo };
  };
}

process.env.TURNSTILE_SECRET_KEY = "segredo-de-teste-local";
simular(() => ({ success: false, "error-codes": ["invalid-input-response"] }));
const semToken = await chamar({ body: pedido() });
const tokenRuim = await chamar({ body: pedido({ turnstileToken: "token-invalido-123" }) });
simular(() => ({ success: true }));
const tokenBom = await chamar({ body: pedido({ turnstileToken: "token-valido-123456" }) });
const enviouSegredo = capturas.some((c) => String(c.init.body ?? "").includes("segredo-de-teste-local"));
const vazouIp = capturas.some((c) => /remoteip/.test(String(c.init.body ?? "")));
check(semToken.statusCode === 400 && tokenRuim.statusCode === 400 && tokenBom.statusCode === 200,
  "Turnstile: sem token ou token inválido → 400; token válido → 200");
check(enviouSegredo && !vazouIp, "secret do Turnstile só trafega servidor→Cloudflare, sem repassar o IP");
delete process.env.TURNSTILE_SECRET_KEY;

capturas.length = 0;
process.env.UPSTASH_REDIS_REST_URL = "https://exemplo-teste.upstash.io";
process.env.UPSTASH_REDIS_REST_TOKEN = "token-teste-local";
process.env.RATE_LIMIT_MAX = "5";
simular(() => [{ result: "OK" }, { result: 6 }, { result: 540 }]);
r = await chamar({ body: pedido() });
check(r.statusCode === 429 && r.headers["retry-after"] === "540", "limite compartilhado (Upstash) respeita contador e TTL", `→ ${r.statusCode}`);
check(capturas.every((c) => !c.init.body?.includes?.("203.0.113")), "Upstash recebe só o hash, nunca o IP");
delete process.env.UPSTASH_REDIS_REST_URL;
delete process.env.UPSTASH_REDIS_REST_TOKEN;
process.env.RATE_LIMIT_MAX = "100";

capturas.length = 0;
const segredo = "a".repeat(64);
process.env.ORDERS_WEBHOOK_URL = "https://exemplo.invalid/webhook";
process.env.ORDERS_WEBHOOK_SECRET = segredo;
simular(() => ({ ok: true }));
r = await chamar({ body: pedido() });
const hook = capturas.find((c) => c.url.includes("exemplo.invalid"));
const assinaturaOk = hook && hook.init.headers["X-Brava-Signature"] ===
  `sha256=${createHmac("sha256", segredo).update(`${hook.init.headers["X-Brava-Timestamp"]}.${hook.init.body}`).digest("hex")}`;
const payload = hook ? JSON.parse(hook.init.body) : {};
check(r.statusCode === 200 && assinaturaOk, "webhook assinado com HMAC-SHA256 (o segredo não trafega)");
check(hook && !hook.init.headers.Authorization && !/nome|telefone|endereco|ip/i.test(Object.keys(payload).join(",")),
  "webhook recebe só dados anônimos do pedido", Object.keys(payload).join(","));
process.env.ORDERS_WEBHOOK_URL = "http://exemplo.invalid/webhook";
const http = await servidor.encaminharWebhook({ teste: true });
check(http.enviado === false && http.motivo === "exige-https", "webhook recusa destino sem HTTPS");
delete process.env.ORDERS_WEBHOOK_URL;
delete process.env.ORDERS_WEBHOOK_SECRET;
globalThis.fetch = fetchOriginal;

/* ======================================================================== */
const ok = falhas === 0;
console.log(`\n${cor(ok ? "32" : "31", `${total - falhas}/${total} verificações aprovadas`)}${ok ? "" : ` · ${falhas} falha(s)`}\n`);
process.exit(ok ? 0 : 1);