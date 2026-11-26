import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal, TituloSecao } from "@/components/Reveal";
import { IconArrowRight, IconStar } from "@/components/Icons";

/** Depoimentos fictícios — nenhum dado real de cliente é utilizado (LGPD). */
const DEPOIMENTOS = [
  {
    nome: "Marina Q.",
    bairro: "Batel",
    nota: 5,
    pedido: "Fogo Alto + onion rings",
    texto:
      "Pedi achando que 'picante' era força de expressão. Não era. O pepper jack derretido com a geleia de biquinho é a melhor coisa que comi no ano — e a limonada de gengibre salvou minha vida.",
  },
  {
    nome: "Rafael T.",
    bairro: "Água Verde",
    nota: 5,
    pedido: "Combo Família Brava",
    texto:
      "Chegou em 26 minutos com as fritas ainda crocantes, o que sinceramente eu não esperava de entrega. A panela de ferro das fritas com cheddar veio embalada separada. Detalhe que faz diferença.",
  },
  {
    nome: "Juliana P.",
    bairro: "Rebouças",
    nota: 5,
    pedido: "Horta Brava",
    texto:
      "Sou vegetariana há nove anos e cansei de hambúrguer de soja sem graça. O de grão-de-bico com beterraba tem textura de verdade e a maionese de castanha é absurda.",
  },
  {
    nome: "Diego M.",
    bairro: "Centro",
    nota: 4,
    pedido: "Costela Defumada 12h",
    texto:
      "A costela desmancha e o barbecue de café é uma ideia que eu nunca tinha visto. Tirei uma estrela só porque acabou às 22h de um sábado e eu fiquei na mão.",
  },
  {
    nome: "Camila R.",
    bairro: " Juvevê",
    nota: 5,
    pedido: "Duplo Bravio",
    texto:
      "O ponto da carne é impecável: crosta escura por fora e ainda rosado no meio. Pedi sem cebola pelo campo de observações e veio certinho, sem erro.",
  },
  {
    nome: "Otávio L.",
    bairro: "Portão",
    nota: 5,
    pedido: "Combo Solo Noturno",
    texto:
      "Virou meu programa de sexta. Chopp gelado, polenta com parmesão e o brownie na chapa com sorvete. Saio de lá feliz e falido, na medida certa.",
  },
];

const NOTAS = [
  { rotulo: "Sabor", valor: 98 },
  { rotulo: "Tempo de entrega", valor: 92 },
  { rotulo: "Embalagem", valor: 95 },
  { rotulo: "Custo-benefício", valor: 89 },
];

export function Reviews() {
  const [indice, setIndice] = useState(0);
  const visiveis = 3;
  const total = DEPOIMENTOS.length;

  const avancar = (d: number) =>
    setIndice((i) => (i + d + total) % total);

  const janela = Array.from({ length: visiveis }, (_, k) => DEPOIMENTOS[(indice + k) % total]);

  return (
    <section id="avaliacoes" className="relative z-10 scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <TituloSecao
            sobretitulo="Quem já comeu"
            titulo={
              <>
                1.284 avaliações, <span className="ember-text">média 4,9</span>
              </>
            }
            descricao="Depoimentos fictícios criados para esta demonstração. Nenhum dado real de cliente é coletado ou publicado."
          />
          <Reveal delay={0.1}>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => avancar(-1)}
                aria-label="Avaliações anteriores"
                className="grid h-11 w-11 place-items-center rounded-full border border-brasa-600 text-areia transition-colors hover:border-ember-500/60 hover:text-creme"
              >
                <IconArrowRight width={17} height={17} className="rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => avancar(1)}
                aria-label="Próximas avaliações"
                className="grid h-11 w-11 place-items-center rounded-full border border-ember-500/50 bg-ember-500/10 text-ember-300 transition-colors hover:bg-ember-500/20"
              >
                <IconArrowRight width={17} height={17} />
              </button>
            </div>
          </Reveal>
        </div>

        <div className="mt-10 grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {janela.map((d, i) => (
                <motion.figure
                  key={`${indice}-${d.nome}`}
                  layout
                  initial={{ opacity: 0, y: 24, rotate: i % 2 ? 0.8 : -0.8 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  exit={{ opacity: 0, y: -18 }}
                  transition={{ duration: 0.45, delay: i * 0.06 }}
                  className="flex flex-col rounded-3xl border border-brasa-700 bg-gradient-to-b from-brasa-850 to-brasa-900 p-6 transition-colors hover:border-gold-400/40"
                >
                  <div className="flex items-center gap-0.5 text-gold-400">
                    {Array.from({ length: 5 }).map((_, k) => (
                      <IconStar
                        key={k}
                        width={14}
                        height={14}
                        className={k < d.nota ? "" : "text-brasa-600"}
                      />
                    ))}
                  </div>
                  <blockquote className="mt-3 flex-1 text-[13.5px] leading-relaxed text-areia">
                    “{d.texto}”
                  </blockquote>
                  <figcaption className="mt-5 flex items-center gap-3 border-t border-brasa-700 pt-4">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-gold-300 to-ember-600 font-display text-[15px] font-bold text-brasa-950">
                      {d.nome.trim().charAt(0)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-[13px] font-semibold text-creme">
                        {d.nome.trim()}
                      </p>
                      <p className="truncate text-[11px] text-cinza-quente">
                        {d.bairro.trim()} · {d.pedido}
                      </p>
                    </div>
                  </figcaption>
                </motion.figure>
              ))}
            </AnimatePresence>
          </div>

          <Reveal delay={0.14}>
            <div className="h-full rounded-3xl border border-brasa-700 bg-brasa-900/70 p-6">
              <h3 className="text-[11px] font-bold tracking-[0.2em] text-cinza-quente uppercase">
                Notas por critério
              </h3>
              <ul className="mt-5 space-y-4">
                {NOTAS.map((n, i) => (
                  <li key={n.rotulo}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[12.5px] text-areia">{n.rotulo}</span>
                      <span className="font-display text-[14px] font-bold text-gold-300 tabular-nums">
                        {n.valor}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-brasa-700">
                      <motion.div
                        initial={{ width: 0 }}
                        whileInView={{ width: `${n.valor}%` }}
                        viewport={{ once: true }}
                        transition={{ duration: 1, delay: 0.15 + i * 0.1, ease: "easeOut" }}
                        className="h-full rounded-full"
                        style={{
                          background:
                            "linear-gradient(90deg, #d1560d, #f2b705 70%, #ffd85e)",
                        }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <div className="mt-6 rounded-2xl border border-ember-500/25 bg-ember-500/8 p-4">
                <p className="font-display text-3xl font-bold text-creme">96%</p>
                <p className="mt-1 text-[12px] leading-relaxed text-areia">
                  dos clientes voltam a pedir em até 30 dias.
                </p>
              </div>
            </div>
          </Reveal>
        </div>

        <div className="mt-6 flex justify-center gap-1.5">
          {DEPOIMENTOS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setIndice(i)}
              aria-label={`Ir para o grupo de avaliações ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === indice ? "w-8 bg-ember-500" : "w-3 bg-brasa-600 hover:bg-brasa-500"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
}