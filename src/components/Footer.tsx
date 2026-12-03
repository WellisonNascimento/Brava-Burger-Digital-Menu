import { useState } from "react";
import { CATEGORIAS } from "@/data/menu";
import { config, hrefWhatsapp, whatsappFormatado } from "@/lib/config";
import { apagarDadosLocais } from "@/lib/privacidade";
import { useUI } from "@/store/ui";
import { IconCheck, IconShield, IconTrash, IconWhatsApp } from "@/components/Icons";

/**
 * Cada item descreve um mecanismo que existe no código e é testado por
 * scripts/verificar-seguranca.mjs — nada aqui é só promessa.
 */
const SEGURANCA = [
  {
    titulo: "Nenhum segredo no navegador",
    detalhe: "Chaves ficam só na função serverless; o site recebe apenas variáveis públicas VITE_.",
  },
  {
    titulo: "Preços conferidos duas vezes",
    detalhe: "Zod valida o carrinho no navegador e o servidor recalcula o total pela tabela oficial.",
  },
  {
    titulo: "Textos higienizados",
    detalhe: "Observações e dados perdem HTML, scripts e links antes de entrar na mensagem.",
  },
  {
    titulo: "Anti-robô em camadas",
    detalhe: "Campo-isca invisível, armadilha de tempo e Cloudflare Turnstile quando configurado.",
  },
  {
    titulo: "Limite de envios",
    detalhe: "Por navegador e por IP no servidor — o IP vira um hash temporário, nunca é guardado.",
  },
  {
    titulo: "Zero dados pessoais em servidor",
    detalhe: "Nome, telefone e endereço vão direto ao WhatsApp; a API recusa esses campos.",
  },
  {
    titulo: "Sem rastreadores",
    detalhe: "Fontes hospedadas no próprio site, sem cookies, analytics ou pixels de terceiros.",
  },
];

export function Footer() {
  const ano = new Date().getFullYear();
  const [aberto, setAberto] = useState<number | null>(null);
  const notificar = useUI((s) => s.notificar);

  const irPara = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    window.scrollTo({
      top: el.getBoundingClientRect().top + window.scrollY - 76,
      behavior: "smooth",
    });
  };

  const apagar = () => {
    const n = apagarDadosLocais();
    notificar({
      titulo: "Dados deste navegador apagados",
      descricao:
        n > 0
          ? "Carrinho, observações e contador anti-spam foram removidos."
          : "Não havia nada salvo por este site neste navegador.",
      tom: "sucesso",
    });
  };

  return (
    <footer className="relative z-10 border-t border-creme/8 bg-brasa-950 px-4 pt-20 pb-8 sm:px-8 lg:px-14">
      <div className="mx-auto max-w-[1400px]">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.7fr)_minmax(0,0.7fr)_minmax(0,1.3fr)]">
          <div>
            <p className="font-display text-[clamp(4rem,9vw,7rem)] leading-[0.8] text-creme uppercase">
              Brava
            </p>
            <p className="mt-4 max-w-sm text-[13px] leading-relaxed text-areia">
              Hamburgueria artesanal fictícia criada como peça de portfólio. Cardápio,
              preços, endereço, avaliações e o número de WhatsApp são inventados —
              nenhum dado pessoal real é coletado, em conformidade com a LGPD.
            </p>
            {hrefWhatsapp && (
              <a
                href={hrefWhatsapp}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-5 inline-flex items-center gap-2 rounded-full border border-verde-500/45 bg-verde-500/8 px-4 py-2.5 text-[13px] font-semibold text-verde-500 transition-colors hover:bg-verde-500/16"
              >
                <IconWhatsApp width={16} height={16} />
                {whatsappFormatado}
              </a>
            )}
          </div>

          <nav>
            <h3 className="text-[14px] font-semibold text-creme">
              Cardápio
            </h3>
            <ul className="mt-4 space-y-2.5">
              {CATEGORIAS.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => irPara("cardapio")}
                    className="text-[14px] text-areia transition-colors hover:text-ember-500"
                  >
                    {c.nome}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <nav>
            <h3 className="text-[14px] font-semibold text-creme">
              Navegar
            </h3>
            <ul className="mt-4 space-y-2.5">
              {[
                { id: "inicio", r: "Início" },
                { id: "cardapio", r: "Cardápio completo" },
                { id: "historia", r: "Como fazemos" },
                { id: "avaliacoes", r: "Avaliações" },
                { id: "visita", r: "Horários e entrega" },
              ].map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => irPara(l.id)}
                    className="text-[14px] text-areia transition-colors hover:text-ember-500"
                  >
                    {l.r}
                  </button>
                </li>
              ))}
            </ul>
          </nav>

          <section aria-labelledby="titulo-seguranca">
            <h3
              id="titulo-seguranca"
              className="flex items-center gap-2 text-[14px] font-semibold text-creme"
            >
              <IconShield width={16} height={16} className="text-verde-500" />
              Segurança e privacidade
            </h3>
            <ul className="mt-4 space-y-1">
              {SEGURANCA.map((s, i) => {
                const ativo = aberto === i;
                return (
                  <li key={s.titulo}>
                    <button
                      type="button"
                      onClick={() => setAberto(ativo ? null : i)}
                      aria-expanded={ativo}
                      className="flex w-full items-start gap-2 rounded-lg py-1 text-left text-[12px] text-areia transition-colors hover:text-creme"
                    >
                      <IconCheck width={13} height={13} className="mt-0.5 shrink-0 text-verde-500" />
                      <span className="flex-1">{s.titulo}</span>
                      <span
                        aria-hidden
                        className={`text-[11px] text-cinza-quente transition-transform duration-200 ${
                          ativo ? "rotate-45" : ""
                        }`}
                      >
                        +
                      </span>
                    </button>
                    {ativo && (
                      <p className="pb-1.5 pl-[21px] text-[11.5px] leading-relaxed text-cinza-quente">
                        {s.detalhe}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={apagar}
              className="mt-4 inline-flex items-center gap-2 rounded-full border border-brasa-600 px-3.5 py-2 text-[11.5px] font-semibold text-areia transition-colors hover:border-chili-500/60 hover:text-chili-500"
            >
              <IconTrash width={13} height={13} />
              Apagar meus dados deste navegador
            </button>
          </section>
        </div>

        <div className="mt-12 flex flex-col gap-3 border-t border-brasa-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[11.5px] text-cinza-quente">
            © {ano} {config.nomeLoja}, projeto fictício para demonstração técnica.
          </p>
          <p className="text-[11.5px] text-cinza-quente">
            Configurações vivem em variáveis de ambiente — nunca no código-fonte.
          </p>
        </div>
      </div>
    </footer>
  );
}