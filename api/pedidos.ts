/**
 * /api/pedidos
 *   POST              convidado cria um pedido           { nome, mesa, itens }
 *   GET  ?id=...      convidado acompanha o pedido
 *   GET               garçom lista a fila (PIN)
 *   PATCH ?id=...     garçom muda o status (PIN)        { status }
 */
import { cardapio, validarItens, type Pedido, type StatusPedido, type StatusPublico } from '../src/pedidos/cardapio.js'
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { store } from './_lib/store.js'

const limpar = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, max)

function novoId(): string {
  const b = new Uint8Array(12)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

export async function POST(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio

  let corpo: Record<string, unknown>
  try {
    corpo = (await req.json()) as Record<string, unknown>
  } catch {
    return erro('Pedido inválido.')
  }

  const nome = limpar(corpo.nome, 30)
  const mesa = limpar(corpo.mesa, 12)
  if (!nome) return erro('Informe seu nome.')
  const [pausado, ativos, desligados] = await Promise.all([store.pausado(), store.ativos(), store.desligados()])
  const itens = validarItens(corpo.itens, desligados)
  if (typeof itens === 'string') return erro(itens)

  const emPreparo = ativos.filter((p) => p.status === 'novo').length
  if (pausado || emPreparo >= cardapio.maxPedidosAbertos) {
    return erro('Estamos com muitos pedidos agora. Tente de novo em alguns minutos.', 409)
  }

  const pedido: Pedido = {
    id: novoId(),
    numero: await store.proximoNumero(),
    nome,
    mesa,
    itens,
    status: 'novo',
    criadoEm: Date.now(),
  }
  await store.salvar(pedido, true)
  return json({ id: pedido.id, numero: pedido.numero }, 201)
}

export async function GET(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  const id = new URL(req.url).searchParams.get('id')

  if (id) {
    const p = await store.buscar(id)
    if (!p) return erro('Pedido não encontrado.', 404)
    let naFrente = 0
    if (p.status === 'novo') {
      const ativos = await store.ativos()
      naFrente = ativos.filter((a) => a.status === 'novo' && a.numero < p.numero).length
    }
    const publico: StatusPublico = { numero: p.numero, nome: p.nome, status: p.status, itens: p.itens, naFrente }
    return json(publico)
  }

  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)
  const [pedidos, pausado] = await Promise.all([store.ativos(), store.pausado()])
  return json({ pedidos, pausado })
}

const PROXIMO: Record<StatusPedido, StatusPedido[]> = {
  novo: ['pronto', 'cancelado'],
  pronto: ['entregue', 'novo', 'cancelado'],
  entregue: [],
  cancelado: [],
}

export async function PATCH(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)

  const id = new URL(req.url).searchParams.get('id')
  const p = id ? await store.buscar(id) : null
  if (!p) return erro('Pedido não encontrado.', 404)

  let status: StatusPedido
  try {
    status = ((await req.json()) as { status: StatusPedido }).status
  } catch {
    return erro('Status inválido.')
  }
  if (!PROXIMO[p.status].includes(status)) return erro('Mudança de status não permitida.')

  p.status = status
  if (status === 'pronto') p.prontoEm = Date.now()
  await store.salvar(p, status === 'novo' || status === 'pronto')
  return json(p)
}
