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
  const [[indice, direcao], setEstado] = useState<[number, number]>([0, 1]);
  const total = DEPOIMENTOS.length;
  const d = DEPOIMENTOS[indice];

  const avancar = (passo: number) =>
    setEstado(([i]) => [(i + passo + total) % total, passo]);

  return (
    <section id="avaliacoes" className="relative z-10 scroll-mt-16 border-t border-creme/8 px-4 py-24 sm:px-8 sm:py-32 lg:px-14">
      <div className="mx-auto max-w-[1400px]">
        <TituloSecao
          titulo="4,9 de média em 1.284 avaliações"
          descricao="Depoimentos fictícios criados para esta demonstração. Nenhum dado real de cliente é coletado ou publicado."
        />

        <div className="mt-16 grid gap-14 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] lg:gap-20">
          <div>
            <div className="relative min-h-[300px] sm:min-h-[260px]">
              <AnimatePresence mode="wait" custom={direcao}>
                <motion.figure
                  key={indice}
                  custom={direcao}
                  initial={{ opacity: 0, x: direcao * 40 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: direcao * -40 }}
                  transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
                >
                  <div className="flex gap-1 text-ember-500" aria-label={`Nota ${d.nota} de 5`}>
                    {Array.from({ length: 5 }).map((_, k) => (
                      <IconStar key={k} width={18} height={18} className={k < d.nota ? "" : "text-brasa-600"} />
                    ))}
                  </div>
                  <blockquote className="mt-6 max-w-[34ch] text-[clamp(1.35rem,2.4vw,1.9rem)] leading-[1.35] font-medium text-creme">
                    “{d.texto}”
                  </blockquote>
                  <figcaption className="mt-7 text-[14.5px] text-areia">
                    <span className="font-semibold text-creme">{d.nome.trim()}</span>, do bairro {d.bairro.trim()}, pediu o {d.pedido}
                  </figcaption>
                </motion.figure>
              </AnimatePresence>
            </div>

            <div className="mt-10 flex items-center gap-5">
              <button
                type="button"
                onClick={() => avancar(-1)}
                aria-label="Avaliação anterior"
                className="grid h-12 w-12 place-items-center rounded-full border border-creme/15 text-creme transition-colors hover:border-ember-500 hover:text-ember-500"
              >
                <IconArrowRight width={18} height={18} className="rotate-180" />
              </button>
              <button
                type="button"
                onClick={() => avancar(1)}
                aria-label="Próxima avaliação"
                className="grid h-12 w-12 place-items-center rounded-full bg-ember-500 text-tinta transition-colors hover:bg-ember-400"
              >
                <IconArrowRight width={18} height={18} />
              </button>
              <div className="flex flex-1 gap-1.5" role="tablist" aria-label="Escolher avaliação">
                {DEPOIMENTOS.map((dep, i) => (
                  <button
                    key={dep.nome}
                    type="button"
                    role="tab"
                    aria-selected={i === indice}
                    onClick={() => setEstado([i, i > indice ? 1 : -1])}
                    aria-label={`Avaliação de ${dep.nome.trim()}`}
                    className="group h-6 flex-1"
                  >
                    <span
                      className={`block h-[3px] rounded-full transition-colors duration-300 ${
                        i === indice ? "bg-ember-500" : "bg-creme/12 group-hover:bg-creme/30"
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>
          </div>

          <Reveal delay={0.1}>
            <div>
              <h3 className="text-[15px] font-semibold text-creme">O que mais pesa na nota</h3>
              <ul className="mt-6 space-y-6">
                {NOTAS.map((n, i) => (
                  <li key={n.rotulo}>
                    <div className="flex items-baseline justify-between">
                      <span className="text-[14.5px] text-areia">{n.rotulo}</span>
                      <span className="font-display text-[26px] leading-none text-creme tabular-nums">
                        {n.valor}%
                      </span>
                    </div>
                    <div className="mt-2 h-[3px] overflow-hidden rounded-full bg-creme/10">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        whileInView={{ scaleX: n.valor / 100 }}
                        viewport={{ once: true }}
                        transition={{ duration: 1.1, delay: 0.15 + i * 0.1, ease: [0.2, 0.8, 0.2, 1] }}
                        className="h-full origin-left rounded-full bg-ember-500"
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-10 border-t border-creme/10 pt-6 text-[14.5px] leading-relaxed text-areia">
                <span className="font-display mr-2 align-[-0.12em] text-[44px] leading-none text-ember-500">96%</span>
                dos clientes voltam a pedir em até 30 dias.
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
