import { useEffect, useRef } from "react";

/**
 * Fundo ambiente: brasas subindo em canvas leve + malha de gradientes.
 * Um único requestAnimationFrame, devicePixelRatio limitado a 2 e pausa
 * automática quando a aba perde o foco.
 */
export function Ambient() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduzir = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    let raf = 0;
    let w = 0;
    let h = 0;
    let dpr = 1;

    type Brasinha = {
      x: number;
      y: number;
      r: number;
      vy: number;
      vx: number;
      vida: number;
      max: number;
      matiz: number;
    };

    const brasas: Brasinha[] = [];

    const nova = (inicial = false): Brasinha => {
      const max = 260 + Math.random() * 340;
      return {
        x: Math.random() * w,
        y: inicial ? Math.random() * h : h + 20,
        r: 0.7 + Math.random() * 2.1,
        vy: -(0.18 + Math.random() * 0.5),
        vx: (Math.random() - 0.5) * 0.28,
        vida: inicial ? Math.random() * max : 0,
        max,
        matiz: 18 + Math.random() * 32,
      };
    };

    const redimensionar = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const alvo = w < 640 ? 26 : w < 1100 ? 44 : 68;
      while (brasas.length < alvo) brasas.push(nova(true));
      brasas.length = alvo;
    };

    const desenhar = () => {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < brasas.length; i++) {
        const b = brasas[i];
        b.vida += 1;
        b.x += b.vx + Math.sin((b.vida + i * 30) / 90) * 0.22;
        b.y += b.vy;
        if (b.vida > b.max || b.y < -30) brasas[i] = nova();
        const t = b.vida / b.max;
        const alpha = Math.sin(Math.PI * t) * 0.62;
        if (alpha <= 0) continue;
        const g = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r * 5);
        g.addColorStop(0, `hsla(${b.matiz}, 100%, 66%, ${alpha})`);
        g.addColorStop(1, `hsla(${b.matiz}, 100%, 50%, 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      raf = requestAnimationFrame(desenhar);
    };

    const iniciar = () => {
      cancelAnimationFrame(raf);
      if (!reduzir) raf = requestAnimationFrame(desenhar);
    };
    const parar = () => cancelAnimationFrame(raf);

    const onVis = () => (document.hidden ? parar() : iniciar());

    redimensionar();
    iniciar();
    window.addEventListener("resize", redimensionar);
    document.addEventListener("visibilitychange", onVis);

    return () => {
      parar();
      window.removeEventListener("resize", redimensionar);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, []);

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* malha de gradientes */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(120% 80% at 8% -10%, rgba(242,117,26,0.22), transparent 58%)," +
            "radial-gradient(90% 70% at 96% 6%, rgba(242,183,5,0.15), transparent 56%)," +
            "radial-gradient(80% 60% at 50% 108%, rgba(226,59,46,0.16), transparent 62%)," +
            "linear-gradient(180deg, #0b0704 0%, #080502 45%, #0d0805 100%)",
        }}
      />
      {/* aurora lenta */}
      <div
        className="animate-pulse-ember absolute -top-40 left-1/2 h-[520px] w-[900px] -translate-x-1/2 rounded-full blur-[120px]"
        style={{
          background:
            "conic-gradient(from 140deg, rgba(242,117,26,0.30), rgba(242,183,5,0.18), rgba(226,59,46,0.24), rgba(242,117,26,0.30))",
        }}
      />
      <canvas ref={ref} className="absolute inset-0" />
      {/* grão */}
      <div className="grain absolute inset-0 mix-blend-overlay" />
      {/* vinheta */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(130% 100% at 50% 45%, transparent 42%, rgba(0,0,0,0.62) 100%)",
        }}
      />
    </div>
  );
}