/**
 * Cardápio do sistema de pedidos por QR Code.
 *
 * Tudo que pode ser servido já fica cadastrado aqui. Antes de cada evento, no
 * painel do garçom (aba "Cardápio"), vocês ligam/desligam produtos e opções
 * (frutas, bases, adicionais). Este arquivo também é usado pela API para validar.
 *
 * Imagens das frutas: /public/frutas/<id>.png (fundo transparente). Para trocar
 * por uma foto, basta substituir o arquivo mantendo o nome.
 */

export interface Opcao {
  id: string
  nome: string
  img?: string
  /** Começa desligada até alguém ativar no painel. */
  desligadaPadrao?: boolean
}

export interface Grupo {
  id: string
  titulo: string
  ajuda: string
  min: number
  max: number
  /** Mostra as opções como cartões com imagem. */
  comImagem?: boolean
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

const fruta = (id: string, nome: string, desligadaPadrao = false): Opcao => ({
  id,
  nome,
  img: `/frutas/${id}.png`,
  desligadaPadrao,
})

export const cardapio = {
  /** Quantas unidades, no total, cada pedido pode ter. */
  maxItensPorPedido: 3,
  /** Acima disso o QR pausa sozinho, para não afogar o garçom. */
  maxPedidosAbertos: 25,

  produtos: [
    {
      id: 'aroska',
      nome: 'Aroska sem álcool',
      descricao: 'Monte a sua: fruta, base e adicionais.',
      img: '/images/drinks-800.webp',
      grupos: [
        {
          id: 'fruta',
          titulo: 'Fruta',
          ajuda: 'Escolha 1',
          min: 1,
          max: 1,
          comImagem: true,
          opcoes: [
            fruta('morango', 'Morango'),
            fruta('limao', 'Limão'),
            fruta('kiwi', 'Kiwi'),
            fruta('abacaxi', 'Abacaxi'),
            fruta('acerola', 'Acerola'),
            fruta('umbu', 'Umbu'),
            fruta('maracuja', 'Maracujá'),
            fruta('uva', 'Uva'),
            fruta('manga', 'Manga', true),
            fruta('tangerina', 'Tangerina', true),
            fruta('melancia', 'Melancia', true),
            fruta('caju', 'Caju', true),
          ],
        },
        {
          id: 'base',
          titulo: 'Base',
          ajuda: 'Escolha 1',
          min: 1,
          max: 1,
          opcoes: [
            { id: 'agua', nome: 'Água' },
            { id: 'sprite', nome: 'Sprite' },
            { id: 'agua-gas', nome: 'Água com gás', desligadaPadrao: true },
            { id: 'tonica', nome: 'Água tônica', desligadaPadrao: true },
          ],
        },
        {
          id: 'adicionais',
          titulo: 'Adicionais',
          ajuda: 'Até 2, opcional',
          min: 0,
          max: 2,
          opcoes: [
            { id: 'leite-condensado', nome: 'Leite condensado' },
            { id: 'leite-po', nome: 'Leite em pó' },
            { id: 'hortela', nome: 'Hortelã' },
            { id: 'gengibre', nome: 'Gengibre', desligadaPadrao: true },
            { id: 'mel', nome: 'Mel', desligadaPadrao: true },
            { id: 'canela', nome: 'Canela', desligadaPadrao: true },
          ],
        },
      ],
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
  ] as Produto[],
}

/* ---------- Ligar/desligar por evento ---------- */

/** Chave de liga/desliga: 'aroska' (produto) ou 'aroska.fruta.morango' (opção). */
export const chaveOpcao = (produto: string, grupo: string, opcao: string) => `${produto}.${grupo}.${opcao}`

/** Estado padrão: o que começa desligado. */
export function desligadosPadrao(): string[] {
  const out: string[] = []
  for (const p of cardapio.produtos) {
    if (p.desligadoPadrao) out.push(p.id)
    for (const g of p.grupos) for (const o of g.opcoes) if (o.desligadaPadrao) out.push(chaveOpcao(p.id, g.id, o.id))
  }
  return out
}

/** Cardápio filtrado pelo que está ligado no evento. */
export function cardapioAtivo(desligados: string[]): Produto[] {
  const off = new Set(desligados)
  return cardapio.produtos
    .filter((p) => !off.has(p.id))
    .map((p) => ({
      ...p,
      grupos: p.grupos.map((g) => ({ ...g, opcoes: g.opcoes.filter((o) => !off.has(chaveOpcao(p.id, g.id, o.id))) })),
    }))
    .filter((p) => p.grupos.every((g) => g.opcoes.length >= g.min))
}

/* ---------- Pedidos ---------- */

export type StatusPedido = 'novo' | 'pronto' | 'entregue' | 'cancelado'

/** Como o convidado envia cada item. */
export interface ItemEnviado {
  produtoId: string
  escolhas: Record<string, string[]>
}

/** Como o item fica salvo e aparece para o garçom. */
export interface LinhaPedido {
  produtoId: string
  nome: string
  qtd: number
  /** Ex.: ['Morango', 'Sprite', '+ Leite condensado'] */
  detalhes: string[]
}

export interface Pedido {
  id: string
  numero: number
  nome: string
  mesa: string
  itens: LinhaPedido[]
  status: StatusPedido
  criadoEm: number
  prontoEm?: number
}

/** Resposta pública para o convidado acompanhar o pedido. */
export interface StatusPublico {
  numero: number
  nome: string
  status: StatusPedido
  itens: LinhaPedido[]
  /** Pedidos em preparo à frente deste. */
  naFrente: number
}

export interface EstadoFila {
  pausado: boolean
  emPreparo: number
  desligados: string[]
}

/** Texto curto do item, igual para convidado e garçom. */
export function descreverEscolhas(p: Produto, escolhas: Record<string, string[]>): string[] {
  const out: string[] = []
  for (const g of p.grupos) {
    for (const id of escolhas[g.id] ?? []) {
      const o = g.opcoes.find((x) => x.id === id)
      if (o) out.push(g.min === 0 ? `+ ${o.nome}` : o.nome)
    }
  }
  return out
}

/** Valida o carrinho contra o que está ligado no evento. Junta itens iguais. */
export function validarItens(entrada: unknown, desligados: string[]): LinhaPedido[] | string {
  if (!Array.isArray(entrada) || entrada.length === 0) return 'Escolha pelo menos um item.'
  if (entrada.length > cardapio.maxItensPorPedido) return `Máximo de ${cardapio.maxItensPorPedido} itens por pedido.`
  const ativos = cardapioAtivo(desligados)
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
    else linhas.push({ produtoId: p.id, nome: p.nome, qtd: 1, detalhes })
  }
  return linhas
}
