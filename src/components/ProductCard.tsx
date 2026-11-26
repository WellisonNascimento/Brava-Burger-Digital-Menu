import { useRef, useState } from "react";
import { motion } from "framer-motion";
import type { MenuItem } from "@/data/menu";
import { brl } from "@/lib/format";
import { IconClock, IconFlame, IconLeaf, IconPlus, IconStar } from "@/components/Icons";

type Props = {
  item: MenuItem;
  indice: number;
  quantidadeNoCarrinho: number;
  onAdicionar: (item: MenuItem) => void;
  onDetalhes: (item: MenuItem) => void;
};

export function ProductCard({
  item,
  indice,
  quantidadeNoCarrinho,
  onAdicionar,
  onDetalhes,
}: Props) {
  const ref = useRef<HTMLElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, ativo: false });
  const [carregada, setCarregada] = useState(false);

  const mover = (e: React.PointerEvent<HTMLElement>) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ x: (py - 0.5) * -13, y: (px - 0.5) * 15, ativo: true });
  };

  const sair = () => setTilt({ x: 0, y: 0, ativo: false });

  return (
    <motion.article
      ref={ref}
      layout
      initial={{ opacity: 0, y: 30, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: -14, scale: 0.96 }}
      transition={{
        duration: 0.5,
        delay: Math.min(indice * 0.055, 0.4),
        ease: [0.16, 0.84, 0.28, 1],
      }}
      onPointerMove={mover}
      onPointerLeave={sair}
      className="group relative"
      style={{ perspective: 1100 }}
    >
      <div
        className="relative flex h-full flex-col overflow-hidden rounded-3xl border border-brasa-700 bg-gradient-to-b from-brasa-850 to-brasa-900 transition-[box-shadow,border-color] duration-300 group-hover:border-ember-500/45"
        style={{
          transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateZ(0) scale(${
            tilt.ativo ? 1.022 : 1
          })`,
          transformStyle: "preserve-3d",
          transition: tilt.ativo
            ? "transform 90ms linear, box-shadow 300ms ease, border-color 300ms ease"
            : "transform 620ms cubic-bezier(0.16,0.84,0.28,1), box-shadow 400ms ease, border-color 300ms ease",
          boxShadow: tilt.ativo
            ? `${-tilt.y * 1.7}px ${18 + Math.abs(tilt.x)}px 46px -18px rgba(0,0,0,0.92), 0 0 42px -18px rgba(242,117,26,0.75)`
            : "0 16px 38px -24px rgba(0,0,0,0.9)",
        }}
      >
        {/* brilho que segue o cursor */}
        <div
          className="pointer-events-none absolute inset-0 z-20 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(420px circle at ${50 + tilt.y * 3}% ${
              50 - tilt.x * 3
            }%, rgba(255,216,94,0.13), transparent 58%)`,
          }}
        />

        {/* imagem */}
        <div className="relative aspect-[16/10] overflow-hidden bg-brasa-800">
          {!carregada && (
            <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-brasa-800 via-brasa-700 to-brasa-800" />
          )}
          <img
            src={item.imagem}
            alt={item.nome}
            loading="lazy"
            decoding="async"
            onLoad={() => setCarregada(true)}
            onError={() => setCarregada(true)}
            className="h-full w-full object-cover transition-transform duration-[900ms] ease-out group-hover:scale-[1.09]"
            style={{ opacity: carregada ? 1 : 0, transition: "opacity 500ms ease, transform 900ms ease" }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-brasa-900 via-brasa-900/25 to-transparent" />

          <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {item.destaque && (
              <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-gold-300 to-ember-500 px-2.5 py-1 text-[10px] font-bold tracking-wide text-brasa-950 uppercase">
                <IconStar width={11} height={11} /> Destaque
              </span>
            )}
            {item.veg && (
              <span className="flex items-center gap-1 rounded-full border border-verde-500/60 bg-brasa-950/80 px-2.5 py-1 text-[10px] font-bold text-verde-500 backdrop-blur">
                <IconLeaf width={11} height={11} /> Veg
              </span>
            )}
            {!!item.picancia && (
              <span className="flex items-center gap-0.5 rounded-full border border-chili-500/60 bg-brasa-950/80 px-2 py-1 text-chili-500 backdrop-blur">
                {Array.from({ length: item.picancia }).map((_, i) => (
                  <IconFlame key={i} width={11} height={11} />
                ))}
              </span>
            )}
          </div>

          {quantidadeNoCarrinho > 0 && (
            <motion.span
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute top-3 right-3 grid h-7 min-w-7 place-items-center rounded-full bg-verde-500 px-2 text-[11px] font-bold text-brasa-950 shadow-lg"
            >
              {quantidadeNoCarrinho} no carrinho
            </motion.span>
          )}
        </div>

        {/* conteúdo */}
        <div className="flex flex-1 flex-col p-5">
          <div className="flex items-start justify-between gap-3">
            <h3 className="font-display text-[19px] leading-tight font-bold text-creme">
              {item.nome}
            </h3>
            <div className="shrink-0 text-right">
              {item.precoDe && (
                <span className="block text-[11px] text-cinza-quente line-through">
                  {brl(item.precoDe)}
                </span>
              )}
              <span className="font-display block text-[19px] font-bold text-gold-300">
                {brl(item.preco)}
              </span>
            </div>
          </div>

          <p className="mt-2.5 line-clamp-3 text-[12.5px] leading-relaxed text-areia">
            {item.descricao}
          </p>

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 rounded-full border border-brasa-600 px-2 py-0.5 text-[10px] text-cinza-quente">
              <IconClock width={11} height={11} /> {item.tempo}
            </span>
            <span className="rounded-full border border-brasa-600 px-2 py-0.5 text-[10px] text-cinza-quente">
              {item.kcal} kcal
            </span>
            {item.tags.map((t) => (
              <span
                key={t}
                className="rounded-full border border-ember-500/30 bg-ember-500/8 px-2 py-0.5 text-[10px] font-medium text-ember-300"
              >
                {t}
              </span>
            ))}
          </div>

          <div className="mt-auto flex gap-2 pt-5">
            <button
              type="button"
              onClick={() => onDetalhes(item)}
              className="flex-1 rounded-xl border border-brasa-600 py-2.5 text-[12.5px] font-semibold text-areia transition-colors hover:border-ember-500/60 hover:bg-ember-500/8 hover:text-creme"
            >
              Detalhes e observações
            </button>
            <button
              type="button"
              onClick={() => onAdicionar(item)}
              aria-label={`Adicionar ${item.nome} ao carrinho`}
              className="group/btn grid h-[42px] w-[46px] shrink-0 place-items-center rounded-xl bg-gradient-to-br from-gold-400 to-ember-600 text-brasa-950 shadow-[0_10px_22px_-12px_rgba(242,183,5,0.95)] transition-transform duration-200 hover:scale-105 active:scale-90"
            >
              <IconPlus width={19} height={19} className="transition-transform duration-300 group-hover/btn:rotate-90" />
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}