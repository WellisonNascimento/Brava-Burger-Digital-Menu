import { forwardRef } from "react";
import {
  calcularCamadas,
  PALCO_PROPORCAO,
  PARTICULAS,
  type IngredienteId,
} from "@/data/ingredientes";
import {
  filtroCamada,
  posLuz,
  type Paleta,
} from "@/data/burger";

export type EstadoBurger = {
  desmontar: number;
  zoom: number;
  luz: number;
  brilho: number;
  fumaca: number;
  contraste: number;
  grelha: boolean;
  raioX: boolean;
  nomes: boolean;
  destaque: IngredienteId | null;
  ocultas: IngredienteId[];
  paleta: Paleta;
  rotX: number;
  rotY: number;
};

type Props = {
  estado: EstadoBurger;
  arrastando: boolean;
  onDestaque: (id: IngredienteId | null) => void;
  onCamada?: (id: IngredienteId) => void;
};

/**
 * Modelo montado com oito fotografias de ingredientes recortadas. A pilha é
 * resolvida por calcularCamadas() — a mesma função usada na exportação PNG —
 * então o que está na tela e o que sai no arquivo é idêntico.
 */
export const BurgerCamadas = forwardRef<HTMLDivElement, Props>(function BurgerCamadas(
  { estado, arrastando, onDestaque, onCamada },
  ref,
) {
  const {
    desmontar,
    zoom,
    luz,
    brilho,
    fumaca,
    contraste,
    grelha,
    raioX,
    nomes,
    destaque,
    ocultas,
    paleta,
    rotX,
    rotY,
  } = estado;

  const camadas = calcularCamadas(desmontar, zoom, PALCO_PROPORCAO).filter(
    (c) => !ocultas.includes(c.id),
  );
  const l = posLuz(luz);
  const desmontado = desmontar > 12;
  const fumacaAtiva = Math.round((fumaca / 100) * PARTICULAS.length);

  /** Fatias voltadas para a luz recebem mais brilho, como numa foto de estúdio. */
  const brilhoDe = (indice: number) => {
    const alinhamento = Math.cos(((luz - 90) * Math.PI) / 180) * (0.5 - (indice + 0.5) / 8) * 2;
    return 1 + alinhamento * 0.16 + (brilho / 100 - 0.5) * 0.1;
  };

  return (
    <div ref={ref} className="absolute inset-0 overflow-hidden">
      {/* halo de brasa atrás do lanche */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300"
        style={{
          background: `radial-gradient(44% 40% at ${l.x}% ${l.y}%, ${paleta.glow}, transparent 70%)`,
          opacity: 0.1 + (brilho / 100) * 0.5,
          filter: "blur(30px)",
        }}
      />

      {/* anéis de estúdio */}
      <div
        className="animate-ring pointer-events-none absolute top-1/2 left-1/2 h-[84%] w-[84%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          border: `1px dashed ${paleta.glow}40`,
          boxShadow: `inset 0 0 70px -24px ${paleta.glow}66`,
        }}
      />
      <div
        className="animate-ring pointer-events-none absolute top-1/2 left-1/2 h-[66%] w-[66%] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{ border: "1px solid rgba(242,183,5,0.1)", animationDirection: "reverse" }}
      />

      {/* fumaça */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-2/3">
        {PARTICULAS.slice(0, fumacaAtiva).map((p, i) => (
          <span
            key={i}
            className="absolute bottom-0 rounded-full bg-creme/25 blur-md"
            style={{
              left: `${p.x}%`,
              width: p.tamanho,
              height: p.tamanho * 0.8,
              opacity: 0,
              animation: `smoke-rise ${p.duracao}s ease-out ${p.atraso}s infinite`,
            }}
          />
        ))}
      </div>

      {/* sombra de contato */}
      <div
        className="pointer-events-none absolute bottom-[3%] left-1/2 h-[4%] -translate-x-1/2 rounded-[50%] bg-black/80 blur-xl transition-all duration-500"
        style={{ width: `${Math.max(18, 54 - (desmontar / 100) * 24)}%` }}
      />

      {/* pilha 3D */}
      <div
        className="absolute inset-0"
        style={{
          perspective: "1100px",
          perspectiveOrigin: "50% 45%",
        }}
      >
        <div
          className="absolute inset-0"
          style={{
            transformStyle: "preserve-3d",
            transform: `rotateX(${rotX * 0.6}deg) rotateY(${rotY * 0.6}deg)`,
            transition: arrastando ? "none" : "transform 110ms linear",
          }}
        >
          {camadas.map((c) => {
            const apagada = destaque !== null && destaque !== c.id;
            return (
              <button
                key={c.id}
                type="button"
                aria-label={`${c.nome} — ${c.nota}`}
                onPointerEnter={() => onDestaque(c.id)}
                onPointerLeave={() => onDestaque(null)}
                onFocus={() => onDestaque(c.id)}
                onBlur={() => onDestaque(null)}
                onClick={() => onCamada?.(c.id)}
                className="absolute block cursor-pointer border-0 bg-transparent p-0 outline-none"
                style={{
                  left: "50%",
                  bottom: `${c.fundo}%`,
                  width: `${c.w}%`,
                  height: `${c.h}%`,
                  transform: `translateX(-50%) translateX(${c.desvio}%) translateZ(${c.z}px) rotate(${c.giro}deg) scale(${
                    destaque === c.id ? 1.045 : 1
                  })`,
                  transformOrigin: "50% 50%",
                  transition: arrastando
                    ? "opacity 200ms ease, filter 200ms ease"
                    : "bottom 620ms cubic-bezier(0.16,0.84,0.28,1), width 620ms cubic-bezier(0.16,0.84,0.28,1), height 620ms cubic-bezier(0.16,0.84,0.28,1), transform 620ms cubic-bezier(0.16,0.84,0.28,1), opacity 220ms ease, filter 220ms ease",
                  opacity: apagada ? 0.28 : 1,
                  zIndex: c.indice + (destaque === c.id ? 20 : 0),
                  filter: `drop-shadow(0 ${4 + c.indice}px 12px rgba(0,0,0,0.66)) drop-shadow(0 0 ${
                    2 + (brilho / 100) * 12
                  }px ${paleta.glow}44)`,
                  willChange: "transform",
                }}
              >
                <img
                  src={c.src}
                  alt=""
                  draggable={false}
                  decoding="async"
                  className="h-full w-full object-contain select-none"
                  style={{
                    filter: filtroCamada(paleta, contraste, raioX, brilhoDe(c.indice)),
                    opacity: raioX ? 0.88 : 1,
                  }}
                />
                {/* realce especular mascarado pelo alfa do próprio ingrediente */}
                {!raioX && (
                  <span
                    aria-hidden
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background: `radial-gradient(46% 46% at ${l.x}% ${l.y}%, ${paleta.luz}, transparent 72%)`,
                      opacity: 0.06 + (brilho / 100) * 0.3,
                      mixBlendMode: "soft-light",
                      WebkitMaskImage: `url(${c.src})`,
                      maskImage: `url(${c.src})`,
                      WebkitMaskSize: "100% 100%",
                      maskSize: "100% 100%",
                      WebkitMaskRepeat: "no-repeat",
                      maskRepeat: "no-repeat",
                    }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* tinta ciano do modo raio-X */}
      {raioX && (
        <div
          className="pointer-events-none absolute inset-0 mix-blend-color"
          style={{ background: "linear-gradient(160deg, #2ec4d6, #0b3a52)" }}
        />
      )}

      {/* grelha de estúdio */}
      {grelha && (
        <div className="pointer-events-none absolute inset-0">
          <div
            className="absolute inset-0 opacity-45"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(242,117,26,0.22) 1px, transparent 1px)," +
                "linear-gradient(to bottom, rgba(242,117,26,0.22) 1px, transparent 1px)",
              backgroundSize: "12.5% 12.5%",
            }}
          />
          {[33.333, 66.666].map((p) => (
            <div key={`v${p}`} className="absolute inset-y-0 w-px bg-gold-400/40" style={{ left: `${p}%` }} />
          ))}
          {[33.333, 66.666].map((p) => (
            <div key={`h${p}`} className="absolute inset-x-0 h-px bg-gold-400/40" style={{ top: `${p}%` }} />
          ))}
          <div className="absolute top-1/2 left-1/2 h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold-300/60" />
        </div>
      )}

      {/* nomes das camadas */}
      {nomes && (
        <div className="pointer-events-none absolute inset-0">
          {calcularCamadas(desmontar, zoom, PALCO_PROPORCAO).map((c, idx) => {
            const visivel = (desmontado || destaque === c.id) && !ocultas.includes(c.id);
            const ativo = destaque === c.id;
            return (
              <div
                key={c.id}
                className="absolute right-0 flex -translate-y-1/2 items-center gap-1 transition-all duration-500 sm:gap-1.5"
                style={{
                  top: `${c.centro}%`,
                  opacity: visivel
                    ? apagadaPor(destaque, c.id)
                      ? 0.3
                      : ocultas.includes(c.id)
                        ? 0.32
                        : 1
                    : 0,
                  transform: `translateY(-50%) translateX(${visivel ? 0 : 12}px)`,
                  transitionDelay: `${idx * 40}ms`,
                }}
              >
                <span
                  className="h-px transition-all duration-300"
                  style={{
                    width: ativo ? 30 : 16,
                    background: `linear-gradient(to right, transparent, ${c.cor})`,
                  }}
                />
                <span
                  className="h-1.5 w-1.5 shrink-0 rounded-full"
                  style={{ background: c.cor, boxShadow: `0 0 8px ${c.cor}` }}
                />
                <span
                  className="max-w-[122px] truncate rounded-full border bg-brasa-950/90 px-2 py-1 text-[9px] font-medium tracking-wide text-areia backdrop-blur-sm sm:max-w-[150px] sm:text-[10px]"
                  style={{
                    borderColor: `${c.cor}55`,
                    color: ativo ? "#f8ecdc" : undefined,
                  }}
                >
                  {c.nome}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
});

function apagadaPor(destaque: IngredienteId | null, id: IngredienteId) {
  return destaque !== null && destaque !== id;
}