import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import type { MenuItem } from "@/data/menu";
import { MENU } from "@/data/menu";
import {
  LIMITES,
  itemCarrinhoSchema,
  validarPersistido,
  type FormaEntrega,
  type FormaPagamento,
  type ItemCarrinho,
} from "@/lib/schemas";
import { round2 } from "@/lib/format";
import { sanitizarTexto } from "@/lib/sanitize";
import { config } from "@/lib/config";

const TABELA = new Map(MENU.map((i) => [i.id, i]));

type Estado = {
  itens: ItemCarrinho[];
  entrega: FormaEntrega;
  pagamento: FormaPagamento;
  /** Histórico para desfazer a última remoção. */
  ultimoRemovido: { item: ItemCarrinho; indice: number } | null;
  adicionar: (item: MenuItem, qtd?: number, obs?: string) => void;
  alterarQtd: (uid: string, delta: number) => void;
  definirQtd: (uid: string, qtd: number) => void;
  definirObs: (uid: string, obs: string) => void;
  remover: (uid: string) => void;
  desfazerRemocao: () => void;
  limpar: () => void;
  setEntrega: (v: FormaEntrega) => void;
  setPagamento: (v: FormaPagamento) => void;
};

const novoUid = (itemId: string, obs: string) =>
  `${itemId}::${obs.trim().toLowerCase().slice(0, 40)}`;

export const useCarrinho = create<Estado>()(
  persist(
    (set) => ({
      itens: [],
      entrega: "retirada",
      pagamento: "pix",
      ultimoRemovido: null,

      adicionar: (item, qtd = 1, obs = "") =>
        set((s) => {
          const obsLimpa = sanitizarTexto(obs, LIMITES.obsMax);
          const uid = novoUid(item.id, obsLimpa);
          const existente = s.itens.find((i) => i.uid === uid);

          let candidatos: ItemCarrinho[];
          if (existente) {
            candidatos = s.itens.map((i) =>
              i.uid === uid
                ? { ...i, qtd: Math.min(LIMITES.qtdMax, i.qtd + qtd) }
                : i,
            );
          } else {
            const novo = {
              uid,
              itemId: item.id,
              nome: item.nome,
              preco: item.preco,
              qtd: Math.min(LIMITES.qtdMax, Math.max(LIMITES.qtdMin, qtd)),
              obs: obsLimpa,
            };
            // Nunca entra no carrinho algo que não passe pelo schema + tabela de preços.
            const valido = itemCarrinhoSchema.safeParse(novo);
            if (!valido.success) return s;
            candidatos = [...s.itens, valido.data];
          }

          if (candidatos.length > LIMITES.itensMax) return s;
          return { itens: candidatos, ultimoRemovido: null };
        }),

      alterarQtd: (uid, delta) =>
        set((s) => ({
          itens: s.itens
            .map((i) =>
              i.uid === uid
                ? {
                    ...i,
                    qtd: Math.min(LIMITES.qtdMax, Math.max(0, i.qtd + delta)),
                  }
                : i,
            )
            .filter((i) => i.qtd > 0),
        })),

      definirQtd: (uid, qtd) =>
        set((s) => ({
          itens: s.itens
            .map((i) =>
              i.uid === uid
                ? {
                    ...i,
                    qtd: Math.min(
                      LIMITES.qtdMax,
                      Math.max(0, Math.trunc(qtd) || 0),
                    ),
                  }
                : i,
            )
            .filter((i) => i.qtd > 0),
        })),

      definirObs: (uid, obs) =>
        set((s) => ({
          itens: s.itens.map((i) =>
            i.uid === uid
              ? { ...i, obs: sanitizarTexto(obs, LIMITES.obsMax) }
              : i,
          ),
        })),

      remover: (uid) =>
        set((s) => {
          const indice = s.itens.findIndex((i) => i.uid === uid);
          if (indice < 0) return s;
          return {
            itens: s.itens.filter((i) => i.uid !== uid),
            ultimoRemovido: { item: s.itens[indice], indice },
          };
        }),

      desfazerRemocao: () =>
        set((s) => {
          if (!s.ultimoRemovido) return s;
          const { item, indice } = s.ultimoRemovido;
          const itens = [...s.itens];
          itens.splice(Math.min(indice, itens.length), 0, item);
          return { itens, ultimoRemovido: null };
        }),

      limpar: () => set({ itens: [], ultimoRemovido: null }),
      setEntrega: (v) => set({ entrega: v }),
      setPagamento: (v) => set({ pagamento: v }),
    }),
    {
      name: "brava-burger:carrinho:v1",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({
        itens: s.itens,
        entrega: s.entrega,
        pagamento: s.pagamento,
      }),
      // Todo dado vindo do localStorage é tratado como não confiável.
      merge: (persistido, atual) => {
        const limpo = validarPersistido(persistido);
        return { ...atual, ...limpo };
      },
    },
  ),
);

/* ------------------------------ Seletores -------------------------------- */

export const totalItens = (itens: ItemCarrinho[]) =>
  itens.reduce((acc, i) => acc + i.qtd, 0);

export const subtotalDe = (itens: ItemCarrinho[]) =>
  round2(itens.reduce((acc, i) => acc + i.preco * i.qtd, 0));

export function useResumo() {
  const itens = useCarrinho((s) => s.itens);
  const entrega = useCarrinho((s) => s.entrega);
  const subtotal = subtotalDe(itens);
  const entregaAtiva = entrega === "entrega" && config.entregaDisponivel;
  const taxa = entregaAtiva && subtotal > 0 ? (config.taxaEntrega ?? 0) : 0;
  return {
    quantidade: totalItens(itens),
    subtotal,
    taxa,
    total: round2(subtotal + taxa),
    abaixoMinimo:
      entregaAtiva && subtotal > 0 && subtotal < (config.pedidoMinimoEntrega ?? 0),
  };
}

export const itemDoCardapio = (itemId: string) => TABELA.get(itemId);