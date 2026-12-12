/**
 * Armazenamento dos pedidos.
 *
 * Em produção usa Redis (Upstash) pela API REST. As variáveis são criadas
 * automaticamente ao conectar um banco Upstash Redis ao projeto na Vercel:
 *   KV_REST_API_URL / KV_REST_API_TOKEN  (ou UPSTASH_REDIS_REST_URL / _TOKEN)
 *
 * Sem essas variáveis, em desenvolvimento, usa memória local.
 */
import { desligadosPadrao, type Pedido } from '../../src/pedidos/cardapio.js'

const URL_REDIS = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN_REDIS = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

export const temBanco = Boolean(URL_REDIS && TOKEN_REDIS)
export const emProducao = process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview'

const K = {
  seq: 'gane:seq',
  ativos: 'gane:ativos',
  pausado: 'gane:pausado',
  desligados: 'gane:desligados',
  pedido: (id: string) => `gane:pedido:${id}`,
}
/** Pedidos somem do banco 2 dias depois de criados. */
const VALIDADE_S = 60 * 60 * 48

type Cmd = (string | number)[]

async function redis(cmds: Cmd[]): Promise<unknown[]> {
  const r = await fetch(`${URL_REDIS}/pipeline`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN_REDIS}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds),
  })
  if (!r.ok) throw new Error(`Redis respondeu ${r.status}`)
  const out = (await r.json()) as { result?: unknown; error?: string }[]
  return out.map((o) => {
    if (o.error) throw new Error(o.error)
    return o.result
  })
}

/* ---------- memória (só desenvolvimento) ---------- */
const mem = (globalThis as unknown as { __ganeMem?: { seq: number; pedidos: Map<string, Pedido>; ativos: Set<string>; pausado: boolean; desligados: string[] | null } })
mem.__ganeMem ??= { seq: 0, pedidos: new Map(), ativos: new Set(), pausado: false, desligados: null }
const M = mem.__ganeMem

export interface Store {
  proximoNumero(): Promise<number>
  salvar(p: Pedido, ativo: boolean): Promise<void>
  buscar(id: string): Promise<Pedido | null>
  ativos(): Promise<Pedido[]>
  pausado(): Promise<boolean>
  setPausado(v: boolean): Promise<void>
  desligados(): Promise<string[]>
  setDesligados(v: string[]): Promise<void>
  zerar(): Promise<void>
}

const redisStore: Store = {
  async proximoNumero() {
    const [n] = await redis([['INCR', K.seq]])
    return Number(n)
  },
  async salvar(p, ativo) {
    await redis([
      ['SET', K.pedido(p.id), JSON.stringify(p), 'EX', VALIDADE_S],
      ativo ? ['ZADD', K.ativos, p.numero, p.id] : ['ZREM', K.ativos, p.id],
    ])
  },
  async buscar(id) {
    const [v] = await redis([['GET', K.pedido(id)]])
    return v ? (JSON.parse(String(v)) as Pedido) : null
  },
  async ativos() {
    const [ids] = (await redis([['ZRANGE', K.ativos, 0, -1]])) as [string[]]
    if (!ids.length) return []
    const [vals] = (await redis([['MGET', ...ids.map(K.pedido)]])) as [(string | null)[]]
    return vals.filter((v): v is string => Boolean(v)).map((v) => JSON.parse(v) as Pedido)
  },
  async pausado() {
    const [v] = await redis([['GET', K.pausado]])
    return v === '1'
  },
  async setPausado(v) {
    await redis([v ? ['SET', K.pausado, '1'] : ['DEL', K.pausado]])
  },
  async desligados() {
    const [v] = await redis([['GET', K.desligados]])
    return v ? (JSON.parse(String(v)) as string[]) : desligadosPadrao()
  },
  async setDesligados(v) {
    await redis([['SET', K.desligados, JSON.stringify(v)]])
  },
  async zerar() {
    await redis([['DEL', K.seq, K.ativos, K.pausado]])
  },
}

const memStore: Store = {
  async proximoNumero() {
    return ++M.seq
  },
  async salvar(p, ativo) {
    M.pedidos.set(p.id, structuredClone(p))
    if (ativo) M.ativos.add(p.id)
    else M.ativos.delete(p.id)
  },
  async buscar(id) {
    const p = M.pedidos.get(id)
    return p ? structuredClone(p) : null
  },
  async ativos() {
    return [...M.ativos].map((id) => structuredClone(M.pedidos.get(id)!)).sort((a, b) => a.numero - b.numero)
  },
  async pausado() {
    return M.pausado
  },
  async setPausado(v) {
    M.pausado = v
  },
  async desligados() {
    return M.desligados ?? desligadosPadrao()
  },
  async setDesligados(v) {
    M.desligados = v
  },
  async zerar() {
    M.seq = 0
    M.ativos.clear()
    M.pausado = false
  },
}

export const store: Store = temBanco ? redisStore : memStore
