import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { IconBag, IconBurger, IconSoundOff, IconSoundOn, IconWhatsApp, IconX } from "@/components/Icons";
import { useCarrinho, useResumo } from "@/store/cart";
import { useUI } from "@/store/ui";
import { hrefWhatsapp, whatsappFormatado } from "@/lib/config";
import { brl } from "@/lib/format";
import { tocar } from "@/lib/som";
import { cn } from "@/utils/cn";

const LINKS = [
  { id: "inicio", rotulo: "Início" },
  { id: "cardapio", rotulo: "Cardápio" },
  { id: "historia", rotulo: "A casa" },
  { id: "avaliacoes", rotulo: "Avaliações" },
  { id: "visita", rotulo: "Visita" },
];

export function Nav() {
  const [scrolled, setScrolled] = useState(false);
  const [ativo, setAtivo] = useState("inicio");
  const [menuAberto, setMenuAberto] = useState(false);
  const abrirCarrinho = useUI((s) => s.abrirCarrinho);
  const somLigado = useUI((s) => s.somLigado);
  const alternarSom = useUI((s) => s.alternarSom);
  const { quantidade, total } = useResumo();
  const limpar = useCarrinho((s) => s.limpar);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const alvos = LINKS.map((l) => document.getElementById(l.id)).filter(
      Boolean,
    ) as HTMLElement[];
    if (!alvos.length) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visiveis = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visiveis[0]) setAtivo(visiveis[0].target.id);
      },
      { rootMargin: "-45% 0px -45% 0px", threshold: [0, 0.2, 0.6] },
    );
    alvos.forEach((a) => obs.observe(a));
    return () => obs.disconnect();
  }, []);

  const irPara = (id: string) => {
    setMenuAberto(false);
    const el = document.getElementById(id);
    if (!el) return;
    const y = el.getBoundingClientRect().top + window.scrollY - 76;
    window.scrollTo({ top: y, behavior: "smooth" });
  };

  return (
    <>
      <header
        className={cn(
          "fixed inset-x-0 top-0 z-50 transition-all duration-300",
          scrolled
            ? "border-b border-ember-500/18 bg-brasa-950/88 backdrop-blur-xl"
            : "border-b border-transparent",
        )}
      >
        <nav className="mx-auto flex h-[68px] max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => irPara("inicio")}
            className="group flex items-center gap-2.5"
            aria-label="Ir para o topo"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold-300 via-ember-500 to-ember-700 text-brasa-950 shadow-[0_6px_18px_-6px_rgba(242,117,26,0.9)] transition-transform duration-300 group-hover:rotate-6">
              <IconBurger width={20} height={20} />
            </span>
            <span className="text-left leading-none">
              <span className="font-display block text-[17px] font-bold tracking-tight text-creme">
                Brava<span className="text-ember-500">.</span>
              </span>
              <span className="block text-[9px] font-medium tracking-[0.28em] text-cinza-quente uppercase">
                Burger
              </span>
            </span>
          </button>

          <ul className="mx-auto hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() => irPara(l.id)}
                  className={cn(
                    "relative rounded-full px-4 py-2 text-[13px] font-medium transition-colors duration-200",
                    ativo === l.id
                      ? "text-creme"
                      : "text-cinza-quente hover:text-areia",
                  )}
                >
                  {ativo === l.id && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full border border-ember-500/40 bg-ember-500/12"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative">{l.rotulo}</span>
                </button>
              </li>
            ))}
          </ul>

          <div className="ml-auto flex items-center gap-2 lg:ml-0">
            <button
              type="button"
              onClick={() => {
                alternarSom();
                if (!somLigado) tocar("abrir", true);
              }}
              aria-pressed={somLigado}
              title={somLigado ? "Desligar sons da interface" : "Ligar sons da interface"}
              className={cn(
                "hidden h-10 items-center gap-1.5 rounded-full border px-3 text-[11px] font-semibold tracking-wide transition-colors sm:flex",
                somLigado
                  ? "border-verde-500/50 bg-verde-500/12 text-verde-500"
                  : "border-brasa-600 bg-brasa-900/70 text-cinza-quente hover:text-areia",
              )}
            >
              {somLigado ? <IconSoundOn width={16} height={16} /> : <IconSoundOff width={16} height={16} />}
              {somLigado ? "Som on" : "Som off"}
            </button>

            <a
              href={hrefWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              title={`WhatsApp ${whatsappFormatado}`}
              className="hidden h-10 w-10 place-items-center rounded-full border border-brasa-600 bg-brasa-900/70 text-verde-500 transition-colors hover:border-verde-500/60 hover:bg-verde-500/10 md:grid"
            >
              <IconWhatsApp width={17} height={17} />
            </a>

            <button
              type="button"
              onClick={() => {
                abrirCarrinho();
                tocar("abrir", somLigado);
              }}
              className="relative flex h-10 items-center gap-2 rounded-full bg-gradient-to-r from-gold-400 to-ember-600 pr-4 pl-3 text-[13px] font-bold text-brasa-950 shadow-[0_10px_26px_-12px_rgba(242,183,5,0.9)] transition-transform duration-200 hover:scale-[1.04] active:scale-95"
            >
              <IconBag width={18} height={18} />
              <span className="tabular-nums">{quantidade > 0 ? brl(total) : "Carrinho"}</span>
              <AnimatePresence>
                {quantidade > 0 && (
                  <motion.span
                    key={quantidade}
                    initial={{ scale: 0.3, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.3, opacity: 0 }}
                    className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-brasa-950 bg-chili-500 px-1 text-[10px] font-bold text-creme"
                  >
                    {quantidade}
                  </motion.span>
                )}
              </AnimatePresence>
            </button>

            <button
              type="button"
              onClick={() => setMenuAberto((v) => !v)}
              aria-label="Abrir menu de navegação"
              aria-expanded={menuAberto}
              className="grid h-10 w-10 place-items-center rounded-full border border-brasa-600 bg-brasa-900/70 text-areia lg:hidden"
            >
              {menuAberto ? (
                <IconX width={18} height={18} />
              ) : (
                <svg viewBox="0 0 24 24" width={18} height={18} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" aria-hidden>
                  <path d="M4 7h16M4 12h16M4 17h11" />
                </svg>
              )}
            </button>
          </div>
        </nav>

        <AnimatePresence>
          {menuAberto && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.28, ease: [0.16, 0.84, 0.28, 1] }}
              className="overflow-hidden border-t border-brasa-700 bg-brasa-950/96 backdrop-blur-xl lg:hidden"
            >
              <ul className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
                {LINKS.map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => irPara(l.id)}
                      className={cn(
                        "flex w-full items-center justify-between border-b border-brasa-800 py-3 text-left text-[15px] font-medium",
                        ativo === l.id ? "text-ember-400" : "text-areia",
                      )}
                    >
                      {l.rotulo}
                      <span className="text-cinza-quente">→</span>
                    </button>
                  </li>
                ))}
                <li className="flex items-center gap-2 pt-3">
                  <button
                    type="button"
                    onClick={alternarSom}
                    className={cn(
                      "flex h-10 flex-1 items-center justify-center gap-2 rounded-full border text-[12px] font-semibold",
                      somLigado
                        ? "border-verde-500/50 bg-verde-500/12 text-verde-500"
                        : "border-brasa-600 bg-brasa-900/70 text-cinza-quente",
                    )}
                  >
                    {somLigado ? <IconSoundOn width={16} height={16} /> : <IconSoundOff width={16} height={16} />}
                    {somLigado ? "Som ligado" : "Som desligado"}
                  </button>
                  {quantidade > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        limpar();
                        setMenuAberto(false);
                      }}
                      className="h-10 rounded-full border border-chili-500/40 px-4 text-[12px] font-semibold text-chili-500"
                    >
                      Esvaziar carrinho
                    </button>
                  )}
                </li>
              </ul>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
    </>
  );
}