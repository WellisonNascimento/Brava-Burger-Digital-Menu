import { AnimatePresence, motion } from "framer-motion";
import { useUI } from "@/store/ui";
import { IconAlert, IconCheck, IconInfo, IconX } from "@/components/Icons";

const TONS = {
  sucesso: { cor: "#8cc63f", Icone: IconCheck },
  info: { cor: "#2ec4d6", Icone: IconInfo },
  alerta: { cor: "#f2b705", Icone: IconAlert },
  erro: { cor: "#e23b2e", Icone: IconAlert },
} as const;

export function Toasts() {
  const toasts = useUI((s) => s.toasts);
  const dispensar = useUI((s) => s.dispensar);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[80] flex flex-col items-center gap-2 px-4 sm:bottom-6 sm:left-6 sm:right-auto sm:items-start">
      <AnimatePresence initial={false}>
        {toasts.map((t) => {
          const { cor, Icone } = TONS[t.tom];
          return (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 22, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.94 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="pointer-events-auto flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border border-brasa-700 bg-brasa-900/95 p-3.5 shadow-[0_22px_50px_-18px_rgba(0,0,0,0.95)] backdrop-blur-xl"
              role="status"
            >
              <span
                className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full"
                style={{ background: `${cor}22`, color: cor }}
              >
                <Icone width={15} height={15} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-semibold text-creme">{t.titulo}</p>
                {t.descricao && (
                  <p className="mt-0.5 text-[12px] leading-snug text-areia">
                    {t.descricao}
                  </p>
                )}
                {t.acao && (
                  <button
                    type="button"
                    onClick={() => {
                      t.acao?.onClick();
                      dispensar(t.id);
                    }}
                    className="mt-2 rounded-full border border-gold-400/50 px-3 py-1 text-[11px] font-bold text-gold-300 transition-colors hover:bg-gold-400/15"
                  >
                    {t.acao.rotulo}
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => dispensar(t.id)}
                aria-label="Fechar aviso"
                className="text-cinza-quente transition-colors hover:text-creme"
              >
                <IconX width={15} height={15} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}