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
            ? "border-b border-creme/8 bg-brasa-950/80 backdrop-blur-xl"
            : "border-b border-transparent",
        )}
      >
        <nav className="mx-auto flex h-16 max-w-[1400px] items-center gap-3 px-4 sm:px-8 lg:px-14">
          <button
            type="button"
            onClick={() => irPara("inicio")}
            className="group flex items-center gap-2"
            aria-label="Brava Burger, ir para o topo"
          >
            <span className="grid h-8 w-8 place-items-center rounded-full bg-ember-500 text-tinta transition-transform duration-500 group-hover:rotate-[200deg]">
              <IconBurger width={17} height={17} />
            </span>
            <span className="font-display text-[25px] leading-none text-creme uppercase">
              Brava
            </span>
          </button>

          <ul className="mx-auto hidden items-center gap-1 lg:flex">
            {LINKS.map((l) => (
              <li key={l.id}>
                <button
                  type="button"
                  onClick={() => irPara(l.id)}
                  className={cn(
                    "relative px-3.5 py-2 text-[14px] font-medium transition-colors duration-200",
                    ativo === l.id
                      ? "text-creme"
                      : "text-cinza-quente hover:text-creme",
                  )}
                >
                  {ativo === l.id && (
                    <motion.span
                      layoutId="nav-traco"
                      className="absolute inset-x-3.5 -bottom-0.5 h-[2px] rounded-full bg-ember-500"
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
                "hidden h-10 w-10 place-items-center rounded-full border transition-colors sm:grid",
                somLigado
                  ? "border-ember-500/60 text-ember-500"
                  : "border-creme/12 text-cinza-quente hover:text-creme",
              )}
              aria-label={somLigado ? "Desligar sons da interface" : "Ligar sons da interface"}
            >
              {somLigado ? <IconSoundOn width={16} height={16} /> : <IconSoundOff width={16} height={16} />}
            </button>

            <a
              href={hrefWhatsapp}
              target="_blank"
              rel="noopener noreferrer"
              title={`WhatsApp ${whatsappFormatado}`}
              aria-label="Falar no WhatsApp"
              className="hidden h-10 w-10 place-items-center rounded-full border border-creme/12 text-creme transition-colors hover:border-verde-500/60 hover:text-verde-500 md:grid"
            >
              <IconWhatsApp width={17} height={17} />
            </a>

            <button
              type="button"
              onClick={() => {
                abrirCarrinho();
                tocar("abrir", somLigado);
              }}
              className="relative flex h-10 items-center gap-2 rounded-full bg-ember-500 pr-4 pl-3.5 text-[13.5px] font-bold text-tinta transition-[background-color,transform] duration-200 hover:bg-ember-400 active:scale-95"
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
                    className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full border-2 border-brasa-950 bg-chili-500 px-1 text-[10px] font-bold text-creme tabular-nums"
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
              className="grid h-10 w-10 place-items-center rounded-full border border-creme/12 text-creme lg:hidden"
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
              className="overflow-hidden border-t border-creme/8 bg-brasa-950/96 backdrop-blur-xl lg:hidden"
            >
              <ul className="mx-auto max-w-7xl px-4 py-3 sm:px-6">
                {LINKS.map((l) => (
                  <li key={l.id}>
                    <button
                      type="button"
                      onClick={() => irPara(l.id)}
                      className={cn(
                        "font-display flex w-full items-center justify-between border-b border-creme/8 py-3 text-left text-[30px] leading-none uppercase",
                        ativo === l.id ? "text-ember-500" : "text-creme",
                      )}
                    >
                      {l.rotulo}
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