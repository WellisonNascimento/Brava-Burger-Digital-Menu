import { readFileSync } from "node:fs";

/**
 * Tabela oficial de preços, lida do MESMO arquivo usado pelo front-end
 * (shared/precos.json). O vercel.json inclui esse arquivo no pacote da
 * função via `includeFiles`.
 */
let cache = null;

export function tabelaPrecos() {
  if (cache) return cache;
  const bruto = JSON.parse(
    readFileSync(new URL("../../shared/precos.json", import.meta.url), "utf8"),
  );
  const mapa = new Map();
  for (const [id, preco] of Object.entries(bruto)) {
    if (!/^[a-z0-9-]{3,40}$/.test(id) || typeof preco !== "number" || !(preco > 0 && preco < 1000)) {
      throw new Error("Tabela de preços inválida");
    }
    mapa.set(id, preco);
  }
  if (mapa.size === 0) throw new Error("Tabela de preços vazia");
  cache = mapa;
  return mapa;
}