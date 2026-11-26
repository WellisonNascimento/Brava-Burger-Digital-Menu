export type Paleta = {
  id: string;
  nome: string;
  /** Filtro CSS aplicado às camadas — muda a comida, não só o fundo. */
  filtro: string;
  glow: string;
  luz: string;
};

export const PALETAS: Paleta[] = [
  {
    id: "brasa",
    nome: "Brasa",
    filtro: "saturate(1.06) contrast(1.04) brightness(1.02)",
    glow: "#f2751a",
    luz: "#ffd85e",
  },
  {
    id: "defumado",
    nome: "Defumado",
    filtro: "saturate(0.76) contrast(1.18) brightness(0.92) sepia(0.18)",
    glow: "#d1560d",
    luz: "#ffb27a",
  },
  {
    id: "horta",
    nome: "Horta",
    filtro: "saturate(1.24) hue-rotate(-14deg) brightness(1.07)",
    glow: "#8cc63f",
    luz: "#d9ff9e",
  },
  {
    id: "neon",
    nome: "Neon",
    filtro: "saturate(1.7) contrast(1.22) hue-rotate(-20deg) brightness(1.05)",
    glow: "#ff2e63",
    luz: "#4ae0f0",
  },
];

export const rad = (g: number) => (g * Math.PI) / 180;

/** Filtro final de uma camada: paleta + contraste + eventual raio-X. */
export function filtroCamada(
  paleta: Paleta,
  contraste: number,
  raioX: boolean,
  brilhoExtra = 1,
) {
  const base = raioX
    ? "grayscale(1) invert(1) contrast(1.55) brightness(1.06)"
    : paleta.filtro;
  return `${base} contrast(${contraste / 100}) brightness(${brilhoExtra.toFixed(3)})`;
}

/** Posição do brilho na tela a partir do ângulo da luz (graus). */
export const posLuz = (angulo: number) => ({
  x: 50 + Math.cos(rad(angulo - 90)) * 34,
  y: 50 + Math.sin(rad(angulo - 90)) * 34,
});