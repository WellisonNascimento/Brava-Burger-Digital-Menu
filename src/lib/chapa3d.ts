import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Raycaster,
  Scene,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  Vector3,
  WebGLRenderer,
} from "three";
import { INGREDIENTES, type IngredienteId } from "@/data/ingredientes";

/**
 * Cena 3D do hero: as oito fotografias recortadas viram planos num espaço
 * real. A rolagem desmonta o lanche (vista explodida com profundidade), o
 * mouse orbita a câmera e faíscas sobem da chapa.
 *
 * Tudo é imperativo e fora do React: um único requestAnimationFrame que
 * pausa quando o hero sai da tela ou a aba fica oculta.
 */

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const suave = (t: number) => t * t * (3 - 2 * t);

/** Unidades de mundo por ponto de "largura" do ingrediente. */
const ESCALA = 0.04;
const GAP = 0.28;

/**
 * Como cada foto se encaixa no lanche montado.
 *  · visivel — fração da altura que fica à mostra antes da camada de cima
 *    (o resto é coberto, como num lanche de verdade);
 *  · deitar — inclinação em radianos. Tomate, cebola e alface foram
 *    fotografados de frente: montados, eles "deitam" e só a borda aparece;
 *    ao desmontar, giram de frente para a câmera.
 */
const ENCAIXE: Record<IngredienteId, { visivel: number; deitar: number }> = {
  "pao-base": { visivel: 0.56, deitar: 0 },
  carne: { visivel: 0.6, deitar: 0 },
  queijo: { visivel: 0.3, deitar: 0 },
  bacon: { visivel: 0.42, deitar: 0.55 },
  cebola: { visivel: 0.55, deitar: 1.22 },
  tomate: { visivel: 0.5, deitar: 1.18 },
  alface: { visivel: 0.42, deitar: 0.95 },
  "pao-topo": { visivel: 1, deitar: 0 },
};
const DIST_CAMERA = 13;
const FOV = 30;

type Camada = {
  mesh: Mesh<PlaneGeometry, MeshBasicMaterial>;
  vinco: Mesh<PlaneGeometry, MeshBasicMaterial> | null;
  w: number;
  h: number;
  /** altura aparente quando montada (já inclinada) */
  hMontado: number;
  deitar: number;
  baseMontado: number;
  baseExplodido: number;
  lado: 1 | -1;
  peso: number;
  elevar: number;
};

export type OpcoesChapa = {
  container: HTMLElement;
  rotulos: (HTMLElement | null)[];
  /** progresso de rolagem do hero, 0–1 */
  progresso: () => number;
  onPronto?: () => void;
  onFalha?: () => void;
};

export function suportaWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

function texturaRadial(stops: [number, string][], tamanho = 256) {
  const c = document.createElement("canvas");
  c.width = c.height = tamanho;
  const ctx = c.getContext("2d")!;
  const g = ctx.createRadialGradient(tamanho / 2, tamanho / 2, 0, tamanho / 2, tamanho / 2, tamanho / 2);
  for (const [p, cor] of stops) g.addColorStop(p, cor);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, tamanho, tamanho);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  return t;
}

export class Chapa3D {
  private o: OpcoesChapa;
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 100);
  private pivo = new Group();
  private lanche = new Group();
  private camadas: Camada[] = [];
  private brilho!: Mesh;
  private sombra!: Mesh;
  private faiscas!: Points;
  private faiscaDados: { v: number; vida: number; max: number; deriva: number }[] = [];
  private raycaster = new Raycaster();
  private mouse = new Vector2(0, 0);
  private mouseSuave = new Vector2(0, 0);
  private mouseNdc = new Vector2(9, 9);
  private explodir = 0;
  /** segundos desde que as texturas carregaram — dirige a montagem inicial */
  private intro = -1;
  private hover = -1;
  private raf = 0;
  private visivel = true;
  private ultimo = 0;
  private tempo = 0;
  private largura = 1;
  private altura = 1;
  private obs: IntersectionObserver;
  private ro: ResizeObserver;
  private tmp = new Vector3();
  private toque = window.matchMedia("(hover: none)").matches;

  constructor(o: OpcoesChapa) {
    this.o = o;
    this.renderer = new WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);
    const el = this.renderer.domElement;
    el.style.display = "block";
    el.style.width = "100%";
    el.style.height = "100%";
    el.setAttribute("aria-hidden", "true");
    o.container.appendChild(el);

    this.camera.position.set(0, 1.1, DIST_CAMERA);
    this.camera.lookAt(0, 0, 0);
    this.scene.add(this.pivo);
    this.pivo.add(this.lanche);

    this.montarChapa();
    this.montarCamadas();
    this.montarFaiscas();

    this.ro = new ResizeObserver(() => this.redimensionar());
    this.ro.observe(o.container);
    this.redimensionar();

    this.obs = new IntersectionObserver(([e]) => {
      this.visivel = e.isIntersecting;
      if (this.visivel) this.iniciar();
      else this.parar();
    });
    this.obs.observe(o.container);

    window.addEventListener("pointermove", this.onPointer, { passive: true });
    document.addEventListener("visibilitychange", this.onVis);
    el.addEventListener("webglcontextlost", this.onPerda);
    this.iniciar();
  }

  /* ----------------------------- construção ----------------------------- */

  private montarChapa() {
    // Calor da chapa: um anel quente que vaza por baixo do lanche.
    const brilhoTex = texturaRadial([
      [0, "rgba(255,170,60,0.55)"],
      [0.35, "rgba(242,120,30,0.28)"],
      [0.7, "rgba(200,60,20,0.08)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    this.brilho = new Mesh(
      new CircleGeometry(3.4, 64),
      new MeshBasicMaterial({
        map: brilhoTex,
        transparent: true,
        blending: AdditiveBlending,
        depthTest: false,
        depthWrite: false,
      }),
    );
    this.brilho.rotation.x = -Math.PI / 2;
    this.brilho.renderOrder = 1;
    this.lanche.add(this.brilho);

    const sombraTex = texturaRadial([
      [0, "rgba(0,0,0,0.85)"],
      [0.5, "rgba(0,0,0,0.45)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    this.sombra = new Mesh(
      new CircleGeometry(1.9, 48),
      new MeshBasicMaterial({ map: sombraTex, transparent: true, depthTest: false, depthWrite: false }),
    );
    this.sombra.rotation.x = -Math.PI / 2;
    this.sombra.renderOrder = 2;
    this.lanche.add(this.sombra);
  }

  private montarCamadas() {
    const loader = new TextureLoader();
    const aniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
    // Vinco escuro onde uma camada encosta na outra (oclusão de contato).
    const vincoTex = texturaRadial([
      [0, "rgba(0,0,0,0.75)"],
      [0.45, "rgba(0,0,0,0.38)"],
      [1, "rgba(0,0,0,0)"],
    ]);
    let carregadas = 0;
    let accM = 0;
    let accE = 0;

    INGREDIENTES.forEach((ing, i) => {
      const w = ing.largura * ESCALA;
      const h = w / ing.aspecto;
      const { visivel, deitar } = ENCAIXE[ing.id];
      const hMontado = h * Math.cos(deitar);
      const tex = loader.load(
        ing.src,
        () => {
          carregadas += 1;
          if (carregadas === INGREDIENTES.length) {
            this.intro = 0;
            this.o.onPronto?.();
          }
        },
        undefined,
        () => this.o.onFalha?.(),
      );
      tex.colorSpace = SRGBColorSpace;
      tex.anisotropy = aniso;
      const mesh = new Mesh(
        new PlaneGeometry(w, h),
        new MeshBasicMaterial({
          map: tex,
          transparent: true,
          alphaTest: 0.01,
          depthTest: false,
          depthWrite: false,
          opacity: 0,
        }),
      );
      // A camada de cima cobre a de baixo, como no lanche de verdade.
      mesh.renderOrder = 10 + i * 2;
      mesh.userData.indice = i;
      this.lanche.add(mesh);

      let vinco: Camada["vinco"] = null;
      if (i > 0) {
        vinco = new Mesh(
          new PlaneGeometry(w * 0.98, 0.34),
          new MeshBasicMaterial({ map: vincoTex, transparent: true, depthTest: false, depthWrite: false, opacity: 0 }),
        );
        vinco.renderOrder = 9 + i * 2; // entre a camada de baixo e esta
        this.lanche.add(vinco);
      }

      this.camadas.push({
        mesh,
        vinco,
        w,
        h,
        hMontado,
        deitar,
        baseMontado: accM,
        baseExplodido: accE,
        lado: i % 2 === 0 ? 1 : -1,
        peso: 0.3 + 0.7 * (Math.abs(i - 3.5) / 3.5),
        elevar: 0,
      });
      accM += hMontado * visivel;
      accE += h * (1 + GAP);
    });
  }

  private montarFaiscas() {
    const n = window.innerWidth < 768 ? 70 : 150;
    const pos = new Float32Array(n * 3);
    const cor = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      this.faiscaDados.push(this.novaFaisca(pos, i, true));
    }
    const geo = new BufferGeometry();
    geo.setAttribute("position", new BufferAttribute(pos, 3));
    geo.setAttribute("color", new BufferAttribute(cor, 3));
    const ponto = texturaRadial(
      [
        [0, "rgba(255,255,255,1)"],
        [0.25, "rgba(255,255,255,0.8)"],
        [1, "rgba(255,255,255,0)"],
      ],
      64,
    );
    this.faiscas = new Points(
      geo,
      new PointsMaterial({
        size: 0.075,
        map: ponto,
        vertexColors: true,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        depthTest: false,
      }),
    );
    this.faiscas.renderOrder = 40;
    this.pivo.add(this.faiscas);
  }

  private novaFaisca(pos: Float32Array, i: number, inicial = false) {
    const ang = Math.random() * Math.PI * 2;
    const r = 0.4 + Math.random() * 2.6;
    pos[i * 3] = Math.cos(ang) * r;
    pos[i * 3 + 1] = inicial ? -2.4 + Math.random() * 6.5 : -2.4 + Math.random() * 0.4;
    pos[i * 3 + 2] = Math.sin(ang) * r * 0.6;
    const max = 2.5 + Math.random() * 3.5;
    return {
      v: 0.35 + Math.random() * 0.75,
      vida: inicial ? Math.random() * max : 0,
      max,
      deriva: (Math.random() - 0.5) * 0.4,
    };
  }

  /* ------------------------------- eventos ------------------------------ */

  private onPointer = (e: PointerEvent) => {
    const r = this.o.container.getBoundingClientRect();
    if (e.clientY < r.top || e.clientY > r.bottom) return;
    this.mouse.set(
      clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1),
      clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1),
    );
    this.mouseNdc.set(this.mouse.x, -this.mouse.y);
  };

  private onVis = () => (document.hidden ? this.parar() : this.iniciar());

  private onPerda = (e: Event) => {
    e.preventDefault();
    this.parar();
    this.o.onFalha?.();
  };

  private redimensionar() {
    const r = this.o.container.getBoundingClientRect();
    this.largura = Math.max(1, r.width);
    this.altura = Math.max(1, r.height);
    const dpr = Math.min(window.devicePixelRatio || 1, this.largura < 768 ? 1.5 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(this.largura, this.altura, false);
    this.camera.aspect = this.largura / this.altura;
    this.camera.updateProjectionMatrix();
  }

  private iniciar() {
    if (this.raf || !this.visivel || document.hidden) return;
    this.ultimo = performance.now();
    this.raf = requestAnimationFrame(this.quadro);
  }

  private parar() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /* -------------------------------- quadro ------------------------------ */

  private quadro = (agora: number) => {
    this.raf = requestAnimationFrame(this.quadro);
    const dt = Math.min(0.05, (agora - this.ultimo) / 1000);
    this.ultimo = agora;
    this.tempo += dt;

    const aspecto = this.largura / this.altura;
    const lateral = aspecto > 1.15; // texto ao lado (desktop) ou embaixo (retrato)
    const visivelH = 2 * DIST_CAMERA * Math.tan((FOV / 2) * (Math.PI / 180));
    const visivelW = visivelH * aspecto;

    // Rolagem → desmontar, com amortecimento para não "pular".
    const p = this.o.progresso();
    const alvo = suave(clamp((p - 0.06) / 0.58));
    this.explodir = lerp(this.explodir, alvo, 1 - Math.exp(-dt * 7));
    const e = this.explodir;

    this.mouseSuave.lerp(this.mouse, 1 - Math.exp(-dt * 4));

    // Enquadramento
    const estreito = this.largura < 640;
    const caber = lateral ? 1 : Math.min(1, (visivelW * 0.72) / 3.4);
    // o enquadramento encolhe um pouco antes das camadas, para a tampa não sair da tela
    const enquadrar = suave(clamp(e * 1.35));
    const escala = caber * lerp(lateral ? 1.12 : 1.05, lateral ? 0.5 : estreito ? 0.4 : 0.46, enquadrar);
    const x = lateral ? lerp(visivelW * 0.2, 0, enquadrar) : 0;
    const y = lateral ? lerp(-0.1, 0.4, enquadrar) : lerp(1.55, 0.5, enquadrar);
    const afastar = estreito ? 0.12 : 0.42;
    this.pivo.position.set(x, y, 0);
    this.pivo.scale.setScalar(escala);
    const respira = Math.sin(this.tempo * 0.6) * 0.05;
    this.pivo.rotation.y = lerp(-0.16, 0.3, e) + this.mouseSuave.x * 0.24 + respira;
    this.pivo.rotation.x = this.mouseSuave.y * 0.07;

    // Hover (só com mouse e com as camadas já afastadas)
    let hover = -1;
    if (!this.toque && e > 0.55 && Math.abs(this.mouseNdc.x) <= 1) {
      this.raycaster.setFromCamera(this.mouseNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.camadas.map((c) => c.mesh), false);
      if (hits.length) {
        hits.sort((a, b) => b.object.renderOrder - a.object.renderOrder);
        hover = hits[0].object.userData.indice as number;
      }
    }
    this.hover = hover;
    this.o.container.style.cursor = hover >= 0 ? "pointer" : "";

    // Camadas
    if (this.intro >= 0) this.intro += dt;
    const n = this.camadas.length;
    // Centraliza pela extensão real da pilha (as camadas desmontam em tempos diferentes).
    let topo = -Infinity;
    let fundoPilha = Infinity;
    const brutos = this.camadas.map((c, i) => {
      const ei = suave(clamp(e * 1.45 - ((n - 1 - i) / (n - 1)) * 0.45));
      const hAtual = lerp(c.hMontado, c.h, ei);
      const meio = lerp(c.baseMontado, c.baseExplodido, ei) + hAtual / 2;
      topo = Math.max(topo, meio + hAtual / 2);
      fundoPilha = Math.min(fundoPilha, meio - hAtual / 2);
      return { ei, hAtual, meio };
    });
    const centro = (topo + fundoPilha) / 2;
    const alturaAtual = topo - fundoPilha;
    this.camadas.forEach((c, i) => {
      // Desmonta de cima para baixo: a tampa sai primeiro, a base por último.
      const { ei, hAtual, meio } = brutos[i];
      c.elevar = lerp(c.elevar, hover === i ? 1 : 0, 1 - Math.exp(-dt * 10));

      // Montagem inicial: cada ingrediente cai na chapa, da base à tampa.
      const d = this.intro < 0 ? 0 : clamp((this.intro - 0.2 - i * 0.13) / 0.55);
      const cair = 1 - (1 - d) ** 3;
      const quique = Math.sin(Math.PI * clamp((d - 0.62) / 0.38)) * 0.07;

      const flutua = Math.sin(this.tempo * 1.1 + i * 0.8) * 0.04 * ei;
      const y = meio - centro + flutua + (1 - cair) * 3.2;
      c.mesh.position.set(
        ei * afastar * c.lado * c.peso + c.elevar * 0.22 * c.lado,
        y,
        ei * (i - 3.5) * 0.34 + c.elevar * 0.5,
      );
      c.mesh.rotation.x = -c.deitar * (1 - ei);
      c.mesh.rotation.z = ei * 0.065 * c.lado * c.peso;
      const s = 1 + c.elevar * 0.06;
      c.mesh.scale.set(s * (1 + quique * 0.5), s * (1 - quique), s);
      c.mesh.material.opacity = clamp(d * 4);

      if (c.vinco) {
        c.vinco.position.set(c.mesh.position.x, y - hAtual / 2 + 0.02, c.mesh.position.z - 0.01);
        c.vinco.rotation.z = c.mesh.rotation.z;
        c.vinco.material.opacity = (1 - ei) * clamp((d - 0.7) / 0.3) * 0.9;
      }
    });

    // Chapa sob o lanche
    const fundo = -alturaAtual / 2 - 0.04;
    this.brilho.position.y = fundo;
    this.sombra.position.y = fundo + 0.01;
    const pulsar = 0.85 + Math.sin(this.tempo * 1.7) * 0.08;
    (this.brilho.material as MeshBasicMaterial).opacity = pulsar * lerp(1, 0.55, e);
    (this.sombra.material as MeshBasicMaterial).opacity = lerp(1, 0.35, e);

    this.atualizarFaiscas(dt);
    this.renderer.render(this.scene, this.camera);
    this.posicionarRotulos(e);
  };

  private atualizarFaiscas(dt: number) {
    const geo = this.faiscas.geometry;
    const pos = geo.getAttribute("position") as BufferAttribute;
    const cor = geo.getAttribute("color") as BufferAttribute;
    const P = pos.array as Float32Array;
    const C = cor.array as Float32Array;
    for (let i = 0; i < this.faiscaDados.length; i++) {
      const f = this.faiscaDados[i];
      f.vida += dt;
      if (f.vida > f.max) {
        this.faiscaDados[i] = this.novaFaisca(P, i);
        continue;
      }
      P[i * 3] += (f.deriva + Math.sin(this.tempo * 2 + i) * 0.15) * dt;
      P[i * 3 + 1] += f.v * dt;
      const t = f.vida / f.max;
      const a = Math.sin(Math.PI * t) * 0.9;
      // brasa: amarelo → laranja → apaga (aditivo, então preto = invisível)
      C[i * 3] = a;
      C[i * 3 + 1] = a * lerp(0.78, 0.32, t);
      C[i * 3 + 2] = a * lerp(0.3, 0.05, t);
    }
    pos.needsUpdate = true;
    cor.needsUpdate = true;
  }

  private posicionarRotulos(e: number) {
    const estreito = this.largura < 640;
    this.camadas.forEach((c, i) => {
      const el = this.o.rotulos[i];
      if (!el) return;
      const op = clamp((e - 0.42 - i * 0.025) / 0.28);
      if (op <= 0.001) {
        el.style.opacity = "0";
        el.style.visibility = "hidden";
        return;
      }
      this.tmp.set(((c.w / 2) * 0.92 + (estreito ? 0.02 : 0.12)) * c.lado, 0, 0);
      c.mesh.localToWorld(this.tmp);
      this.tmp.project(this.camera);
      const sx = (this.tmp.x * 0.5 + 0.5) * this.largura;
      const sy = (-this.tmp.y * 0.5 + 0.5) * this.altura;
      const dx = c.lado === 1 ? 0 : -100;
      const empurra = (1 - op) * 14 * c.lado;
      el.style.visibility = "visible";
      el.style.opacity = String(op);
      el.style.transform = `translate3d(${sx + empurra}px, ${sy}px, 0) translate(${dx}%, -50%)`;
      el.dataset.ativo = this.hover === i ? "1" : "0";
      el.dataset.lado = c.lado === 1 ? "d" : "e";
      el.dataset.estreito = estreito ? "1" : "0";
    });
  }

  /* -------------------------------- limpeza ----------------------------- */

  destruir() {
    this.parar();
    this.obs.disconnect();
    this.ro.disconnect();
    window.removeEventListener("pointermove", this.onPointer);
    document.removeEventListener("visibilitychange", this.onVis);
    this.renderer.domElement.removeEventListener("webglcontextlost", this.onPerda);
    this.scene.traverse((obj) => {
      const m = obj as Mesh;
      m.geometry?.dispose?.();
      const mat = m.material as MeshBasicMaterial | undefined;
      mat?.map?.dispose();
      mat?.dispose?.();
    });
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
