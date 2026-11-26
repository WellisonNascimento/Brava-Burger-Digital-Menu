import type { ReactNode } from "react";
import { cn } from "@/utils/cn";

/* ------------------------------- Slider ---------------------------------- */

export function Slider({
  rotulo,
  valor,
  min,
  max,
  step = 1,
  sufixo = "",
  onChange,
}: {
  rotulo: string;
  valor: number;
  min: number;
  max: number;
  step?: number;
  sufixo?: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="block select-none">
      <span className="flex items-baseline justify-between gap-2">
        <span className="text-[10.5px] font-semibold tracking-[0.16em] text-cinza-quente uppercase">
          {rotulo}
        </span>
        <span className="font-display text-[13px] font-bold text-gold-300 tabular-nums">
          {Math.round(valor)}
          {sufixo}
        </span>
      </span>
      <input
        type="range"
        className="brava mt-1"
        min={min}
        max={max}
        step={step}
        value={valor}
        aria-label={rotulo}
        onChange={(e) => onChange(Number(e.target.value))}
      />
    </label>
  );
}

/* ------------------------------- Toggle ---------------------------------- */

export function Toggle({
  rotulo,
  ativo,
  onChange,
  icone,
}: {
  rotulo: string;
  ativo: boolean;
  onChange: (v: boolean) => void;
  icone?: ReactNode;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={ativo}
      onClick={() => onChange(!ativo)}
      className={cn(
        "group flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all duration-200",
        ativo
          ? "border-ember-500/60 bg-ember-500/12 text-creme shadow-[0_0_0_1px_rgba(242,117,26,0.18)]"
          : "border-brasa-600/70 bg-brasa-850/60 text-cinza-quente hover:border-ember-500/40 hover:text-areia",
      )}
    >
      <span className="flex items-center gap-2 text-[11.5px] font-medium tracking-wide">
        {icone}
        {rotulo}
      </span>
      <span
        className={cn(
          "relative h-[18px] w-[32px] shrink-0 rounded-full transition-colors duration-200",
          ativo ? "bg-ember-500" : "bg-brasa-600",
        )}
      >
        <span
          className={cn(
            "absolute top-[2px] h-[14px] w-[14px] rounded-full bg-creme shadow transition-all duration-200",
            ativo ? "left-[16px]" : "left-[2px]",
          )}
        />
      </span>
    </button>
  );
}

/* ------------------------------ Botão ação -------------------------------- */

export function BotaoControle({
  children,
  onClick,
  icone,
  tom = "neutro",
}: {
  children: ReactNode;
  onClick: () => void;
  icone?: ReactNode;
  tom?: "neutro" | "ouro";
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-2 py-2 text-[11px] font-semibold tracking-wide transition-all duration-200 active:scale-[0.96]",
        tom === "ouro"
          ? "border-gold-400/60 bg-gold-400/12 text-gold-300 hover:bg-gold-400/22"
          : "border-brasa-600/70 bg-brasa-850/60 text-areia hover:border-ember-500/50 hover:text-creme",
      )}
    >
      {icone}
      {children}
    </button>
  );
}

/* ------------------------------ Segmentado -------------------------------- */

export function Segmentado<T extends string>({
  valor,
  opcoes,
  onChange,
  ariaLabel,
}: {
  valor: T;
  opcoes: { valor: T; rotulo: string; cor?: string }[];
  onChange: (v: T) => void;
  ariaLabel: string;
}) {
  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      className="flex gap-1 rounded-xl border border-brasa-600/70 bg-brasa-950/60 p-1"
    >
      {opcoes.map((o) => {
        const ativo = o.valor === valor;
        return (
          <button
            key={o.valor}
            type="button"
            role="radio"
            aria-checked={ativo}
            onClick={() => onChange(o.valor)}
            className={cn(
              "flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-all duration-200",
              ativo
                ? "text-brasa-950"
                : "text-cinza-quente hover:text-areia",
            )}
            style={
              ativo
                ? {
                    background: `linear-gradient(140deg, ${
                      o.cor ?? "#f2b705"
                    }, #f2751a)`,
                  }
                : undefined
            }
          >
            {o.rotulo}
          </button>
        );
      })}
    </div>
  );
}