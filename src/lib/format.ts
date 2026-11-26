/** Formata valores em Real brasileiro. */
export const brl = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: 2,
  }).format(Number.isFinite(v) ? v : 0);

/** Formata apenas o número, sem o símbolo. */
export const brlNum = (v: number) =>
  new Intl.NumberFormat("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(v) ? v : 0);

/** Arredonda para 2 casas evitando erros de ponto flutuante. */
export const round2 = (v: number) => Math.round((v + Number.EPSILON) * 100) / 100;

export const plural = (n: number, um: string, muitos: string) =>
  n === 1 ? um : muitos;

export const horaAtual = () =>
  new Intl.DateTimeFormat("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());