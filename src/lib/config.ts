import { z } from "@/lib/zod";

/**
 * Configuração pública do app — lida EXCLUSIVAMENTE de variáveis de ambiente.
 *
 * Regras:
 *  - Só variáveis com prefixo `VITE_` chegam ao navegador, e por isso nunca
 *    podem conter segredos. Segredos vivem apenas em /api, via process.env.
 *  - Não há número de WhatsApp, taxa ou endereço fixos no código. Se uma
 *    variável faltar ou for inválida, o recurso correspondente é desligado
 *    (fail-safe) em vez de usar um valor inventado.
 */

const env = import.meta.env;
const problemas: string[] = [];

function ler<T>(nome: string, schema: z.ZodType<T>): T | undefined {
  const bruto = (env as Record<string, unknown>)[nome];
  if (bruto === undefined || String(bruto).trim() === "") return undefined;
  const r = schema.safeParse(String(bruto).trim());
  if (!r.success) {
    problemas.push(nome);
    return undefined;
  }
  return r.data;
}

const texto = (max: number) => z.string().min(1).max(max);

const whatsappNumero =
  ler(
    "VITE_WHATSAPP_NUMBER",
    z
      .string()
      .transform((v) => v.replace(/\D+/g, ""))
      .refine((v) => /^\d{12,13}$/.test(v), "Use DDI + DDD + número, só dígitos."),
  ) ?? "";

const taxaEntrega = ler("VITE_DELIVERY_FEE", z.coerce.number().min(0).max(100)) ?? null;
const pedidoMinimoEntrega =
  ler("VITE_MIN_ORDER_DELIVERY", z.coerce.number().min(0).max(1000)) ?? null;

const apiPedidos =
  ler(
    "VITE_API_ORDERS_ENDPOINT",
    z
      .string()
      .max(200)
      .refine((v) => {
        if (/^\/[a-z0-9/_-]*$/i.test(v)) return true;
        try {
          return new URL(v).protocol === "https:";
        } catch {
          return false;
        }
      }, "Use um caminho relativo (/api/...) ou uma URL https."),
  ) ?? "";

const turnstileSiteKey =
  ler("VITE_TURNSTILE_SITE_KEY", z.string().regex(/^[0-9A-Za-z_-]{10,100}$/)) ?? "";

export const config = {
  whatsappNumero,
  /** DDD 00 não existe: número de demonstração que nunca chega a uma pessoa real. */
  whatsappDemo: whatsappNumero.startsWith("5500"),
  nomeLoja: ler("VITE_STORE_NAME", texto(60)) ?? "Brava Burger",
  cidade: ler("VITE_STORE_CITY", texto(80)) ?? "",
  endereco: ler("VITE_STORE_ADDRESS", texto(120)) ?? "",
  horario: ler("VITE_STORE_HOURS", texto(80)) ?? "",
  taxaEntrega,
  pedidoMinimoEntrega,
  /** Entrega só é oferecida quando taxa E pedido mínimo estão configurados. */
  entregaDisponivel: taxaEntrega !== null && pedidoMinimoEntrega !== null,
  /** Vazio por padrão: sem back-end configurado, nenhuma requisição é feita. */
  apiPedidos,
  /** Somente a site key (pública) do Turnstile pode existir no cliente. */
  turnstileSiteKey,
  problemas: problemas as readonly string[],
} as const;

if (import.meta.env.DEV && problemas.length) {
  console.warn(`[config] Variáveis inválidas ignoradas: ${problemas.join(", ")}`);
}

export const whatsappFormatado = (() => {
  const n = config.whatsappNumero;
  if (!n) return "WhatsApp não configurado";
  if (n.length < 12) return `+${n}`;
  return `+${n.slice(0, 2)} (${n.slice(2, 4)}) ${n.slice(4, n.length - 4)}-${n.slice(-4)}`;
})();

/** Link público de contato (sem mensagem). `undefined` desativa o link. */
export const hrefWhatsapp = config.whatsappNumero
  ? `https://wa.me/${config.whatsappNumero}`
  : undefined;