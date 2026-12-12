/**
 * /api/fila?e=<evento>
 *   GET   público: cardápio ativo do evento, fila pausada?, quantos em preparo
 *   POST  garçom (PIN): { e, pausado?: boolean, encerrar?: true, desligados?: string[] }
 */
import { cardapioAtivo, chavesValidas, emAndamento, limites, type EstadoFila } from '../src/pedidos/cardapio.js'
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { acharEvento, store } from './_lib/store.js'

export async function GET(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  const eId = new URL(req.url).searchParams.get('e')
  const [ev, catalogo, adiantados] = await Promise.all([acharEvento(eId), store.catalogo(), eId ? store.ativos(eId) : Promise.resolve(null)])
  if (!ev || !ev.ativo) {
    const vazio: EstadoFila = { pausado: true, emPreparo: 0, evento: null, produtos: [] }
    return json(vazio)
  }
  const ativos = adiantados ?? (await store.ativos(ev.id))
  const emPreparo = ativos.filter((p) => emAndamento(p.status)).length
  const estado: EstadoFila = {
    pausado: ev.pausado || emPreparo >= limites.maxPedidosAbertos,
    motivo: ev.pausado ? 'pausado' : emPreparo >= limites.maxPedidosAbertos ? 'cheio' : null,
    emPreparo,
    evento: { id: ev.id, nome: ev.nome, tema: ev.tema ?? 'refresh', ...(ev.pagina ? { pagina: ev.pagina } : {}), ...(ev.naMesa ? { naMesa: true } : {}) },
    produtos: cardapioAtivo(catalogo, ev.desligados),
  }
  return json(estado)
}

export async function POST(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)

  let corpo: { e?: string; pausado?: boolean; naMesa?: boolean; encerrar?: boolean; desligados?: unknown }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Pedido inválido.')
  }
  const [eventos, catalogo] = await Promise.all([store.eventos(), store.catalogo()])
  const ev = eventos.find((x) => x.id === corpo.e)
  if (!ev) return erro('Evento não encontrado.', 404)

  if (corpo.encerrar) await store.encerrar(ev.id)
  if (typeof corpo.pausado === 'boolean') ev.pausado = corpo.pausado
  if (typeof corpo.naMesa === 'boolean') ev.naMesa = corpo.naMesa
  if (Array.isArray(corpo.desligados)) {
    const validas = chavesValidas(catalogo)
    ev.desligados = [...new Set(corpo.desligados.map(String))].filter((k) => validas.has(k))
  }
  await store.setEventos(eventos)
  return json({ ok: true, evento: ev })
}
