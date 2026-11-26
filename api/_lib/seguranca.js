/**
 * Utilitários de segurança das funções serverless.
 * Nenhum segredo aparece aqui: tudo vem de process.env, no servidor.
 */
import { createHash, createHmac, randomBytes } from "node:crypto";

/* ------------------------------ Sanitização ------------------------------ */
/* Mesmo algoritmo de src/lib/sanitize.ts — paridade testada na auditoria.   */

const INVISIVEIS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\uFEFF]/g;
const TLDS = "com|net|org|br|io|me|app|xyz|link|ly|info|biz|site|online|shop|store|gg|co";
const LINK = new RegExp(
  `(?:\\b(?:https?|ftp):\\/\\/|\\bwww\\.)\\S+|\\b[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.(?:${TLDS})\\b(?:\\/\\S*)?`,
  "gi",
);

export function sanitizarTexto(valor, maxLen = 240) {
  if (typeof valor !== "string") return "";
  let s = valor.normalize("NFC").replace(INVISIVEIS, " ");
  s = s.replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, " ");
  s = s.replace(/<\/?[a-z][^>]*>/gi, " ");
  s = s.replace(/\b(javascript|vbscript|data)\s*:/gi, " ");
  s = s.replace(LINK, " ");
  s = s.replace(/\bon[a-z]+\s*=/gi, " ");
  s = s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, " ");
  s = s.replace(/[*_~`|<>]/g, " ");
  s = s.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  return s.length > maxLen ? s.slice(0, maxLen).trimEnd() : s;
}

/* ------------------------------- Utilidades ------------------------------ */

export function cabecalho(req, nome) {
  const v = req.headers?.[nome];
  return (Array.isArray(v) ? v[0] : v ?? "").toString().trim();
}

export function inteiroEnv(nome, padrao, min, max) {
  const n = Number(process.env[nome]);
  return Number.isInteger(n) && n >= min && n <= max ? n : padrao;
}

/** Número de configuração; `null` quando ausente/inválido (fail-closed). */
export function numeroEnv(nome, min, max) {
  const bruto = (process.env[nome] ?? "").trim();
  if (!bruto) return null;
  const n = Number(bruto);
  return Number.isFinite(n) && n >= min && n <= max ? n : null;
}

/** Cabeçalhos aplicados a toda resposta da API. */
export function cabecalhosSeguros(res) {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store, max-age=0");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Content-Security-Policy", "default-src 'none'; frame-ancestors 'none'");
}

/* -------------------------------- Origem --------------------------------- */
/**
 * Com ALLOWED_ORIGIN definido, só essa origem passa. Sem ele, apenas
 * requisições da mesma origem são aceitas vindas de navegadores.
 */
export function verificarOrigem(req, res) {
  const permitido = (process.env.ALLOWED_ORIGIN ?? "").trim();
  const origem = cabecalho(req, "origin");
  const site = cabecalho(req, "sec-fetch-site");

  if (permitido) {
    if (origem && origem !== permitido) return false;
    if (origem === permitido) {
      res.setHeader("Access-Control-Allow-Origin", permitido);
      res.setHeader("Vary", "Origin");
    }
    return true;
  }
  if (site && site !== "same-origin" && site !== "none") return false;
  if (origem) {
    const host = cabecalho(req, "x-forwarded-host") || cabecalho(req, "host");
    try {
      return new URL(origem).host === host;
    } catch {
      return false;
    }
  }
  return true;
}

/* ---------------------------- Cliente anônimo ---------------------------- */
/**
 * O IP é necessário apenas para limitar abusos e NUNCA é guardado em claro:
 * vira um hash SHA-256 com sal secreto, válido só durante a janela do limite.
 */
const SAL_INSTANCIA = randomBytes(16).toString("hex");

export function chaveCliente(req) {
  const ip =
    cabecalho(req, "x-real-ip") ||
    cabecalho(req, "x-forwarded-for").split(",")[0].trim() ||
    req.socket?.remoteAddress ||
    "desconhecido";
  const sal = process.env.RATE_LIMIT_SALT || SAL_INSTANCIA;
  return createHash("sha256").update(`${sal}:${ip}`).digest("hex").slice(0, 32);
}

/* ----------------------------- Rate limiting ----------------------------- */

const baldes = new Map();

function limiteMemoria(chave, max, janelaMs) {
  const agora = Date.now();
  const atual = (baldes.get(chave) ?? []).filter((t) => agora - t < janelaMs);
  if (atual.length >= max) {
    baldes.set(chave, atual);
    return {
      ok: false,
      restante: 0,
      retryAfter: Math.max(1, Math.ceil((janelaMs - (agora - atual[0])) / 1000)),
      origem: "memoria",
    };
  }
  atual.push(agora);
  baldes.set(chave, atual);
  if (baldes.size > 5000) baldes.clear();
  return { ok: true, restante: max - atual.length, retryAfter: 0, origem: "memoria" };
}

/** Contador compartilhado entre instâncias (Upstash Redis REST, sem SDK). */
async function limiteUpstash(chave, max, janelaMs) {
  const url = (process.env.UPSTASH_REDIS_REST_URL ?? "").trim();
  const token = (process.env.UPSTASH_REDIS_REST_TOKEN ?? "").trim();
  if (!url || !token) return null;
  const segundos = Math.max(1, Math.ceil(janelaMs / 1000));
  const k = `brava:rl:${chave}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 1500);
  try {
    const r = await fetch(`${url.replace(/\/+$/, "")}/pipeline`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify([
        ["SET", k, "0", "EX", String(segundos), "NX"],
        ["INCR", k],
        ["TTL", k],
      ]),
      signal: ctrl.signal,
    });
    if (!r.ok) return null;
    const dados = await r.json();
    const contagem = Number(dados?.[1]?.result);
    const ttl = Number(dados?.[2]?.result);
    if (!Number.isFinite(contagem)) return null;
    if (contagem > max) {
      return { ok: false, restante: 0, retryAfter: ttl > 0 ? ttl : segundos, origem: "upstash" };
    }
    return { ok: true, restante: max - contagem, retryAfter: 0, origem: "upstash" };
  } catch {
    return null; // indisponível -> cai para o limitador em memória
  } finally {
    clearTimeout(timer);
  }
}

export async function limitarTaxa(chave) {
  const max = inteiroEnv("RATE_LIMIT_MAX", 5, 1, 1000);
  const janelaMs = inteiroEnv("RATE_LIMIT_WINDOW_MS", 600000, 1000, 86400000);
  return (await limiteUpstash(chave, max, janelaMs)) ?? limiteMemoria(chave, max, janelaMs);
}

/* ---------------------------- Cloudflare Turnstile ----------------------- */
/** A secret key nunca sai do servidor. O IP não é repassado (minimização). */
export async function verificarTurnstile(token) {
  const secret = (process.env.TURNSTILE_SECRET_KEY ?? "").trim();
  if (!secret) return { ok: true, ignorado: true };
  if (typeof token !== "string" || token.length < 10 || token.length > 2048) {
    return { ok: false, motivo: "token-ausente" };
  }
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ secret, response: token }),
      signal: ctrl.signal,
    });
    const j = await r.json();
    return { ok: j?.success === true, motivo: (j?.["error-codes"] ?? []).join(",") };
  } catch {
    return { ok: false, motivo: "falha-na-verificacao" };
  } finally {
    clearTimeout(timer);
  }
}

/* ------------------------------ Webhook HMAC ----------------------------- */
/**
 * Encaminha o registro anônimo para um sistema interno. O destino recebe uma
 * assinatura HMAC-SHA256 (X-Brava-Signature) em vez de qualquer token: o
 * segredo nunca trafega e o receptor consegue provar a autenticidade.
 */
export async function encaminharWebhook(registro) {
  const url = (process.env.ORDERS_WEBHOOK_URL ?? "").trim();
  const segredo = process.env.ORDERS_WEBHOOK_SECRET ?? "";
  if (!url) return { enviado: false, motivo: "desligado" };
  if (segredo.length < 32) return { enviado: false, motivo: "segredo-fraco-ou-ausente" };
  let destino;
  try {
    destino = new URL(url);
  } catch {
    return { enviado: false, motivo: "url-invalida" };
  }
  if (destino.protocol !== "https:") return { enviado: false, motivo: "exige-https" };

  const corpo = JSON.stringify(registro);
  const ts = Math.floor(Date.now() / 1000).toString();
  const assinatura = createHmac("sha256", segredo).update(`${ts}.${corpo}`).digest("hex");
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 4000);
  try {
    const r = await fetch(destino, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Brava-Timestamp": ts,
        "X-Brava-Signature": `sha256=${assinatura}`,
      },
      body: corpo,
      signal: ctrl.signal,
    });
    return { enviado: r.ok, motivo: r.ok ? "ok" : `status-${r.status}` };
  } catch {
    return { enviado: false, motivo: "falha-de-rede" };
  } finally {
    clearTimeout(timer);
  }
}