import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationFrame, useReducedMotion } from "framer-motion";
import { BurgerCamadas, type EstadoBurger } from "@/components/BurgerCamadas";
import { INGREDIENTES, type IngredienteId } from "@/data/ingredientes";
import { PALETAS } from "@/data/burger";
import { BotaoControle, Segmentado, Slider, Toggle } from "@/components/Controles";
import {
  IconArrowRight,
  IconDice,
  IconDownload,
  IconEye,
  IconEyeOff,
  IconFlame,
  IconRefresh,
  IconSliders,
  IconStar,
} from "@/components/Icons";
import { config } from "@/lib/config";
import { exportarPalco } from "@/lib/exportarPng";
import { useUI } from "@/store/ui";
import { tocar } from "@/lib/som";

const PADRAO = {
  desmontar: 0,
  zoom: 100,
  luz: 315,
  brilho: 55,
  fumaca: 40,
  contraste: 104,
  angulo: -5,
  velocidade: 26,
  grelha: false,
  raioX: false,
  nomes: false,
  paletaId: "brasa",
};

type Ajustes = typeof PADRAO;
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function Hero() {
  const [aj, setAj] = useState<Ajustes>(PADRAO);
  const [resetKey, setResetKey] = useState(0);
  const [destaque, setDestaque] = useState<IngredienteId | null>(null);
  const [camadasOcultas, setCamadasOcultas] = useState<IngredienteId[]>([]);
  const rotRef = useRef({ x: PADRAO.angulo, y: 0 });
  const somLigado = useUI((s) => s.somLigado);

  const set = useCallback(<K extends keyof Ajustes>(k: K, v: Ajustes[K]) => {
    setAj((s) => ({ ...s, [k]: v }));
  }, []);

  const paleta = useMemo(
    () => PALETAS.find((p) => p.id === aj.paletaId) ?? PALETAS[0],
    [aj.paletaId],
  );

  const estado: EstadoBurger = {
    desmontar: aj.desmontar,
    zoom: aj.zoom,
    luz: aj.luz,
    brilho: aj.brilho,
    fumaca: aj.fumaca,
    contraste: aj.contraste,
    grelha: aj.grelha,
    raioX: aj.raioX,
    nomes: aj.nomes,
    destaque,
    ocultas: camadasOcultas,
    paleta,
    rotX: rotRef.current.x,
    rotY: rotRef.current.y,
  };

  const info = destaque ? INGREDIENTES.find((i) => i.id === destaque) : null;

  const alternarCamada = (id: IngredienteId) => {
    setCamadasOcultas((atual) =>
      atual.includes(id) ? atual.filter((x) => x !== id) : [...atual, id],
    );
    tocar("clique", somLigado);
  };

  const desmontarTudo = () => {
    setAj((s) => ({
      ...s,
      desmontar: s.desmontar > 50 ? 0 : 100,
      nomes: true,
    }));
    setResetKey((k) => k + 1);
    tocar("clique", somLigado);
  };

  const resetar = () => {
    setAj(PADRAO);
    setDestaque(null);
    setCamadasOcultas([]);
    setResetKey((k) => k + 1);
    tocar("clique", somLigado);
  };

  const randomizar = () => {
    const r = (a: number, b: number) => Math.round(a + Math.random() * (b - a));
    setAj({
      desmontar: Math.random() > 0.4 ? r(35, 100) : 0,
      zoom: r(85, 120),
      luz: r(0, 360),
      brilho: r(25, 100),
      fumaca: r(0, 100),
      contraste: r(90, 138),
      angulo: r(-20, 16),
      velocidade: r(-80, 80),
      grelha: Math.random() > 0.7,
      raioX: Math.random() > 0.85,
      nomes: Math.random() > 0.4,
      paletaId: PALETAS[r(0, PALETAS.length - 1)].id,
    });
    setResetKey((k) => k + 1);
    tocar("clique", somLigado);
  };

  const baixar = async () => {
    const notificar = useUI.getState().notificar;
    try {
      const nome = await exportarPalco(estado, paleta);
      notificar({
        titulo: "Foto exportada",
        descricao: `${nome} salvo com os ajustes atuais.`,
        tom: "sucesso",
      });
      tocar("sucesso", somLigado);
    } catch {
      notificar({
        titulo: "Não foi possível exportar",
        descricao: "Seu navegador bloqueou a geração da imagem.",
        tom: "alerta",
      });
    }
  };

  return (
    <section id="inicio" className="relative z-10 px-4 pt-28 pb-10 sm:px-6 lg:pt-32">
      <div className="mx-auto grid max-w-7xl items-center gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,1fr)] lg:gap-6">
        {/* -------------------------- Coluna de texto ------------------------- */}
        <div className="order-2 lg:order-1">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 0.84, 0.28, 1] }}
            className="inline-flex items-center gap-2.5 rounded-full border border-ember-500/35 bg-brasa-900/70 py-1.5 pr-4 pl-1.5 backdrop-blur"
          >
            <span className="grid h-6 w-6 place-items-center rounded-full bg-gradient-to-br from-gold-300 to-ember-600 text-brasa-950">
              <IconFlame width={13} height={13} />
            </span>
            <span className="text-[11px] font-semibold tracking-[0.2em] text-areia uppercase">
              Chapa acesa desde 2014{config.cidade ? ` · ${config.cidade}` : ""}
            </span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 26 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.08, ease: [0.16, 0.84, 0.28, 1] }}
            className="font-display mt-5 text-[clamp(2.9rem,8.4vw,5.6rem)] leading-[0.92] font-bold tracking-[-0.02em]"
          >
            <span className="block text-creme">Carne na</span>
            <span className="ember-text block">brasa de</span>
            <span className="block text-creme">
              verdade
              <span className="text-ember-500">.</span>
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.18 }}
            className="mt-6 max-w-xl text-[15.5px] leading-relaxed text-areia"
          >
            Blend moído no dia, pão brioche assado às 5h da manhã e queijo
            derretido na chapa na frente do cliente. Monte seu pedido no
            cardápio digital e finalize direto no WhatsApp —{" "}
            <span className="text-creme">sem cadastro, sem aplicativo</span>.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.26 }}
            className="mt-8 flex flex-wrap items-center gap-3"
          >
            <a
              href="#cardapio"
              className="group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full bg-gradient-to-r from-gold-400 via-ember-500 to-ember-600 px-7 py-3.5 text-[14px] font-semibold text-brasa-950 shadow-[0_14px_36px_-12px_rgba(242,117,26,0.85)] transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
            >
              <span className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/45 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
              Ver o cardápio
              <IconArrowRight width={17} height={17} />
            </a>
            <button
              type="button"
              onClick={desmontarTudo}
              className="inline-flex items-center gap-2 rounded-full border border-ember-500/45 bg-ember-500/10 px-6 py-3.5 text-[14px] font-semibold text-ember-300 backdrop-blur transition-colors hover:bg-ember-500/20 hover:text-creme"
            >
              <IconSliders width={16} height={16} />
              {aj.desmontar > 50 ? "Montar o lanche" : "Desmontar o lanche"}
            </button>
          </motion.div>

          <motion.dl
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.4 }}
            className="mt-10 grid max-w-lg grid-cols-3 gap-px overflow-hidden rounded-2xl border border-brasa-700 bg-brasa-700"
          >
            {[
              { v: "8", l: "ingredientes reais", estrela: false },
              { v: "4,9", l: "1.284 avaliações", estrela: true },
              { v: "18 min", l: "tempo médio" },
            ].map((s) => (
              <div key={s.l} className="bg-brasa-900/85 px-3 py-4 text-center">
                <dt className="font-display flex items-center justify-center gap-1 text-2xl font-bold text-gold-300">
                  {s.v}
                  {s.estrela && <IconStar className="text-gold-400" width={15} height={15} />}
                </dt>
                <dd className="mt-1 text-[10.5px] tracking-[0.12em] text-cinza-quente uppercase">
                  {s.l}
                </dd>
              </div>
            ))}
          </motion.dl>
        </div>

        {/* ------------------------ Palco + controles ------------------------- */}
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.9, delay: 0.1, ease: [0.16, 0.84, 0.28, 1] }}
          className="order-1 lg:order-2"
        >
          <div className="relative overflow-hidden rounded-[28px] border border-brasa-700 bg-gradient-to-b from-brasa-850/90 to-brasa-950/90 shadow-[0_40px_90px_-40px_rgba(0,0,0,0.9)] backdrop-blur-sm">
            <Palco
              aj={aj}
              resetKey={resetKey}
              rotRef={rotRef}
              onDestaque={setDestaque}
              estado={(rot) => ({ ...estado, rotX: rot.x, rotY: rot.y })}
            />

            {/* ficha do ingrediente em foco */}
            <div className="relative h-[46px] border-t border-brasa-700 bg-brasa-950/70 px-4">
              <AnimatePresence mode="wait">
                {info ? (
                  <motion.div
                    key={info.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.18 }}
                    className="flex h-full items-center gap-2.5"
                  >
                    <span
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ background: info.cor, boxShadow: `0 0 10px ${info.cor}` }}
                    />
                    <p className="min-w-0 text-[12px] leading-tight">
                      <span className="font-semibold text-creme">{info.nome}</span>
                      <span className="ml-2 text-cinza-quente">{info.nota}</span>
                    </p>
                  </motion.div>
                ) : (
                  <motion.p
                    key="dica"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex h-full items-center text-[11.5px] text-cinza-quente"
                  >
                    Toque ou passe o mouse em cada camada para conhecer o ingrediente.
                  </motion.p>
                )}
              </AnimatePresence>
            </div>

            {/* atalhos de camada: destaque e visibilidade */}
            <div className="border-t border-brasa-700 bg-brasa-900/50 px-4 py-2.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-semibold tracking-[0.16em] text-cinza-quente uppercase">
                  Camadas · toque no nome para destacar
                </span>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setCamadasOcultas([])}
                    className="rounded-full border border-brasa-600 px-2 py-0.5 text-[9.5px] font-semibold text-cinza-quente transition-colors hover:border-verde-500/50 hover:text-verde-500"
                  >
                    Mostrar todas
                  </button>
                  <button
                    type="button"
                    onClick={() => setCamadasOcultas(INGREDIENTES.map((i) => i.id))}
                    className="rounded-full border border-brasa-600 px-2 py-0.5 text-[9.5px] font-semibold text-cinza-quente transition-colors hover:border-chili-500/50 hover:text-chili-500"
                  >
                    Ocultar
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {INGREDIENTES.map((ing) => {
                  const ativo = destaque === ing.id;
                  const oculto = camadasOcultas.includes(ing.id);
                  return (
                    <div
                      key={ing.id}
                      className={`flex items-center overflow-hidden rounded-full border transition-all duration-200 ${
                        oculto
                          ? "border-brasa-700 bg-brasa-950/40"
                          : ativo
                            ? "border-creme/45 bg-creme/10"
                            : "border-brasa-600 bg-brasa-950/50 hover:border-ember-500/40"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setDestaque(ativo ? null : ing.id)}
                        onPointerEnter={() => setDestaque(ing.id)}
                        onPointerLeave={() => setDestaque(null)}
                        onFocus={() => setDestaque(ing.id)}
                        onBlur={() => setDestaque(null)}
                        aria-pressed={ativo}
                        className="flex items-center gap-1.5 py-1 pr-1.5 pl-2 text-[10px] font-medium"
                      >
                        <span
                          className="h-1.5 w-1.5 shrink-0 rounded-full transition-opacity"
                          style={{ background: ing.cor, opacity: oculto ? 0.25 : 1 }}
                        />
                        <span
                          className={oculto ? "text-cinza-quente/55 line-through" : ativo ? "text-creme" : "text-cinza-quente"}
                        >
                          {ing.nome}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => alternarCamada(ing.id)}
                        aria-label={`${oculto ? "Mostrar" : "Ocultar"} ${ing.nome}`}
                        aria-pressed={!oculto}
                        title={oculto ? `Mostrar ${ing.nome}` : `Ocultar ${ing.nome}`}
                        className={`grid h-6 w-6 place-items-center border-l transition-colors ${
                          oculto
                            ? "border-brasa-700 text-cinza-quente/60 hover:text-verde-500"
                            : "border-brasa-700/80 text-cinza-quente hover:text-chili-500"
                        }`}
                      >
                        {oculto ? <IconEyeOff width={12} height={12} /> : <IconEye width={12} height={12} />}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* ---------------------- Painel de controles --------------------- */}
            <div className="border-t border-brasa-700 bg-brasa-950/70 p-4">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-2 text-[11px] font-bold tracking-[0.22em] text-creme uppercase">
                  <IconSliders width={15} height={15} className="text-ember-400" />
                  Estúdio do lanche
                </h2>
                <span className="text-[10px] tracking-wide text-cinza-quente">
                  {INGREDIENTES.length} camadas montadas ao vivo
                </span>
              </div>

              <div className="grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-4">
                <Slider rotulo="Desmontar" valor={aj.desmontar} min={0} max={100} sufixo="%" onChange={(v) => set("desmontar", v)} />
                <Slider rotulo="Zoom" valor={aj.zoom} min={70} max={135} sufixo="%" onChange={(v) => set("zoom", v)} />
                <Slider rotulo="Luz" valor={aj.luz} min={0} max={360} sufixo="°" onChange={(v) => set("luz", v)} />
                <Slider rotulo="Brilho" valor={aj.brilho} min={0} max={100} onChange={(v) => set("brilho", v)} />
                <Slider rotulo="Fumaça" valor={aj.fumaca} min={0} max={100} onChange={(v) => set("fumaca", v)} />
                <Slider rotulo="Contraste" valor={aj.contraste} min={60} max={160} sufixo="%" onChange={(v) => set("contraste", v)} />
                <Slider rotulo="Câmera" valor={aj.angulo} min={-26} max={22} sufixo="°" onChange={(v) => set("angulo", v)} />
                <Slider rotulo="Balanço" valor={aj.velocidade} min={-100} max={100} onChange={(v) => set("velocidade", v)} />
              </div>

              <div className="mt-3 grid gap-2 min-[430px]:grid-cols-3">
                <Toggle rotulo="Grelha" ativo={aj.grelha} onChange={(v) => set("grelha", v)} />
                <Toggle rotulo="Raio-X" ativo={aj.raioX} onChange={(v) => set("raioX", v)} />
                <Toggle rotulo="Nomes" ativo={aj.nomes} onChange={(v) => set("nomes", v)} />
              </div>

              <div className="mt-3">
                <span className="mb-1.5 block text-[10.5px] font-semibold tracking-[0.16em] text-cinza-quente uppercase">
                  Paleta
                </span>
                <Segmentado
                  ariaLabel="Paleta de cores das camadas"
                  valor={aj.paletaId}
                  onChange={(v) => set("paletaId", v)}
                  opcoes={PALETAS.map((p) => ({
                    valor: p.id,
                    rotulo: p.nome,
                    cor: p.glow,
                  }))}
                />
              </div>

              <div className="mt-3 flex gap-2">
                <BotaoControle onClick={resetar} icone={<IconRefresh width={14} height={14} />}>
                  Resetar
                </BotaoControle>
                <BotaoControle onClick={randomizar} icone={<IconDice width={14} height={14} />}>
                  Aleatório
                </BotaoControle>
                <BotaoControle tom="ouro" onClick={baixar} icone={<IconDownload width={14} height={14} />}>
                  Baixar PNG
                </BotaoControle>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------------ */
/*  Palco isolado: a animação de 60 fps fica fora da árvore dos controles.    */
/* ------------------------------------------------------------------------ */

type PalcoProps = {
  aj: Ajustes;
  resetKey: number;
  rotRef: React.RefObject<{ x: number; y: number }>;
  onDestaque: (id: IngredienteId | null) => void;
  estado: (rot: { x: number; y: number }) => EstadoBurger;
};

function Palco({ aj, resetKey, rotRef, onDestaque, estado }: PalcoProps) {
  const [rot, setRot] = useState({ x: PADRAO.angulo, y: 0 });
  const [arrastando, setArrastando] = useState(false);
  const ponteiro = useRef({ x: 0, y: 0 });
  const arrasto = useRef({ ativo: false, x: 0, y: 0, yaw: 0, pitch: 0 });
  const fase = useRef(0);
  const reduzir = useReducedMotion();

  useEffect(() => {
    arrasto.current = { ativo: false, x: 0, y: 0, yaw: 0, pitch: 0 };
    ponteiro.current = { x: 0, y: 0 };
    fase.current = 0;
    setArrastando(false);
  }, [resetKey]);

  useAnimationFrame((_, delta) => {
    const d = Math.min(delta, 48) / 1000;
    fase.current += d * (aj.velocidade / 100) * 1.5;
    const amp = reduzir ? 0 : 11;
    const a = arrasto.current;
    const alvoY = clamp(
      a.yaw + ponteiro.current.x * (a.ativo ? 6 : 18) + Math.sin(fase.current) * amp,
      -46,
      46,
    );
    const alvoX = clamp(
      aj.angulo + a.pitch + ponteiro.current.y * (a.ativo ? -4 : -10) + (reduzir ? 0 : Math.cos(fase.current * 0.7) * 3),
      -34,
      30,
    );
    setRot((r) => {
      const k = a.ativo ? 0.22 : 0.09;
      const nx = r.x + (alvoX - r.x) * k;
      const ny = r.y + (alvoY - r.y) * k;
      if (Math.abs(nx - r.x) < 0.05 && Math.abs(ny - r.y) < 0.05) return r;
      const novo = { x: Math.round(nx * 2) / 2, y: Math.round(ny * 2) / 2 };
      rotRef.current = novo;
      return novo;
    });
  });

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    arrasto.current.ativo = true;
    arrasto.current.x = e.clientX;
    arrasto.current.y = e.clientY;
    setArrastando(true);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const a = arrasto.current;
    if (a.ativo) {
      a.yaw = clamp(a.yaw + (e.clientX - a.x) * 0.32, -40, 40);
      a.pitch = clamp(a.pitch + (e.clientY - a.y) * 0.18, -20, 20);
      a.x = e.clientX;
      a.y = e.clientY;
    }
    ponteiro.current = {
      x: clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1),
      y: clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1),
    };
  };

  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    arrasto.current.ativo = false;
    setArrastando(false);
    e.currentTarget.releasePointerCapture?.(e.pointerId);
  };

  return (
    <div
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onPointerLeave={() => {
        ponteiro.current = { x: 0, y: 0 };
      }}
      className={`relative aspect-[5/6] w-full touch-pan-y select-none ${
        arrastando ? "cursor-grabbing" : "cursor-grab"
      }`}
      style={{
        background:
          "radial-gradient(72% 62% at 50% 44%, rgba(242,117,26,0.10), transparent 72%)",
      }}
    >
      <BurgerCamadas
        estado={estado(rot)}
        arrastando={arrastando}
        onDestaque={onDestaque}
        onCamada={onDestaque}
      />

      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-full border border-brasa-700 bg-brasa-950/70 px-3 py-1.5 backdrop-blur">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-verde-500" />
        <span className="text-[10px] font-semibold tracking-[0.18em] text-areia uppercase">
          Modelo ao vivo
        </span>
      </div>
      <div className="pointer-events-none absolute right-3 bottom-3 rounded-full border border-brasa-700 bg-brasa-950/70 px-3 py-1.5 text-[10px] tracking-wide text-cinza-quente backdrop-blur">
        {aj.desmontar > 50 ? "camadas separadas" : "arraste para girar"}
      </div>
    </div>
  );
}