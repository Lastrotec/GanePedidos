/**
 * /api/fila
 *   GET   estado público da fila (pausada? quantos em preparo?)
 *   POST  garçom pausa/retoma ou zera o evento (PIN)   { pausado?: boolean, zerar?: true }
 */
import { cardapio, type EstadoFila } from '../src/pedidos/cardapio.js'
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { store } from './_lib/store.js'

export async function GET(): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  const [pausado, ativos] = await Promise.all([store.pausado(), store.ativos()])
  const emPreparo = ativos.filter((p) => p.status === 'novo').length
  const estado: EstadoFila = { pausado: pausado || emPreparo >= cardapio.maxPedidosAbertos, emPreparo }
  return json(estado)
}

export async function POST(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)

  let corpo: { pausado?: boolean; zerar?: boolean }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Pedido inválido.')
  }
  if (corpo.zerar) await store.zerar()
  if (typeof corpo.pausado === 'boolean') await store.setPausado(corpo.pausado)
  return json({ ok: true, pausado: await store.pausado() })
}
