/**
 * Armazenamento dos pedidos.
 *
 * Produção: Supabase (Postgres) pela API REST, com a chave secreta só no servidor.
 *   Variáveis na Vercel: SUPABASE_URL e SUPABASE_SECRET_KEY
 *   Tabelas: rode supabase/schema.sql uma vez no SQL Editor do Supabase.
 *
 * Sem essas variáveis (desenvolvimento), usa memória local.
 */
import { desligadosPadrao, type Pedido } from '../../src/pedidos/cardapio.js'

const SB_URL = process.env.SUPABASE_URL?.replace(/\/+$/, '')
const SB_KEY = process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY

export const temBanco = Boolean(SB_URL && SB_KEY)
export const emProducao = process.env.VERCEL_ENV === 'production' || process.env.VERCEL_ENV === 'preview'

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

/* ---------------------------- Supabase ---------------------------- */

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
  if (!r.ok) throw new Error(`Supabase ${r.status}: ${(await r.text()).slice(0, 200)}`)
  const txt = await r.text()
  return (txt ? JSON.parse(txt) : null) as T
}

interface Linha {
  id: string
  numero: number
  nome: string
  mesa: string
  itens: Pedido['itens']
  status: Pedido['status']
  ativo: boolean
  criado_em: number
  pronto_em: number | null
}

const deLinha = (l: Linha): Pedido => ({
  id: l.id,
  numero: l.numero,
  nome: l.nome,
  mesa: l.mesa,
  itens: l.itens,
  status: l.status,
  criadoEm: Number(l.criado_em),
  prontoEm: l.pronto_em ? Number(l.pronto_em) : undefined,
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
  async proximoNumero() {
    return Number(await sb<number>('rpc/gane_proximo_numero', { method: 'POST', body: '{}' }))
  },
  async salvar(p, ativo) {
    const linha: Linha = {
      id: p.id,
      numero: p.numero,
      nome: p.nome,
      mesa: p.mesa,
      itens: p.itens,
      status: p.status,
      ativo,
      criado_em: p.criadoEm,
      pronto_em: p.prontoEm ?? null,
    }
    await sb('gane_pedidos?on_conflict=id', {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(linha),
    })
  },
  async buscar(id) {
    const r = await sb<Linha[]>(`gane_pedidos?id=eq.${encodeURIComponent(id)}&select=*`)
    return r[0] ? deLinha(r[0]) : null
  },
  async ativos() {
    const r = await sb<Linha[]>('gane_pedidos?ativo=is.true&select=*&order=numero.asc')
    return r.map(deLinha)
  },
  async pausado() {
    return (await lerConfig<boolean>('pausado')) === true
  },
  async setPausado(v) {
    await gravarConfig('pausado', v)
  },
  async desligados() {
    return (await lerConfig<string[]>('desligados')) ?? desligadosPadrao()
  },
  async setDesligados(v) {
    await gravarConfig('desligados', v)
  },
  async zerar() {
    await sb('rpc/gane_zerar', { method: 'POST', body: '{}' })
  },
}

/* ---------------------- memória (desenvolvimento) ---------------------- */

const g = globalThis as unknown as {
  __ganeMem?: { seq: number; pedidos: Map<string, Pedido>; ativos: Set<string>; pausado: boolean; desligados: string[] | null }
}
g.__ganeMem ??= { seq: 0, pedidos: new Map(), ativos: new Set(), pausado: false, desligados: null }
const M = g.__ganeMem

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

export const store: Store = temBanco ? supabaseStore : memStore
