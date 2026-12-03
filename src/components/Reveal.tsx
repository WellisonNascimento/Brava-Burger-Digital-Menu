import { motion, useReducedMotion } from "framer-motion";
import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

type Props = {
  children: ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
};

/** Entrada discreta ao rolar: só opacidade e um deslocamento curto. */
export function Reveal({ children, delay = 0, y = 18, className, once = true }: Props) {
  const reduzir = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduzir ? { opacity: 0 } : { opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once, margin: "-60px" }}
      transition={{ duration: 0.6, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

type TituloProps = {
  titulo: ReactNode;
  descricao?: string;
  /** "claro" para seções em papel kraft */
  tom?: "escuro" | "claro";
};

/**
 * Título de seção em letreiro condensado. O título revela por linha,
 * subindo de dentro de uma máscara — o mesmo gesto do hero.
 */
export function TituloSecao({ titulo, descricao, tom = "escuro" }: TituloProps) {
  const reduzir = useReducedMotion();
  const claro = tom === "claro";
  return (
    <div className="max-w-3xl">
      <h2
        className={cn(
          "font-display -mt-[0.16em] overflow-hidden pt-[0.16em] pb-[0.05em] text-[clamp(3rem,7vw,6rem)] leading-[0.88] text-balance uppercase",
          claro ? "text-tinta" : "text-creme",
        )}
      >
        <motion.span
          className="block"
          initial={reduzir ? { opacity: 0 } : { y: "100%" }}
          whileInView={reduzir ? { opacity: 1 } : { y: 0 }}
          viewport={{ once: true, margin: "-60px" }}
          transition={{ duration: 0.85, ease: [0.2, 0.8, 0.2, 1] }}
        >
          {titulo}
        </motion.span>
      </h2>
      {descricao && (
        <Reveal delay={0.15}>
          <p
            className={cn(
              "mt-5 max-w-[56ch] text-[16px] leading-relaxed",
              claro ? "text-tinta-suave" : "text-areia",
            )}
          >
            {descricao}
          </p>
        </Reveal>
      )}
    </div>
  );
}
