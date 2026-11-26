import { create } from "zustand";

export type Toast = {
  id: number;
  titulo: string;
  descricao?: string;
  tom: "sucesso" | "info" | "alerta" | "erro";
  acao?: { rotulo: string; onClick: () => void };
};

type UIEstado = {
  carrinhoAberto: boolean;
  abrirCarrinho: () => void;
  fecharCarrinho: () => void;
  toasts: Toast[];
  notificar: (t: Omit<Toast, "id">) => void;
  dispensar: (id: number) => void;
  somLigado: boolean;
  alternarSom: () => void;
};

let seq = 0;

export const useUI = create<UIEstado>((set) => ({
  carrinhoAberto: false,
  abrirCarrinho: () => set({ carrinhoAberto: true }),
  fecharCarrinho: () => set({ carrinhoAberto: false }),
  toasts: [],
  notificar: (t) => {
    const id = ++seq;
    set((s) => ({ toasts: [...s.toasts.slice(-2), { ...t, id }] }));
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) }));
    }, t.acao ? 6500 : 3600);
  },
  dispensar: (id) => set((s) => ({ toasts: s.toasts.filter((x) => x.id !== id) })),
  somLigado: false,
  alternarSom: () => set((s) => ({ somLigado: !s.somLigado })),
}));