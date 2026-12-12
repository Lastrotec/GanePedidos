/**
 * Cardápio do sistema de pedidos por QR Code.
 *
 * Edite aqui os itens servidos no evento. Itens com `sabores` aparecem com uma
 * linha por sabor. Este arquivo também é usado pela API para validar os pedidos.
 */

export interface ItemCardapio {
  id: string
  nome: string
  descricao: string
  emoji: string
  sabores?: string[]
}

export const cardapio = {
  /** Quantas unidades, no total, cada pedido pode ter. */
  maxItensPorPedido: 3,
  /** Acima disso o QR pausa sozinho, para não afogar o garçom. */
  maxPedidosAbertos: 25,

  // TODO: confirmar itens e sabores reais com a equipe da Ganê.
  itens: [
    {
      id: 'aroska',
      nome: 'Aroska sem álcool',
      descricao: 'Refrescante e tropical.',
      emoji: '🍹',
      sabores: ['Morango', 'Maracujá', 'Limão', 'Abacaxi com hortelã'],
    },
    {
      id: 'coquetel',
      nome: 'Coquetel sem álcool',
      descricao: 'Colorido e geladinho.',
      emoji: '🍸',
      sabores: ['Tropical', 'Frutas vermelhas'],
    },
    {
      id: 'cascata',
      nome: 'Copinho da cascata',
      descricao: 'Frutas e doces banhados no chocolate.',
      emoji: '🍫',
    },
    {
      id: 'fondue',
      nome: 'Fondue de frutas',
      descricao: 'Frutas no palito com calda.',
      emoji: '🍓',
    },
  ] as ItemCardapio[],
}

export type StatusPedido = 'novo' | 'pronto' | 'entregue' | 'cancelado'

export interface LinhaPedido {
  itemId: string
  nome: string
  sabor?: string
  qtd: number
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
}

/** Valida e normaliza o carrinho enviado pelo convidado. */
export function validarItens(entrada: unknown): LinhaPedido[] | string {
  if (!Array.isArray(entrada) || entrada.length === 0) return 'Escolha pelo menos um item.'
  const linhas: LinhaPedido[] = []
  let total = 0
  for (const bruto of entrada) {
    const l = bruto as Partial<LinhaPedido>
    const item = cardapio.itens.find((i) => i.id === l.itemId)
    if (!item) return 'Item inválido.'
    const qtd = Number(l.qtd)
    if (!Number.isInteger(qtd) || qtd < 1) return 'Quantidade inválida.'
    let sabor: string | undefined
    if (item.sabores) {
      if (!l.sabor || !item.sabores.includes(l.sabor)) return 'Sabor inválido.'
      sabor = l.sabor
    }
    total += qtd
    linhas.push({ itemId: item.id, nome: item.nome, sabor, qtd })
  }
  if (total > cardapio.maxItensPorPedido) return `Máximo de ${cardapio.maxItensPorPedido} itens por pedido.`
  return linhas
}
