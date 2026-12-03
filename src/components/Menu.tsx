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
    <section
      id="cardapio"
      className="kraft relative z-10 scroll-mt-16 rounded-t-[36px] px-4 pt-20 pb-24 sm:px-8 sm:pt-28 lg:px-14"
    >
      <div className="mx-auto max-w-[1400px]">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <TituloSecao
            tom="claro"
            titulo="O cardápio"
            descricao="Tudo é feito na hora, na ordem em que os pedidos chegam. Escolha, ajuste as observações de cada item e finalize pelo WhatsApp."
          />

          <Reveal delay={0.1} className="w-full lg:w-[360px]">
            <div className="flex flex-col gap-2.5">
              <div className="relative">
                <IconSearch
                  width={16}
                  height={16}
                  className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-tinta-suave"
                />
                <input
                  type="search"
                  value={busca}
                  maxLength={40}
                  onChange={(e) => setBusca(e.target.value)}
                  placeholder="Buscar: bacon, veg, cheddar…"
                  aria-label="Buscar no cardápio"
                  className="w-full rounded-full border border-tinta/15 bg-kraft-100/70 py-3 pr-10 pl-11 text-[14px] text-tinta placeholder:text-tinta-suave/80 focus:border-tinta/50 focus:outline-none"
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    aria-label="Limpar busca"
                    className="absolute top-1/2 right-3.5 -translate-y-1/2 text-tinta-suave hover:text-tinta"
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
                  className="flex-1 rounded-full border border-tinta/15 bg-kraft-100/70 px-4 py-2.5 text-[13px] text-tinta focus:border-tinta/50 focus:outline-none"
                >
                  {ORDENS.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.r}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => setSoVeg((v) => !v)}
                  aria-pressed={soVeg}
                  className={cn(
                    "rounded-full border px-4 py-2.5 text-[13px] font-semibold transition-colors",
                    soVeg
                      ? "border-[#3d6b14] bg-[#3d6b14] text-kraft-100"
                      : "border-tinta/15 text-tinta hover:border-tinta/40",
                  )}
                >
                  Só vegetarianos
                </button>
              </div>
            </div>
          </Reveal>
        </div>

        {/* --------------------------- Filtro categorias --------------------- */}
        <LayoutGroup id="categorias">
          <div
            role="toolbar"
            aria-label="Categorias"
            className="mt-12 -mx-4 flex gap-6 overflow-x-auto [scrollbar-width:none] border-b border-tinta/15 px-4 sm:mx-0 sm:gap-9 sm:px-0"
          >
            {([{ id: "todos", nome: "Tudo" }, ...CATEGORIAS] as { id: Filtro; nome: string }[]).map((c) => {
              const ativo = filtro === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setFiltro(c.id)}
                  aria-pressed={ativo}
                  className={cn(
                    "font-display relative shrink-0 pb-3 text-[26px] leading-none whitespace-nowrap uppercase transition-colors duration-200 sm:text-[30px]",
                    ativo ? "text-tinta" : "text-tinta/40 hover:text-tinta/75",
                  )}
                >
                  {c.nome}
                  <sup className="ml-1 font-sans text-[11px] font-semibold tabular-nums">
                    {contagem[c.id] ?? 0}
                  </sup>
                  {ativo && (
                    <motion.span
                      layoutId="cat-ativa"
                      className="absolute inset-x-0 -bottom-px h-[3px] rounded-full bg-ember-600"
                      transition={{ type: "spring", stiffness: 380, damping: 34 }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </LayoutGroup>

        <AnimatePresence mode="wait">
          <motion.p
            key={`${filtro}-${soVeg}`}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="mt-4 text-[13.5px] text-tinta-suave"
            aria-live="polite"
          >
            {categoriaAtiva
              ? `${categoriaAtiva.tagline}. ${lista.length} ${
                  lista.length === 1 ? "opção" : "opções"
                }, a partir de ${brl(Math.min(...(lista.length ? lista.map((i) => i.preco) : [0])))}.`
              : `${lista.length} ${lista.length === 1 ? "opção" : "opções"} no cardápio completo.`}
          </motion.p>
        </AnimatePresence>

        {/* ------------------------------- Grade ---------------------------- */}
        <motion.div
          layout
          className="mt-10 grid grid-cols-1 gap-x-8 gap-y-14 sm:grid-cols-2 xl:grid-cols-3"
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
          <div className="mt-6 rounded-[22px] border border-dashed border-tinta/25 py-16 text-center">
            <p className="font-display text-[34px] leading-none text-tinta uppercase">
              Nada com esse nome
            </p>
            <p className="mt-3 text-[14px] text-tinta-suave">
              Tente outro termo ou volte para o cardápio completo.
            </p>
            <button
              type="button"
              onClick={() => {
                setBusca("");
                setFiltro("todos");
                setSoVeg(false);
              }}
              className="mt-6 rounded-full bg-tinta px-6 py-3 text-[13.5px] font-semibold text-kraft-100"
            >
              Limpar filtros
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
