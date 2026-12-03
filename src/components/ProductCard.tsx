import { useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import type { MenuItem } from "@/data/menu";
import { brl } from "@/lib/format";
import { IconClock, IconFlame, IconLeaf, IconPlus } from "@/components/Icons";

type Props = {
  item: MenuItem;
  indice: number;
  quantidadeNoCarrinho: number;
  onAdicionar: (item: MenuItem) => void;
  onDetalhes: (item: MenuItem) => void;
};

/**
 * Item do cardápio impresso em papel kraft: a foto é a única coisa que
 * "levanta" do papel — inclina em 3D seguindo o cursor, com sombra de tinta.
 */
export function ProductCard({ item, indice, quantidadeNoCarrinho, onAdicionar, onDetalhes }: Props) {
  const foto = useRef<HTMLButtonElement>(null);
  const [tilt, setTilt] = useState({ x: 0, y: 0, ativo: false });
  const [carregada, setCarregada] = useState(false);
  const reduzir = useReducedMotion();

  const mover = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (reduzir || e.pointerType !== "mouse") return;
    const r = foto.current!.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ x: (py - 0.5) * -14, y: (px - 0.5) * 16, ativo: true });
  };

  return (
    <motion.article
      layout
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.45, delay: Math.min(indice * 0.04, 0.3), ease: [0.2, 0.8, 0.2, 1] }}
      className="flex flex-col"
    >
      <div style={{ perspective: 900 }}>
        <button
          ref={foto}
          type="button"
          onClick={() => onDetalhes(item)}
          onPointerMove={mover}
          onPointerLeave={() => setTilt({ x: 0, y: 0, ativo: false })}
          aria-label={`Ver detalhes de ${item.nome}`}
          className="relative block aspect-[4/3] w-full overflow-hidden rounded-[22px] bg-kraft-300"
          style={{
            transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) translateZ(${tilt.ativo ? 24 : 0}px)`,
            transformStyle: "preserve-3d",
            transition: tilt.ativo
              ? "transform 80ms linear, box-shadow 300ms ease"
              : "transform 650ms cubic-bezier(0.2,0.8,0.2,1), box-shadow 500ms ease",
            boxShadow: tilt.ativo
              ? `${-tilt.y * 1.6}px ${22 + tilt.x}px 40px -16px rgba(40,28,10,0.55)`
              : "0 2px 0 rgba(40,28,10,0.08)",
          }}
        >
          <img
            src={item.imagem}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setCarregada(true)}
            onError={() => setCarregada(true)}
            className="h-full w-full object-cover"
            style={{
              opacity: carregada ? 1 : 0,
              transform: `scale(${tilt.ativo ? 1.07 : 1.01})`,
              transition: "opacity 500ms ease, transform 800ms cubic-bezier(0.2,0.8,0.2,1)",
            }}
          />
          {/* reflexo que acompanha a inclinação */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-0 transition-opacity duration-300"
            style={{
              opacity: tilt.ativo ? 1 : 0,
              background: `radial-gradient(360px circle at ${50 + tilt.y * 3}% ${50 - tilt.x * 3}%, rgba(255,240,200,0.22), transparent 60%)`,
            }}
          />

          <span className="absolute top-3 left-3 flex flex-wrap gap-1.5">
            {item.destaque && (
              <span className="rounded-full bg-ember-500 px-2.5 py-1 text-[11.5px] font-semibold text-tinta">
                Mais pedido
              </span>
            )}
            {item.veg && (
              <span className="flex items-center gap-1 rounded-full bg-kraft-100 px-2.5 py-1 text-[11.5px] font-semibold text-[#3d6b14]">
                <IconLeaf width={12} height={12} /> Vegetariano
              </span>
            )}
            {!!item.picancia && (
              <span
                className="flex items-center gap-0.5 rounded-full bg-kraft-100 px-2 py-1 text-chili-500"
                aria-label={`Picância ${item.picancia} de 3`}
              >
                {Array.from({ length: item.picancia }).map((_, i) => (
                  <IconFlame key={i} width={12} height={12} />
                ))}
              </span>
            )}
          </span>

          {quantidadeNoCarrinho > 0 && (
            <motion.span
              key={quantidadeNoCarrinho}
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute top-3 right-3 rounded-full bg-tinta px-2.5 py-1 text-[11.5px] font-semibold text-ember-400 tabular-nums"
            >
              {quantidadeNoCarrinho} no pedido
            </motion.span>
          )}
        </button>
      </div>

      <div className="mt-4 flex items-end gap-2">
        <h3 className="font-display text-[26px] leading-[0.95] text-tinta uppercase">{item.nome}</h3>
        <span aria-hidden className="pontilhado mb-1.5 h-2 min-w-6 flex-1 text-tinta" />
        <p className="font-display shrink-0 text-[26px] leading-[0.95] text-tinta tabular-nums">
          {item.precoDe && (
            <span className="mr-1.5 align-middle text-[15px] text-tinta-suave line-through">
              {brl(item.precoDe)}
            </span>
          )}
          {brl(item.preco)}
        </p>
      </div>

      <p className="mt-2 line-clamp-3 max-w-[48ch] text-[14px] leading-relaxed text-tinta-suave">
        {item.descricao}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12.5px] text-tinta-suave">
        <span className="flex items-center gap-1">
          <IconClock width={13} height={13} /> {item.tempo}
        </span>
        <span>{item.kcal} kcal</span>
        {item.tags.map((t) => (
          <span key={t} className="rounded-full border border-tinta/15 px-2 py-0.5">
            {t}
          </span>
        ))}
      </div>

      <div className="mt-auto flex items-center gap-2 pt-5">
        <button
          type="button"
          onClick={() => onAdicionar(item)}
          aria-label={`Adicionar ${item.nome} ao pedido`}
          className="group/add flex h-11 items-center gap-2 rounded-full bg-tinta pr-5 pl-1.5 text-[13.5px] font-semibold text-kraft-100 transition-colors duration-200 hover:bg-[#2c2822] active:scale-[0.97]"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full bg-ember-500 text-tinta transition-transform duration-300 group-hover/add:rotate-90">
            <IconPlus width={16} height={16} />
          </span>
          Adicionar
        </button>
        <button
          type="button"
          onClick={() => onDetalhes(item)}
          className="h-11 rounded-full px-4 text-[13.5px] font-semibold text-tinta underline decoration-tinta/25 underline-offset-4 transition-colors hover:decoration-ember-600"
        >
          Personalizar
        </button>
      </div>
    </motion.article>
  );
}
