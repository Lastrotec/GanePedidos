/**
 * /api/upload (PIN) — envia uma imagem (PNG/WebP/JPEG, até 2 MB) para o Supabase Storage.
 * Corpo: os bytes da imagem. Cabeçalho Content-Type com o tipo. Responde { url }.
 * Em desenvolvimento sem banco, responde com um data URL só para pré-visualizar.
 */
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { SB_KEY, SB_URL, temBanco } from './_lib/store.js'

const TIPOS: Record<string, string> = { 'image/png': 'png', 'image/webp': 'webp', 'image/jpeg': 'jpg' }

export async function POST(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)

  const tipo = (req.headers.get('content-type') ?? '').split(';')[0]
  const ext = TIPOS[tipo]
  if (!ext) return erro('Envie PNG, WebP ou JPEG.')
  const bytes = new Uint8Array(await req.arrayBuffer())
  if (!bytes.length || bytes.length > 2 * 1024 * 1024) return erro('Imagem vazia ou maior que 2 MB.')

  if (!temBanco) return erro('Envio de fotos precisa do banco configurado.', 503)

  const nome = `catalogo/${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const r = await fetch(`${SB_URL}/storage/v1/object/gane/${nome}`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${SB_KEY}`, apikey: SB_KEY!, 'Content-Type': tipo, 'Cache-Control': '31536000' },
    body: bytes,
  })
  if (!r.ok) return erro(`Falha ao salvar a imagem (${r.status}).`, 502)
  return json({ url: `${SB_URL}/storage/v1/object/public/gane/${nome}` })
}
