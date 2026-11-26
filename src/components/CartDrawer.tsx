import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { useCarrinho, useResumo, itemDoCardapio } from "@/store/cart";
import { useUI } from "@/store/ui";
import { brl } from "@/lib/format";
import { config } from "@/lib/config";
import {
  LIMITES,
  ROTULOS_ENTREGA,
  ROTULOS_PAGAMENTO,
  checkoutSchema,
  type FormaEntrega,
  type FormaPagamento,
} from "@/lib/schemas";
import { mascaraTelefone, sanitizarTexto } from "@/lib/sanitize";
import { gerarCodigoPedido, linkWhatsapp, montarMensagem, registrarPedido } from "@/lib/whatsapp";
import { tocar } from "@/lib/som";
import {
  IconAlert,
  IconBag,
  IconCard,
  IconCash,
  IconCheck,
  IconMinus,
  IconMoto,
  IconPix,
  IconPlus,
  IconStore,
  IconTrash,
  IconWhatsApp,
  IconX,
} from "@/components/Icons";
import { cn } from "@/utils/cn";
import { Turnstile } from "@/components/Turnstile";

/** Anti-robô: humanos levam mais que isso para preencher nome e telefone. */
const TEMPO_MINIMO_MS = 1500;
const turnstileAtivo = Boolean(config.turnstileSiteKey && config.apiPedidos);

/* ---------------------- Rate limiting do lado cliente --------------------- */
const RL_CHAVE = "brava-burger:rate:v1";
const RL_JANELA = 10 * 60 * 1000;
const RL_MAX = 5;

function podeEnviar(): { ok: boolean; espera: number } {
  try {
    const agora = Date.now();
    const bruto = JSON.parse(localStorage.getItem(RL_CHAVE) ?? "[]") as unknown;
    const lista = (Array.isArray(bruto) ? bruto : []).filter(
      (n): n is number => typeof n === "number" && agora - n < RL_JANELA,
    );
    if (lista.length >= RL_MAX) {
      return { ok: false, espera: Math.ceil((RL_JANELA - (agora - lista[0])) / 60000) };
    }
    lista.push(agora);
    localStorage.setItem(RL_CHAVE, JSON.stringify(lista.slice(-RL_MAX)));
    return { ok: true, espera: 0 };
  } catch {
    return { ok: true, espera: 0 };
  }
}

const PAGAMENTOS: { v: FormaPagamento; Icone: typeof IconPix }[] = [
  { v: "pix", Icone: IconPix },
  { v: "cartao", Icone: IconCard },
  { v: "dinheiro", Icone: IconCash },
];

export function CartDrawer() {
  const aberto = useUI((s) => s.carrinhoAberto);
  const fechar = useUI((s) => s.fecharCarrinho);
  const notificar = useUI((s) => s.notificar);
  const somLigado = useUI((s) => s.somLigado);

  const {
    itens,
    entrega,
    pagamento,
    alterarQtd,
    definirObs,
    remover,
    desfazerRemocao,
    limpar,
    setEntrega,
    setPagamento,
  } = useCarrinho();
  const { subtotal, taxa, total, quantidade, abaixoMinimo } = useResumo();

  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [endereco, setEndereco] = useState("");
  const [troco, setTroco] = useState("");
  const [obsGerais, setObsGerais] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const abertoEm = useRef(0);
  const [erros, setErros] = useState<Record<string, string>>({});
  const [enviando, setEnviando] = useState(false);
  const [editando, setEditando] = useState<string | null>(null);
  const painelRef = useRef<HTMLDivElement>(null);

  // Entrega sem taxa configurada no .env fica indisponível (fail-safe).
  useEffect(() => {
    if (!config.entregaDisponivel && entrega === "entrega") setEntrega("retirada");
  }, [entrega, setEntrega]);

  useEffect(() => {
    if (!aberto) return;
    abertoEm.current = Date.now();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    document.addEventListener("keydown", onKey);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = anterior;
    };
  }, [aberto, fechar]);

  const mensagemPreview = useMemo(() => {
    if (!itens.length) return "";
    return montarMensagem({
      itens,
      nome: nome || "Cliente",
      telefone,
      entrega,
      pagamento,
      endereco,
      troco,
      observacoesGerais: obsGerais,
      subtotal,
      taxa,
      total,
      codigo: "BRV-XXXXX",
    });
  }, [itens, nome, telefone, entrega, pagamento, endereco, troco, obsGerais, subtotal, taxa, total]);

  const finalizar = async () => {
    if (!itens.length) return;
    setErros({});

    if (!config.whatsappNumero) {
      notificar({
        titulo: "WhatsApp não configurado",
        descricao: "Defina VITE_WHATSAPP_NUMBER no arquivo .env para receber pedidos.",
        tom: "erro",
      });
      return;
    }

    if (abaixoMinimo) {
      notificar({
        titulo: "Pedido mínimo para entrega",
        descricao: `Adicione mais ${brl(
          (config.pedidoMinimoEntrega ?? 0) - subtotal,
        )} ou escolha retirada no balcão.`,
        tom: "alerta",
      });
      return;
    }

    const resultado = checkoutSchema.safeParse({
      nome,
      telefone,
      entrega,
      pagamento,
      endereco,
      troco,
      observacoesGerais: obsGerais,
      website: honeypot,
    });

    if (!resultado.success) {
      const mapa: Record<string, string> = {};
      for (const issue of resultado.error.issues) {
        const chave = String(issue.path[0] ?? "geral");
        if (!mapa[chave]) mapa[chave] = issue.message;
      }
      setErros(mapa);
      notificar({
        titulo: "Confira os campos destacados",
        descricao: Object.values(mapa)[0],
        tom: "erro",
      });
      return;
    }

    // Armadilha de tempo: envios instantâneos são típicos de robôs.
    const tempo = Date.now() - abertoEm.current;
    if (tempo < TEMPO_MINIMO_MS) {
      notificar({ titulo: "Confira seus dados antes de enviar", tom: "alerta" });
      return;
    }

    const limite = podeEnviar();
    if (!limite.ok) {
      notificar({
        titulo: "Muitos pedidos em sequência",
        descricao: `Aguarde cerca de ${limite.espera} min antes de enviar outro.`,
        tom: "alerta",
      });
      return;
    }

    setEnviando(true);
    const dados = resultado.data;
    const codigo = gerarCodigoPedido();
    const mensagem = montarMensagem({
      itens,
      nome: dados.nome,
      telefone: dados.telefone,
      entrega: dados.entrega,
      pagamento: dados.pagamento,
      endereco: dados.endereco,
      troco: dados.troco,
      observacoesGerais: dados.observacoesGerais,
      subtotal,
      taxa,
      total,
      codigo,
    });

    // Registro opcional, anônimo e não bloqueante na função serverless.
    // Nenhum dado pessoal vai para o servidor: só código, itens e total.
    if (!turnstileAtivo || turnstileToken) {
      void registrarPedido({
        codigo,
        total,
        itens: itens.map((i) => ({ id: i.itemId, qtd: i.qtd })),
        entrega: dados.entrega,
        pagamento: dados.pagamento,
        website: honeypot,
        tempo,
        ...(turnstileToken ? { turnstileToken } : {}),
      });
    }

    // Âncora com rel="noopener noreferrer": abre só a nova aba.
    // (window.open com "noopener" sempre retorna null e causava redirecionamento duplo.)
    const link = document.createElement("a");
    link.href = linkWhatsapp(mensagem);
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    document.body.appendChild(link);
    link.click();
    link.remove();

    tocar("sucesso", somLigado);
    notificar({
      titulo: `Pedido ${codigo} gerado`,
      descricao: config.whatsappDemo
        ? "Modo demonstração: o número é fictício e a mensagem não chega a ninguém."
        : "Abrimos o WhatsApp com o resumo formatado. Nenhum dado foi salvo em servidor.",
      tom: "sucesso",
    });
    setEnviando(false);
  };

  const copiarResumo = async () => {
    try {
      await navigator.clipboard.writeText(mensagemPreview);
      notificar({ titulo: "Resumo copiado", tom: "info" });
    } catch {
      notificar({
        titulo: "Não foi possível copiar",
        descricao: "Seu navegador bloqueou o acesso à área de transferência.",
        tom: "alerta",
      });
    }
  };

  return (
    <AnimatePresence>
      {aberto && (
        <div className="fixed inset-0 z-[75]">
          <motion.button
            type="button"
            aria-label="Fechar carrinho"
            onClick={fechar}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 h-full w-full bg-brasa-950/80 backdrop-blur-sm"
          />
          <motion.aside
            ref={painelRef}
            role="dialog"
            aria-modal="true"
            aria-label="Carrinho e finalização do pedido"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 300, damping: 34 }}
            className="absolute inset-y-0 right-0 flex w-full max-w-[460px] flex-col border-l border-ember-500/20 bg-brasa-900 shadow-[-30px_0_80px_-30px_rgba(0,0,0,0.95)]"
          >
            {/* cabeçalho */}
            <header className="flex shrink-0 items-center gap-3 border-b border-brasa-700 bg-brasa-950/60 px-5 py-4">
              <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-gold-300 to-ember-600 text-brasa-950">
                <IconBag width={18} height={18} />
              </span>
              <div className="flex-1">
                <h2 className="font-display text-lg leading-none font-bold text-creme">
                  Seu carrinho
                </h2>
                <p className="mt-1 text-[11px] tracking-wide text-cinza-quente">
                  {quantidade} {quantidade === 1 ? "item" : "itens"} · salvo no seu
                  navegador
                </p>
              </div>
              {itens.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    const copia = [...itens];
                    limpar();
                    notificar({
                      titulo: "Carrinho esvaziado",
                      descricao: `${copia.length} ${copia.length === 1 ? "item removido" : "itens removidos"}.`,
                      tom: "alerta",
                      acao: {
                        rotulo: "Desfazer",
                        onClick: () => useCarrinho.setState({ itens: copia }),
                      },
                    });
                  }}
                  className="rounded-full border border-brasa-600 px-3 py-1.5 text-[11px] font-semibold text-cinza-quente transition-colors hover:border-chili-500/60 hover:text-chili-500"
                >
                  Esvaziar
                </button>
              )}
              <button
                type="button"
                onClick={fechar}
                aria-label="Fechar"
                className="grid h-9 w-9 place-items-center rounded-full border border-brasa-600 text-areia transition-colors hover:text-creme"
              >
                <IconX width={17} height={17} />
              </button>
            </header>

            {/* corpo rolável */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {itens.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center py-16 text-center">
                  <span className="grid h-16 w-16 place-items-center rounded-2xl border border-brasa-600 bg-brasa-850 text-cinza-quente">
                    <IconBag width={26} height={26} />
                  </span>
                  <p className="font-display mt-4 text-xl font-bold text-creme">
                    O carrinho está vazio
                  </p>
                  <p className="mt-2 max-w-[260px] text-[13px] text-areia">
                    Escolha um lanche no cardápio e ele aparece aqui, com o total
                    calculado na hora.
                  </p>
                  <button
                    type="button"
                    onClick={fechar}
                    className="mt-6 rounded-full bg-gradient-to-r from-gold-400 to-ember-600 px-6 py-3 text-[13px] font-bold text-brasa-950"
                  >
                    Ver o cardápio
                  </button>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    <AnimatePresence initial={false}>
                      {itens.map((item) => {
                        const catalogo = itemDoCardapio(item.itemId);
                        return (
                          <motion.li
                            key={item.uid}
                            layout
                            initial={{ opacity: 0, x: 26 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -26, height: 0, marginBottom: 0 }}
                            transition={{ type: "spring", stiffness: 380, damping: 34 }}
                            className="overflow-hidden rounded-2xl border border-brasa-700 bg-brasa-850/70"
                          >
                            <div className="flex gap-3 p-3">
                              {catalogo && (
                                <img
                                  src={catalogo.imagem}
                                  alt=""
                                  loading="lazy"
                                  className="h-16 w-16 shrink-0 rounded-xl object-cover"
                                />
                              )}
                              <div className="min-w-0 flex-1">
                                <div className="flex items-start justify-between gap-2">
                                  <h3 className="truncate text-[13.5px] font-semibold text-creme">
                                    {item.nome}
                                  </h3>
                                  <button
                                    type="button"
                                    aria-label={`Remover ${item.nome}`}
                                    onClick={() => {
                                      remover(item.uid);
                                      tocar("remover", somLigado);
                                      notificar({
                                        titulo: "Item removido",
                                        descricao: item.nome,
                                        tom: "alerta",
                                        acao: {
                                          rotulo: "Desfazer",
                                          onClick: desfazerRemocao,
                                        },
                                      });
                                    }}
                                    className="shrink-0 text-cinza-quente transition-colors hover:text-chili-500"
                                  >
                                    <IconTrash width={15} height={15} />
                                  </button>
                                </div>
                                <p className="mt-0.5 text-[11.5px] text-cinza-quente">
                                  {brl(item.preco)} un.
                                </p>

                                <div className="mt-2 flex items-center justify-between gap-2">
                                  <div className="flex items-center gap-1 rounded-full border border-brasa-600 bg-brasa-900 p-0.5">
                                    <button
                                      type="button"
                                      aria-label="Diminuir"
                                      onClick={() => alterarQtd(item.uid, -1)}
                                      className="grid h-7 w-7 place-items-center rounded-full text-areia transition-colors hover:bg-brasa-700"
                                    >
                                      <IconMinus width={14} height={14} />
                                    </button>
                                    <span className="w-6 text-center text-[13px] font-bold text-creme tabular-nums">
                                      {item.qtd}
                                    </span>
                                    <button
                                      type="button"
                                      aria-label="Aumentar"
                                      disabled={item.qtd >= LIMITES.qtdMax}
                                      onClick={() => alterarQtd(item.uid, 1)}
                                      className="grid h-7 w-7 place-items-center rounded-full text-areia transition-colors hover:bg-brasa-700 disabled:opacity-35"
                                    >
                                      <IconPlus width={14} height={14} />
                                    </button>
                                  </div>
                                  <span className="font-display text-[15px] font-bold text-gold-300 tabular-nums">
                                    {brl(item.preco * item.qtd)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <div className="border-t border-brasa-700/70 px-3 py-2">
                              {editando === item.uid ? (
                                <div className="flex gap-2">
                                  <input
                                    autoFocus
                                    value={item.obs}
                                    maxLength={LIMITES.obsMax + 40}
                                    onChange={(e) =>
                                      definirObs(item.uid, e.target.value)
                                    }
                                    onBlur={() => setEditando(null)}
                                    onKeyDown={(e) =>
                                      e.key === "Enter" && setEditando(null)
                                    }
                                    placeholder="Observação do item"
                                    className="flex-1 rounded-lg border border-ember-500/50 bg-brasa-950/70 px-3 py-1.5 text-[12px] text-creme focus:outline-none"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => setEditando(null)}
                                    className="grid h-8 w-8 place-items-center rounded-lg bg-verde-500/20 text-verde-500"
                                    aria-label="Concluir edição"
                                  >
                                    <IconCheck width={15} height={15} />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setEditando(item.uid)}
                                  className="w-full text-left text-[11.5px] text-cinza-quente transition-colors hover:text-ember-300"
                                >
                                  {item.obs ? (
                                    <span className="text-areia">Obs.: {item.obs}</span>
                                  ) : (
                                    "+ adicionar observação"
                                  )}
                                </button>
                              )}
                            </div>
                          </motion.li>
                        );
                      })}
                    </AnimatePresence>
                  </ul>

                  {/* entrega */}
                  <section className="mt-6">
                    <h3 className="text-[11px] font-bold tracking-[0.2em] text-cinza-quente uppercase">
                      Forma de entrega
                    </h3>
                    <div className="mt-2.5 grid grid-cols-2 gap-2">
                      {(
                        [
                          { v: "retirada", Icone: IconStore, extra: "Sem taxa" },
                          {
                            v: "entrega",
                            Icone: IconMoto,
                            extra: config.entregaDisponivel
                              ? `+ ${brl(config.taxaEntrega ?? 0)}`
                              : "Indisponível",
                          },
                        ] as { v: FormaEntrega; Icone: typeof IconStore; extra: string }[]
                      ).map(({ v, Icone, extra }) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setEntrega(v)}
                          aria-pressed={entrega === v}
                          disabled={v === "entrega" && !config.entregaDisponivel}
                          className={cn(
                            "rounded-2xl border p-3 text-left transition-all duration-200 disabled:cursor-not-allowed disabled:opacity-40",
                            entrega === v
                              ? "border-ember-500/70 bg-ember-500/12"
                              : "border-brasa-600 bg-brasa-850/60 hover:border-ember-500/40",
                          )}
                        >
                          <Icone
                            width={18}
                            height={18}
                            className={
                              entrega === v ? "text-ember-400" : "text-cinza-quente"
                            }
                          />
                          <p className="mt-1.5 text-[12.5px] font-semibold text-creme">
                            {ROTULOS_ENTREGA[v]}
                          </p>
                          <p className="text-[11px] text-cinza-quente">{extra}</p>
                        </button>
                      ))}
                    </div>
                    {abaixoMinimo && (
                      <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-gold-300">
                        <IconAlert width={13} height={13} />
                        Pedido mínimo para entrega: {brl(config.pedidoMinimoEntrega ?? 0)}
                      </p>
                    )}
                  </section>

                  {/* pagamento */}
                  <section className="mt-5">
                    <h3 className="text-[11px] font-bold tracking-[0.2em] text-cinza-quente uppercase">
                      Forma de pagamento
                    </h3>
                    <div className="mt-2.5 grid grid-cols-3 gap-2">
                      {PAGAMENTOS.map(({ v, Icone }) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setPagamento(v)}
                          aria-pressed={pagamento === v}
                          className={cn(
                            "flex flex-col items-center gap-1.5 rounded-2xl border py-3 transition-all duration-200",
                            pagamento === v
                              ? "border-gold-400/70 bg-gold-400/12 text-gold-300"
                              : "border-brasa-600 bg-brasa-850/60 text-cinza-quente hover:border-gold-400/40",
                          )}
                        >
                          <Icone width={18} height={18} />
                          <span className="text-[11px] font-semibold">
                            {v === "pix" ? "Pix" : v === "cartao" ? "Cartão" : "Dinheiro"}
                          </span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* dados */}
                  <section className="mt-5 space-y-3">
                    <h3 className="text-[11px] font-bold tracking-[0.2em] text-cinza-quente uppercase">
                      Dados para o pedido
                    </h3>

                    <Campo
                      id="nome"
                      rotulo="Nome"
                      valor={nome}
                      onChange={setNome}
                      placeholder="Como podemos te chamar"
                      maxLength={LIMITES.nomeMax}
                      erro={erros.nome}
                      autoComplete="given-name"
                    />
                    <Campo
                      id="telefone"
                      rotulo="Telefone"
                      valor={mascaraTelefone(telefone)}
                      onChange={(v) => setTelefone(v.replace(/\D+/g, "").slice(0, 11))}
                      placeholder="(41) 91234-5678"
                      maxLength={16}
                      erro={erros.telefone}
                      inputMode="tel"
                      autoComplete="tel"
                    />
                    {entrega === "entrega" && (
                      <Campo
                        id="endereco"
                        rotulo="Endereço de entrega"
                        valor={endereco}
                        onChange={setEndereco}
                        placeholder="Rua, número, bairro e complemento"
                        maxLength={160}
                        erro={erros.endereco}
                        autoComplete="street-address"
                      />
                    )}
                    {pagamento === "dinheiro" && (
                      <Campo
                        id="troco"
                        rotulo="Troco para (opcional)"
                        valor={troco}
                        onChange={setTroco}
                        placeholder="Ex.: 100,00"
                        maxLength={20}
                        erro={erros.troco}
                        inputMode="decimal"
                      />
                    )}

                    <div>
                      <label
                        htmlFor="obs-gerais"
                        className="flex items-baseline justify-between text-[11px] font-semibold tracking-[0.14em] text-cinza-quente uppercase"
                      >
                        Observações gerais
                        <span className="tabular-nums">
                          {sanitizarTexto(obsGerais, LIMITES.obsMax).length}/
                          {LIMITES.obsMax}
                        </span>
                      </label>
                      <textarea
                        id="obs-gerais"
                        rows={2}
                        value={obsGerais}
                        maxLength={LIMITES.obsMax + 40}
                        onChange={(e) => setObsGerais(e.target.value)}
                        placeholder="Alguma informação para a cozinha ou para o entregador?"
                        className="mt-1.5 w-full resize-none rounded-xl border border-brasa-600 bg-brasa-950/70 px-3.5 py-2.5 text-[13px] text-creme placeholder:text-cinza-quente/70 focus:border-ember-500/70 focus:outline-none"
                      />
                    </div>

                    {/* Honeypot anti-bot: invisível para pessoas */}
                    <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
                      <label htmlFor="website">Não preencha este campo</label>
                      <input
                        id="website"
                        name="website"
                        type="text"
                        tabIndex={-1}
                        autoComplete="off"
                        value={honeypot}
                        onChange={(e) => setHoneypot(e.target.value)}
                      />
                    </div>

                    {config.whatsappDemo && (
                      <p className="flex items-start gap-2 rounded-xl border border-gold-400/40 bg-gold-400/10 p-3 text-[11px] leading-relaxed text-gold-300">
                        <IconAlert width={13} height={13} className="mt-0.5 shrink-0" />
                        Modo demonstração: o WhatsApp configurado é fictício (DDD 00) e
                        nenhum pedido chega a uma pessoa real.
                      </p>
                    )}
                    <p className="flex items-start gap-2 rounded-xl border border-brasa-700 bg-brasa-950/50 p-3 text-[11px] leading-relaxed text-cinza-quente">
                      <IconCheck width={13} height={13} className="mt-0.5 shrink-0 text-verde-500" />
                      Seus dados ficam apenas neste navegador e vão direto para o
                      WhatsApp da loja. Nada é armazenado em servidor.
                    </p>
                  </section>

                  <details className="mt-4 rounded-xl border border-brasa-700 bg-brasa-950/50 p-3">
                    <summary className="cursor-pointer list-none text-[11.5px] font-semibold text-areia">
                      Ver prévia da mensagem
                    </summary>
                    <pre className="mt-2 max-h-52 overflow-auto rounded-lg bg-brasa-950 p-3 text-[10.5px] leading-relaxed whitespace-pre-wrap text-cinza-quente">
                      {mensagemPreview}
                    </pre>
                    <button
                      type="button"
                      onClick={copiarResumo}
                      className="mt-2 rounded-full border border-brasa-600 px-3 py-1.5 text-[11px] font-semibold text-areia hover:border-ember-500/60 hover:text-creme"
                    >
                      Copiar resumo
                    </button>
                  </details>
                </>
              )}
            </div>

            {/* rodapé fixo */}
            {itens.length > 0 && (
              <footer className="shrink-0 border-t border-brasa-700 bg-brasa-950/80 px-5 py-4 backdrop-blur">
                <dl className="space-y-1 text-[12.5px]">
                  <div className="flex justify-between text-areia">
                    <dt>Subtotal</dt>
                    <dd className="tabular-nums">{brl(subtotal)}</dd>
                  </div>
                  <div className="flex justify-between text-areia">
                    <dt>{entrega === "entrega" ? "Taxa de entrega" : "Retirada"}</dt>
                    <dd className="tabular-nums">
                      {taxa > 0 ? brl(taxa) : "Grátis"}
                    </dd>
                  </div>
                  <div className="flex items-baseline justify-between border-t border-brasa-700 pt-2">
                    <dt className="text-[13px] font-semibold text-creme">Total</dt>
                    <dd className="font-display text-2xl font-bold text-gold-300 tabular-nums">
                      {brl(total)}
                    </dd>
                  </div>
                </dl>

                {turnstileAtivo && (
                  <div className="mt-3 flex justify-center">
                    <Turnstile siteKey={config.turnstileSiteKey} onToken={setTurnstileToken} />
                  </div>
                )}
                <button
                  type="button"
                  onClick={finalizar}
                  disabled={enviando || abaixoMinimo || !config.whatsappNumero}
                  className="mt-3 flex w-full items-center justify-center gap-2.5 rounded-full bg-gradient-to-r from-verde-500 via-[#5fbf3a] to-verde-500 px-6 py-4 text-[14.5px] font-bold text-brasa-950 shadow-[0_16px_38px_-14px_rgba(140,198,63,0.9)] transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:scale-100"
                >
                  <IconWhatsApp width={20} height={20} />
                  {!config.whatsappNumero
                    ? "WhatsApp não configurado"
                    : enviando
                      ? "Abrindo WhatsApp…"
                      : "Finalizar pedido no WhatsApp"}
                </button>
                <p className="mt-2 text-center text-[10.5px] text-cinza-quente">
                  Pagamento: {ROTULOS_PAGAMENTO[pagamento]} · {ROTULOS_ENTREGA[entrega]}
                </p>
              </footer>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

/* --------------------------------- Campo ---------------------------------- */

function Campo({
  id,
  rotulo,
  valor,
  onChange,
  placeholder,
  maxLength,
  erro,
  inputMode,
  autoComplete,
}: {
  id: string;
  rotulo: string;
  valor: string;
  onChange: (v: string) => void;
  placeholder: string;
  maxLength: number;
  erro?: string;
  inputMode?: "text" | "tel" | "decimal";
  autoComplete?: string;
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="block text-[11px] font-semibold tracking-[0.14em] text-cinza-quente uppercase"
      >
        {rotulo}
      </label>
      <input
        id={id}
        value={valor}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        maxLength={maxLength}
        inputMode={inputMode}
        autoComplete={autoComplete}
        aria-invalid={!!erro}
        aria-describedby={erro ? `${id}-erro` : undefined}
        className={cn(
          "mt-1.5 w-full rounded-xl border bg-brasa-950/70 px-3.5 py-2.5 text-[13px] text-creme placeholder:text-cinza-quente/70 focus:outline-none",
          erro
            ? "border-chili-500/70 focus:border-chili-500"
            : "border-brasa-600 focus:border-ember-500/70",
        )}
      />
      {erro && (
        <p id={`${id}-erro`} className="mt-1 flex items-center gap-1.5 text-[11px] text-chili-500">
          <IconAlert width={12} height={12} />
          {erro}
        </p>
      )}
    </div>
  );
}