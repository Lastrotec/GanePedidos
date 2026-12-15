/**
 * Catálogo, eventos e pedidos: tipos e regras compartilhados entre o site e a API.
 *
 * - O catálogo (produtos, frutas, bases, adicionais) fica salvo no banco e é editado
 *   em /admin. `catalogoPadrao` é só o ponto de partida.
 * - Cada evento liga/desliga o que vai servir (`desligados`) e tem seus QR Codes.
 */
import { noIdioma } from './traducao.js'

/* ------------------------------- Catálogo ------------------------------- */

/** Como o ingrediente entra no copinho da animação. */
export type Efeito = 'calda' | 'po' | 'folha' | 'pedaco'

export interface Opcao {
  id: string
  nome: string
  img?: string
  /** Foto do produto pronto com esta opção (ex.: a Aroska de morango). Aparece no topo ao escolher. */
  foto?: string
  /** Cor usada na animação (líquido, calda, pó). */
  cor?: string
  /** Bases com gás ganham bolhinhas na animação. */
  gas?: boolean
  efeito?: Efeito
  desligadaPadrao?: boolean
}

export type TipoGrupo = 'fruta' | 'liquido' | 'extra'

export interface Grupo {
  id: string
  tipo: TipoGrupo
  titulo: string
  ajuda: string
  min: number
  max: number
  opcoes: Opcao[]
}

/** Combinação pronta de um produto (ex.: "Copinho tropical"): o convidado escolhe com um toque. */
export interface Pronto {
  id: string
  nome: string
  descricao?: string
  img?: string
  /** Ingredientes, nos mesmos grupos do produto: { fruta: ['morango'], chocolate: ['ao-leite'] } */
  escolhas: Record<string, string[]>
  desligadoPadrao?: boolean
}

export interface Produto {
  id: string
  nome: string
  descricao: string
  img: string
  grupos: Grupo[]
  /** Opções prontas. */
  prontos?: Pronto[]
  /** O convidado pode montar do jeito dele (padrão: sim, se o produto tem grupos). */
  personalizavel?: boolean
  desligadoPadrao?: boolean
}

export const podeMontar = (p: Produto) => p.grupos.length > 0 && p.personalizavel !== false

export const limites = {
  /** Quantas unidades, no total, cada pedido pode ter. */
  maxItensPorPedido: 3,
  /** Acima disso o QR pausa sozinho, para não afogar o garçom. */
  maxPedidosAbertos: 25,
  /** Pedidos em preparo ao mesmo tempo para o mesmo WhatsApp. */
  maxAbertosPorTelefone: 3,
}

const fruta = (id: string, nome: string, cor: string, desligadaPadrao = false): Opcao => ({
  id,
  nome,
  cor,
  img: `/frutas/${id}.png`,
  ...(desligadaPadrao ? { desligadaPadrao } : {}),
})

/** Grupos da Aroska; também servem de modelo para novos produtos "montáveis". */
export const gruposAroska = (): Grupo[] => [
  {
    id: 'fruta',
    tipo: 'fruta',
    titulo: 'Fruta',
    ajuda: 'Escolha 1',
    min: 1,
    max: 1,
    opcoes: [
      fruta('morango', 'Morango', '#f05a6e'),
      fruta('limao', 'Limão', '#b5dc6a'),
      fruta('kiwi', 'Kiwi', '#93c83f'),
      fruta('abacaxi', 'Abacaxi', '#ffd23f'),
      fruta('acerola', 'Acerola', '#e8463c'),
      fruta('umbu', 'Umbu', '#c9da6b'),
      fruta('maracuja', 'Maracujá', '#f6b931'),
      fruta('uva', 'Uva', '#8a45b5'),
      fruta('manga', 'Manga', '#ffad33', true),
      fruta('tangerina', 'Tangerina', '#ff9433', true),
      fruta('melancia', 'Melancia', '#ff5e66', true),
      fruta('caju', 'Caju', '#ffbe3d', true),
    ],
  },
  {
    id: 'base',
    tipo: 'liquido',
    titulo: 'Base',
    ajuda: 'Escolha 1',
    min: 1,
    max: 1,
    opcoes: [
      { id: 'agua', nome: 'Água', cor: '#d7eef8' },
      { id: 'sprite', nome: 'Sprite', cor: '#dff5c8', gas: true },
      { id: 'agua-gas', nome: 'Água com gás', cor: '#e3f3fb', gas: true, desligadaPadrao: true },
      { id: 'tonica', nome: 'Água tônica', cor: '#eef7f1', gas: true, desligadaPadrao: true },
    ],
  },
  {
    id: 'adicionais',
    tipo: 'extra',
    titulo: 'Adicionais',
    ajuda: 'Até 2, opcional',
    min: 0,
    max: 2,
    opcoes: [
      { id: 'leite-condensado', nome: 'Leite condensado', efeito: 'calda', cor: '#fff6df' },
      { id: 'leite-po', nome: 'Leite em pó', efeito: 'po', cor: '#fffaf0' },
      { id: 'hortela', nome: 'Hortelã', efeito: 'folha', cor: '#3f9a46' },
      { id: 'gengibre', nome: 'Gengibre', efeito: 'pedaco', cor: '#e8c37a', desligadaPadrao: true },
      { id: 'mel', nome: 'Mel', efeito: 'calda', cor: '#f0a92e', desligadaPadrao: true },
      { id: 'canela', nome: 'Canela', efeito: 'po', cor: '#8b4a1f', desligadaPadrao: true },
    ],
  },
]

/** Chocolate e coberturas, iguais para o copinho da cascata e o fondue. */
const gruposChocolate = (): Grupo[] => [
  {
    id: 'chocolate',
    tipo: 'extra',
    titulo: 'Chocolate',
    ajuda: 'Escolha 1',
    min: 1,
    max: 1,
    opcoes: [
      { id: 'ao-leite', nome: 'Chocolate ao leite', efeito: 'calda', cor: '#6b3a1e' },
      { id: 'meio-amargo', nome: 'Meio amargo', efeito: 'calda', cor: '#3f2212' },
      { id: 'branco', nome: 'Chocolate branco', efeito: 'calda', cor: '#f3e6cf' },
    ],
  },
  {
    id: 'coberturas',
    tipo: 'extra',
    titulo: 'Coberturas',
    ajuda: 'Até 2, opcional',
    min: 0,
    max: 2,
    opcoes: [
      { id: 'granulado', nome: 'Granulado', efeito: 'po', cor: '#4a2a17' },
      { id: 'coco', nome: 'Coco ralado', efeito: 'po', cor: '#fbf7ee' },
      { id: 'castanha', nome: 'Castanha', efeito: 'pedaco', cor: '#c8955a' },
      { id: 'confete', nome: 'Confete', efeito: 'pedaco', cor: '#e85d75', desligadaPadrao: true },
      { id: 'leite-po', nome: 'Leite em pó', efeito: 'po', cor: '#fffaf0', desligadaPadrao: true },
    ],
  },
]

/** Frutas que vão no chocolate. */
const frutasChocolate = (titulo: string, ajuda: string, max: number): Grupo => ({
  id: 'fruta',
  tipo: 'fruta',
  titulo,
  ajuda,
  min: 1,
  max,
  opcoes: [
    fruta('morango', 'Morango', '#f05a6e'),
    fruta('uva', 'Uva', '#8a45b5'),
    fruta('kiwi', 'Kiwi', '#93c83f'),
    fruta('abacaxi', 'Abacaxi', '#ffd23f'),
    fruta('manga', 'Manga', '#ffad33'),
    fruta('banana', 'Banana', '#f3dc6b'),
    { id: 'marshmallow', nome: 'Marshmallow', cor: '#fff4f6', desligadaPadrao: true },
  ],
})

export const catalogoPadrao = (): Produto[] => [
  {
    id: 'aroska',
    nome: 'Aroska sem álcool',
    descricao: 'Escolha uma pronta ou monte a sua.',
    img: '/images/drinks-800.webp',
    grupos: gruposAroska(),
    prontos: [
      { id: 'classica', nome: 'Clássica de morango', descricao: 'Morango, Sprite e leite condensado', escolhas: { fruta: ['morango'], base: ['sprite'], adicionais: ['leite-condensado'] } },
      { id: 'refrescante', nome: 'Limão com hortelã', descricao: 'Limão, Sprite e hortelã', escolhas: { fruta: ['limao'], base: ['sprite'], adicionais: ['hortela'] } },
      { id: 'tropical', nome: 'Maracujá cremoso', descricao: 'Maracujá, água e leite condensado', escolhas: { fruta: ['maracuja'], base: ['agua'], adicionais: ['leite-condensado'] } },
    ],
  },
  {
    id: 'cascata',
    nome: 'Copinho de frutas',
    descricao: 'Frutas banhadas no chocolate da cascata.',
    img: '/images/cascata.webp',
    grupos: [frutasChocolate('Frutas', 'Até 3', 3), ...gruposChocolate()],
    prontos: [
      { id: 'classico', nome: 'Clássico', descricao: 'Morango e uva no chocolate ao leite com granulado', escolhas: { fruta: ['morango', 'uva'], chocolate: ['ao-leite'], coberturas: ['granulado'] } },
      { id: 'tropical', nome: 'Tropical', descricao: 'Abacaxi, manga e kiwi no chocolate branco com coco', escolhas: { fruta: ['abacaxi', 'manga', 'kiwi'], chocolate: ['branco'], coberturas: ['coco'] } },
      { id: 'trufado', nome: 'Morango trufado', descricao: 'Morango no meio amargo com castanha', escolhas: { fruta: ['morango'], chocolate: ['meio-amargo'], coberturas: ['castanha'] } },
    ],
  },
  {
    id: 'fondue',
    nome: 'Fondue no palito',
    descricao: 'Frutas no palito com chocolate.',
    img: '/images/fondue-800.webp',
    grupos: [frutasChocolate('Frutas no palito', 'Até 4', 4), ...gruposChocolate()],
    prontos: [
      { id: 'morango', nome: 'Palito de morango', descricao: 'Só morango, no chocolate ao leite', escolhas: { fruta: ['morango'], chocolate: ['ao-leite'], coberturas: [] } },
      { id: 'misto', nome: 'Palito misto', descricao: 'Morango, uva, kiwi e abacaxi no chocolate ao leite', escolhas: { fruta: ['morango', 'uva', 'kiwi', 'abacaxi'], chocolate: ['ao-leite'], coberturas: [] } },
      { id: 'branco', nome: 'Palito branco', descricao: 'Morango e uva no chocolate branco com coco', escolhas: { fruta: ['morango', 'uva'], chocolate: ['branco'], coberturas: ['coco'] } },
    ],
  },
]

/* ------------------------------- Eventos -------------------------------- */

/** Visual do evento: 'refresh' (tropical, Aroskas) ou 'chocolate' (animações chocolatudas). */
export type Tema = 'refresh' | 'chocolate' | 'fondue'
export const TEMAS: { id: Tema; nome: string; descricao: string }[] = [
  { id: 'refresh', nome: 'Refresh', descricao: 'Aroskas sem álcool e drinks' },
  { id: 'chocolate', nome: 'Cascata', descricao: 'Copinho de frutas no chocolate' },
  { id: 'fondue', nome: 'Fondue', descricao: 'Frutas no palito com chocolate' },
]
/** Produto principal de cada modo: evento novo já nasce só com ele ligado. */
export const PRODUTO_DO_TEMA: Record<Tema, string> = { refresh: 'aroska', chocolate: 'cascata', fondue: 'fondue' }
/** Cascata e fondue usam o visual de chocolate. */
export const visualDoTema = (t: Tema): 'refresh' | 'chocolate' => (t === 'refresh' ? 'refresh' : 'chocolate')
/** Visual do copinho de cada produto (evento com vários produtos): Aroska é refresh, cascata e fondue são chocolate. */
export function visualDoProduto(produtoId: string, padrao: Tema): 'refresh' | 'chocolate' {
  const t = (Object.keys(PRODUTO_DO_TEMA) as Tema[]).find((k) => PRODUTO_DO_TEMA[k] === produtoId)
  return visualDoTema(t ?? padrao)
}
/** Modos ligados no evento (o produto principal de cada um não está desligado), com o modo principal primeiro. */
export function temasDoEvento(ev: Pick<Evento, 'tema' | 'desligados'>, catalogo?: Produto[]): Tema[] {
  const ligados = TEMAS.map((t) => t.id).filter((t) => {
    const id = PRODUTO_DO_TEMA[t]
    return !ev.desligados.includes(id) && (!catalogo || catalogo.some((p) => p.id === id))
  })
  return [...ligados.filter((t) => t === ev.tema), ...ligados.filter((t) => t !== ev.tema)]
}

/** O que a equipe personaliza na página do convidado, por evento. Vazio = texto padrão. */
export interface PaginaEvento {
  /** "Sua Aroska," */
  titulo?: string
  /** Parte do título em destaque (cor de acento): "sem fila." */
  destaque?: string
  texto?: string
  botao?: string
  /** Mensagem quando fica pronto: "Mostre o código no carrinho da Ganê." */
  pronto?: string
  /** Foto de fundo (URL enviada pelo admin). */
  fundo?: string
  /** Cor de destaque (#rrggbb). */
  cor?: string
  /** Os mesmos textos em inglês (vazio = texto padrão em inglês). */
  en?: TextosPagina
}
export type TextosPagina = Partial<Pick<PaginaEvento, 'titulo' | 'destaque' | 'texto' | 'botao' | 'pronto'>>

type PaginaCompleta = Required<Omit<PaginaEvento, 'fundo' | 'cor' | 'en'>> & { fundo: string; cor: string }
const PAGINAS: Record<Tema, PaginaCompleta> = {
  refresh: {
    titulo: 'Sua Aroska,',
    destaque: 'sem fila.',
    texto: 'Monte pelo celular. Avisamos no seu WhatsApp quando estiver pronto.',
    botao: 'Fazer meu pedido',
    pronto: 'Mostre o código no carrinho da Ganê.',
    fundo: '/images/drinks-800.webp',
    cor: '#ffc978',
  },
  chocolate: {
    titulo: 'Seu copinho no chocolate,',
    destaque: 'sem fila.',
    texto: 'Escolha as frutas e o chocolate da cascata pelo celular. Avisamos no WhatsApp quando estiver pronto.',
    botao: 'Montar meu copinho',
    pronto: 'Retire seu copinho na cascata da Ganê.',
    fundo: '/images/chocolate-pote.webp',
    cor: '#ecc097',
  },
  fondue: {
    titulo: 'Seu fondue,',
    destaque: 'sem fila.',
    texto: 'Frutas no palito com chocolate, do seu jeito. Avisamos no WhatsApp quando estiver pronto.',
    botao: 'Quero meu fondue',
    pronto: 'Retire seu palito no fondue da Ganê.',
    fundo: '/images/fondue-800.webp',
    cor: '#f2b37a',
  },
}
/** Evento com mais de um produto: texto geral, foto do carrinho. */
const PAGINA_MISTA: Omit<PaginaCompleta, 'cor'> = {
  titulo: 'Seu pedido,',
  destaque: 'sem fila.',
  texto: 'Escolha pelo celular. Avisamos no seu WhatsApp quando estiver pronto.',
  botao: 'Fazer meu pedido',
  pronto: 'Mostre o código no balcão da Ganê.',
  fundo: '/images/gane-evento.webp',
}
/** misto: o evento tem mais de um produto (Aroska, copinho, fondue...). */
export const paginaPadrao = (tema: Tema, misto = false): PaginaCompleta => ({ ...(PAGINAS[tema] ?? PAGINAS.refresh), ...(misto ? PAGINA_MISTA : {}) })

const PAGINAS_EN: Record<Tema, Required<TextosPagina>> = {
  refresh: {
    titulo: 'Your Aroska,',
    destaque: 'no line.',
    texto: 'Order from your phone. We will text you on WhatsApp when it is ready.',
    botao: 'Start my order',
    pronto: 'Show your code at the Ganê counter.',
  },
  chocolate: {
    titulo: 'Your chocolate fruit cup,',
    destaque: 'no line.',
    texto: 'Pick your fruit and the fountain chocolate from your phone. We will text you on WhatsApp when it is ready.',
    botao: 'Build my cup',
    pronto: 'Pick up your cup at the Ganê chocolate fountain.',
  },
  fondue: {
    titulo: 'Your fondue,',
    destaque: 'no line.',
    texto: 'Fruit on a stick with chocolate, your way. We will text you on WhatsApp when it is ready.',
    botao: 'I want my fondue',
    pronto: 'Pick up your stick at the Ganê fondue.',
  },
}
const PAGINA_MISTA_EN: Required<TextosPagina> = {
  titulo: 'Your order,',
  destaque: 'no line.',
  texto: 'Order from your phone. We will text you on WhatsApp when it is ready.',
  botao: 'Start my order',
  pronto: 'Show your code at the Ganê counter.',
}
export const paginaPadraoEn = (tema: Tema, misto = false): Required<TextosPagina> => (misto ? { ...PAGINA_MISTA_EN } : { ...(PAGINAS_EN[tema] ?? PAGINAS_EN.refresh) })

/** Página do convidado no idioma: em inglês vale o texto em inglês do evento ou o padrão em inglês. */
export function paginaNoIdioma(tema: Tema, pagina: PaginaEvento | undefined, idioma: 'pt' | 'en', misto = false): PaginaCompleta {
  const cheios = (o: object | undefined) => Object.fromEntries(Object.entries(o ?? {}).filter(([k, v]) => v && k !== 'en'))
  const base = { ...paginaPadrao(tema, misto), ...cheios(pagina) } as PaginaCompleta
  if (idioma === 'pt') return base
  return { ...base, ...paginaPadraoEn(tema, misto), ...cheios(pagina?.en) }
}

export interface Evento {
  /** Usado no link do QR: /pedido?e=<id>&mesa=3 */
  id: string
  nome: string
  tema: Tema
  data?: string
  ativo: boolean
  pausado: boolean
  /** O que NÃO será servido neste evento. */
  desligados: string[]
  pagina?: PaginaEvento
  /** Garçom leva o pedido na mesa. Desligado (padrão): o convidado retira no balcão. */
  naMesa?: boolean
}

/** O pedido vai até a mesa? Só quando o evento usa entrega na mesa e o convidado tem mesa. */
export const levaNaMesa = (ev: { naMesa?: boolean } | null | undefined, mesa: string | undefined) => Boolean(ev?.naMesa && mesa?.trim())

export const EVENTO_PADRAO = 'padrao'

export function novoEvento(id: string, nome: string, catalogo: Produto[], data?: string, tema: Tema = 'refresh', temas: Tema[] = [tema]): Evento {
  // Só os produtos escolhidos nascem ligados (ex.: só Aroska; ou Aroska e fondue). Dá para mudar depois.
  const desligados = trocarTemas(desligadosPadrao(catalogo), temas.length ? temas : [tema], catalogo)
  return { id, nome, tema, data, ativo: true, pausado: false, desligados }
}

/** Liga o produto principal de cada modo escolhido e desliga o dos outros; as opções desligadas continuam como estão. */
export function trocarTemas(desligados: string[], temas: Tema[], catalogo: Produto[]): string[] {
  const s = new Set(desligados)
  for (const t of TEMAS) {
    const id = PRODUTO_DO_TEMA[t.id]
    if (!catalogo.some((p) => p.id === id)) continue
    if (temas.includes(t.id)) s.delete(id)
    else s.add(id)
  }
  return [...s]
}

/** Chave de liga/desliga: 'aroska' (produto) ou 'aroska.fruta.morango' (opção). */
export const chaveOpcao = (produto: string, grupo: string, opcao: string) => `${produto}.${grupo}.${opcao}`
/** Chave de liga/desliga de uma opção pronta: 'cascata@tropical'. */
export const chavePronto = (produto: string, pronto: string) => `${produto}@${pronto}`

/** Todas as chaves que podem ser desligadas num evento. */
export function chavesValidas(catalogo: Produto[]): Set<string> {
  return new Set(
    catalogo.flatMap((p) => [
      p.id,
      ...p.grupos.flatMap((g) => g.opcoes.map((o) => chaveOpcao(p.id, g.id, o.id))),
      ...(p.prontos ?? []).map((x) => chavePronto(p.id, x.id)),
    ]),
  )
}

export function desligadosPadrao(catalogo: Produto[]): string[] {
  const out: string[] = []
  for (const p of catalogo) {
    if (p.desligadoPadrao) out.push(p.id)
    for (const g of p.grupos) for (const o of g.opcoes) if (o.desligadaPadrao) out.push(chaveOpcao(p.id, g.id, o.id))
    for (const x of p.prontos ?? []) if (x.desligadoPadrao) out.push(chavePronto(p.id, x.id))
  }
  return out
}

/** Catálogo filtrado pelo que está ligado no evento. */
export function cardapioAtivo(catalogo: Produto[], desligados: string[]): Produto[] {
  const off = new Set(desligados)
  const out: Produto[] = []
  for (const p of catalogo) {
    if (off.has(p.id)) continue
    const grupos = p.grupos.map((g) => ({ ...g, opcoes: g.opcoes.filter((o) => !off.has(chaveOpcao(p.id, g.id, o.id))) }))
    // Uma pronta some se foi desligada ou se algum ingrediente dela acabou
    const prontos = (p.prontos ?? []).filter(
      (x) => !off.has(chavePronto(p.id, x.id)) && grupos.every((g) => (x.escolhas[g.id] ?? []).every((id) => g.opcoes.some((o) => o.id === id))),
    )
    const montar = p.personalizavel !== false && grupos.length > 0 && grupos.every((g) => g.opcoes.length >= g.min)
    if (grupos.length && !montar && !prontos.length) continue
    out.push({ ...p, grupos, prontos, ...(grupos.length && !montar ? { personalizavel: false } : {}) })
  }
  return out
}

/** Transforma um nome em id de link: "Casamento Ana & João" → "casamento-ana-joao". */
export function slug(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}

/* ------------------------------- Pedidos -------------------------------- */

export type StatusPedido = 'novo' | 'preparando' | 'pronto' | 'entregue' | 'cancelado'
export const emAndamento = (s: StatusPedido) => s === 'novo' || s === 'preparando'

/** Como o convidado envia cada item. */
export interface ItemEnviado {
  produtoId: string
  /** Quando o convidado escolheu uma opção pronta. */
  prontoId?: string
  escolhas: Record<string, string[]>
}

/** O que a animação do copinho precisa para desenhar o item. */
export interface Visual {
  fruta?: { img?: string; cor?: string }
  /** Todas as frutas escolhidas (copinho de frutas e fondue mostram cada uma). */
  frutas?: { img?: string; cor?: string }[]
  liquido?: { cor?: string; gas?: boolean }
  extras: { efeito: Efeito; cor?: string; img?: string }[]
}

/** Como o item fica salvo e aparece para o garçom. */
export interface LinhaPedido {
  produtoId: string
  nome: string
  /** Nome da opção pronta, se foi uma (ex.: "Tropical"). */
  pronto?: string
  qtd: number
  /** Ex.: ['Morango', 'Sprite', '+ Leite condensado'] */
  detalhes: string[]
  img?: string
  visual?: Visual
}

/**
 * O que foi pedido, numa linha curta para o aviso do WhatsApp:
 * "Aroska sem álcool (Morango e Sprite)", "2x Fondue no palito (Morango, Kiwi e Uva) e Copinho de frutas (Tropical)".
 */
export function descreverParaAviso(itens: LinhaPedido[], idioma: 'pt' | 'en' = 'pt'): string {
  // Sem "sem álcool"/"Alcohol-free": a Meta barra mensagens que falam de álcool, mesmo para dizer que não tem
  const t = (x: string) => noIdioma(x, idioma).replace(/\s*sem álcool/gi, '').replace(/alcohol-free\s*/gi, '').trim()
  const e = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} ${idioma === 'en' ? 'and' : 'e'} ${xs[xs.length - 1]}` : (xs[0] ?? ''))
  const linhas = itens.map((l) => {
    const sabor = l.pronto ? t(l.pronto) : e(l.detalhes.filter((d) => !d.startsWith('+')).map(t))
    return `${l.qtd > 1 ? `${l.qtd}x ` : ''}${t(l.nome)}${sabor ? ` (${sabor})` : ''}`
  })
  const texto = e(linhas).replace(/\s+/g, ' ').trim()
  if (texto && texto.length <= 160) return texto
  const total = itens.reduce((s, l) => s + l.qtd, 0)
  if (idioma === 'en') return `${total} ${total === 1 ? 'item' : 'items'}`
  return `${total} ${total === 1 ? 'item' : 'itens'}`
}

/**
 * Cancelamento pelo convidado:
 *  cancelou   ainda não tinha começado (some da fila)
 *  pendente   já estava em preparo/pronto: o garçom decide reaproveitar ou descartar
 *  sobra      reaproveitado: fica disponível para um próximo pedido igual
 *  descartado / usado   encerrado
 */
export type Sobra = 'cancelou' | 'pendente' | 'sobra' | 'descartado' | 'usado'

/** Chave para comparar itens de pedidos (sobra x pedido novo). */
export const chaveItens = (itens: LinhaPedido[]) =>
  itens
    .map((l) => `${l.produtoId}|${l.pronto ?? ''}|${l.detalhes.join(',')}|${l.qtd}`)
    .sort()
    .join('#')

export interface Pedido {
  id: string
  /** Código de 3 letras mostrado ao convidado e ao garçom. */
  codigo: string
  evento: string
  nome: string
  /** Brasil: só dígitos, com DDD (71999999999). Fora do Brasil: + e o código do país (+14155550123). */
  telefone: string
  mesa: string
  itens: LinhaPedido[]
  status: StatusPedido
  criadoEm: number
  prontoEm?: number
  avisadoWhats?: boolean
  sobra?: Sobra
  /** Convidado usou o site em inglês: o aviso do WhatsApp vai em inglês. */
  idioma?: 'en'
}

/** Resposta pública para o convidado acompanhar o pedido. */
export interface StatusPublico {
  codigo: string
  nome: string
  status: StatusPedido
  itens: LinhaPedido[]
  /** Pedidos em preparo à frente deste. */
  naFrente: number
  avisoWhats: boolean
  mesa?: string
  /** Garçom leva na mesa (em vez de retirar no balcão). */
  naMesa?: boolean
}

export interface EstadoFila {
  pausado: boolean
  /** Por que não está aceitando: a equipe pausou, ou a fila encheu. */
  motivo?: 'pausado' | 'cheio' | null
  emPreparo: number
  evento: { id: string; nome: string; tema: Tema; pagina?: PaginaEvento; naMesa?: boolean } | null
  produtos: Produto[]
}

/** Letras sem vogais (evita formar palavras) e sem letras parecidas com números. */
export const LETRAS_CODIGO = 'BCDFGHJKLMNPQRSTVWXZ'

export function gerarCodigo(): string {
  const b = new Uint32Array(3)
  crypto.getRandomValues(b)
  return Array.from(b, (n) => LETRAS_CODIGO[n % LETRAS_CODIGO.length]).join('')
}

/* ---------------------- Limpeza de textos e contatos --------------------- */

const INVISIVEIS = /[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g
const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}\uFE0E\uFE0F\u20E3]/gu

/** Uma linha de texto limpa: sem caracteres invisíveis, emojis ou < >, espaços únicos. */
export function limparTexto(v: unknown, max: number): string {
  const s = String(v ?? '')
    .normalize('NFC')
    .replace(INVISIVEIS, ' ')
    .replace(EMOJI, '')
    .replace(/<[^<>]*>/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return Array.from(s).slice(0, max).join('').trim()
}

const PARTICULAS = new Set(['da', 'de', 'do', 'das', 'dos', 'e', 'di', 'du', 'del'])
const maiuscula = (p: string) => p.replace(/(^|[-'])(\p{L})/gu, (_, a: string, b: string) => a + b.toLocaleUpperCase('pt-BR'))

/** Nome no padrão "Maria da Silva": só letras, maiúsculas certas, até 30 caracteres. */
export function limparNome(v: unknown): string {
  const palavras = limparTexto(v, 80)
    .replace(/[’`´]/g, "'")
    .replace(/[^\p{L}\p{M}' -]/gu, ' ')
    .replace(/(['-])['-]+/g, '$1')
    .split(' ')
    .map((p) => p.replace(/^['-]+|['-]+$/g, ''))
    .filter(Boolean)
    .map((p, i) => {
      const min = p.toLocaleLowerCase('pt-BR')
      return i > 0 && PARTICULAS.has(min) ? min : maiuscula(min)
    })
  let nome = ''
  for (const p of palavras) {
    if ((nome ? nome.length + 1 : 0) + p.length > 30) break
    nome = nome ? `${nome} ${p}` : p
  }
  if (!nome && palavras[0]) nome = palavras[0].slice(0, 30)
  return nome.replace(/ (da|de|do|das|dos|e|di|du|del)$/, '')
}
export const nomeValido = (n: string) => (n.match(/\p{L}/gu)?.length ?? 0) >= 2

/** Mesa curta e em maiúsculas, sem a palavra "mesa": "mesa 4" vira "4". */
export function limparMesa(v: unknown): string {
  return limparTexto(v, 30)
    .replace(/^mesa\s*/i, '')
    .replace(/[^\p{L}\p{N} -]/gu, '')
    .trim()
    .slice(0, 12)
    .toLocaleUpperCase('pt-BR')
}

const DDDS = new Set(
  '11 12 13 14 15 16 17 18 19 21 22 24 27 28 31 32 33 34 35 37 38 41 42 43 44 45 46 47 48 49 51 53 54 55 61 62 63 64 65 66 67 68 69 71 73 74 75 77 79 81 82 83 84 85 86 87 88 89 91 92 93 94 95 96 97 98 99'.split(' '),
)

/**
 * Celular no padrão DDD + 9 dígitos (11 números, sem o 55).
 * Aceita +55, 0 na frente, código de operadora e o formato antigo sem o 9.
 */
export function limparTelefone(v: unknown): string {
  const bruto = String(v ?? '').trim()
  // Número de fora do Brasil: "+1 (415) 555-0123" vira "+14155550123"
  if (/^(\+|00)/.test(bruto)) {
    const i = bruto.replace(/\D/g, '').replace(/^00/, '')
    if (!i.startsWith('55')) return `+${i}`
  }
  let d = bruto.replace(/\D/g, '')
  if (d.length >= 12 && d.startsWith('55')) d = d.slice(2)
  d = d.replace(/^0+/, '')
  if (d.length === 13) d = d.slice(2)
  if (d.length === 10 && /[6-9]/.test(d[2])) d = `${d.slice(0, 2)}9${d.slice(2)}`
  return d
}
/** Fora do Brasil: + código do país e 7 a 14 dígitos. */
export const telefoneDeFora = (t: string) => /^\+[1-9]\d{7,14}$/.test(t)
export const telefoneValido = (t: string) =>
  telefoneDeFora(t) ||
  (/^\d{11}$/.test(t) && DDDS.has(t.slice(0, 2)) && t[2] === '9' && !/^(\d)\1+$/.test(t.slice(3)))
/** Máscara enquanto digita; quem cola com +55 vê o número como colou até sair do campo. */
export function mascaraTelefone(v: string): string {
  const d = v.replace(/\D/g, '')
  if (v.trim().startsWith('+') || d.length > 11) return v.replace(/[^\d+()\s-]/g, '').slice(0, 22)
  return formatarTelefone(d)
}
/** Ao sair do campo: se o número é válido, mostra no padrão (71) 99999-9999. */
export function ajustarTelefone(v: string): string {
  const t = limparTelefone(v)
  return telefoneValido(t) ? formatarTelefone(t) : v
}
export const AVISO_TELEFONE = 'Use um celular com DDD, ex.: (71) 99999-9999.'
export const AVISO_TELEFONE_EN = 'Add your country code, e.g. +1 415 555 0123. Brazilian numbers: (71) 99999-9999.'
/** Número completo para o WhatsApp, com o código do país e sem o +: 5571999999999 ou 14155550123. */
export const telefoneInternacional = (t: string) => (t.startsWith('+') ? t.slice(1) : `55${t}`)

export function formatarTelefone(t: string): string {
  if (t.startsWith('+')) return t
  const d = t.replace(/\D/g, '').slice(0, 11)
  if (d.length <= 2) return d ? `(${d}` : ''
  if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`
  if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
}

/** Texto curto do item, igual para convidado e garçom. */
export function descreverEscolhas(p: Produto, escolhas: Record<string, string[]>): string[] {
  const out: string[] = []
  for (const g of p.grupos) {
    for (const id of escolhas[g.id] ?? []) {
      const o = g.opcoes.find((x) => x.id === id)
      if (o) out.push(g.tipo === 'extra' ? `+ ${o.nome}` : o.nome)
    }
  }
  return out
}

/** Monta o visual da animação a partir das escolhas. */
export function visualDe(p: Produto, escolhas: Record<string, string[]>): Visual {
  const v: Visual = { extras: [] }
  for (const g of p.grupos) {
    const ops = (escolhas[g.id] ?? []).map((id) => g.opcoes.find((o) => o.id === id)).filter((o): o is Opcao => Boolean(o))
    if (g.tipo === 'fruta' && ops[0]) {
      v.fruta = { img: ops[0].img, cor: ops[0].cor }
      if (ops.length > 1) v.frutas = ops.map((o) => ({ img: o.img, cor: o.cor }))
    }
    if (g.tipo === 'liquido' && ops[0]) v.liquido = { cor: ops[0].cor, gas: ops[0].gas }
    if (g.tipo === 'extra') for (const o of ops) v.extras.push({ efeito: o.efeito ?? 'pedaco', cor: o.cor, img: o.img })
  }
  return v
}

/** Foto real do item: a da opção pronta, a do sabor escolhido (primeira opção com foto) ou a do produto. */
export function fotoDoItem(p: Produto, escolhas: Record<string, string[]>, pronto?: Pronto): string {
  if (pronto?.img) return pronto.img
  for (const g of p.grupos)
    for (const id of escolhas[g.id] ?? []) {
      const f = g.opcoes.find((o) => o.id === id)?.foto
      if (f) return f
    }
  return p.img
}

/** Valida o carrinho contra o cardápio ativo do evento. Junta itens iguais. */
export function validarItens(entrada: unknown, ativos: Produto[]): LinhaPedido[] | string {
  if (!Array.isArray(entrada) || entrada.length === 0) return 'Escolha pelo menos um item.'
  if (entrada.length > limites.maxItensPorPedido) return `Máximo de ${limites.maxItensPorPedido} itens por pedido.`
  const linhas: LinhaPedido[] = []

  for (const bruto of entrada) {
    const e = bruto as Partial<ItemEnviado>
    const p = ativos.find((x) => x.id === e.produtoId)
    if (!p) return 'Um dos itens não está disponível agora.'
    let escolhas: Record<string, string[]> = {}
    let pronto: Pronto | undefined
    if (e.prontoId !== undefined) {
      // Opção pronta: os ingredientes vêm do catálogo, não do celular
      pronto = (p.prontos ?? []).find((x) => x.id === e.prontoId)
      if (!pronto) return `${p.nome}: essa opção acabou. Escolha outra.`
      escolhas = structuredClone(pronto.escolhas)
    } else {
      if (p.grupos.length && p.personalizavel === false) return `${p.nome}: escolha uma das opções prontas.`
      for (const g of p.grupos) {
        const ids = Array.isArray(e.escolhas?.[g.id]) ? [...new Set(e.escolhas![g.id].map(String))] : []
        if (ids.length < g.min || ids.length > g.max) return `Confira a escolha de ${g.titulo.toLowerCase()}.`
        if (!ids.every((id) => g.opcoes.some((o) => o.id === id))) return `Uma opção de ${g.titulo.toLowerCase()} acabou. Escolha outra.`
        escolhas[g.id] = ids
      }
    }
    const detalhes = descreverEscolhas(p, escolhas)
    const igual = linhas.find((l) => l.produtoId === p.id && l.pronto === pronto?.nome && l.detalhes.join('|') === detalhes.join('|'))
    if (igual) igual.qtd++
    else
      linhas.push({
        produtoId: p.id,
        nome: p.nome,
        ...(pronto ? { pronto: pronto.nome } : {}),
        qtd: 1,
        detalhes,
        img: fotoDoItem(p, escolhas, pronto),
        visual: p.grupos.length ? visualDe(p, escolhas) : undefined,
      })
  }
  return linhas
}

/* ------------------------ Validação do catálogo ------------------------- */

const txt = limparTexto
const idOk = (v: unknown) => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(v)
const imgOk = (v: unknown) => typeof v === 'string' && (/^\/[\w\-./]+$/.test(v) || /^https:\/\/[\w.-]+\.supabase\.co\/storage\/v1\/object\/public\/[\w\-./%]+$/.test(v))
const corOk = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const EFEITOS: Efeito[] = ['calda', 'po', 'folha', 'pedaco']
const TIPOS: TipoGrupo[] = ['fruta', 'liquido', 'extra']

/** Confere e limpa a personalização da página de um evento. */
export function validarPagina(v: unknown): PaginaEvento {
  const b = (v ?? {}) as Record<string, unknown>
  const out: PaginaEvento = {}
  const campos: [keyof PaginaEvento, number][] = [
    ['titulo', 40],
    ['destaque', 30],
    ['texto', 140],
    ['botao', 30],
    ['pronto', 90],
  ]
  const en = (b.en ?? {}) as Record<string, unknown>
  const textosEn: TextosPagina = {}
  for (const [k, max] of campos) {
    const t = txt(b[k], max)
    if (t) out[k] = t
    const e = txt(en[k], max)
    if (e) textosEn[k as keyof TextosPagina] = e
  }
  if (Object.keys(textosEn).length) out.en = textosEn
  if (b.fundo && imgOk(b.fundo)) out.fundo = String(b.fundo)
  if (corOk(b.cor)) out.cor = String(b.cor).toLowerCase()
  return out
}

/** Confere e limpa um catálogo vindo do painel. */
export function validarCatalogo(entrada: unknown): Produto[] | string {
  if (!Array.isArray(entrada) || entrada.length > 40) return 'Catálogo inválido.'
  const ids = new Set<string>()
  const out: Produto[] = []
  for (const bp of entrada as Partial<Produto>[]) {
    if (!idOk(bp.id) || ids.has(bp.id!)) return 'Produto com identificador inválido ou repetido.'
    ids.add(bp.id!)
    const nome = txt(bp.nome, 40)
    if (!nome) return 'Todo produto precisa de nome.'
    if (!imgOk(bp.img)) return `Imagem inválida em ${nome}.`
    const grupos: Grupo[] = []
    for (const bg of (Array.isArray(bp.grupos) ? bp.grupos : []) as Partial<Grupo>[]) {
      if (!idOk(bg.id) || !TIPOS.includes(bg.tipo as TipoGrupo)) return `Grupo inválido em ${nome}.`
      const min = Math.max(0, Math.min(5, Number(bg.min) || 0))
      const max = Math.max(1, Math.min(5, Number(bg.max) || 1))
      const opIds = new Set<string>()
      const opcoes: Opcao[] = []
      for (const bo of (Array.isArray(bg.opcoes) ? bg.opcoes : []) as Partial<Opcao>[]) {
        if (!idOk(bo.id) || opIds.has(bo.id!)) return `Opção com identificador inválido em ${nome}.`
        opIds.add(bo.id!)
        const nomeOp = txt(bo.nome, 30)
        if (!nomeOp) return `Toda opção precisa de nome (${nome}).`
        if (bo.img !== undefined && !imgOk(bo.img)) return `Imagem inválida em ${nomeOp}.`
        if (bo.foto !== undefined && bo.foto !== '' && !imgOk(bo.foto)) return `Foto inválida em ${nomeOp}.`
        opcoes.push({
          id: bo.id!,
          nome: nomeOp,
          ...(bo.img ? { img: bo.img } : {}),
          ...(bo.foto ? { foto: bo.foto } : {}),
          ...(corOk(bo.cor) ? { cor: bo.cor } : {}),
          ...(bo.gas ? { gas: true } : {}),
          ...(EFEITOS.includes(bo.efeito as Efeito) ? { efeito: bo.efeito } : {}),
          ...(bo.desligadaPadrao ? { desligadaPadrao: true } : {}),
        })
      }
      grupos.push({ id: bg.id!, tipo: bg.tipo as TipoGrupo, titulo: txt(bg.titulo, 30) || 'Opções', ajuda: txt(bg.ajuda, 30), min: Math.min(min, max), max, opcoes })
    }
    const prontos: Pronto[] = []
    const prIds = new Set<string>()
    for (const bx of (Array.isArray(bp.prontos) ? bp.prontos : []).slice(0, 20) as Partial<Pronto>[]) {
      if (!idOk(bx.id) || prIds.has(bx.id!)) return `Opção pronta com identificador inválido em ${nome}.`
      prIds.add(bx.id!)
      const nomePr = txt(bx.nome, 30)
      if (!nomePr) return `Toda opção pronta precisa de nome (${nome}).`
      if (bx.img !== undefined && bx.img !== '' && !imgOk(bx.img)) return `Imagem inválida em ${nomePr}.`
      // Só ingredientes que existem no produto
      const escolhas: Record<string, string[]> = {}
      for (const g of grupos) {
        const brutos = bx.escolhas?.[g.id]
        escolhas[g.id] = (Array.isArray(brutos) ? [...new Set(brutos.map(String))] : []).filter((id) => g.opcoes.some((o) => o.id === id)).slice(0, g.max)
      }
      prontos.push({
        id: bx.id!,
        nome: nomePr,
        ...(txt(bx.descricao, 90) ? { descricao: txt(bx.descricao, 90) } : {}),
        ...(bx.img ? { img: bx.img } : {}),
        escolhas,
        ...(bx.desligadoPadrao ? { desligadoPadrao: true } : {}),
      })
    }
    out.push({
      id: bp.id!,
      nome,
      descricao: txt(bp.descricao, 90),
      img: bp.img!,
      grupos,
      ...(prontos.length ? { prontos } : {}),
      ...(bp.personalizavel === false ? { personalizavel: false } : {}),
      ...(bp.desligadoPadrao ? { desligadoPadrao: true } : {}),
    })
  }
  return out
}
