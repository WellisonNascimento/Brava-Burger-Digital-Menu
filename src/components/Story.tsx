import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { IMAGENS_AMBIENTE } from "@/data/menu";
import { Reveal, TituloSecao } from "@/components/Reveal";

/** O dia da cozinha, em ordem — por isso os marcadores são horários. */
const DIA = [
  {
    hora: "05h00",
    titulo: "O pão sai do forno",
    texto:
      "Brioche de fermentação lenta, 14 horas de geladeira. Chega à chapa ainda com o miolo úmido.",
  },
  {
    hora: "08h30",
    titulo: "O blend é moído",
    texto:
      "Fraldinha e acém, 70/30, moídos na casa toda manhã. Nada de disco congelado: o que sobra vira o almoço da equipe.",
  },
  {
    hora: "15h00",
    titulo: "A horta chega",
    texto:
      "Alface, tomate e cebola roxa vêm três vezes por semana de um sítio a 38 km. O que não é usado vira conserva.",
  },
  {
    hora: "18h00",
    titulo: "A chapa vai a 240 °C",
    texto:
      "Smash de 22 segundos de cada lado para a crosta escura. O cheddar entra nos últimos 8 segundos, direto na carne.",
  },
];

const FRASES = [
  "smash na chapa",
  "brioche do dia",
  "cheddar inglês",
  "bacon defumado na casa",
  "molho da casa",
  "batata rústica",
  "sem conservantes",
];

/** Fita de mostarda que cruza a borda entre o hero e o cardápio. */
export function Marquee() {
  return (
    <div aria-hidden className="relative z-20 -mb-8 overflow-hidden py-6">
      <div className="-mx-[5%] -rotate-[1.6deg] bg-ember-500 py-3 text-tinta shadow-[0_14px_30px_-14px_rgba(0,0,0,0.6)]">
        <div className="animate-marquee flex w-max whitespace-nowrap">
          {[0, 1].map((rep) => (
            <div key={rep} className="flex items-center">
              {FRASES.map((p) => (
                <span key={p} className="flex items-center">
                  <span className="font-display px-6 text-[26px] leading-none uppercase sm:text-[32px]">
                    {p}
                  </span>
                  <span className="h-2.5 w-2.5 rounded-full bg-tinta" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function Story() {
  const foto = useRef<HTMLDivElement>(null);
  const linha = useRef<HTMLOListElement>(null);
  const reduzir = useReducedMotion();

  const { scrollYProgress: pFoto } = useScroll({ target: foto, offset: ["start end", "end start"] });
  const yImg = useTransform(pFoto, [0, 1], reduzir ? ["0%", "0%"] : ["-8%", "8%"]);
  const escalaImg = useTransform(pFoto, [0, 0.5, 1], reduzir ? [1, 1, 1] : [1.18, 1.08, 1.18]);

  const { scrollYProgress: pLinha } = useScroll({ target: linha, offset: ["start 70%", "end 60%"] });

  return (
    <section id="historia" className="relative z-10 scroll-mt-16 px-4 py-24 sm:px-8 sm:py-32 lg:px-14">
      <div className="mx-auto max-w-[1400px]">
        <TituloSecao
          titulo="Onze anos na mesma chapa"
          descricao="A Brava nasceu numa garagem do Batel em 2014, com uma chapa emprestada e uma fila que dobrava o quarteirão. O processo continua o mesmo; só a fila cresceu."
        />

        <div className="mt-16 grid gap-12 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-20">
          <div ref={foto} className="lg:sticky lg:top-24 lg:h-[600px]">
            <div className="relative h-[380px] overflow-hidden rounded-[28px] sm:h-[480px] lg:h-full">
              <motion.img
                style={{ y: yImg, scale: escalaImg }}
                src={IMAGENS_AMBIENTE.chapa}
                alt="Chapeiro finalizando hambúrgueres na chapa"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" />
              <figure className="absolute right-6 bottom-6 left-6">
                <blockquote className="font-display text-[clamp(1.7rem,3vw,2.4rem)] leading-[0.95] text-creme uppercase">
                  “Se o queijo não escorrer pelo lado, o lanche volta pra chapa.”
                </blockquote>
                <figcaption className="mt-3 text-[13.5px] text-areia">
                  Dalva Menezes, fundadora e chapeira-chefe
                </figcaption>
              </figure>
            </div>
          </div>

          <ol ref={linha} className="relative pl-10 sm:pl-14">
            {/* trilho que se preenche com a rolagem */}
            <span aria-hidden className="absolute top-2 bottom-2 left-[7px] w-[2px] rounded-full bg-creme/10 sm:left-[11px]" />
            <motion.span
              aria-hidden
              style={{ scaleY: pLinha }}
              className="absolute top-2 bottom-2 left-[7px] w-[2px] origin-top rounded-full bg-ember-500 sm:left-[11px]"
            />
            {DIA.map((e, i) => (
              <li key={e.hora} className="relative pb-14 last:pb-0">
                <span
                  aria-hidden
                  className="absolute top-3 -left-10 h-4 w-4 rounded-full border-2 border-ember-500 bg-brasa-950 sm:-left-14 sm:h-6 sm:w-6"
                />
                <Reveal delay={i * 0.05}>
                  <p className="font-display text-[clamp(2.6rem,5vw,4rem)] leading-none text-ember-500 tabular-nums">
                    {e.hora}
                  </p>
                  <h3 className="mt-2 text-[21px] font-semibold text-creme">{e.titulo}</h3>
                  <p className="mt-2 max-w-[46ch] text-[15.5px] leading-relaxed text-areia">{e.texto}</p>
                </Reveal>
              </li>
            ))}
            <li className="relative pt-14">
              <Reveal>
                <div className="overflow-hidden rounded-[22px]">
                  <img
                    src={IMAGENS_AMBIENTE.fogo}
                    alt="Cortes na grelha sobre fogo alto"
                    loading="lazy"
                    className="h-56 w-full object-cover transition-transform duration-[1200ms] ease-out hover:scale-105"
                  />
                </div>
              </Reveal>
            </li>
          </ol>
        </div>
      </div>
    </section>
  );
}
