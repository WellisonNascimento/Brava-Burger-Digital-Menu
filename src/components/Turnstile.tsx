import { useEffect, useRef } from "react";

type OpcoesTurnstile = {
  sitekey: string;
  theme?: "dark" | "light" | "auto";
  callback?: (token: string) => void;
  "expired-callback"?: () => void;
  "error-callback"?: () => void;
};

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opcoes: OpcoesTurnstile) => string;
      remove: (id: string) => void;
    };
  }
}

const SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
let carregamento: Promise<void> | null = null;

/** Carrega o script oficial uma única vez (host liberado na CSP). */
function carregarScript() {
  if (window.turnstile) return Promise.resolve();
  if (carregamento) return carregamento;
  carregamento = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = SRC;
    s.async = true;
    s.defer = true;
    s.referrerPolicy = "strict-origin";
    s.onload = () => resolve();
    s.onerror = () => {
      carregamento = null;
      reject(new Error("Turnstile indisponível"));
    };
    document.head.appendChild(s);
  });
  return carregamento;
}

/**
 * Widget Cloudflare Turnstile. Só é montado quando VITE_TURNSTILE_SITE_KEY e o
 * endpoint da API estão configurados — sem isso, nenhum script externo é
 * carregado. A validação do token acontece no servidor (api/_lib/seguranca.js).
 */
export function Turnstile({
  siteKey,
  onToken,
}: {
  siteKey: string;
  onToken: (token: string) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const callback = useRef(onToken);
  callback.current = onToken;

  useEffect(() => {
    let id: string | undefined;
    let cancelado = false;
    carregarScript()
      .then(() => {
        if (cancelado || !ref.current || !window.turnstile) return;
        id = window.turnstile.render(ref.current, {
          sitekey: siteKey,
          theme: "dark",
          callback: (t) => callback.current(t),
          "expired-callback": () => callback.current(""),
          "error-callback": () => callback.current(""),
        });
      })
      .catch(() => callback.current(""));
    return () => {
      cancelado = true;
      if (id && window.turnstile) window.turnstile.remove(id);
    };
  }, [siteKey]);

  return <div ref={ref} className="min-h-[65px]" aria-label="Verificação anti-robô" />;
}