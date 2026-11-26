#!/usr/bin/env node
/**
 * Pós-build: endurece a Content-Security-Policy do HTML gerado.
 *
 * O build é "single file" (vite-plugin-singlefile), então todo o JavaScript
 * vira um <script> embutido. O cabeçalho estático do vercel.json precisa
 * permitir 'unsafe-inline' para esse script rodar — o que, sozinho, também
 * permitiria scripts injetados por XSS.
 *
 * Este script calcula o SHA-256 de cada <script> embutido e injeta uma meta
 * CSP que autoriza SOMENTE esses hashes. Quando há duas políticas (cabeçalho
 * + meta), o navegador aplica as duas: na prática, apenas o nosso script roda.
 *
 * Uso: roda automaticamente no deploy (buildCommand do vercel.json) ou
 *      manualmente com `node scripts/csp-hash.mjs` após `npm run build`.
 */
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

const ARQUIVO = process.argv[2] ?? "dist/index.html";
let html = readFileSync(ARQUIVO, "utf8");

// Idempotente: remove uma meta CSP gerada anteriormente.
html = html.replace(/\s*<meta http-equiv="Content-Security-Policy"[^>]*>/i, "");

const hashes = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
  .filter(([, atributos]) => !/\bsrc\s*=/.test(atributos))
  .map(([, , corpo]) => `'sha256-${createHash("sha256").update(corpo, "utf8").digest("base64")}'`);

if (hashes.length === 0) {
  console.error("csp-hash: nenhum <script> embutido encontrado em", ARQUIVO);
  process.exit(1);
}

const politica = [
  "default-src 'self'",
  `script-src ${hashes.join(" ")} https://challenges.cloudflare.com`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://images.pexels.com",
  "font-src 'self' data:",
  "connect-src 'self' https://challenges.cloudflare.com",
  "frame-src https://challenges.cloudflare.com",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const meta = `<meta http-equiv="Content-Security-Policy" content="${politica}" />`;
if (!/<meta charset="UTF-8"\s*\/?>/i.test(html)) {
  console.error("csp-hash: <meta charset> não encontrado — a CSP precisa vir antes dos scripts.");
  process.exit(1);
}
html = html.replace(/<meta charset="UTF-8"\s*\/?>/i, (m) => `${m}\n    ${meta}`);
writeFileSync(ARQUIVO, html);

console.log(`csp-hash: ${hashes.length} script(s) autorizado(s) por hash em ${ARQUIVO}`);
for (const h of hashes) console.log(`  ${h}`);