import paoBaseSrc from "@/assets/ingredientes/pao-base.webp";
import carneSrc from "@/assets/ingredientes/carne.webp";
import queijoSrc from "@/assets/ingredientes/queijo.webp";
import baconSrc from "@/assets/ingredientes/bacon.webp";
import cebolaSrc from "@/assets/ingredientes/cebola.webp";
import tomateSrc from "@/assets/ingredientes/tomate.webp";
import alfaceSrc from "@/assets/ingredientes/alface.webp";
import paoTopoSrc from "@/assets/ingredientes/pao-topo.webp";

/** Proporção do palco (largura / altura) — usada na tela e na exportação. */
export const PALCO_PROPORCAO = 5 / 6;

export type IngredienteId =
  | "pao-base"
  | "carne"
  | "queijo"
  | "bacon"
  | "cebola"
  | "tomate"
  | "alface"
  | "pao-topo";

export type Ingrediente = {
  id: IngredienteId;
  nome: string;
  nota: string;
  src: string;
  /** largura / altura da imagem recortada */
  aspecto: number;
  /** largura relativa ao palco (antes da normalização) */
  largura: number;
  cor: string;
};

/**
 * Ordem real da montagem, de baixo para cima. Cada imagem é uma fotografia
 * recortada com canal alfa — empilhadas, elas formam o lanche.
 */
export const INGREDIENTES: Ingrediente[] = [
  {
    id: "pao-base",
    nome: "Pão brioche",
    nota: "base selada na chapa",
    src: paoBaseSrc,
    aspecto: 2.927,
    largura: 78,
    cor: "#e6b066",
  },
  {
    id: "carne",
    nome: "Blend 180 g",
    nota: "fraldinha e acém, crosta de Maillard",
    src: carneSrc,
    aspecto: 3.175,
    largura: 74,
    cor: "#b4643c",
  },
  {
    id: "queijo",
    nome: "Cheddar inglês",
    nota: "derretido nos últimos 8 segundos",
    src: queijoSrc,
    aspecto: 4.025,
    largura: 78,
    cor: "#f2b705",
  },
  {
    id: "bacon",
    nome: "Bacon crocante",
    nota: "defumado em lenha de macieira",
    src: baconSrc,
    aspecto: 3.974,
    largura: 76,
    cor: "#e0724a",
  },
  {
    id: "cebola",
    nome: "Cebola roxa",
    nota: "em conserva de vinagre de maçã",
    src: cebolaSrc,
    aspecto: 3.974,
    largura: 70,
    cor: "#c98fd6",
  },
  {
    id: "tomate",
    nome: "Tomate italiano",
    nota: "corte de 8 mm, do sítio parceiro",
    src: tomateSrc,
    aspecto: 2.403,
    largura: 74,
    cor: "#e23b2e",
  },
  {
    id: "alface",
    nome: "Alface crespa",
    nota: "colhida na véspera, sem gelo",
    src: alfaceSrc,
    aspecto: 4.025,
    largura: 82,
    cor: "#8cc63f",
  },
  {
    id: "pao-topo",
    nome: "Pão brioche",
    nota: "tampa com gergelim, assada às 5h",
    src: paoTopoSrc,
    aspecto: 2.033,
    largura: 74,
    cor: "#f0c07a",
  },
];

/** Sobreposição horizontal das camadas quando o lanche está montado (0–1). */
const SOBREPOSICAO = 0.5;
/** Espaço entre camadas quando totalmente desmontado, em fração da altura. */
const GAP_EXPLODIDO = 0.2;
const MARGEM_V = 4;
const MARGEM_H = 6;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeInOut = (t: number) =>
  t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;

export type Camada = Ingrediente & {
  /** % da largura do palco */
  w: number;
  /** % da altura do palco */
  h: number;
  /** % a partir da base do palco */
  fundo: number;
  /** % a partir do topo do palco — centro vertical da camada */
  centro: number;
  /** giro em graus na vista explodida */
  giro: number;
  /** desvio horizontal em % do palco */
  desvio: number;
  /** profundidade em px para o tilt 3D */
  z: number;
  /** escala aplicada à largura base do ingrediente */
  escala: number;
  indice: number;
};

/**
 * Duas montagens resolvidas separadamente e interpoladas:
 *
 *  · montado  — camadas se sobrepondo 50%, como num lanche de verdade;
 *  · desmontado — cada camada ocupa a própria faixa, com espaço livre entre
 *    elas, giro e desvio alternados (leitura de vista explodida).
 *
 * Cada layout é normalizado para caber no palco, então nada é cortado em
 * nenhum ponto do controle.
 */
export function calcularCamadas(
  desmontar: number,
  zoom = 100,
  /** largura / altura do palco — mantém as proporções reais fora do quadrado */
  proporcao = 1,
): Camada[] {
  const e = easeInOut(clamp(desmontar, 0, 100) / 100);
  const z = clamp(zoom, 70, 135) / 100;

  const base = INGREDIENTES.map((ing) => ({
    ...ing,
    hb: ing.largura / ing.aspecto, // altura para largura = 1
  }));

  // medidas em unidades de largura do palco; a altura do palco vale 100/proporcao
  const alturaPalco = 100 / proporcao;

  // ---- layout montado ----
  let acumulado = 0;
  const montado = base.map((b) => {
    const pos = acumulado;
    acumulado += b.hb * SOBREPOSICAO;
    return { pos, hb: b.hb };
  });
  const alturaMontado = acumulado + base[base.length - 1].hb;

  // ---- layout desmontado ----
  let acumuladoExp = 0;
  const explodido = base.map((b) => {
    const pos = acumuladoExp;
    acumuladoExp += b.hb * (1 + GAP_EXPLODIDO);
    return { pos, hb: b.hb };
  });
  const alturaExplodido = acumuladoExp - base[base.length - 1].hb * GAP_EXPLODIDO;

  const larguraMax = Math.max(...base.map((b) => b.largura));
  const alturaDisponivel = alturaPalco * (1 - (MARGEM_V * 2) / 100);
  const escalaMontado = Math.min(
    alturaDisponivel / alturaMontado,
    (100 - MARGEM_H * 2) / larguraMax,
  ) * z;
  const escalaExplodido = Math.min(
    alturaDisponivel / alturaExplodido,
    (100 - MARGEM_H * 2) / larguraMax,
  ) * z;

  const baseMontado = (alturaPalco - alturaMontado * escalaMontado) / 2;
  const baseExplodido = (alturaPalco - alturaExplodido * escalaExplodido) / 2;

  return base.map((b, i) => {
    const escala = lerp(escalaMontado, escalaExplodido, e);
    const fundoMontado = baseMontado + montado[i].pos * escalaMontado;
    const fundoExplodido = baseExplodido + explodido[i].pos * escalaExplodido;
    const fundo = lerp(fundoMontado, fundoExplodido, e);
    const h = b.hb * escala * proporcao; // % da altura do palco
    const w = b.largura * escala; // % da largura do palco
    const fundoPct = (fundo / alturaPalco) * 100; // % a partir da base
    const dir = i % 2 === 0 ? 1 : -1;
    const peso = 0.25 + 0.75 * (Math.abs(i - 3.5) / 3.5);
    return {
      ...INGREDIENTES[i],
      w,
      h,
      fundo: fundoPct,
      centro: 100 - fundoPct - h / 2,
      giro: e * 3.4 * dir * peso,
      desvio: e * 8.5 * dir * peso,
      z: (i - 3.5) * 12,
      escala,
      indice: i,
    };
  });
}

export const PARTICULAS = Array.from({ length: 16 }, (_, i) => ({
  x: 24 + ((i * 41) % 54),
  tamanho: 10 + ((i * 17) % 22),
  atraso: (i * 0.53) % 6,
  duracao: 5.2 + ((i * 7) % 32) / 10,
}));