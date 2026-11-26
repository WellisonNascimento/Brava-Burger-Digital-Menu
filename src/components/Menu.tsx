import { useMemo, useState } from "react";
import { AnimatePresence, LayoutGroup, motion } from "framer-motion";
import { CATEGORIAS, MENU, type Category, type CategoryId, type MenuItem } from "@/data/menu";
import { ProductCard } from "@/components/ProductCard";
import { Reveal, TituloSecao } from "@/components/Reveal";
import { IconSearch, IconX } from "@/components/Icons";
import { brl } from "@/lib/format";
import { cn } from "@/utils/cn";
import { sanitizarTexto } from "@/lib/sanitize";

type Filtro = CategoryId | "todos";
type Ordem = "relevancia" | "menor" | "maior" | "az";

const ORDENS: { v: Ordem; r: string }[] = [
  { v: "relevancia", r: "Destaques" },
  { v: "menor", r: "Menor preço" },
  { v: "maior", r: "Maior preço" },
  { v: "az", r: "A–Z" },
];

type Props = {
  quantidades: Record<string, number>;
  onAdicionar: (item: MenuItem) => void;
  onDetalhes: (item: MenuItem) => void;
};

export function Menu({ quantidades, onAdicionar, onDetalhes }: Props) {
  const [filtro, setFiltro] = useState<Filtro>("todos");
  const [busca, setBusca] = useState("");
  const [ordem, setOrdem] = useState<Ordem>("relevancia");
  const [soVeg, setSoVeg] = useState(false);

  const contagem = useMemo(() => {
    const m: Record<string, number> = { todos: MENU.length };
    for (const c of CATEGORIAS) m[c.id] = MENU.filter((i) => i.categoria === c.id).length;
    return m;
  }, []);

  const lista = useMemo(() => {
    // Busca também passa pela sanitização (tamanho, tags, controle).
    const termo = sanitizarTexto(busca, 40).toLowerCase();
    let l = MENU.filter((i) => (filtro === "todos" ? true : i.categoria === filtro));
    if (soVeg) l = l.filter((i) => i.veg);
    if (termo) {
      l = l.filter(
        (i) =>
          i.nome.toLowerCase().includes(termo) ||
          i.descricao.toLowerCase().includes(termo) ||
          i.tags.some((t) => t.toLowerCase().includes(termo)),
      );
    }
    const ordenada = [...l];
    if (ordem === "menor") ordenada.sort((a, b) => a.preco - b.preco);
    if (ordem === "maior") ordenada.sort((a, b) => b.preco - a.preco);
    if (ordem === "az") ordenada.sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
    if (ordem === "relevancia")
      ordenada.sort((a, b) => Number(!!b.destaque) - Number(!!a.destaque));
    return ordenada;
  }, [filtro, busca, ordem, soVeg]);

  const categoriaAtiva: Category | undefined = CATEGORIAS.find((c) => c.id === filtro);

  return (
    <section id="cardapio" className="relative z-10 scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <TituloSecao
            sobretitulo="Cardápio digital"
            titulo={
              <>
                Cinco categorias,{" "}
                <span className="ember-text">nenhum atalho</span>
              </>
            }
            descricao="Tudo é feito na hora, na ordem em que os pedidos chegam. Escolha uma categoria, ajuste as observações de cada item e finalize pelo WhatsApp."
          />

          <Reveal delay={0.1}>
            <div className="flex w-full flex-col gap-3 lg:w-[340px]">
              <div className="relative">
                <IconSearch
                  width={16}
                  height={16}
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-cinza-quente"
                />
                <input
                  type="search"
                  value={busca}
                  maxLength={40}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar no cardápio…"
                  aria-label="Buscar no cardápio"
                  className="w-full rounded-full border border-brasa-600 bg-brasa-900/70 py-3 pr-10 pl-11 text-[13.5px] text-creme placeholder:text-cinza-quente focus:border-ember-500/70 focus:outline-none"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 text-cinza-quente hover:text-creme"
                  >
                    <IconX width={15} height={15} />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="ordem">
                  Ordenar por
                </label>
                <select
                  id="ordem"
                  value={ordem}
                  onChange={(e) => setOrdem(e.target.value as Ordem)}
                  className="flex-1 rounded-full border border-brasa-600 bg-brasa-900/70 px-4 py-2.5 text-[12.5px] text-areia focus:border-ember-500/70 focus:outline-none"
                >
                  {ORDENS.map((o) => (
                    <option key={o.v} value={o.v} className="bg-brasa-900">
                      {o.r}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSoVeg((v) => !v)}
                  aria-pressed={soVeg}
                  className={cn(
                    "rounded-full border px-4 py-2.5 text-[12.5px] font-semibold transition-colors",
                    soVeg
                      ? "border-verde-500/60 bg-verde-500/12 text-verde-500"
                      : "border-brasa-600 text-cinza-quente hover:text-areia",
                  )}
                >
                  Só veg
                </button>
              </div>
            </div>
          </Reveal>
        </div>

        {/* --------------------------- Filtro categorias --------------------- */}
        <Reveal delay={0.12}>
          <LayoutGroup id="categorias">
            <div className="mt-10 -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-3 sm:mx-0 sm:flex-wrap sm:px-0">
              {([{ id: "todos", nome: "Tudo", cor: "#f2751a" }, ...CATEGORIAS] as {
                id: Filtro;
                nome: string;
                cor: string;
              }[]).map((c) => {
                const ativo = filtro === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setFiltro(c.id)}
                    aria-pressed={ativo}
                    className={cn(
                      "relative shrink-0 rounded-full border px-5 py-2.5 text-[13px] font-semibold whitespace-nowrap transition-colors duration-200",
                      ativo
                        ? "border-transparent text-brasa-950"
                        : "border-brasa-600 bg-brasa-900/60 text-areia hover:border-ember-500/50 hover:text-creme",
                    )}
                  >
                    {ativo && (
                      <motion.span
                        layoutId="cat-ativa"
                        className="absolute inset-0 rounded-full"
                        style={{
                          background: `linear-gradient(135deg, ${c.cor}, #f2751a)`,
                        }}
                        transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative flex items-center gap-2">
                      {c.nome}
                      <span
                        className={cn(
                          "rounded-full px-1.5 py-0.5 text-[10px] tabular-nums",
                          ativo ? "bg-brasa-950/22" : "bg-brasa-800 text-cinza-quente",
                        )}
                      >
                        {contagem[c.id] ?? 0}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </LayoutGroup>
        </Reveal>

        <AnimatePresence mode="wait">
          <motion.p
            key={`${filtro}-${soVeg}`}
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.25 }}
            className="mt-4 text-[12.5px] text-cinza-quente"
          >
            {categoriaAtiva
              ? `${categoriaAtiva.tagline} · ${lista.length} ${
                  lista.length === 1 ? "item" : "itens"
                } a partir de ${brl(
                  Math.min(...(lista.length ? lista.map((i) => i.preco) : [0]))
                )}`
              : `${lista.length} ${lista.length === 1 ? "item" : "itens"} no cardápio completo`}
          </motion.p>
        </AnimatePresence>

        {/* ------------------------------- Grade ---------------------------- */}
        <motion.div
          layout
          className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {lista.map((item, i) => (
              <ProductCard
                key={item.id}
                item={item}
                indice={i}
                quantidadeNoCarrinho={quantidades[item.id] ?? 0}
                onAdicionar={onAdicionar}
                onDetalhes={onDetalhes}
              />
            ))}
          </AnimatePresence>
        </motion.div>

        {lista.length === 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="mt-8 rounded-3xl border border-dashed border-brasa-600 py-16 text-center"
          >
            <p className="font-display text-xl font-bold text-creme">
              Nada encontrado por aqui
            </p>
            <p className="mt-2 text-[13px] text-areia">
              Tente outro termo ou volte para o cardápio completo.
            </p>
            <button
              type="button"
              onClick={() => {
                setBusca("");
                setFiltro("todos");
                setSoVeg(false);
              }}
              className="mt-5 rounded-full border border-ember-500/50 px-5 py-2.5 text-[13px] font-semibold text-ember-300 transition-colors hover:bg-ember-500/12"
            >
              Limpar filtros
            </button>
          </motion.div>
        )}
      </div>
    </section>
  );
}