import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Reveal, TituloSecao } from "@/components/Reveal";
import {
  IconClock,
  IconMoto,
  IconPin,
  IconWhatsApp,
  IconBurger,
  IconArrowRight,
} from "@/components/Icons";
import { config, hrefWhatsapp, whatsappFormatado } from "@/lib/config";
import { brl } from "@/lib/format";
import { IMAGENS_AMBIENTE } from "@/data/menu";
import { useUI } from "@/store/ui";

const HORARIOS = [
  { dia: "Terça a quinta", hora: "18h00 — 23h30" },
  { dia: "Sexta e sábado", hora: "18h00 — 00h30" },
  { dia: "Domingo", hora: "18h00 — 23h00" },
  { dia: "Segunda", hora: "Fechado (dia de manutenção da chapa)" },
];

const ZONAS = [
  { bairro: "Batel", tempo: "18–26 min", taxa: 0 },
  { bairro: "Água Verde", tempo: "22–32 min", taxa: (config.taxaEntrega ?? 0) },
  { bairro: "Rebouças", tempo: "25–35 min", taxa: (config.taxaEntrega ?? 0) },
  { bairro: "Centro", tempo: "28–40 min", taxa: (config.taxaEntrega ?? 0) + 3 },
];

const FAQ = [
  {
    p: "Como o pedido chega até a cozinha?",
    r: "Ao tocar em “Finalizar pedido no WhatsApp”, o site monta uma mensagem formatada com itens, quantidades, observações, forma de entrega e pagamento, e abre a conversa com a loja. Nada é enviado para servidores nossos.",
  },
  {
    p: "Meus dados ficam salvos em algum lugar?",
    r: "Somente no seu próprio navegador (localStorage), para que o carrinho não se perca se você recarregar a página. Nome, telefone e endereço nunca saem do aparelho além da mensagem que você mesmo envia pelo WhatsApp.",
  },
  {
    p: "Posso pedir sem glúten ou sem lactose?",
    r: "Sim. Use o campo de observações de cada item para solicitar a troca do pão ou a remoção do queijo. A cozinha confirma a disponibilidade na resposta do WhatsApp.",
  },
  {
    p: "Qual o pedido mínimo para entrega?",
    r: `${brl(config.pedidoMinimoEntrega ?? 0)} em produtos, com taxa a partir de ${brl(
      (config.taxaEntrega ?? 0),
    )} conforme o bairro. Retirada no balcão não tem taxa nem valor mínimo.`,
  },
  {
    p: "Vocês atendem eventos e encomendas grandes?",
    r: "Sim, com 48 horas de antecedência para pedidos acima de 20 lanches. Combine tudo pela conversa do WhatsApp — o mesmo número do balcão.",
  },
];

export function Visit() {
  const [aberta, setAberta] = useState<number | null>(0);
  const abrirCarrinho = useUI((s) => s.abrirCarrinho);

  return (
    <section id="visita" className="relative z-10 scroll-mt-20 px-4 py-20 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <TituloSecao
          sobretitulo="Visita e entrega"
          titulo={
            <>
              No balcão ou <span className="ember-text">na sua porta</span>
            </>
          }
          descricao="Retirada sem taxa em dez minutos ou entrega nas quatro regiões centrais. Os horários abaixo valem para os dois."
        />

        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {/* Endereço */}
          <Reveal>
            <article className="relative h-full overflow-hidden rounded-3xl border border-brasa-700">
              <img
                src={IMAGENS_AMBIENTE.balcao}
                alt="Balcão da hamburgueria"
                loading="lazy"
                className="absolute inset-0 h-full w-full object-cover opacity-35"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-brasa-950 via-brasa-950/85 to-brasa-950/60" />
              <div className="relative flex h-full flex-col p-6">
                <span className="grid h-11 w-11 place-items-center rounded-2xl border border-ember-500/40 bg-ember-500/12 text-ember-400">
                  <IconPin width={20} height={20} />
                </span>
                <h3 className="font-display mt-4 text-xl font-bold text-creme">
                  Onde estamos
                </h3>
                <p className="mt-2 text-[13.5px] leading-relaxed text-areia">
                  {config.endereco}
                  <br />
                  {config.cidade}
                </p>
                <p className="mt-3 text-[12px] text-cinza-quente">
                  Endereço fictício, usado apenas para esta demonstração.
                </p>
                <a
                  href={hrefWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto inline-flex items-center gap-2 pt-6 text-[13px] font-semibold text-verde-500 transition-colors hover:text-creme"
                >
                  <IconWhatsApp width={16} height={16} />
                  {whatsappFormatado}
                </a>
              </div>
            </article>
          </Reveal>

          {/* Horários */}
          <Reveal delay={0.08}>
            <article className="h-full rounded-3xl border border-brasa-700 bg-brasa-900/70 p-6">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-gold-400/40 bg-gold-400/12 text-gold-300">
                <IconClock width={20} height={20} />
              </span>
              <h3 className="font-display mt-4 text-xl font-bold text-creme">
                {config.horario || "Horários"}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {HORARIOS.map((h) => (
                  <li
                    key={h.dia}
                    className="flex items-baseline justify-between gap-3 border-b border-brasa-800 pb-2.5 last:border-0"
                  >
                    <span className="text-[13px] text-areia">{h.dia}</span>
                    <span
                      className={`text-right text-[12.5px] font-semibold ${
                        h.hora.startsWith("Fechado") ? "text-chili-500" : "text-creme"
                      }`}
                    >
                      {h.hora}
                    </span>
                  </li>
                ))}
              </ul>
            </article>
          </Reveal>

          {/* Zonas de entrega */}
          <Reveal delay={0.16}>
            <article className="h-full rounded-3xl border border-brasa-700 bg-brasa-900/70 p-6">
              <span className="grid h-11 w-11 place-items-center rounded-2xl border border-verde-500/40 bg-verde-500/12 text-verde-500">
                <IconMoto width={20} height={20} />
              </span>
              <h3 className="font-display mt-4 text-xl font-bold text-creme">
                Zonas de entrega
              </h3>
              <ul className="mt-4 space-y-2.5">
                {ZONAS.map((z) => (
                  <li
                    key={z.bairro}
                    className="flex items-center justify-between gap-3 rounded-xl border border-brasa-700 bg-brasa-850/60 px-3 py-2.5"
                  >
                    <div>
                      <p className="text-[13px] font-semibold text-creme">{z.bairro}</p>
                      <p className="text-[11px] text-cinza-quente">{z.tempo}</p>
                    </div>
                    <span
                      className={`text-[12px] font-bold ${
                        z.taxa === 0 ? "text-verde-500" : "text-gold-300"
                      }`}
                    >
                      {z.taxa === 0 ? "Grátis" : brl(z.taxa)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-[11.5px] text-cinza-quente">
                {!config.entregaDisponivel && "Entrega indisponível nesta configuração. "}
                Pedido mínimo para entrega: {brl(config.pedidoMinimoEntrega ?? 0)}.
              </p>
            </article>
          </Reveal>
        </div>

        {/* FAQ + CTA */}
        <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
          <Reveal>
            <div className="rounded-3xl border border-brasa-700 bg-brasa-900/70 p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold text-creme">
                Perguntas frequentes
              </h3>
              <ul className="mt-5 divide-y divide-brasa-800">
                {FAQ.map((f, i) => {
                  const ativo = aberta === i;
                  return (
                    <li key={f.p}>
                      <button
                        type="button"
                        onClick={() => setAberta(ativo ? null : i)}
                        aria-expanded={ativo}
                        className="flex w-full items-center justify-between gap-4 py-4 text-left"
                      >
                        <span
                          className={`text-[14px] font-semibold transition-colors ${
                            ativo ? "text-ember-400" : "text-creme"
                          }`}
                        >
                          {f.p}
                        </span>
                        <span
                          className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border transition-all duration-300 ${
                            ativo
                              ? "rotate-45 border-ember-500/60 text-ember-400"
                              : "border-brasa-600 text-cinza-quente"
                          }`}
                        >
                          <svg viewBox="0 0 24 24" width={13} height={13} fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                            <path d="M12 5v14M5 12h14" />
                          </svg>
                        </span>
                      </button>
                      <AnimatePresence initial={false}>
                        {ativo && (
                          <motion.div
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.3, ease: [0.16, 0.84, 0.28, 1] }}
                            className="overflow-hidden"
                          >
                            <p className="pb-4 text-[13.5px] leading-relaxed text-areia">
                              {f.r}
                            </p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl border border-ember-500/30 p-6 sm:p-8">
              <div
                className="absolute inset-0"
                style={{
                  background:
                    "radial-gradient(90% 70% at 15% 0%, rgba(242,117,26,0.28), transparent 60%)," +
                    "radial-gradient(80% 70% at 95% 100%, rgba(226,59,46,0.24), transparent 58%)," +
                    "linear-gradient(160deg, #1a1009, #0b0704)",
                }}
              />
              <div className="relative">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-gold-300 to-ember-600 text-brasa-950">
                  <IconBurger width={24} height={24} />
                </span>
                <h3 className="font-display mt-5 text-3xl leading-tight font-bold text-creme">
                  Bateu a fome?
                </h3>
                <p className="mt-3 text-[14px] leading-relaxed text-areia">
                  Seu carrinho fica salvo no navegador. Monte o pedido com calma,
                  ajuste as observações e mande para a cozinha quando quiser.
                </p>
              </div>
              <div className="relative mt-8 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={abrirCarrinho}
                  className="flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-r from-gold-400 via-ember-500 to-ember-600 px-6 py-3.5 text-[14px] font-bold text-brasa-950 transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98]"
                >
                  Abrir meu carrinho
                  <IconArrowRight width={17} height={17} />
                </button>
                <a
                  href={hrefWhatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 rounded-full border border-verde-500/50 px-6 py-3.5 text-[14px] font-semibold text-verde-500 transition-colors hover:bg-verde-500/12"
                >
                  <IconWhatsApp width={17} height={17} />
                  Falar agora
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}