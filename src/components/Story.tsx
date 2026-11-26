import { useRef } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { IMAGENS_AMBIENTE } from "@/data/menu";
import { Reveal, TituloSecao } from "@/components/Reveal";
import { IconFlame, IconLeaf, IconClock, IconStore } from "@/components/Icons";

const ETAPAS = [
  {
    n: "01",
    titulo: "Blend moído no dia",
    texto:
      "Fraldinha e acém em proporção 70/30, moídos toda manhã na casa. Nada de disco congelado: se sobra, vira o molho bolonhesa do staff.",
    Icone: IconFlame,
    cor: "#f2751a",
  },
  {
    n: "02",
    titulo: "Pão assado às 5h",
    texto:
      "Brioche de fermentação lenta, com 14 horas de geladeira. Sai do forno às 5h e chega à chapa ainda com o miolo úmido.",
    Icone: IconClock,
    cor: "#f2b705",
  },
  {
    n: "03",
    titulo: "Chapa a 240 °C",
    texto:
      "Smash de 22 segundos de cada lado para formar a crosta de Maillard. O queijo entra nos últimos 8 segundos, direto na carne.",
    Icone: IconStore,
    cor: "#e23b2e",
  },
  {
    n: "04",
    titulo: "Horta de produtor local",
    texto:
      "Alface, tomate e cebola roxa chegam três vezes por semana de um sítio a 38 km daqui. O que não é usado vira conserva.",
    Icone: IconLeaf,
    cor: "#8cc63f",
  },
];

export function Marquee() {
  const palavras = [
    "smash na chapa",
    "pão brioche do dia",
    "cheddar inglês",
    "bacon artesanal",
    "molho da casa",
    "batata rústica",
    "sem conservantes",
    "brasa de verdade",
  ];
  return (
    <div className="relative z-10 my-6 overflow-hidden border-y border-brasa-700 bg-brasa-900/60 py-4">
      <div className="animate-marquee flex w-max gap-8 whitespace-nowrap">
        {[0, 1].map((rep) => (
          <div key={rep} className="flex items-center gap-8">
            {palavras.map((p) => (
              <span key={p} className="flex items-center gap-8">
                <span className="font-display text-[19px] font-medium text-areia italic sm:text-[22px]">
                  {p}
                </span>
                <span className="h-1.5 w-1.5 rotate-45 bg-ember-500" />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function Story() {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start end", "end start"],
  });
  const y1 = useTransform(scrollYProgress, [0, 1], ["-6%", "10%"]);
  const y2 = useTransform(scrollYProgress, [0, 1], ["12%", "-8%"]);
  const hue = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const filtro = useTransform(hue, (h) => `hue-rotate(${h}deg) saturate(1.05)`);

  return (
    <section id="historia" className="relative z-10 scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <TituloSecao
          sobretitulo="A casa"
          titulo={
            <>
              Uma hamburgueria de bairro com{" "}
              <span className="ember-text">obsessão por processo</span>
            </>
          }
          descricao="A Brava nasceu numa garagem do Batel em 2014, com uma chapa emprestada e uma fila que dobrava o quarteirão. Onze anos depois, o processo continua o mesmo — só o tamanho da fila mudou."
        />

        <div ref={ref} className="mt-14 grid gap-8 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)]">
          {/* coluna visual sticky */}
          <div className="lg:sticky lg:top-24 lg:h-[520px]">
            <div className="relative h-[320px] overflow-hidden rounded-3xl border border-brasa-700 sm:h-[420px] lg:h-full">
              <motion.img
                style={{ y: y1, filter: filtro }}
                src={IMAGENS_AMBIENTE.chapa}
                alt="Chapeiro finalizando hambúrgueres na chapa"
                loading="lazy"
                className="absolute inset-0 h-[118%] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brasa-950 via-brasa-950/35 to-transparent" />

              <motion.div
                style={{ y: y2 }}
                className="absolute right-4 bottom-4 left-4 rounded-2xl border border-ember-500/25 bg-brasa-950/80 p-4 backdrop-blur-md"
              >
                <p className="font-display text-[15px] leading-snug text-creme italic">
                  “Se o queijo não escorrer pelo lado, o lanche volta pra chapa.”
                </p>
                <p className="mt-2 text-[11px] tracking-[0.18em] text-ember-400 uppercase">
                  Dalva Menezes · fundadora e chapeira-chefe
                </p>
              </motion.div>

              <div className="absolute top-4 left-4 flex items-center gap-2 rounded-full border border-brasa-600 bg-brasa-950/75 px-3 py-1.5 backdrop-blur">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-chili-500" />
                <span className="text-[10px] font-semibold tracking-[0.2em] text-areia uppercase">
                  Cozinha aberta · 18h–00h30
                </span>
              </div>
            </div>
          </div>

          {/* etapas */}
          <ol className="space-y-4">
            {ETAPAS.map((e, i) => (
              <Reveal key={e.n} delay={i * 0.08}>
                <li className="group relative overflow-hidden rounded-3xl border border-brasa-700 bg-brasa-900/70 p-6 transition-colors duration-300 hover:border-ember-500/45">
                  <span
                    className="absolute top-0 left-0 h-full w-[3px] origin-top scale-y-0 transition-transform duration-500 group-hover:scale-y-100"
                    style={{ background: e.cor }}
                  />
                  <div className="flex items-start gap-4">
                    <span
                      className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl border"
                      style={{
                        borderColor: `${e.cor}55`,
                        background: `${e.cor}14`,
                        color: e.cor,
                      }}
                    >
                      <e.Icone width={20} height={20} />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-baseline gap-3">
                        <span className="font-display text-[13px] font-bold tracking-widest text-cinza-quente">
                          {e.n}
                        </span>
                        <h3 className="font-display text-xl font-bold text-creme">
                          {e.titulo}
                        </h3>
                      </div>
                      <p className="mt-2 text-[13.5px] leading-relaxed text-areia">
                        {e.texto}
                      </p>
                    </div>
                  </div>
                </li>
              </Reveal>
            ))}

            <Reveal delay={0.34}>
              <li className="overflow-hidden rounded-3xl border border-brasa-700">
                <img
                  src={IMAGENS_AMBIENTE.fogo}
                  alt="Cortes na grelha sobre fogo alto"
                  loading="lazy"
                  className="h-52 w-full object-cover transition-transform duration-[1200ms] hover:scale-105"
                />
              </li>
            </Reveal>
          </ol>
        </div>
      </div>
    </section>
  );
}