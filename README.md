<div align="center">

# 🍔 Brava Burger — Cardápio Digital Premium

**Hamburgueria fictícia** · React + Vite + TypeScript + Tailwind CSS v4 + Framer Motion + Zustand + Zod

Tema escuro com laranja queimado e dourado · Hero com hambúrguer 3D interativo ·
Carrinho lateral persistente · Checkout direto no WhatsApp

</div>

---

> ⚠️ **Projeto de demonstração.** Marca, cardápio, preços, endereço, avaliações e
> número de WhatsApp são **fictícios**. Nenhum dado pessoal real é coletado,
> transmitido ou armazenado — em conformidade com a **LGPD**.

---

## Sumário

1. [Visão geral](#1-visão-geral)
2. [Prints descritivos](#2-prints-descritivos)
3. [Estrutura de pastas](#3-estrutura-de-pastas)
4. [Como rodar localmente](#4-como-rodar-localmente)
5. [Variáveis de ambiente (sem expor segredos)](#5-variáveis-de-ambiente-sem-expor-segredos)
6. [Deploy na Vercel](#6-deploy-na-vercel)
7. [Arquitetura de segurança](#7-arquitetura-de-segurança)
8. [Fluxo do pedido](#8-fluxo-do-pedido)
9. [Checklist de segurança](#9-checklist-de-segurança)

---

## 1. Visão geral

| Área | O que foi entregue |
|---|---|
| **Modelo ao vivo em camadas** | Oito **fotografias reais de ingredientes** (pão, carne, cheddar, bacon, cebola, tomate, alface e tampa) recortadas com canal alfa e empilhadas na ordem física correta: monte, desmonte, gire e isole cada camada |
| **Vista explodida real** | O controle *Desmontar* afasta as camadas de verdade: cada ingrediente mantém sua própria silhueta, sobe para a sua faixa e ganha espaço livre em volta — com giro e desvio alternados, sem cortes |
| **Estúdio do lanche** | 8 sliders, 3 toggles, 4 paletas, ficha do ingrediente, atalhos com olho (mostrar/ocultar) e ações de reset / aleatório / download em PNG |
| **Cardápio** | 5 categorias · **25 itens** com nome, descrição, preço em R$, kcal, tempo de preparo, tags e foto |
| **Filtros** | Categoria (transição suave com `layoutId`), busca textual, ordenação e filtro "só veg" |
| **Cards 3D** | Elevação em perspectiva no hover, sombra dinâmica que acompanha o cursor e brilho radial |
| **Carrinho** | Drawer lateral: adicionar, remover com **desfazer**, alterar quantidade, observação por item, total automático |
| **Checkout** | Retirada/Entrega, Pix/Cartão/Dinheiro, troco, observações gerais, validação Zod, honeypot e rate limiting |
| **WhatsApp** | Mensagem formatada com código do pedido, itens, subtotais, taxa, total e preferências |
| **Persistência** | `localStorage` via `zustand/persist`, revalidado com Zod a cada carregamento |

### 1.1 Os assets do hero

O palco não usa ilustração: são **oito fotografias reais de ingredientes**,
cada uma recortada separadamente. O pipeline aplicado a todas:

1. Foto capturada em fundo **preto puro** (`#000000`), com luz de brasa vinda da
   esquerda superior — o mesmo esquema de luz nas oito, para o conjunto parecer
   um só lanche.
2. Recorte por *flood fill* a partir das bordas: só o preto **conectado à
   moldura** vira transparente, então as sombras escuras internas (crosta da
   carne, bacon, miolo do pão) permanecem opacas.
3. Penugem de 2 px na borda para eliminar serrilhado e qualquer halo escuro.
4. Aparo pela caixa do alfa, normalização de largura e exportação em **WebP com
   canal alfa** (~30–56 kB por ingrediente, ~350 kB no total).

| Arquivo | Ingrediente | Aspecto |
|---|---|---|
| `pao-base.webp` | Base do brioche selada na chapa | 2,93 |
| `carne.webp` | Blend 180 g com crosta de Maillard | 3,18 |
| `queijo.webp` | Cheddar inglês derretido, com gotejamento | 4,03 |
| `bacon.webp` | Duas fatias de bacon crocante | 3,97 |
| `cebola.webp` | Anéis de cebola roxa em conserva | 3,97 |
| `tomate.webp` | Duas fatias grossas de tomate italiano | 2,40 |
| `alface.webp` | Folha de alface crespa | 4,03 |
| `pao-topo.webp` | Tampa brioche com gergelim | 2,03 |

Tudo é importado por `src/data/ingredientes.ts`, então o Vite embute as imagens
como *data URIs* no build — o `dist/index.html` continua autocontido, sem
requisição de rede e sem risco de imagem quebrada. A CSP já libera
`img-src … data:`.

### 1.2 Como a desmontagem funciona

`calcularCamadas(desmontar, zoom, proporcao)` resolve **dois layouts** e
interpola entre eles com easing:

- **montado** — as camadas se sobrepõem em 50%, como num lanche real;
- **desmontado** — cada camada ocupa a própria faixa, com 20% de espaço livre
  entre elas, giro e desvio horizontal alternados.

Cada layout é normalizado por altura **e** por largura, então nenhuma camada
sai do palco em nenhum ponto do slider. O mesmo cálculo alimenta a tela e a
exportação em PNG, o que garante que o arquivo baixado é idêntico ao que está
sendo visto.

---

## 2. Prints descritivos

Como este repositório não versiona imagens binárias, cada print é descrito com
o suficiente para ser reproduzido. Rode `npm run dev` e compare.

### 2.1 `print-01-hero.png` — Dobra principal (desktop ≥ 1280 px)
Fundo quase preto com aurora cônica laranja/âmbar desfocada, brasas subindo em
canvas e uma camada de grão animada. À esquerda, o título em **Playfair Display**
"Carne na / brasa de / verdade." com a segunda linha em gradiente dourado→laranja→vermelho.
Abaixo, a pílula dourada "Ver o cardápio", a pílula contornada **"Desmontar o
lanche"** e um bloco de métricas (8 ingredientes reais · 4,9 ★ · 18 min).
À direita, o cartão do **palco fotográfico**: o lanche montado com oito camadas
recortadas, halo de brasa atrás, dois anéis de estúdio girando em sentidos
opostos, fumaça subindo, sombra de contato e a etiqueta "● Modelo ao vivo".
Logo abaixo, a ficha do ingrediente, os atalhos das oito camadas e o painel
**Estúdio do lanche**.

### 2.2 `print-02-estudio-do-lanche.png` — Painel de controles
Faixa escura sob o palco com oito sliders de trilho laranja→dourado e thumb
dourado com halo, em quatro colunas (**Desmontar, Zoom, Luz, Brilho, Fumaça,
Contraste, Câmera, Balanço**), três toggles (**Grelha, Raio-X, Nomes**), o
seletor segmentado de paleta (Brasa / Defumado / Horta / Neon) e três botões:
Resetar, Aleatório e **Baixar PNG** (dourado). Acima, oito pílulas — clicar no
nome destaca o ingrediente (os outros esmaecem e a ficha mostra a procedência);
clicar no olho oculta apenas aquela camada, com "Mostrar todas" para voltar.

### 2.3 `print-03-desmontar.png` — Vista explodida, ingrediente por ingrediente
Slider "Desmontar" em 100: a pilha se abre em oito faixas com **espaço vazio
entre todas as camadas**, cada uma mantendo sua silhueta real e comprimindo
proporcionalmente para caber no palco. De baixo para cima aparecem a base do
pão, a carne, o cheddar escorrendo, o bacon, os anéis de cebola roxa, as fatias
de tomate, a folha de alface e a tampa com gergelim, alternando giro e desvio
lateral. Com **Nomes** ligado, etiquetas com pontos coloridos acompanham a
altura de cada camada. Em *Desmontar = 0* tudo volta a se encaixar como um
lanche inteiro.

### 2.4 `print-04-cardapio.png` — Grade de produtos
Cabeçalho da seção com sobretítulo em caixa alta laranja, título grande e campo
de busca em pílula. Barra de categorias rolável com contadores; a categoria
ativa é uma pílula com gradiente que **desliza** entre as opções. Grade de
1/2/3 colunas com cards de foto, selos (Destaque, Veg, chamas de picância),
preço em dourado e dois botões: "Detalhes e observações" e o botão `+` dourado.

### 2.5 `print-05-modal-item.png` — Modal do item
Fundo escurecido com blur; sheet centralizado (inferior no mobile) com foto no
topo, descrição completa, textarea de observações com contador `x/240`, seis
chips de sugestão ("Sem cebola", "Ponto da carne: ao ponto"…) e rodapé fixo com
stepper de quantidade e botão "Adicionar · R$ 69,80".

### 2.6 `print-06-carrinho.png` — Drawer lateral do carrinho
Painel de 460 px entrando pela direita. Lista de itens com miniatura, preço
unitário, stepper, subtotal por linha, lixeira e link "+ adicionar observação".
Abaixo: cards de **Forma de entrega** (Retirada sem taxa / Entrega + R$ 9,90),
três botões de **pagamento**, campos de nome, telefone mascarado, endereço e
troco, aviso verde "Seus dados ficam apenas neste navegador" e o acordeão
"Ver prévia da mensagem". Rodapé fixo com subtotal, taxa, total grande em
dourado e o botão verde **Finalizar pedido no WhatsApp**.

### 2.7 `print-07-historia.png` — Seção "A casa"
Coluna esquerda *sticky* com foto da chapa em parallax (deslocamento e
`hue-rotate` ligados ao scroll) e citação da fundadora sobreposta. Coluna
direita com quatro etapas numeradas (01–04), cada uma com ícone colorido
próprio e barra lateral que cresce no hover.

### 2.8 `print-08-avaliacoes.png` — Prova social
Carrossel de três depoimentos por vez com estrelas douradas, aspas tipográficas
e avatar circular com inicial. À direita, painel "Notas por critério" com
quatro barras animadas até 98/92/95/89% e destaque "96% voltam a pedir".

### 2.9 `print-09-visita.png` — Endereço, horários e FAQ
Três cartões (endereço com foto de fundo, tabela de horários com segunda em
vermelho, zonas de entrega com taxa por bairro) e, abaixo, acordeão de FAQ com
mais/menos girando 45°, ao lado de um CTA em gradiente radial.

### 2.10 `print-10-mobile.png` — 390 × 844
Hero empilhado (palco primeiro, texto depois), navbar compacta com botão de
carrinho mostrando o total, e **barra flutuante fixa** no rodapé com
"3 itens no carrinho · R$ 132,70 · Ver carrinho →". Drawer ocupa 100% da largura.

---

## 3. Estrutura de pastas

```
brava-burger/
├── api/                          # Funções serverless (Vercel) — segredos ficam AQUI
│   ├── _lib/
│   │   ├── precos.js             # lê shared/precos.json (tabela oficial)
│   │   └── seguranca.js          # sanitização, origem, rate limit, Turnstile, HMAC
│   └── pedido.js                 # POST /api/pedido — recusa PII e recalcula o total
├── scripts/
│   ├── csp-hash.mjs              # pós-build: CSP que só autoriza o script por hash
│   └── verificar-seguranca.mjs   # auditoria automatizada (79 verificações)
├── shared/
│   └── precos.json               # fonte ÚNICA de preços (front-end + servidor)
├── public/
├── src/
│   ├── assets/fonts/             # Poppins + Playfair (woff2, SIL OFL) — sem Google Fonts
│   ├── assets/ingredientes/      # 8 fotos recortadas (alfa), embutidas no build
│   │   ├── pao-base.webp
│   │   ├── carne.webp
│   │   ├── queijo.webp
│   │   ├── bacon.webp
│   │   ├── cebola.webp
│   │   ├── tomate.webp
│   │   ├── alface.webp
│   │   └── pao-topo.webp
│   ├── components/
│   │   ├── Ambient.tsx           # brasas em canvas + aurora + grão + vinheta
│   │   ├── BurgerCamadas.tsx     # pilha de ingredientes, luz, grelha, rótulos
│   │   ├── CartDrawer.tsx        # carrinho + checkout + WhatsApp
│   │   ├── Controles.tsx         # Slider, Toggle, Segmentado, BotaoControle
│   │   ├── Footer.tsx
│   │   ├── Hero.tsx              # hero + Palco isolado (60 fps) + export PNG
│   │   ├── Icons.tsx             # ícones SVG inline (sem dependência externa)
│   │   ├── ItemModal.tsx         # detalhes + observações por item
│   │   ├── Menu.tsx              # filtros, busca, ordenação, grade
│   │   ├── Nav.tsx               # navbar fixa com seção ativa
│   │   ├── ProductCard.tsx       # card com elevação 3D no hover
│   │   ├── Reveal.tsx            # scroll reveal + título de seção
│   │   ├── Reviews.tsx           # depoimentos fictícios
│   │   ├── Story.tsx             # marquise + seção "A casa"
│   │   ├── Toasts.tsx
│   │   ├── Turnstile.tsx         # widget Cloudflare (só carrega se configurado)
│   │   └── Visit.tsx             # endereço, horários, zonas, FAQ
│   ├── data/
│   │   ├── burger.ts             # paletas, filtro por camada e posição da luz
│   │   ├── ingredientes.ts       # 8 ingredientes + geometria montar/desmontar
│   │   └── menu.ts               # categorias e 25 itens do cardápio
│   ├── lib/
│   │   ├── config.ts             # leitura tipada das variáveis VITE_*
│   │   ├── format.ts             # BRL, arredondamento, datas
│   │   ├── privacidade.ts        # “Apagar meus dados deste navegador” (LGPD)
│   │   ├── sanitize.ts           # sanitização anti-XSS de todo texto livre
│   │   ├── schemas.ts            # contratos Zod (item, carrinho, checkout)
│   │   ├── exportarPng.ts        # compõe o palco em PNG usando a mesma geometria
│   │   ├── som.ts                # feedback sonoro WebAudio (desligado por padrão)
│   │   ├── whatsapp.ts           # montagem da mensagem + link wa.me
│   │   └── zod.ts                # Zod em modo jitless (sem eval, compatível com CSP)
│   ├── store/
│   │   ├── cart.ts               # Zustand + persist(localStorage) + revalidação
│   │   └── ui.ts                 # drawer, toasts, som
│   ├── utils/cn.ts
│   ├── App.tsx
│   ├── index.css                 # design system Tailwind v4 + scrollbars + keyframes
│   ├── main.tsx
│   └── vite-env.d.ts
├── .env                          # LOCAL, ignorado pelo git (só valores públicos fictícios)
├── .env.example                  # modelo versionado: segredos vazios, número impossível
├── .gitignore                    # ignora .env, node_modules, dist, .DS_Store, logs
├── index.html
├── package.json
├── tsconfig.json
├── vercel.json                   # CSP, HSTS, X-Frame-Options, X-Content-Type-Options…
└── vite.config.ts
```

---

## 4. Como rodar localmente

```bash
# 1. Instalar dependências
npm install

# 2. Criar o arquivo de ambiente a partir do modelo
cp .env.example .env       # Windows: copy .env.example .env

# 3. Ajustar os valores (o app funciona sem isso, usando defaults fictícios)

# 4. Ambiente de desenvolvimento
npm run dev                # http://localhost:5173

# 5. Build de produção
npm run build
npm run preview
```

Requisitos: **Node.js 20+**.

---

## 5. Variáveis de ambiente (sem expor segredos)

### A regra que resolve 90% dos vazamentos

| Prefixo | Onde vive | Pode conter segredo? |
|---|---|---|
| `VITE_*` | **Bundle do navegador** — qualquer pessoa lê no DevTools | ❌ **Nunca** |
| sem prefixo | Somente dentro de `/api/*.js`, via `process.env` | ✅ Sim |

### Passo a passo

1. `cp .env.example .env` — o `.env` é ignorado pelo git; o `.env.example` é o
   único arquivo de ambiente versionado e **não contém nenhum valor secreto**
   (os campos de segredo estão vazios).
2. Preencha o `.env` local. Em produção, cadastre as variáveis no painel da
   Vercel (*Settings → Environment Variables*), separando Production/Preview.
3. Faça **Redeploy** após mudar variáveis `VITE_*` — elas são embutidas no build.
4. Gere segredos fortes com
   `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
5. Se um segredo vazar: **revogue e gere outro**. Apagar do histórico não basta.
6. Rode `node scripts/verificar-seguranca.mjs` antes de cada deploy.

> ⚠️ Não use as chaves de **teste** do Cloudflare Turnstile em produção: elas
> sempre aprovam e desligariam o anti-robô silenciosamente.

### Nada de valor “inventado” no código (fail-safe)

`src/lib/config.ts` valida cada variável com Zod. Se faltar ou for inválida,
o recurso é **desligado** — nunca substituído por um valor fixo:

| Variável ausente/inválida | Comportamento |
|---|---|
| `VITE_WHATSAPP_NUMBER` | botão “Finalizar pedido” desativado com aviso |
| `VITE_DELIVERY_FEE` ou `VITE_MIN_ORDER_DELIVERY` | opção “Entrega” indisponível (no front e na API) |
| `VITE_API_ORDERS_ENDPOINT` | nenhuma requisição de rede é feita |
| `VITE_TURNSTILE_SITE_KEY` | nenhum script externo é carregado |

O número de exemplo `5500000000000` usa **DDD 00, que não existe**: nenhum
pedido de teste chega a uma pessoa real. O carrinho exibe um aviso de
“modo demonstração” enquanto ele estiver configurado.

### Públicas (navegador)

| Variável | Uso |
|---|---|
| `VITE_WHATSAPP_NUMBER` | WhatsApp comercial (DDI + DDD + número) |
| `VITE_STORE_NAME`, `VITE_STORE_CITY`, `VITE_STORE_ADDRESS`, `VITE_STORE_HOURS` | textos da loja |
| `VITE_DELIVERY_FEE`, `VITE_MIN_ORDER_DELIVERY` | taxa e mínimo da entrega (o servidor lê as mesmas) |
| `VITE_API_ORDERS_ENDPOINT` | registro anônimo opcional (`/api/pedido`) |
| `VITE_TURNSTILE_SITE_KEY` | site key pública do Turnstile |

### Privadas (somente servidor)

| Variável | Uso |
|---|---|
| `ALLOWED_ORIGIN` | única origem aceita pela API (CORS + checagem de `Origin`) |
| `TURNSTILE_SECRET_KEY` | liga a verificação do Turnstile no servidor |
| `RATE_LIMIT_MAX`, `RATE_LIMIT_WINDOW_MS` | limite de envios por IP |
| `RATE_LIMIT_SALT` | sal do hash do IP (o IP nunca é guardado em claro) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | limite compartilhado entre instâncias |
| `ORDERS_WEBHOOK_URL`, `ORDERS_WEBHOOK_SECRET` | encaminhamento anônimo assinado com HMAC (segredo ≥ 32 caracteres) |

---

## 6. Deploy na Vercel

```bash
npm i -g vercel
vercel login
vercel            # preview
vercel --prod     # produção
```

Ou pelo painel: **Add New → Project → Import Git Repository**.
O `vercel.json` já define framework (`vite`), build (`npm run build && node scripts/csp-hash.mjs`),
saída (`dist`), os cabeçalhos de segurança e o rewrite de SPA.

Não esqueça de cadastrar as variáveis de ambiente **antes** do primeiro deploy.

### Alternativa: Netlify

Crie um `netlify.toml` equivalente:

```toml
[build]
  command = "npm run build && node scripts/csp-hash.mjs"
  publish = "dist"

[[headers]]
  for = "/*"
  [headers.values]
    Content-Security-Policy = "default-src 'self'; base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'; script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob: https://images.pexels.com; connect-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; upgrade-insecure-requests"
    X-Frame-Options = "DENY"
    X-Content-Type-Options = "nosniff"
    Strict-Transport-Security = "max-age=63072000; includeSubDomains; preload"
    Referrer-Policy = "strict-origin-when-cross-origin"
    Permissions-Policy = "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()"
```

---

## 7. Arquitetura de segurança

### 7.1 Segredos só no servidor
`src/lib/config.ts` é o único ponto que lê `import.meta.env` e só aceita
variáveis públicas. Tudo que é sensível (Turnstile, Upstash, webhook) vive em
`api/`, via `process.env`. O webhook **não recebe token nenhum**: cada envio
leva `X-Brava-Signature: sha256=<HMAC>` e `X-Brava-Timestamp`, então o segredo
nunca trafega e o receptor consegue provar a autenticidade. Destinos sem HTTPS
são recusados.

### 7.2 Validação em duas camadas
- **Navegador (Zod):** `itemCarrinhoSchema` exige quantidade inteira de 1 a 20,
  confere o preço contra a tabela oficial e restaura o nome do produto a partir
  do cardápio; `checkoutSchema` valida nome (≥ 2 letras), telefone brasileiro
  (DDD existente, celular com 9, sem sequências repetidas), endereço na
  entrega, troco numérico e honeypot vazio. Tudo que vem do `localStorage` é
  revalidado e higienizado ao carregar.
- **Servidor (`api/pedido.js`):** lista **fechada** de campos; qualquer campo
  pessoal (`nome`, `telefone`, `endereco`, `email`, `cpf`…) recebe `422`, e
  campos desconhecidos recebem `400`. Itens precisam existir em
  `shared/precos.json` e o **total é recalculado no servidor** — um total
  adulterado é recusado. Também exige `Content-Type: application/json` (415) e
  corpo ≤ 8 KB (413).
- **Fonte única de preços:** `shared/precos.json` é importado pelo cardápio
  (`src/data/menu.ts`) e lido pela função (`api/_lib/precos.js`).

> Não há campo de e-mail: por minimização de dados (LGPD) o pedido só pede
> nome e telefone, e ambos vão direto para o WhatsApp — nunca para a API.

### 7.3 XSS
- Nenhum `innerHTML`, `dangerouslySetInnerHTML`, `eval` ou `new Function` no
  código; o React escapa toda saída.
- `sanitizarTexto()` remove caracteres de controle e invisíveis, blocos
  `<script>/<style>/<iframe>`, qualquer tag, protocolos `javascript:`/`data:`,
  handlers `on*=`, entidades HTML, **links** (evita phishing na conversa com o
  atendente) e marcadores do WhatsApp, com limite de tamanho. O servidor usa o
  mesmo algoritmo — a paridade é testada.
- O Zod roda em modo `jitless` (`src/lib/zod.ts`), então a aplicação funciona
  sob uma CSP **sem `'unsafe-eval'`**.
- **CSP por hash:** o build “single file” gera um único `<script>` embutido.
  Após o build, `scripts/csp-hash.mjs` calcula o SHA-256 dele e injeta uma meta
  CSP que autoriza **só esse script**. Como o navegador aplica as duas
  políticas (cabeçalho + meta), um script injetado por XSS não executa.

### 7.4 Anti-robô em camadas
1. **Honeypot** `website` fora da tela (`tabIndex=-1`, `aria-hidden`).
2. **Armadilha de tempo:** envios com menos de 1,5 s desde a abertura do
   carrinho são barrados (no navegador e na API).
3. **Cloudflare Turnstile** completo quando configurado: o widget aparece no
   carrinho e o token é conferido no servidor com a secret key (o IP do
   visitante não é repassado à Cloudflare).

### 7.5 Rate limiting
- **Navegador:** 5 envios a cada 10 minutos (aviso com o tempo restante).
- **Servidor:** limite por IP com `429` + `Retry-After`. Com Upstash
  configurado o contador é compartilhado entre instâncias; se o Upstash cair,
  o limitador em memória assume. O IP vira **hash SHA-256 com sal** antes de
  qualquer uso e expira com a janela.
- **Origem:** com `ALLOWED_ORIGIN`, só essa origem passa; sem ele, apenas a
  própria origem é aceita (`Sec-Fetch-Site` e `Origin` × `Host`).

### 7.6 Cabeçalhos de segurança (`vercel.json`)
`Content-Security-Policy` (sem `unsafe-eval`, `object-src 'none'`,
`frame-ancestors 'none'`, `base-uri 'self'`), `X-Frame-Options: DENY`,
`X-Content-Type-Options: nosniff`, `Strict-Transport-Security` (2 anos,
`includeSubDomains`, `preload`), `Referrer-Policy`, `Permissions-Policy`,
`Cross-Origin-Opener-Policy` e `Cross-Origin-Resource-Policy`. A API ainda
responde com `Cache-Control: no-store` e CSP `default-src 'none'`.

> O cabeçalho mantém `'unsafe-inline'` em `script-src` porque é estático e o
> hash muda a cada build; quem efetivamente restringe é a meta CSP por hash.
> Em build multi-arquivo (Vite padrão), troque por `script-src 'self'`.

### 7.7 Privacidade e LGPD
- **Nenhum dado de cliente é salvo em servidor.** Nome, telefone e endereço
  ficam na memória da aba e seguem direto para o WhatsApp da loja.
- O `localStorage` guarda só `itens`, `entrega` e `pagamento` — e o botão
  **“Apagar meus dados deste navegador”** (rodapé) remove tudo (art. 18, VI).
- Fontes **hospedadas no próprio site**: nenhuma requisição ao Google Fonts,
  portanto nenhum IP de visitante enviado a terceiros. Sem cookies, analytics
  ou pixels. As fotos do cardápio vêm da CDN do Pexels (sem cookies).
- Número de WhatsApp de demonstração impossível (DDD 00) e todos os clientes,
  avaliações e endereços fictícios.

### 7.8 Auditoria automatizada

```bash
npm run build && node scripts/csp-hash.mjs   # opcional: inclui a checagem da meta CSP
node scripts/verificar-seguranca.mjs
```

São **79 verificações**: varredura de segredos (código e bundle), `.gitignore`,
`.env.example`, APIs perigosas, cabeçalhos, hash da CSP, 10 vetores de
XSS/phishing, paridade da sanitização, validação de telefone/nome/preço, e
**ataques reais contra `api/pedido.js`** — total adulterado, campos pessoais,
honeypot, robô instantâneo, item inexistente, outro site, rate limit (429),
Turnstile, Upstash e assinatura HMAC (serviços externos simulados, sem rede).
O script sai com código 1 se algo falhar — use-o no CI.

### 7.9 O que esta revisão corrigiu

| Achado | Risco | Correção |
|---|---|---|
| `.env.example` com chaves de teste do Turnstile | copiadas para produção, desligam o anti-robô | campos de segredo vazios + alerta |
| Webhook enviava `WHATSAPP_CLOUD_TOKEN` como Bearer | vazamento do token para terceiros | assinatura HMAC com segredo dedicado |
| API aceitava o total do cliente | métricas adulteráveis | total recalculado pela tabela compartilhada |
| API aceitava campo `telefone` | dado pessoal no servidor | lista fechada; campos pessoais → 422 |
| Rate limit só em memória e por IP em claro | ineficaz entre instâncias; IP exposto | Upstash opcional + IP em hash com sal |
| CSP com `'unsafe-inline'` para scripts | XSS executaria | meta CSP por hash SHA-256 |
| Zod testava `new Function` | violação de CSP / exigiria `unsafe-eval` | modo `jitless` |
| Google Fonts | IP do visitante enviado ao Google | fontes hospedadas localmente |
| Número fallback `5541999990000` no código | config fixa; poderia ser de uma pessoa real | só via `.env`; demo com DDD 00 |
| `X-Frame-Options: SAMEORIGIN` | clickjacking pela mesma origem | `DENY` + `frame-ancestors 'none'` |
| `window.open(…, "noopener")` | retorna `null` e redirecionava a aba atual | âncora com `rel="noopener noreferrer"` |
| Turnstile só no servidor | anti-robô incompleto | widget no carrinho quando configurado |

---

## 8. Fluxo do pedido

```
Cardápio ──(＋ rápido)──────────────┐
        └─(Detalhes → observações)──┤
                                    ▼
                            Zustand + Zod
                        (preço conferido na tabela)
                                    │
                                    ▼
                    localStorage  brava-burger:carrinho:v1
                                    │
                                    ▼
        Drawer: entrega · pagamento · dados · honeypot
                                    │
                    checkoutSchema.safeParse()  ── falha ─► erros no campo
                                    │ ok
                                    ▼
                    rate limit (5 / 10 min) ── excedeu ─► toast de espera
                                    │ ok
                                    ▼
        sanitizar ► montarMensagem() ► wa.me/<numero>?text=…
                                    │
                                    └─(opcional)─► POST /api/pedido
```

Exemplo real da mensagem gerada:

```
*NOVO PEDIDO — BRAVA BURGER*
Código: *BRV-ABCDE*
────────────────────
1. *2x* Brava Clássico
    R$ 34,90 un.  →  *R$ 69,80*
    Obs.: sem cebola
────────────────────
Subtotal: R$ 69,80
Taxa de entrega: R$ 9,90
*TOTAL: R$ 79,70*
────────────────────
*Entrega:* Entrega em casa
Endereço: Rua das Flores, 120 — Batel
*Pagamento:* Dinheiro
Troco para: 100
────────────────────
*Cliente:* Ana Souza
*Contato:* 41912345678

_Pedido gerado pelo cardápio digital. Nenhum dado foi armazenado em servidor._
```

---

## 9. Checklist de segurança

Cada item é conferido por `node scripts/verificar-seguranca.mjs`.

- [x] **1. Sem segredos no código** — varredura de padrões (AWS, Google, GitHub, Stripe, JWT, chaves privadas, chaves de teste) no código-fonte e no bundle final; webhook usa HMAC em vez de token.
- [x] **2. `.env` + `.env.example` fictício** — configuração só por variáveis validadas com Zod; exemplo com segredos vazios e WhatsApp impossível (DDD 00).
- [x] **3. `.gitignore`** — ignora `.env`, `node_modules`, `dist`, `.DS_Store` e `*.log`, mantendo `!.env.example`.
- [x] **4. Serverless guarda as chaves** — Turnstile, Upstash e webhook só em `api/`, via `process.env`; nenhuma variável `VITE_` com nome de segredo.
- [x] **5. Validação nos dois lados** — Zod no navegador (telefone BR, nome, preço, quantidade); lista fechada de campos, recálculo do total e limites de tamanho no servidor. Não há campo de e-mail (minimização).
- [x] **6. XSS** — sem `innerHTML`/`eval`; sanitização idêntica nos dois lados (inclui links); Zod `jitless`; CSP por hash SHA-256.
- [x] **7. Anti-robô** — honeypot + armadilha de tempo + Cloudflare Turnstile (widget e verificação no servidor).
- [x] **8. Rate limiting** — 5 envios/10 min no navegador; `429` + `Retry-After` por IP (em hash) no servidor, compartilhado via Upstash.
- [x] **9. Cabeçalhos** — CSP, `X-Frame-Options: DENY`, `nosniff`, HSTS de 2 anos com preload, além de Referrer, Permissions, COOP e CORP.
- [x] **10. LGPD** — nenhum dado pessoal em servidor (API recusa com 422), fontes locais, sem rastreadores, botão “Apagar meus dados”, só dados fictícios.
- [x] **11. README** — tabela público × privado, comportamento fail-safe, geração e rotação de segredos, deploy.
- [x] **12. Checklist** — esta lista, verificada automaticamente.

---

<div align="center">

Feito com brasa, TypeScript e atenção aos detalhes.
**Brava Burger é uma marca fictícia criada para demonstração técnica.**

</div>
