import { emProducao, temBanco } from './store.js'

export function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' },
  })
}

export const erro = (mensagem: string, status = 400) => json({ erro: mensagem }, status)

/** Em produção sem banco configurado, nada funciona: avisa claramente. */
export function semBanco(): Response | null {
  if (emProducao && !temBanco) {
    return erro('Banco de pedidos não configurado (SUPABASE_URL / SUPABASE_SECRET_KEY na Vercel).', 503)
  }
  return null
}

/* Freio contra quem tenta adivinhar o PIN: 10 erros em 10 minutos bloqueiam aquele IP. */
const JANELA = 10 * 60 * 1000
const MAX_ERROS = 10
const erros = new Map<string, { n: number; desde: number }>()

const ipDe = (req: Request) => (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'local'

function iguais(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

/** PIN do painel do garçom (variável GARCOM_PIN). Em desenvolvimento, 1234. */
export function garcomAutorizado(req: Request): boolean {
  const pin = process.env.GARCOM_PIN || (emProducao ? '' : '1234')
  const enviado = req.headers.get('x-garcom-pin')
  if (!pin || enviado === null) return false
  const ip = ipDe(req)
  const agora = Date.now()
  const reg = erros.get(ip)
  if (reg && agora - reg.desde > JANELA) erros.delete(ip)
  if ((erros.get(ip)?.n ?? 0) >= MAX_ERROS) return false
  if (iguais(enviado, pin)) return true
  const r = erros.get(ip) ?? { n: 0, desde: agora }
  r.n++
  erros.set(ip, r)
  if (erros.size > 5000) erros.clear()
  return false
}
