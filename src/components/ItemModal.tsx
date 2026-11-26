import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MenuItem } from "@/data/menu";
import { brl, round2 } from "@/lib/format";
import { LIMITES } from "@/lib/schemas";
import { sanitizarTexto } from "@/lib/sanitize";
import {
  IconClock,
  IconFlame,
  IconLeaf,
  IconMinus,
  IconPlus,
  IconX,
} from "@/components/Icons";

const SUGESTOES = [
  "Sem cebola",
  "Ponto da carne: ao ponto",
  "Sem picles",
  "Molho à parte",
  "Bem passado",
  "Sem glúten (trocar pão)",
];

type Props = {
  item: MenuItem | null;
  onFechar: () => void;
  onConfirmar: (item: MenuItem, qtd: number, obs: string) => void;
};

export function ItemModal({ item, onFechar, onConfirmar }: Props) {
  const [qtd, setQtd] = useState(1);
  const [obs, setObs] = useState("");

  useEffect(() => {
    if (item) {
      setQtd(1);
      setObs("");
    }
  }, [item]);

  useEffect(() => {
    if (!item) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onFechar();
    };
    document.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [item, onFechar]);

  const obsLimpa = sanitizarTexto(obs, LIMITES.obsMax);
  const removidos = obs.length - obsLimpa.length;

  return (
    <AnimatePresence>
      {item && (
        <motion.div
          className="fixed inset-0 z-[70] flex items-end justify-center sm:items-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
        >
          <button
            type="button"
            aria-label="Fechar detalhes"
            onClick={onFechar}
            className="absolute inset-0 bg-brasa-950/85 backdrop-blur-sm"
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={item.nome}
            initial={{ y: 60, opacity: 0, scale: 0.97 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 40, opacity: 0, scale: 0.97 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="relative z-10 flex max-h-[92dvh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl border border-brasa-700 bg-brasa-900 shadow-[0_-30px_80px_-30px_rgba(0,0,0,0.95)] sm:rounded-3xl"
          >
            <div className="relative h-44 shrink-0 overflow-hidden sm:h-56">
              <img
                src={item.imagem}
                alt={item.nome}
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brasa-900 via-brasa-900/35 to-transparent" />
              <button
                type="button"
                onClick={onFechar}
                aria-label="Fechar"
                className="absolute top-3 right-3 grid h-9 w-9 place-items-center rounded-full border border-brasa-600 bg-brasa-950/80 text-areia backdrop-blur transition-colors hover:text-creme"
              >
                <IconX width={17} height={17} />
              </button>
              <div className="absolute bottom-3 left-4 flex flex-wrap gap-1.5">
                {item.veg && (
                  <span className="flex items-center gap-1 rounded-full border border-verde-500/60 bg-brasa-950/80 px-2.5 py-1 text-[10px] font-bold text-verde-500">
                    <IconLeaf width={11} height={11} /> Vegetariano
                  </span>
                )}
                {!!item.picancia && (
                  <span className="flex items-center gap-0.5 rounded-full border border-chili-500/60 bg-brasa-950/80 px-2 py-1 text-chili-500">
                    {Array.from({ length: item.picancia }).map((_, i) => (
                      <IconFlame key={i} width={11} height={11} />
                    ))}
                  </span>
                )}
                <span className="flex items-center gap-1 rounded-full border border-brasa-600 bg-brasa-950/80 px-2.5 py-1 text-[10px] text-areia">
                  <IconClock width={11} height={11} /> {item.tempo} · {item.kcal} kcal
                </span>
              </div>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-7">
              <div className="flex items-start justify-between gap-4">
                <h3 className="font-display text-2xl leading-tight font-bold text-creme sm:text-3xl">
                  {item.nome}
                </h3>
                <span className="font-display shrink-0 text-2xl font-bold text-gold-300">
                  {brl(item.preco)}
                </span>
              </div>
              <p className="mt-3 text-[13.5px] leading-relaxed text-areia">
                {item.descricao}
              </p>

              <div className="mt-5">
                <label
                  htmlFor="obs-item"
                  className="flex items-baseline justify-between text-[11px] font-semibold tracking-[0.16em] text-cinza-quente uppercase"
                >
                  Observações do item
                  <span className="tabular-nums">
                    {obsLimpa.length}/{LIMITES.obsMax}
                  </span>
                </label>
                <textarea
                  id="obs-item"
                  value={obs}
                  maxLength={LIMITES.obsMax + 40}
                  onChange={(e) => setObs(e.target.value)}
                  rows={3}
                  placeholder="Ex.: sem cebola, ponto ao ponto, molho à parte…"
                  className="mt-2 w-full resize-none rounded-2xl border border-brasa-600 bg-brasa-950/70 px-4 py-3 text-[13.5px] text-creme placeholder:text-cinza-quente/70 focus:border-ember-500/70 focus:outline-none"
                />
                {removidos > 0 && (
                  <p className="mt-1.5 text-[11px] text-gold-300">
                    {removidos} caractere(s) removido(s) pela sanitização de
                    segurança.
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {SUGESTOES.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() =>
                        setObs((v) =>
                          sanitizarTexto(v ? `${v}, ${s}` : s, LIMITES.obsMax),
                        )
                      }
                      className="rounded-full border border-brasa-600 px-2.5 py-1 text-[11px] text-areia transition-colors hover:border-ember-500/60 hover:text-creme"
                    >
                      + {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-3 border-t border-brasa-700 bg-brasa-950/60 px-5 py-4 sm:px-7">
              <div className="flex items-center gap-1 rounded-full border border-brasa-600 bg-brasa-900 p-1">
                <button
                  type="button"
                  aria-label="Diminuir quantidade"
                  onClick={() => setQtd((q) => Math.max(1, q - 1))}
                  disabled={qtd <= 1}
                  className="grid h-9 w-9 place-items-center rounded-full text-areia transition-colors hover:bg-brasa-700 disabled:opacity-35"
                >
                  <IconMinus width={16} height={16} />
                </button>
                <span className="w-8 text-center font-display text-lg font-bold text-creme tabular-nums">
                  {qtd}
                </span>
                <button
                  type="button"
                  aria-label="Aumentar quantidade"
                  onClick={() => setQtd((q) => Math.min(LIMITES.qtdMax, q + 1))}
                  disabled={qtd >= LIMITES.qtdMax}
                  className="grid h-9 w-9 place-items-center rounded-full text-areia transition-colors hover:bg-brasa-700 disabled:opacity-35"
                >
                  <IconPlus width={16} height={16} />
                </button>
              </div>
              <button
                type="button"
                onClick={() => onConfirmar(item, qtd, obsLimpa)}
                className="flex-1 rounded-full bg-gradient-to-r from-gold-400 via-ember-500 to-ember-600 px-6 py-3.5 text-[14px] font-bold text-brasa-950 shadow-[0_14px_34px_-14px_rgba(242,117,26,0.95)] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
              >
                Adicionar · {brl(round2(item.preco * qtd))}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}