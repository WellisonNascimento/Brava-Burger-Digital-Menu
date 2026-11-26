import PRECOS from "../../shared/precos.json";

/**
 * Fonte única de preços: shared/precos.json. O mesmo arquivo é lido pela
 * função serverless (api/_lib/precos.js), que recalcula o total de cada
 * pedido — o navegador nunca dita o valor final.
 */
type IdComPreco = keyof typeof PRECOS;
const preco = (id: IdComPreco): number => PRECOS[id];

export type CategoryId =
  | "lanches"
  | "combos"
  | "acompanhamentos"
  | "bebidas"
  | "sobremesas";

export type Category = {
  id: CategoryId;
  nome: string;
  tagline: string;
  emoji: string;
  cor: string;
};

export type MenuItem = {
  id: string;
  categoria: CategoryId;
  nome: string;
  descricao: string;
  preco: number;
  precoDe?: number;
  imagem: string;
  tags: string[];
  kcal: number;
  tempo: string;
  destaque?: boolean;
  picancia?: 0 | 1 | 2 | 3;
  veg?: boolean;
};

export const CATEGORIAS: Category[] = [
  {
    id: "lanches",
    nome: "Lanches",
    tagline: "Carne prensada na chapa a 240 °C",
    emoji: "",
    cor: "#f2751a",
  },
  {
    id: "combos",
    nome: "Combos",
    tagline: "Lanche + acompanhamento + bebida",
    emoji: "🍔",
    cor: "#f2b705",
  },
  {
    id: "acompanhamentos",
    nome: "Acompanhamentos",
    tagline: "Fritura na hora, sempre",
    emoji: "🍟",
    cor: "#8cc63f",
  },
  {
    id: "bebidas",
    nome: "Bebidas",
    tagline: "Geladas, artesanais e autorais",
    emoji: "🥤",
    cor: "#2ec4d6",
  },
  {
    id: "sobremesas",
    nome: "Sobremesas",
    tagline: "O final feliz da refeição",
    emoji: "🍫",
    cor: "#b05fd6",
  },
];

const img = (id: number, w = 900) =>
  `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&cs=tinysrgb&fit=crop&h=${Math.round(
    (w * 2) / 3
  )}&w=${w}`;

export const MENU: MenuItem[] = [
  /* ------------------------------- LANCHES ------------------------------- */
  {
    id: "lan-classico",
    categoria: "lanches",
    nome: "Brava Clássico",
    descricao:
      "Blend de fraldinha e acém 180 g, queijo cheddar inglês, cebola caramelizada no açúcar mascavo, picles artesanal e maionese defumada da casa no pão brioche.",
    preco: preco("lan-classico"),
    imagem: img(19247575),
    tags: ["Mais pedido", "180 g"],
    kcal: 780,
    tempo: "12 min",
    destaque: true,
    picancia: 0,
  },
  {
    id: "lan-fogo-alto",
    categoria: "lanches",
    nome: "Fogo Alto",
    descricao:
      "Dois smashs de 90 g, queijo pepper jack, jalapeño em conserva, geleia de pimenta biquinho e maionese de chipotle. Só para quem aguenta.",
    preco: preco("lan-fogo-alto"),
    imagem: img(6896381),
    tags: ["Picante", "Duplo"],
    kcal: 910,
    tempo: "14 min",
    destaque: true,
    picancia: 3,
  },
  {
    id: "lan-duplo-bravio",
    categoria: "lanches",
    nome: "Duplo Bravio",
    descricao:
      "Dois blends de 160 g, cheddar duplo derretido na chapa, bacon crocante em fatias largas, cebola crispy e molho bravio secreto.",
    preco: preco("lan-duplo-bravio"),
    imagem: img(12325274),
    tags: ["320 g de carne"],
    kcal: 1180,
    tempo: "16 min",
    picancia: 1,
  },
  {
    id: "lan-costela",
    categoria: "lanches",
    nome: "Costela Defumada 12h",
    descricao:
      "Costela bovina desfiada e defumada por 12 horas em lenha de macieira, queijo gouda, cebola roxa em picles e barbecue de café.",
    preco: preco("lan-costela"),
    imagem: img(28902882),
    tags: ["Defumado", "Edição limitada"],
    kcal: 980,
    tempo: "18 min",
    destaque: true,
    picancia: 1,
  },
  {
    id: "lan-vegetal",
    categoria: "lanches",
    nome: "Horta Brava",
    descricao:
      "Hambúrguer de grão-de-bico, beterraba e cogumelo paris, queijo vegetal cremoso, rúcula, tomate confit e maionese de castanha com limão siciliano.",
    preco: preco("lan-vegetal"),
    imagem: img(11022623),
    tags: ["Vegetariano"],
    kcal: 620,
    tempo: "13 min",
    picancia: 0,
    veg: true,
  },
  {
    id: "lan-frango",
    categoria: "lanches",
    nome: "Frango Crocante",
    descricao:
      "Sobrecoxa marinada 24 h no leitelho, empanada em farinha panko, coleslaw de repolho roxo, picles e molho ranch de ervas frescas.",
    preco: preco("lan-frango"),
    imagem: img(12325105),
    tags: ["Crocante"],
    kcal: 840,
    tempo: "15 min",
    picancia: 1,
  },

  /* -------------------------------- COMBOS -------------------------------- */
  {
    id: "com-brava",
    categoria: "combos",
    nome: "Combo Brava",
    descricao:
      "Brava Clássico + fritas rústicas médias + refrigerante lata 350 ml. O trio que nunca falha, com desconto de 12% no valor cheio.",
    preco: preco("com-brava"),
    precoDe: 60.7,
    imagem: img(38896826),
    tags: ["Economize R$ 7,80"],
    kcal: 1240,
    tempo: "16 min",
    destaque: true,
    picancia: 0,
  },
  {
    id: "com-fogo",
    categoria: "combos",
    nome: "Combo Fogo Alto",
    descricao:
      "Fogo Alto + onion rings + limonada suíça de 500 ml. Para quem gosta de encarar pimenta com um copo gelado por perto.",
    preco: preco("com-fogo"),
    precoDe: 72.7,
    imagem: img(18713428),
    tags: ["Picante", "Economize R$ 9,80"],
    kcal: 1390,
    tempo: "18 min",
    picancia: 3,
  },
  {
    id: "com-familia",
    categoria: "combos",
    nome: "Combo Família Brava",
    descricao:
      "Dois Brava Clássicos + um Frango Crocante + fritas cheddar & bacon grande + quatro refrigerantes lata. Serve de 3 a 4 pessoas.",
    preco: preco("com-familia"),
    precoDe: 178.4,
    imagem: img(12362926),
    tags: ["Serve 3–4", "Economize R$ 28,50"],
    kcal: 3980,
    tempo: "24 min",
    picancia: 0,
  },
  {
    id: "com-solo",
    categoria: "combos",
    nome: "Combo Solo Noturno",
    descricao:
      "Duplo Bravio + polenta crocante + chopp artesanal 400 ml + brownie na chapa. O pedido de quem chega depois das 22 h.",
    preco: preco("com-solo"),
    precoDe: 104.6,
    imagem: img(14773000),
    tags: ["Após 22h", "Economize R$ 14,70"],
    kcal: 2110,
    tempo: "22 min",
    destaque: true,
    picancia: 1,
  },

  /* ---------------------------- ACOMPANHAMENTOS --------------------------- */
  {
    id: "aco-fritas",
    categoria: "acompanhamentos",
    nome: "Fritas Rústicas da Casa",
    descricao:
      "Batata asterix com casca, cortada grossa, frita duas vezes e finalizada com sal marinho, páprica defumada e alecrim.",
    preco: preco("aco-fritas"),
    imagem: img(10671450),
    tags: ["Porção 350 g", "Vegano"],
    kcal: 480,
    tempo: "9 min",
    veg: true,
  },
  {
    id: "aco-cheddar",
    categoria: "acompanhamentos",
    nome: "Fritas Cheddar & Bacon",
    descricao:
      "Fritas rústicas cobertas com cheddar cremoso quente, cubos de bacon crocante e cebolinha fresca. Servidas em panela de ferro.",
    preco: preco("aco-cheddar"),
    imagem: img(12557560),
    tags: ["Mais pedido", "Serve 2"],
    kcal: 790,
    tempo: "12 min",
    destaque: true,
    picancia: 0,
  },
  {
    id: "aco-onion",
    categoria: "acompanhamentos",
    nome: "Onion Rings na Cerveja",
    descricao:
      "Anéis de cebola roxa em massa de cerveja preta e farinha panko, com maionese de alho assado para mergulhar.",
    preco: preco("aco-onion"),
    imagem: img(6941033),
    tags: ["8 unidades"],
    kcal: 560,
    tempo: "10 min",
    veg: true,
  },
  {
    id: "aco-nuggets",
    categoria: "acompanhamentos",
    nome: "Nuggets Artesanais",
    descricao:
      "Dez nuggets de peito de frango feito na casa, empanados na hora, com dois molhos à escolha entre barbecue, ranch e mostarda e mel.",
    preco: preco("aco-nuggets"),
    imagem: img(6941027),
    tags: ["10 unidades"],
    kcal: 610,
    tempo: "11 min",
    picancia: 0,
  },
  {
    id: "aco-polenta",
    categoria: "acompanhamentos",
    nome: "Polenta Crocante",
    descricao:
      "Palitos de polenta cremosa fritos, polvilhados com parmesão de cura longa e servidos com geleia de pimenta dedo-de-moça.",
    preco: preco("aco-polenta"),
    imagem: img(18007685),
    tags: ["Vegetariano"],
    kcal: 520,
    tempo: "10 min",
    veg: true,
    picancia: 1,
  },

  /* -------------------------------- BEBIDAS ------------------------------- */
  {
    id: "beb-chopp",
    categoria: "bebidas",
    nome: "Chopp Artesanal Brava",
    descricao:
      "Pilsen produzida por cervejaria parceira de Curitiba, colarinho de dois dedos e amargor leve. Copo de 400 ml servido a 2 °C.",
    preco: preco("beb-chopp"),
    imagem: img(13027856),
    tags: ["400 ml", "+18"],
    kcal: 180,
    tempo: "3 min",
    destaque: true,
  },
  {
    id: "beb-ipa",
    categoria: "bebidas",
    nome: "IPA da Casa 500 ml",
    descricao:
      "India Pale Ale cítrica com lúpulo Citra, notas de maracujá e casca de laranja. Garrafa servida com copo gelado.",
    preco: preco("beb-ipa"),
    imagem: img(33315800),
    tags: ["500 ml", "+18"],
    kcal: 240,
    tempo: "3 min",
  },
  {
    id: "beb-limonada",
    categoria: "bebidas",
    nome: "Limonada Suíça de Gengibre",
    descricao:
      "Limão taiti batido com casca, gengibre fresco, hortelã e leite condensado. Jarra individual de 500 ml com bastante gelo.",
    preco: preco("beb-limonada"),
    imagem: img(5649898),
    tags: ["500 ml", "Sem álcool"],
    kcal: 210,
    tempo: "5 min",
    destaque: true,
  },
  {
    id: "beb-refri",
    categoria: "bebidas",
    nome: "Refrigerante Lata 350 ml",
    descricao:
      "Cola, guaraná, laranja ou limão. Escolha o sabor na observação do pedido — servido bem gelado, direto da câmara fria.",
    preco: preco("beb-refri"),
    imagem: img(5538231),
    tags: ["350 ml"],
    kcal: 140,
    tempo: "2 min",
  },
  {
    id: "beb-suco",
    categoria: "bebidas",
    nome: "Suco Natural de Laranja",
    descricao:
      "Laranjas pera espremidas no momento do pedido, sem açúcar e sem água. Copo de 400 ml com polpa.",
    preco: preco("beb-suco"),
    imagem: img(28490834),
    tags: ["400 ml", "Natural"],
    kcal: 160,
    tempo: "5 min",
    veg: true,
  },

  /* ------------------------------ SOBREMESAS ------------------------------ */
  {
    id: "sob-brownie",
    categoria: "sobremesas",
    nome: "Brownie na Chapa",
    descricao:
      "Brownie de chocolate 70% aquecido na chapa com borda crocante, sorvete de creme e calda de caramelo salgado.",
    preco: preco("sob-brownie"),
    imagem: img(15106329),
    tags: ["Mais pedido"],
    kcal: 640,
    tempo: "8 min",
    destaque: true,
  },
  {
    id: "sob-milkshake",
    categoria: "sobremesas",
    nome: "Milk-shake de Ovomaltine",
    descricao:
      "Sorvete de baunilha bourbon batido com Ovomaltine crocante, chantilly e raspas de chocolate meio amargo. Copo de 500 ml.",
    preco: preco("sob-milkshake"),
    imagem: img(16014993),
    tags: ["500 ml"],
    kcal: 720,
    tempo: "7 min",
  },
  {
    id: "sob-cheesecake",
    categoria: "sobremesas",
    nome: "Cheesecake de Goiabada",
    descricao:
      "Base de biscoito amanteigado, creme de queijo mascarpone e calda de goiabada cascão com toque de limão siciliano.",
    preco: preco("sob-cheesecake"),
    imagem: img(34664648),
    tags: ["Fatia generosa"],
    kcal: 520,
    tempo: "4 min",
  },
  {
    id: "sob-gateau",
    categoria: "sobremesas",
    nome: "Petit Gâteau da Brava",
    descricao:
      "Bolinho quente de chocolate belga com centro cremoso, sorvete de creme artesanal e farofa de castanha-de-caju.",
    preco: preco("sob-gateau"),
    imagem: img(11066746),
    tags: ["Servido quente"],
    kcal: 680,
    tempo: "12 min",
  },
  {
    id: "sob-pudim",
    categoria: "sobremesas",
    nome: "Pudim de Doce de Leite",
    descricao:
      "Receita da avó Dalva: pudim denso de doce de leite argentino com calda de caramelo escuro e flor de sal.",
    preco: preco("sob-pudim"),
    imagem: img(39850256),
    tags: ["Receita de família"],
    kcal: 430,
    tempo: "4 min",
  },
];

export const IMAGENS_AMBIENTE = {
  chapa: img(5779781, 1200),
  fogo: img(12261087, 1200),
  balcao: img(31131430, 1200),
};