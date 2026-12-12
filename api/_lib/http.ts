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
    return erro('Banco de pedidos não configurado. Conecte um Upstash Redis ao projeto na Vercel.', 503)
  }
  return null
}

/** PIN do painel do garçom (variável GARCOM_PIN). Em desenvolvimento, 1234. */
export function garcomAutorizado(req: Request): boolean {
  const pin = process.env.GARCOM_PIN || (emProducao ? '' : '1234')
  if (!pin) return false
  return req.headers.get('x-garcom-pin') === pin
}
