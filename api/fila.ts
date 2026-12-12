/**
 * /api/fila
 *   GET   estado público: fila pausada?, quantos em preparo, o que está desligado no cardápio
 *   POST  garçom (PIN): { pausado?: boolean, zerar?: true, desligados?: string[] }
 */
import { cardapio, desligadosPadrao, type EstadoFila } from '../src/pedidos/cardapio.js'
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { store } from './_lib/store.js'

/** Só aceita chaves que existem no cardápio. */
const chavesValidas = new Set(
  cardapio.produtos.flatMap((p) => [p.id, ...p.grupos.flatMap((g) => g.opcoes.map((o) => `${p.id}.${g.id}.${o.id}`))]),
)

export async function GET(): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  const [pausado, ativos, desligados] = await Promise.all([store.pausado(), store.ativos(), store.desligados()])
  const emPreparo = ativos.filter((p) => p.status === 'novo').length
  const estado: EstadoFila = { pausado: pausado || emPreparo >= cardapio.maxPedidosAbertos, emPreparo, desligados }
  return json(estado)
}

export async function POST(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)

  let corpo: { pausado?: boolean; zerar?: boolean; desligados?: unknown; padrao?: boolean }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Pedido inválido.')
  }
  if (corpo.zerar) await store.zerar()
  if (typeof corpo.pausado === 'boolean') await store.setPausado(corpo.pausado)
  if (corpo.padrao) await store.setDesligados(desligadosPadrao())
  if (Array.isArray(corpo.desligados)) {
    await store.setDesligados([...new Set(corpo.desligados.map(String))].filter((k) => chavesValidas.has(k)))
  }
  const [pausado, desligados] = await Promise.all([store.pausado(), store.desligados()])
  return json({ ok: true, pausado, desligados })
}
