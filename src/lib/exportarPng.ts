import { calcularCamadas, INGREDIENTES, PALCO_PROPORCAO } from "@/data/ingredientes";
import { filtroCamada, posLuz, type Paleta } from "@/data/burger";
import type { EstadoBurger } from "@/components/BurgerCamadas";

const carregar = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.decoding = "sync";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("falha ao carregar ingrediente"));
    img.src = src;
  });

function rgba(hex: string, alpha: number) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/**
 * Compõe o palco em PNG usando exatamente a mesma geometria da tela.
 * Tudo roda no cliente: nenhuma imagem ou dado é enviado a servidor.
 */
export async function exportarPalco(estado: EstadoBurger, paleta: Paleta) {
  const W = 1200;
  const H = Math.round(W / PALCO_PROPORCAO);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas indisponível");

  const visiveis = INGREDIENTES.map((i, idx) => ({ i, idx })).filter(
    ({ i }) => !estado.ocultas.includes(i.id),
  );
  const imagens = await Promise.all(visiveis.map(({ i }) => carregar(i.src)));
  const camadas = calcularCamadas(estado.desmontar, estado.zoom, PALCO_PROPORCAO);
  const camadasVisiveis = visiveis.map(({ idx }) => camadas[idx]);
  const l = posLuz(estado.luz);

  ctx.fillStyle = "#0b0704";
  ctx.fillRect(0, 0, W, H);

  const halo = ctx.createRadialGradient((l.x / 100) * W, (l.y / 100) * H, 0, (l.x / 100) * W, (l.y / 100) * H, H * 0.58);
  halo.addColorStop(0, rgba(paleta.glow, 0.1 + (estado.brilho / 100) * 0.48));
  halo.addColorStop(1, rgba(paleta.glow, 0));
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, W, H);

  camadasVisiveis.forEach((c, i) => {
    const img = imagens[i];
    const w = (c.w / 100) * W;
    const h = (c.h / 100) * H;
    const x = W / 2 + (c.desvio / 100) * W;
    const y = H - ((c.fundo + c.h) / 100) * H;
    const brilho = 1 + Math.cos(((estado.luz - 90) * Math.PI) / 180) * (0.5 - (c.indice + 0.5) / 8) * 0.32;

    ctx.save();
    ctx.filter = filtroCamada(paleta, estado.contraste, estado.raioX, brilho);
    ctx.shadowColor = "rgba(0,0,0,0.6)";
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    ctx.translate(x, y + h / 2);
    ctx.rotate((c.giro * Math.PI) / 180);
    ctx.drawImage(img, -w / 2, -h / 2, w, h);
    ctx.restore();
  });

  if (estado.raioX) {
    ctx.save();
    ctx.globalCompositeOperation = "color";
    const tint = ctx.createLinearGradient(0, 0, W, H);
    tint.addColorStop(0, "#2ec4d6");
    tint.addColorStop(1, "#0b3a52");
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }

  if (estado.nomes) {
    ctx.save();
    ctx.font = "600 22px Poppins, system-ui, sans-serif";
    ctx.textBaseline = "middle";
    for (const camada of camadasVisiveis) {
      const y = H - (camada.centro / 100) * H;
      const largura = ctx.measureText(camada.nome).width + 30;
      const x = W - 40 - largura;
      ctx.strokeStyle = rgba(camada.cor, 0.8);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 52, y);
      ctx.lineTo(x - 10, y);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x - 8, y, 4, 0, Math.PI * 2);
      ctx.fillStyle = camada.cor;
      ctx.fill();
      ctx.beginPath();
      ctx.roundRect(x, y - 21, largura, 42, 21);
      ctx.fillStyle = "rgba(8,5,2,0.88)";
      ctx.fill();
      ctx.strokeStyle = rgba(camada.cor, 0.45);
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = "#f8ecdc";
      ctx.fillText(camada.nome, x + 15, y + 1);
    }
    ctx.restore();
  }

  ctx.save();
  ctx.font = "700 24px Poppins, system-ui, sans-serif";
  ctx.fillStyle = rgba(paleta.glow, 0.92);
  ctx.fillText("BRAVA BURGER", 42, H - 46);
  ctx.font = "400 16px Poppins, system-ui, sans-serif";
  ctx.fillStyle = "rgba(203,182,156,0.78)";
  ctx.fillText(
    `estúdio do lanche · ${estado.desmontar > 12 ? "vista explodida" : "montado"} · paleta ${paleta.nome.toLowerCase()}`,
    42,
    H - 20,
  );
  ctx.textAlign = "right";
  ctx.fillStyle = "rgba(154,134,114,0.65)";
  ctx.font = "400 14px Poppins, system-ui, sans-serif";
  ctx.fillText("modelo ilustrativo · ingredientes reais", W - 42, H - 20);
  ctx.restore();

  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/png"));
  if (!blob) throw new Error("falha ao gerar arquivo");
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `brava-burger-${estado.desmontar > 12 ? "desmontado" : "montado"}-${paleta.id}.png`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return a.download;
}