/**
 * Sanitização defensiva de todo texto digitado pelo usuário.
 *
 * Nenhum dado de usuário é inserido via innerHTML em nenhum ponto do app —
 * o React escapa tudo por padrão. Estas funções são uma segunda camada: elas
 * removem caracteres de controle, tags, protocolos perigosos e links e limitam
 * o tamanho antes de o texto entrar na mensagem do WhatsApp.
 *
 * O mesmo algoritmo existe em api/_lib/seguranca.js (servidor); a paridade
 * entre os dois é testada por scripts/verificar-seguranca.mjs.
 */

const INVISIVEIS = /[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u2028\u2029\uFEFF]/g;
const TLDS = "com|net|org|br|io|me|app|xyz|link|ly|info|biz|site|online|shop|store|gg|co";
const LINK = new RegExp(
  `(?:\\b(?:https?|ftp):\\/\\/|\\bwww\\.)\\S+|\\b[a-z0-9][a-z0-9-]*(?:\\.[a-z0-9-]+)*\\.(?:${TLDS})\\b(?:\\/\\S*)?`,
  "gi",
);

/** Remove tags HTML, protocolos perigosos, links e caracteres de controle. */
export function sanitizarTexto(valor: unknown, maxLen = 240): string {
  if (typeof valor !== "string") return "";

  let s = valor.normalize("NFC");
  // 1. Caracteres de controle e invisíveis (usados para burlar filtros)
  s = s.replace(INVISIVEIS, " ");
  // 2. Blocos de script/style inteiros
  s = s.replace(/<\s*(script|style|iframe|object|embed)[^>]*>[\s\S]*?<\s*\/\s*\1\s*>/gi, " ");
  // 3. Qualquer tag remanescente
  s = s.replace(/<\/?[a-z][^>]*>/gi, " ");
  // 4. Protocolos executáveis
  s = s.replace(/\b(javascript|vbscript|data)\s*:/gi, " ");
  // 5. Links (evita phishing na conversa com o atendente)
  s = s.replace(LINK, " ");
  // 6. Handlers inline e entidades HTML
  s = s.replace(/\bon[a-z]+\s*=/gi, " ");
  s = s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, " ");
  // 7. Caracteres que quebram a formatação da mensagem do WhatsApp
  s = s.replace(/[*_~`|<>]/g, " ");
  // 8. Espaços e quebras de linha normalizados
  s = s.replace(/[ \t]{2,}/g, " ").replace(/\n{3,}/g, "\n\n").trim();
  // 9. Limite rígido de tamanho
  if (s.length > maxLen) s = s.slice(0, maxLen).trimEnd();
  return s;
}

/** Somente letras (com acentos), números, espaços e pontuação de nomes. */
export function sanitizarNome(valor: unknown, maxLen = 60): string {
  return sanitizarTexto(valor, maxLen)
    .replace(/[^\p{L}\p{N}\s'.-]/gu, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

/** Mantém apenas dígitos e limita a 13 caracteres (DDI + DDD + número). */
export function sanitizarTelefone(valor: unknown): string {
  if (typeof valor !== "string") return "";
  return valor.replace(/\D+/g, "").slice(0, 13);
}

/** DDDs atribuídos pela Anatel. */
const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37,
  38, 41, 42, 43, 44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66,
  67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92,
  93, 94, 95, 96, 97, 98, 99,
]);

/**
 * Valida telefone brasileiro: DDD existente, celular com 9 dígitos começando
 * por 9, fixo com 8 dígitos começando de 2 a 5, sem sequências repetidas.
 */
export function telefoneBRValido(valor: string): boolean {
  let d = valor.replace(/\D+/g, "");
  if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
  if (!/^\d{10,11}$/.test(d)) return false;
  if (/^(\d)\1+$/.test(d)) return false;
  if (!DDDS.has(Number(d.slice(0, 2)))) return false;
  const numero = d.slice(2);
  if (/^(\d)\1+$/.test(numero)) return false;
  return numero.length === 9 ? numero.startsWith("9") : /^[2-5]/.test(numero);
}

/** Máscara visual (11) 91234-5678 — apenas apresentação. */
export function mascaraTelefone(valor: string): string {
  const d = valor.replace(/\D+/g, "").slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}