import { z } from "@/lib/zod";
import { MENU } from "@/data/menu";
import {
  sanitizarNome,
  sanitizarTelefone,
  sanitizarTexto,
  telefoneBRValido,
} from "@/lib/sanitize";

/** Limites de negócio — validados no cliente e repetidos na função serverless. */
export const LIMITES = {
  qtdMin: 1,
  qtdMax: 20,
  obsMax: 240,
  nomeMax: 60,
  itensMax: 40,
  totalMax: 5000,
} as const;

const TABELA_PRECOS = new Map(MENU.map((i) => [i.id, i.preco]));
const TABELA_NOMES = new Map(MENU.map((i) => [i.id, i.nome]));

/* --------------------------------- Item ---------------------------------- */

export const itemCarrinhoSchema = z
  .object({
    uid: z.string().min(1).max(80),
    itemId: z.string().min(1).max(60),
    nome: z.string().min(1).max(90),
    preco: z.number().positive().max(1000),
    qtd: z.number().int().min(LIMITES.qtdMin).max(LIMITES.qtdMax),
    obs: z
      .string()
      .max(LIMITES.obsMax + 40)
      .default("")
      .transform((v) => sanitizarTexto(v, LIMITES.obsMax)),
  })
  .superRefine((item, ctx) => {
    // O preço nunca vem do cliente: é conferido contra a tabela oficial.
    const oficial = TABELA_PRECOS.get(item.itemId);
    if (oficial === undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["itemId"],
        message: "Item inexistente no cardápio.",
      });
      return;
    }
    if (Math.abs(oficial - item.preco) > 0.001) {
      ctx.addIssue({
        code: "custom",
        path: ["preco"],
        message: "Preço divergente do cardápio oficial.",
      });
    }
  })
  // O nome exibido também vem do cardápio, nunca do localStorage.
  .transform((item) => ({ ...item, nome: TABELA_NOMES.get(item.itemId) ?? item.nome }));

export type ItemCarrinho = z.infer<typeof itemCarrinhoSchema>;

export const listaCarrinhoSchema = z.array(itemCarrinhoSchema).max(LIMITES.itensMax);

/* -------------------------------- Entrega -------------------------------- */

export const formaEntregaSchema = z.enum(["retirada", "entrega"]);
export const formaPagamentoSchema = z.enum(["pix", "cartao", "dinheiro"]);

export type FormaEntrega = z.infer<typeof formaEntregaSchema>;
export type FormaPagamento = z.infer<typeof formaPagamentoSchema>;

export const ROTULOS_ENTREGA: Record<FormaEntrega, string> = {
  retirada: "Retirada no balcão",
  entrega: "Entrega em casa",
};

export const ROTULOS_PAGAMENTO: Record<FormaPagamento, string> = {
  pix: "Pix",
  cartao: "Cartão (crédito/débito)",
  dinheiro: "Dinheiro",
};

/* ------------------------------- Checkout -------------------------------- */

export const checkoutSchema = z
  .object({
    nome: z
      .string()
      .transform((v) => sanitizarNome(v, LIMITES.nomeMax))
      .refine(
        (v) => (v.match(/\p{L}/gu) ?? []).length >= 2,
        "Informe seu nome (mínimo 2 letras).",
      )
      .refine((v) => v.length <= LIMITES.nomeMax, "Nome muito longo."),
    telefone: z
      .string()
      .transform((v) => sanitizarTelefone(v))
      .refine(
        (v) => telefoneBRValido(v),
        "Telefone inválido. Use um DDD existente + número.",
      ),
    entrega: formaEntregaSchema,
    pagamento: formaPagamentoSchema,
    endereco: z
      .string()
      .transform((v) => sanitizarTexto(v, 160))
      .default(""),
    troco: z
      .string()
      .transform((v) => sanitizarTexto(v, 20))
      .default(""),
    observacoesGerais: z
      .string()
      .transform((v) => sanitizarTexto(v, LIMITES.obsMax))
      .default(""),
    /** Honeypot: precisa permanecer vazio. Bots preenchem, humanos não veem. */
    website: z.string().max(0, "Requisição bloqueada pelo filtro anti-bot.").default(""),
  })
  .superRefine((dados, ctx) => {
    if (dados.entrega === "entrega" && dados.endereco.trim().length < 8) {
      ctx.addIssue({
        code: "custom",
        path: ["endereco"],
        message: "Informe rua, número e bairro para a entrega.",
      });
    }
    if (dados.pagamento === "dinheiro" && dados.troco.trim().length > 0) {
      const valor = Number(dados.troco.replace(/[^\d,.-]/g, "").replace(",", "."));
      if (!Number.isFinite(valor) || valor < 0 || valor > 5000) {
        ctx.addIssue({
          code: "custom",
          path: ["troco"],
          message: "Valor de troco inválido.",
        });
      }
    }
  });

export type CheckoutDados = z.infer<typeof checkoutSchema>;
export type CheckoutEntrada = z.input<typeof checkoutSchema>;

/* ---------------------------- Persistência ------------------------------- */

export const carrinhoPersistidoSchema = z.object({
  itens: listaCarrinhoSchema.default([]),
  entrega: formaEntregaSchema.default("retirada"),
  pagamento: formaPagamentoSchema.default("pix"),
});

/** Reconstrói o carrinho do localStorage descartando qualquer dado inválido. */
export function validarPersistido(bruto: unknown) {
  const r = carrinhoPersistidoSchema.safeParse(bruto);
  if (r.success) return r.data;
  // Tentativa de recuperação: mantém apenas os itens individualmente válidos.
  const parcial = (bruto ?? {}) as { itens?: unknown[] };
  const itens: ItemCarrinho[] = Array.isArray(parcial.itens)
    ? parcial.itens.flatMap((i) => {
        const r = itemCarrinhoSchema.safeParse(i);
        return r.success ? [r.data] : [];
      })
    : [];
  return {
    itens,
    entrega: "retirada" as FormaEntrega,
    pagamento: "pix" as FormaPagamento,
  };
}