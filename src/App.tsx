import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Ambient } from "@/components/Ambient";
import { Nav } from "@/components/Nav";
import { Hero } from "@/components/Hero";
import { Marquee, Story } from "@/components/Story";
import { Menu } from "@/components/Menu";
import { Reviews } from "@/components/Reviews";
import { Visit } from "@/components/Visit";
import { Footer } from "@/components/Footer";
import { CartDrawer } from "@/components/CartDrawer";
import { ItemModal } from "@/components/ItemModal";
import { Toasts } from "@/components/Toasts";
import { useCarrinho, useResumo } from "@/store/cart";
import { useUI } from "@/store/ui";
import { tocar } from "@/lib/som";
import type { MenuItem } from "@/data/menu";
import { brl } from "@/lib/format";
import { IconBag } from "@/components/Icons";

export function App() {
  const [itemAberto, setItemAberto] = useState<MenuItem | null>(null);
  const itens = useCarrinho((s) => s.itens);
  const adicionar = useCarrinho((s) => s.adicionar);
  const notificar = useUI((s) => s.notificar);
  const abrirCarrinho = useUI((s) => s.abrirCarrinho);
  const carrinhoAberto = useUI((s) => s.carrinhoAberto);
  const somLigado = useUI((s) => s.somLigado);
  const { quantidade, total } = useResumo();

  const quantidades = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const i of itens) mapa[i.itemId] = (mapa[i.itemId] ?? 0) + i.qtd;
    return mapa;
  }, [itens]);

  const handleAdicionar = (item: MenuItem, qtd = 1, obs = "") => {
    adicionar(item, qtd, obs);
    tocar("adicionar", somLigado);
    notificar({
      titulo: `${qtd}× ${item.nome}`,
      descricao: obs ? `Obs.: ${obs}` : "Adicionado ao carrinho.",
      tom: "sucesso",
      acao: { rotulo: "Ver carrinho", onClick: abrirCarrinho },
    });
  };

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <Ambient />
      <Nav />

      <main className="relative z-10">
        <Hero />
        <Marquee />
        <Menu
          quantidades={quantidades}
          onAdicionar={(item) => handleAdicionar(item)}
          onDetalhes={(item) => setItemAberto(item)}
        />
        <Story />
        <Reviews />
        <Visit />
      </main>

      <Footer />

      <ItemModal
        item={itemAberto}
        onFechar={() => setItemAberto(null)}
        onConfirmar={(item, qtd, obs) => {
          handleAdicionar(item, qtd, obs);
          setItemAberto(null);
        }}
      />
      <CartDrawer />
      <Toasts />

      {/* Barra flutuante de carrinho (mobile) */}
      <AnimatePresence>
        {quantidade > 0 && !carrinhoAberto && !itemAberto && (
          <motion.button
            type="button"
            initial={{ y: 90, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 90, opacity: 0 }}
            transition={{ type: "spring", stiffness: 340, damping: 30 }}
            onClick={() => {
              abrirCarrinho();
              tocar("abrir", somLigado);
            }}
            className="fixed inset-x-4 bottom-4 z-[60] flex items-center gap-3 rounded-2xl bg-gradient-to-r from-gold-400 via-ember-500 to-ember-600 px-5 py-3.5 text-brasa-950 shadow-[0_20px_46px_-16px_rgba(242,117,26,0.95)] lg:hidden"
          >
            <span className="grid h-9 w-9 place-items-center rounded-xl bg-brasa-950/18">
              <IconBag width={18} height={18} />
            </span>
            <span className="flex-1 text-left leading-tight">
              <span className="block text-[11px] font-semibold tracking-wide uppercase">
                {quantidade} {quantidade === 1 ? "item" : "itens"} no carrinho
              </span>
              <span className="font-display block text-[17px] font-bold">
                {brl(total)}
              </span>
            </span>
            <span className="text-[13px] font-bold">Ver carrinho →</span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}

export default App;