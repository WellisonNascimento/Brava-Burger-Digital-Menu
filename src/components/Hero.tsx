import { useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { calcularCamadas, INGREDIENTES, PALCO_PROPORCAO } from "@/data/ingredientes";
import { IconArrowRight, IconStar, IconWhatsApp } from "@/components/Icons";
import { hrefWhatsapp } from "@/lib/config";
import { Chapa3D, suportaWebGL } from "@/lib/chapa3d";

const EASE = [0.2, 0.8, 0.2, 1] as const;

function irPara(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 64, behavior: "smooth" });
}

/**
 * Hero com o lanche em 3D. A seção é mais alta que a tela: o palco fica
 * fixo (sticky) e a rolagem desmonta o lanche camada por camada.
 */
export function Hero() {
  const reduzir = useReducedMotion();
  const [modo, setModo] = useState<"3d" | "estatico">(() =>
    typeof window !== "undefined" && suportaWebGL() ? "3d" : "estatico",
  );
  const estatico = modo === "estatico" || !!reduzir;

  const secao = useRef<HTMLElement>(null);
  const palco = useRef<HTMLDivElement>(null);
  const rotulos = useRef<(HTMLDivElement | null)[]>([]);
  const [pronto, setPronto] = useState(false);

  const { scrollYProgress } = useScroll({ target: secao, offset: ["start start", "end end"] });
  const textoOpacidade = useTransform(scrollYProgress, [0, 0.16], [1, 0]);
  const textoY = useTransform(scrollYProgress, [0, 0.16], [0, -40]);
  const dicaOpacidade = useTransform(scrollYProgress, [0, 0.06], [1, 0]);
  const finalOpacidade = useTransform(scrollYProgress, [0.62, 0.74], [0, 1]);
  const finalY = useTransform(scrollYProgress, [0.62, 0.74], [24, 0]);
  const finalEventos = useTransform(scrollYProgress, (p) => (p > 0.66 ? "auto" : "none"));
  const textoEventos = useTransform(scrollYProgress, (p) => (p < 0.12 ? "auto" : "none"));

  useEffect(() => {
    if (estatico || !palco.current) return;
    const cena = new Chapa3D({
      container: palco.current,
      rotulos: rotulos.current,
      progresso: () => scrollYProgress.get(),
      onPronto: () => setPronto(true),
      onFalha: () => setModo("estatico"),
    });
    return () => cena.destruir();
  }, [estatico, scrollYProgress]);

  if (estatico) return <HeroEstatico />;

  return (
    <section
      id="inicio"
      ref={secao}
      aria-label="Brava Burger"
      className="relative z-10 h-[300vh]"
    >
      <div className="aco sticky top-0 h-dvh overflow-hidden">
        {/* luz quente vinda de baixo, onde fica a chapa */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(60% 45% at 68% 78%, rgba(242,120,30,0.16), transparent 70%), radial-gradient(80% 60% at 50% 120%, rgba(226,67,47,0.12), transparent 70%)",
          }}
        />

        <motion.div
          ref={palco}
          initial={{ opacity: 0 }}
          animate={{ opacity: pronto ? 1 : 0 }}
          transition={{ duration: 1.1, ease: EASE }}
          className="absolute inset-0"
        />

        {/* rótulos posicionados pela cena 3D a cada quadro */}
        <div className="pointer-events-none absolute inset-0" aria-hidden>
          {INGREDIENTES.map((ing, i) => (
            <div
              key={ing.id}
              ref={(el) => {
                rotulos.current[i] = el;
              }}
              className="group absolute top-0 left-0 opacity-0 will-change-transform"
              style={{ visibility: "hidden" }}
            >
              <div className="flex items-center gap-1.5 group-data-[lado=e]:flex-row-reverse sm:gap-3">
                <span className="h-px w-3 bg-creme/40 transition-all duration-300 group-data-[ativo=1]:w-12 group-data-[ativo=1]:bg-ember-500 sm:w-10" />
                <div className="group-data-[lado=e]:text-right">
                  <p className="font-display text-[16px] leading-none whitespace-nowrap text-creme transition-colors group-data-[ativo=1]:text-ember-400 sm:text-[26px]">
                    {ing.nome}
                  </p>
                  <p className="mt-1 hidden max-w-[200px] text-[12.5px] leading-snug text-areia group-data-[estreito=0]:block">
                    {ing.nota}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <motion.div
          aria-hidden
          style={{ opacity: textoOpacidade }}
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-brasa-950 via-brasa-950/80 to-transparent min-[900px]:hidden"
        />

        {/* Texto de abertura */}
        <motion.div
          style={{ opacity: textoOpacidade, y: textoY }}
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 px-4 pb-24 sm:px-8 sm:pb-10 min-[900px]:top-16 min-[900px]:flex min-[900px]:items-center min-[900px]:pb-0 lg:px-14"
        >
          <div className="mx-auto w-full max-w-[1400px]">
            <div className="max-w-[560px] min-[900px]:max-w-[46%]">
              <h1 className="font-display text-[clamp(3rem,8.4vw,7.2rem)] leading-[0.86] text-creme uppercase">
                {["Oito camadas.", "Nenhuma pressa."].map((linha, i) => (
                  <span key={linha} className="-mt-[0.14em] block overflow-hidden pt-[0.14em] pb-[0.04em]">
                    <motion.span
                      className="block"
                      initial={{ y: "105%" }}
                      animate={{ y: 0 }}
                      transition={{ duration: 0.9, delay: 0.15 + i * 0.12, ease: EASE }}
                    >
                      {linha}
                    </motion.span>
                  </span>
                ))}
              </h1>
              <motion.p
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.5, ease: EASE }}
                className="mt-5 max-w-[44ch] text-[15px] leading-relaxed text-areia sm:mt-6 sm:text-[17px]"
              >
                Blend moído no dia, brioche assado às 5h e cheddar derretido na
                chapa, na sua frente. Monte o pedido aqui e finalize pelo
                WhatsApp, sem cadastro.
              </motion.p>
              <motion.div
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.7, delay: 0.62, ease: EASE }}
                style={{ pointerEvents: textoEventos }}
                className="mt-7 flex flex-wrap items-center gap-3 sm:mt-8"
              >
                <BotaoPrimario onClick={() => irPara("cardapio")}>Ver o cardápio</BotaoPrimario>
                <a
                  href={hrefWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Pedir pelo WhatsApp"
                  className="inline-flex h-[52px] items-center gap-2.5 rounded-full border border-creme/20 px-4 text-[14.5px] font-semibold text-creme transition-colors duration-200 hover:border-verde-500/70 hover:text-verde-500 sm:px-6"
                >
                  <IconWhatsApp width={18} height={18} />
                  <span className="hidden sm:inline">Pedir pelo WhatsApp</span>
                </a>
              </motion.div>
              <motion.dl
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.8 }}
                className="mt-9 hidden gap-8 text-[13px] text-cinza-quente sm:flex"
              >
                <div>
                  <dt className="font-display flex items-center gap-1 text-[28px] leading-none text-creme">
                    4,9 <IconStar width={15} height={15} className="text-ember-500" />
                  </dt>
                  <dd className="mt-1">1.284 avaliações</dd>
                </div>
                <div>
                  <dt className="font-display text-[28px] leading-none text-creme">18 min</dt>
                  <dd className="mt-1">de preparo, em média</dd>
                </div>
                <div>
                  <dt className="font-display text-[28px] leading-none text-creme">240 °C</dt>
                  <dd className="mt-1">na chapa, sempre</dd>
                </div>
              </motion.dl>
            </div>
          </div>
        </motion.div>

        {/* Dica de rolagem */}
        <motion.div
          style={{ opacity: dicaOpacidade }}
          className="pointer-events-none absolute right-6 bottom-8 z-10 hidden items-center gap-3 text-[12.5px] text-cinza-quente min-[900px]:flex lg:right-14"
          aria-hidden
        >
          Role para desmontar
          <span className="relative block h-10 w-px overflow-hidden bg-creme/15">
            <span className="animate-dica absolute top-0 left-0 block h-4 w-px bg-ember-500" />
          </span>
        </motion.div>

        {/* Fecho da vista explodida */}
        <motion.div
          style={{ opacity: finalOpacidade, y: finalY, pointerEvents: finalEventos }}
          className="absolute inset-x-0 bottom-0 z-10 flex flex-col items-center px-4 pb-8 text-center sm:pb-10"
        >
          <p className="font-display text-[clamp(1.9rem,4.4vw,3.4rem)] leading-none text-creme uppercase">
            Da base à tampa, nessa ordem.
          </p>
          <div className="mt-5">
            <BotaoPrimario onClick={() => irPara("cardapio")}>Escolher meu lanche</BotaoPrimario>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function BotaoPrimario({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group inline-flex h-[52px] items-center gap-3 rounded-full bg-ember-500 pr-2 pl-7 text-[14.5px] font-bold text-tinta transition-[background-color,transform] duration-200 hover:bg-ember-400 active:scale-[0.97]"
    >
      {children}
      <span className="grid h-9 w-9 place-items-center rounded-full bg-tinta text-ember-500 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-rotate-45">
        <IconArrowRight width={16} height={16} />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------------ */
/*  Sem WebGL ou com "reduzir movimento": as mesmas fotos, montadas em CSS.  */
/* ------------------------------------------------------------------------ */

function HeroEstatico() {
  const camadas = calcularCamadas(0, 100, PALCO_PROPORCAO);
  return (
    <section id="inicio" aria-label="Brava Burger" className="aco relative z-10 px-4 pt-24 pb-16 sm:px-8 lg:px-14">
      <div className="mx-auto grid max-w-[1400px] items-center gap-10 min-[900px]:grid-cols-2">
        <div>
          <h1 className="font-display text-[clamp(3.6rem,9.5vw,8.6rem)] leading-[0.86] text-creme uppercase">
            Oito camadas.
            <br />
            Nenhuma pressa.
          </h1>
          <p className="mt-6 max-w-[44ch] text-[16px] leading-relaxed text-areia">
            Blend moído no dia, brioche assado às 5h e cheddar derretido na chapa,
            na sua frente. Monte o pedido aqui e finalize pelo WhatsApp, sem cadastro.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <BotaoPrimario onClick={() => irPara("cardapio")}>Ver o cardápio</BotaoPrimario>
          </div>
        </div>
        <div className="relative mx-auto aspect-[5/6] w-full max-w-[460px]">
          {camadas.map((c) => (
            <img
              key={c.id}
              src={c.src}
              alt=""
              className="absolute left-1/2 -translate-x-1/2"
              style={{ width: `${c.w}%`, bottom: `${c.fundo}%`, zIndex: c.indice + 1 }}
            />
          ))}
          <ul className="sr-only">
            {INGREDIENTES.map((i) => (
              <li key={i.id}>
                {i.nome}: {i.nota}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
