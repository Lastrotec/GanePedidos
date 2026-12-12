/**
 * Catálogo, eventos e pedidos: tipos e regras compartilhados entre o site e a API.
 *
 * - O catálogo (produtos, frutas, bases, adicionais) fica salvo no banco e é editado
 *   em /admin. `catalogoPadrao` é só o ponto de partida.
 * - Cada evento liga/desliga o que vai servir (`desligados`) e tem seus QR Codes.
 */

/* ------------------------------- Catálogo ------------------------------- */

/** Como o ingrediente entra no copinho da animação. */
export type Efeito = 'calda' | 'po' | 'folha' | 'pedaco'

export interface Opcao {
  id: string
  nome: string
  img?: string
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

export interface Produto {
  id: string
  nome: string
  descricao: string
  img: string
  grupos: Grupo[]
  desligadoPadrao?: boolean
}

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

export const catalogoPadrao = (): Produto[] => [
  {
    id: 'aroska',
    nome: 'Aroska sem álcool',
    descricao: 'Monte a sua: fruta, base e adicionais.',
    img: '/images/drinks-800.webp',
    grupos: gruposAroska(),
  },
  {
    id: 'cascata',
    nome: 'Copinho da cascata',
    descricao: 'Frutas e doces banhados no chocolate.',
    img: '/images/cascata.webp',
    grupos: [],
    desligadoPadrao: true,
  },
  {
    id: 'fondue',
    nome: 'Fondue de frutas',
    descricao: 'Frutas no palito com calda.',
    img: '/images/fondue-800.webp',
    grupos: [],
    desligadoPadrao: true,
  },
]

/* ------------------------------- Eventos -------------------------------- */

/** Visual do evento: 'refresh' (tropical, Aroskas) ou 'chocolate' (animações chocolatudas). */
export type Tema = 'refresh' | 'chocolate'
export const TEMAS: { id: Tema; nome: string; descricao: string }[] = [
  { id: 'refresh', nome: 'Refresh', descricao: 'Tropical, para Aroskas e drinks' },
  { id: 'chocolate', nome: 'Chocolate', descricao: 'Chocolate escorrendo, para cascatas e fondue' },
]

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
}

export const EVENTO_PADRAO = 'padrao'

export function novoEvento(id: string, nome: string, catalogo: Produto[], data?: string, tema: Tema = 'refresh'): Evento {
  return { id, nome, tema, data, ativo: true, pausado: false, desligados: desligadosPadrao(catalogo) }
}

/** Chave de liga/desliga: 'aroska' (produto) ou 'aroska.fruta.morango' (opção). */
export const chaveOpcao = (produto: string, grupo: string, opcao: string) => `${produto}.${grupo}.${opcao}`

export function desligadosPadrao(catalogo: Produto[]): string[] {
  const out: string[] = []
  for (const p of catalogo) {
    if (p.desligadoPadrao) out.push(p.id)
    for (const g of p.grupos) for (const o of g.opcoes) if (o.desligadaPadrao) out.push(chaveOpcao(p.id, g.id, o.id))
  }
  return out
}

/** Catálogo filtrado pelo que está ligado no evento. */
export function cardapioAtivo(catalogo: Produto[], desligados: string[]): Produto[] {
  const off = new Set(desligados)
  return catalogo
    .filter((p) => !off.has(p.id))
    .map((p) => ({
      ...p,
      grupos: p.grupos.map((g) => ({ ...g, opcoes: g.opcoes.filter((o) => !off.has(chaveOpcao(p.id, g.id, o.id))) })),
    }))
    .filter((p) => p.grupos.every((g) => g.opcoes.length >= g.min))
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
  escolhas: Record<string, string[]>
}

/** O que a animação do copinho precisa para desenhar o item. */
export interface Visual {
  fruta?: { img?: string; cor?: string }
  liquido?: { cor?: string; gas?: boolean }
  extras: { efeito: Efeito; cor?: string }[]
}

/** Como o item fica salvo e aparece para o garçom. */
export interface LinhaPedido {
  produtoId: string
  nome: string
  qtd: number
  /** Ex.: ['Morango', 'Sprite', '+ Leite condensado'] */
  detalhes: string[]
  img?: string
  visual?: Visual
}

export interface Pedido {
  id: string
  /** Código de 3 letras mostrado ao convidado e ao garçom. */
  codigo: string
  evento: string
  nome: string
  /** Só dígitos, com DDD. */
  telefone: string
  mesa: string
  itens: LinhaPedido[]
  status: StatusPedido
  criadoEm: number
  prontoEm?: number
  avisadoWhats?: boolean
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
}

export interface EstadoFila {
  pausado: boolean
  /** Por que não está aceitando: a equipe pausou, ou a fila encheu. */
  motivo?: 'pausado' | 'cheio' | null
  emPreparo: number
  evento: { id: string; nome: string; tema: Tema } | null
  produtos: Produto[]
}

/** Letras sem vogais (evita formar palavras) e sem letras parecidas com números. */
export const LETRAS_CODIGO = 'BCDFGHJKLMNPQRSTVWXZ'

export function gerarCodigo(): string {
  const b = new Uint32Array(3)
  crypto.getRandomValues(b)
  return Array.from(b, (n) => LETRAS_CODIGO[n % LETRAS_CODIGO.length]).join('')
}

export function limparTelefone(v: unknown): string {
  return String(v ?? '').replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '')
}
export const telefoneValido = (t: string) => /^[1-9]{2}9?\d{8}$/.test(t)

export function formatarTelefone(t: string): string {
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
    if (g.tipo === 'fruta' && ops[0]) v.fruta = { img: ops[0].img, cor: ops[0].cor }
    if (g.tipo === 'liquido' && ops[0]) v.liquido = { cor: ops[0].cor, gas: ops[0].gas }
    if (g.tipo === 'extra') for (const o of ops) v.extras.push({ efeito: o.efeito ?? 'pedaco', cor: o.cor })
  }
  return v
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
    const escolhas: Record<string, string[]> = {}
    for (const g of p.grupos) {
      const ids = Array.isArray(e.escolhas?.[g.id]) ? [...new Set(e.escolhas![g.id].map(String))] : []
      if (ids.length < g.min || ids.length > g.max) return `Confira a escolha de ${g.titulo.toLowerCase()}.`
      if (!ids.every((id) => g.opcoes.some((o) => o.id === id))) return `Uma opção de ${g.titulo.toLowerCase()} acabou. Escolha outra.`
      escolhas[g.id] = ids
    }
    const detalhes = descreverEscolhas(p, escolhas)
    const igual = linhas.find((l) => l.produtoId === p.id && l.detalhes.join('|') === detalhes.join('|'))
    if (igual) igual.qtd++
    else linhas.push({ produtoId: p.id, nome: p.nome, qtd: 1, detalhes, img: p.img, visual: p.grupos.length ? visualDe(p, escolhas) : undefined })
  }
  return linhas
}

/* ------------------------ Validação do catálogo ------------------------- */

const txt = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, max)
const idOk = (v: unknown) => typeof v === 'string' && /^[a-z0-9][a-z0-9-]{0,39}$/.test(v)
const imgOk = (v: unknown) => typeof v === 'string' && (/^\/[\w\-./]+$/.test(v) || /^https:\/\/[\w.-]+\.supabase\.co\/storage\/v1\/object\/public\/[\w\-./%]+$/.test(v))
const corOk = (v: unknown) => typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)
const EFEITOS: Efeito[] = ['calda', 'po', 'folha', 'pedaco']
const TIPOS: TipoGrupo[] = ['fruta', 'liquido', 'extra']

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
        opcoes.push({
          id: bo.id!,
          nome: nomeOp,
          ...(bo.img ? { img: bo.img } : {}),
          ...(corOk(bo.cor) ? { cor: bo.cor } : {}),
          ...(bo.gas ? { gas: true } : {}),
          ...(EFEITOS.includes(bo.efeito as Efeito) ? { efeito: bo.efeito } : {}),
          ...(bo.desligadaPadrao ? { desligadaPadrao: true } : {}),
        })
      }
      grupos.push({ id: bg.id!, tipo: bg.tipo as TipoGrupo, titulo: txt(bg.titulo, 30) || 'Opções', ajuda: txt(bg.ajuda, 30), min: Math.min(min, max), max, opcoes })
    }
    out.push({ id: bp.id!, nome, descricao: txt(bp.descricao, 90), img: bp.img!, grupos, ...(bp.desligadoPadrao ? { desligadoPadrao: true } : {}) })
  }
  return out
}
