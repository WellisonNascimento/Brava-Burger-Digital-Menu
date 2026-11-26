import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";

type Props = {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
};

/** Scroll reveal padrão do site. */
export function Reveal({
  children,
  delay = 0,
  y = 26,
  className,
  once = true,
}: Props) {
  const reduzir = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y, filter: "blur(6px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once, margin: "-70px" }}
      transition={{
        duration: 0.72,
        delay,
        ease: [0.16, 0.84, 0.28, 1],
      }}
    >
      {children}
    </motion.div>
  );
}

type TituloProps = {
  sobretitulo: string;
  titulo: ReactNode;
  descricao?: string;
  alinhamento?: "left" | "center";
};

export function TituloSecao({
  sobretitulo,
  titulo,
  descricao,
  alinhamento = "left",
}: TituloProps) {
  const centro = alinhamento === "center";
  return (
    <div className={centro ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <Reveal>
        <div
          className={`flex items-center gap-3 ${centro ? "justify-center" : ""}`}
        >
          <span className="h-px w-8 bg-gradient-to-r from-transparent to-ember-500" />
          <span className="text-[11px] font-semibold uppercase tracking-[0.32em] text-ember-400">
            {sobretitulo}
          </span>
          <span className="h-px w-8 bg-gradient-to-l from-transparent to-ember-500" />
        </div>
      </Reveal>
      <Reveal delay={0.08}>
        <h2 className="font-display mt-4 text-4xl leading-[1.05] font-bold text-balance text-creme sm:text-5xl">
          {titulo}
        </h2>
      </Reveal>
      {descricao && (
        <Reveal delay={0.16}>
          <p className="mt-4 text-[15px] leading-relaxed text-areia">{descricao}</p>
        </Reveal>
      )}
    </div>
  );
}