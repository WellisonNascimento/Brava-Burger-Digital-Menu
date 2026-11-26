import { useCarrinho } from "@/store/cart";

const PREFIXO = "brava-burger:";

/** Chaves que este site guarda no navegador (nenhuma contém nome/telefone). */
export function chavesLocais(): string[] {
  try {
    return Object.keys(localStorage).filter((k) => k.startsWith(PREFIXO));
  } catch {
    return [];
  }
}

/**
 * Direito de eliminação (LGPD, art. 18, VI): remove tudo o que o site
 * guardou neste navegador — carrinho, observações e contador anti-spam.
 * Nada precisa ser apagado em servidor porque nada é guardado lá.
 */
export function apagarDadosLocais(): number {
  useCarrinho.setState({
    itens: [],
    entrega: "retirada",
    pagamento: "pix",
    ultimoRemovido: null,
  });
  const chaves = chavesLocais();
  for (const k of chaves) {
    try {
      localStorage.removeItem(k);
    } catch {
      /* armazenamento indisponível: nada a remover */
    }
  }
  void useCarrinho.persist.clearStorage();
  return chaves.length;
}