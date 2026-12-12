/**
 * Armazenamento: catálogo, eventos e pedidos.
 *
 * Produção: Supabase (Postgres) pela API REST, com a chave secreta só no servidor.
 *   Variáveis na Vercel: SUPABASE_URL e SUPABASE_SECRET_KEY
 *   Tabelas: supabase/schema.sql e supabase/migracao-02-eventos.sql (SQL Editor).
 *
 * Sem essas variáveis (desenvolvimento), usa memória local.
 */
import { catalogoPadrao, EVENTO_PADRAO, novoEvento, type Evento, type Pedido, type Produto, type Sobra } from '../../src/pedidos/cardapio.js'

export const SB_URL = process.env.SUPABASE_URL?.replace(/\/+$/, '')
export const SB_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

export const temBanco = Boolean(SB_URL && SB_KEY)
export const emProducao = process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview'

export interface Store {
  catalogo(): Promise<Produto[]>
  setCatalogo(c: Produto[]): Promise<void>
  eventos(): Promise<Evento[]>
  setEventos(e: Evento[]): Promise<void>
  /** false se o código de 3 letras já está em uso no evento. */
  inserir(p: Pedido): Promise<boolean>
  /**
   * Grava o pedido. Com `statusAntes`, só grava se o status no banco ainda for esse
   * (dois aparelhos apertando ao mesmo tempo: só um vence). false = alguém mudou antes.
   */
  atualizar(p: Pedido, ativo: boolean, statusAntes?: Pedido['status'], sobraAntes?: Sobra | null): Promise<boolean>
  buscar(id: string): Promise<Pedido | null>
  ativos(evento: string): Promise<Pedido[]>
  encerrar(evento: string): Promise<void>
  /** Todos os pedidos do evento (inclusive entregues), para relatório. */
  historico(evento: string): Promise<Pedido[]>
  /** Apaga pedidos já encerrados. Sem evento: de todos os eventos. */
  apagarEncerrados(evento?: string): Promise<void>
  /** Apaga TODOS os pedidos (abertos e encerrados). */
  apagarTudo(): Promise<void>
}

const eventosPadrao = (c: Produto[]) => [novoEvento(EVENTO_PADRAO, 'Evento Ganê', c)]

/* ---------------------------- Supabase ---------------------------- */

class ErroSb extends Error {
  constructor(
    public status: number,
    corpo: string,
  ) {
    super(`Supabase ${status}: ${corpo.slice(0, 200)}`)
  }
}

async function sb<T>(caminho: string, init: RequestInit = {}): Promise<T> {
  const r = await fetch(`${SB_URL}/rest/v1/${caminho}`, {
    ...init,
    headers: {
      apikey: SB_KEY!,
      Authorization: `Bearer ${SB_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers as Record<string, string>),
    },
  })
  const txt = await r.text()
  if (!r.ok) throw new ErroSb(r.status, txt)
  return (txt ? JSON.parse(txt) : null) as T
}

/*
 * O estado do cancelamento (Pedido.sobra) fica na coluna antiga "numero", que não é mais usada
 * desde o código de 3 letras: assim não precisa de outra migração no banco.
 */
const SOBRA_NUM: Record<Sobra, number> = { cancelou: 1, pendente: 2, sobra: 3, descartado: 4, usado: 5 }
const NUM_SOBRA = Object.fromEntries(Object.entries(SOBRA_NUM).map(([k, v]) => [v, k])) as Record<number, Sobra>
/**
 * O idioma do convidado também vai em "numero", somando 100 quando é inglês (100 = inglês sem cancelamento,
 * 103 = inglês com sobra...). Assim o aviso do WhatsApp sai no idioma certo, sem migração no banco.
 */
const INGLES = 100
const numeroDe = (p: Pedido) => (p.sobra ? SOBRA_NUM[p.sobra] : 0) + (p.idioma === 'en' ? INGLES : 0) || null

interface Linha {
  id: string
  numero: number | null
  codigo: string
  evento: string
  nome: string
  telefone: string
  mesa: string
  itens: Pedido['itens']
  status: Pedido['status']
  ativo: boolean
  criado_em: number
  pronto_em: number | null
  avisado_whats: boolean
}

const paraLinha = (p: Pedido, ativo: boolean): Linha => ({
  id: p.id,
  numero: numeroDe(p),
  codigo: p.codigo,
  evento: p.evento,
  nome: p.nome,
  telefone: p.telefone,
  mesa: p.mesa,
  itens: p.itens,
  status: p.status,
  ativo,
  criado_em: p.criadoEm,
  pronto_em: p.prontoEm ?? null,
  avisado_whats: Boolean(p.avisadoWhats),
})

const deLinha = (l: Linha): Pedido => ({
  id: l.id,
  codigo: l.codigo,
  evento: l.evento,
  nome: l.nome,
  telefone: l.telefone,
  mesa: l.mesa,
  itens: l.itens,
  status: l.status,
  criadoEm: Number(l.criado_em),
  prontoEm: l.pronto_em ? Number(l.pronto_em) : undefined,
  avisadoWhats: l.avisado_whats,
  ...(l.numero && NUM_SOBRA[l.numero % INGLES] ? { sobra: NUM_SOBRA[l.numero % INGLES] } : {}),
  ...((l.numero ?? 0) >= INGLES ? { idioma: 'en' as const } : {}),
})

async function lerConfig<T>(chave: string): Promise<T | undefined> {
  const r = await sb<{ valor: T }[]>(`gane_config?chave=eq.${chave}&select=valor`)
  return r[0]?.valor
}
async function gravarConfig(chave: string, valor: unknown) {
  await sb('gane_config?on_conflict=chave', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({ chave, valor }),
  })
}

const supabaseStore: Store = {
  async catalogo() {
    return (await lerConfig<Produto[]>('catalogo')) ?? catalogoPadrao()
  },
  setCatalogo: (c) => gravarConfig('catalogo', c),
  async eventos() {
    return (await lerConfig<Evento[]>('eventos')) ?? eventosPadrao(await this.catalogo())
  },
  setEventos: (e) => gravarConfig('eventos', e),
  async inserir(p) {
    try {
      await sb('gane_pedidos', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: JSON.stringify(paraLinha(p, true)) })
      return true
    } catch (e) {
      if (e instanceof ErroSb && e.status === 409) return false
      throw e
    }
  },
  async atualizar(p, ativo, statusAntes, sobraAntes) {
    let cond = statusAntes ? `&status=eq.${statusAntes}` : ''
    if (sobraAntes !== undefined) {
      const antes = numeroDe({ ...p, sobra: sobraAntes ?? undefined })
      cond += antes === null ? '&numero=is.null' : `&numero=eq.${antes}`
    }
    const r = await sb<{ id: string }[]>(`gane_pedidos?id=eq.${encodeURIComponent(p.id)}${cond}&select=id`, {
      method: 'PATCH',
      headers: { Prefer: 'return=representation' },
      body: JSON.stringify(paraLinha(p, ativo)),
    })
    return r.length > 0
  },
  async buscar(id) {
    const r = await sb<Linha[]>(`gane_pedidos?id=eq.${encodeURIComponent(id)}&select=*`)
    return r[0] ? deLinha(r[0]) : null
  },
  async ativos(evento) {
    const r = await sb<Linha[]>(`gane_pedidos?ativo=is.true&evento=eq.${encodeURIComponent(evento)}&select=*&order=criado_em.asc`)
    return r.map(deLinha)
  },
  async encerrar(evento) {
    await sb('rpc/gane_encerrar', { method: 'POST', body: JSON.stringify({ p_evento: evento }) })
  },
  async historico(evento) {
    const r = await sb<Linha[]>(`gane_pedidos?evento=eq.${encodeURIComponent(evento)}&select=*&order=criado_em.asc&limit=5000`)
    return r.map(deLinha)
  },
  async apagarEncerrados(evento) {
    const filtro = evento ? `&evento=eq.${encodeURIComponent(evento)}` : ''
    await sb(`gane_pedidos?ativo=is.false${filtro}`, { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
  },
  async apagarTudo() {
    await sb('gane_pedidos?id=not.is.null', { method: 'DELETE', headers: { Prefer: 'return=minimal' } })
  },
}

/* ---------------------- memória (desenvolvimento) ---------------------- */

const g = globalThis as unknown as {
  __gane?: { pedidos: Map<string, Pedido>; ativos: Set<string>; catalogo: Produto[] | null; eventos: Evento[] | null }
}
g.__gane ??= { pedidos: new Map(), ativos: new Set(), catalogo: null, eventos: null }
const M = g.__gane

const memStore: Store = {
  async catalogo() {
    return structuredClone(M.catalogo ?? catalogoPadrao())
  },
  async setCatalogo(c) {
    M.catalogo = structuredClone(c)
  },
  async eventos() {
    return structuredClone(M.eventos ?? eventosPadrao(await this.catalogo()))
  },
  async setEventos(e) {
    M.eventos = structuredClone(e)
  },
  async inserir(p) {
    for (const id of M.ativos) {
      const o = M.pedidos.get(id)!
      if (o.evento === p.evento && o.codigo === p.codigo) return false
    }
    M.pedidos.set(p.id, structuredClone(p))
    M.ativos.add(p.id)
    return true
  },
  async atualizar(p, ativo, statusAntes, sobraAntes) {
    if (statusAntes && M.pedidos.get(p.id)?.status !== statusAntes) return false
    if (sobraAntes !== undefined && (M.pedidos.get(p.id)?.sobra ?? null) !== sobraAntes) return false
    M.pedidos.set(p.id, structuredClone(p))
    if (ativo) M.ativos.add(p.id)
    else M.ativos.delete(p.id)
    return true
  },
  async buscar(id) {
    const p = M.pedidos.get(id)
    return p ? structuredClone(p) : null
  },
  async ativos(evento) {
    return [...M.ativos]
      .map((id) => M.pedidos.get(id)!)
      .filter((p) => p.evento === evento)
      .sort((a, b) => a.criadoEm - b.criadoEm)
      .map((p) => structuredClone(p))
  },
  async encerrar(evento) {
    for (const id of [...M.ativos]) if (M.pedidos.get(id)!.evento === evento) M.ativos.delete(id)
  },
  async historico(evento) {
    return [...M.pedidos.values()].filter((p) => p.evento === evento).sort((a, b) => a.criadoEm - b.criadoEm).map((p) => structuredClone(p))
  },
  async apagarEncerrados(evento) {
    for (const [id, p] of M.pedidos) if (!M.ativos.has(id) && (!evento || p.evento === evento)) M.pedidos.delete(id)
  },
  async apagarTudo() {
    M.pedidos.clear()
    M.ativos.clear()
  },
}

export const store: Store = temBanco ? supabaseStore : memStore

/** Evento pelo id do link; sem id, o primeiro ativo. */
export async function acharEvento(id: string | null): Promise<Evento | null> {
  const eventos = await store.eventos()
  if (id) return eventos.find((e) => e.id === id) ?? null
  return eventos.find((e) => e.ativo) ?? null
}
