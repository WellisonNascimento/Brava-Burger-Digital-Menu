/**
 * Feedback sonoro minimalista (WebAudio, sem arquivos externos).
 * Desligado por padrão — o usuário liga em um único controle visível na navbar.
 * Cada som está amarrado a algo que acontece na tela.
 */

let ctx: AudioContext | null = null;

const obterCtx = () => {
  if (typeof window === "undefined") return null;
  const AC =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AC) return null;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
};

function tone(
  freq: number,
  dur: number,
  tipo: OscillatorType,
  ganho: number,
  slide = 0,
) {
  const ac = obterCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = tipo;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slide) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freq + slide),
      ac.currentTime + dur,
    );
  }
  g.gain.setValueAtTime(0.0001, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(ganho, ac.currentTime + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(g).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur + 0.02);
}

function ruido(dur: number, ganho: number, corte: number) {
  const ac = obterCtx();
  if (!ac) return;
  const frames = Math.floor(ac.sampleRate * dur);
  const buf = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < frames; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / frames) ** 2;
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filtro = ac.createBiquadFilter();
  filtro.type = "bandpass";
  filtro.frequency.value = corte;
  filtro.Q.value = 0.9;
  const g = ac.createGain();
  g.gain.value = ganho;
  src.connect(filtro).connect(g).connect(ac.destination);
  src.start();
}

export const sons = {
  /** Item entra no carrinho: chiado curto de chapa + nota ascendente. */
  adicionar() {
    ruido(0.22, 0.06, 2600);
    tone(520, 0.16, "triangle", 0.07, 220);
  },
  remover() {
    tone(320, 0.14, "sine", 0.05, -120);
  },
  abrir() {
    tone(240, 0.18, "sine", 0.045, 160);
  },
  clique() {
    tone(680, 0.05, "square", 0.025);
  },
  sucesso() {
    tone(523, 0.12, "triangle", 0.06);
    setTimeout(() => tone(784, 0.22, "triangle", 0.06), 110);
  },
};

export function tocar(nome: keyof typeof sons, ligado: boolean) {
  if (!ligado) return;
  try {
    sons[nome]();
  } catch {
    /* áudio nunca pode quebrar a experiência */
  }
}