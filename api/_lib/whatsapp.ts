/**
 * Avisos automáticos pelo WhatsApp (API oficial da Meta, Cloud API).
 *
 *  1. Pedido feito  → modelo WHATSAPP_TEMPLATE_RECEBIDO (padrão: pedido_recebido)
 *     "Oi, {{1}}! Recebemos seu pedido na Ganê. Seu código é {{2}}. Avisamos aqui quando estiver pronto."
 *  2. Pedido pronto → modelo WHATSAPP_TEMPLATE (padrão: pedido_pronto)
 *     "{{1}}, seu pedido {{2}} está pronto! Retire no carrinho da Ganê."
 *  3. Pronto, com garçom levando na mesa → modelo WHATSAPP_TEMPLATE_MESA (padrão: pedido_na_mesa)
 *     "{{1}}, seu pedido {{2}} está pronto e o garçom já vai levar na mesa {{3}}. Bom proveito!"
 *
 * Configurar na Vercel (Settings → Environment Variables):
 *   WHATSAPP_TOKEN      token permanente do app da Meta
 *   WHATSAPP_PHONE_ID   "Phone number ID" do número da Ganê
 *
 * Os modelos precisam estar aprovados na Meta (categoria Utilidade, idioma pt_BR).
 * Se o envio falhar, o painel do garçom mostra o botão para avisar manualmente.
 */
import type { Pedido } from '../../src/pedidos/cardapio.js'

const TOKEN = process.env.WHATSAPP_TOKEN
const PHONE_ID = process.env.WHATSAPP_PHONE_ID
const MODELO_PRONTO = process.env.WHATSAPP_TEMPLATE || 'pedido_pronto'
const MODELO_RECEBIDO = process.env.WHATSAPP_TEMPLATE_RECEBIDO || 'pedido_recebido'
const MODELO_MESA = process.env.WHATSAPP_TEMPLATE_MESA || 'pedido_na_mesa'

export const whatsAutomatico = Boolean(TOKEN && PHONE_ID)

async function enviar(p: Pedido, modelo: string, extras: string[] = []): Promise<boolean> {
  if (!whatsAutomatico || !p.telefone) return false
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: `55${p.telefone}`,
        type: 'template',
        template: {
          name: modelo,
          language: { code: 'pt_BR' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: p.nome.split(' ')[0] },
                { type: 'text', text: p.codigo },
                ...extras.map((text) => ({ type: 'text', text })),
              ],
            },
          ],
        },
      }),
    })
    if (!r.ok) console.error('WhatsApp', modelo, r.status, (await r.text()).slice(0, 300))
    return r.ok
  } catch (e) {
    console.error('WhatsApp', modelo, e)
    return false
  }
}

export const avisarRecebido = (p: Pedido) => enviar(p, MODELO_RECEBIDO)
export const avisarPronto = (p: Pedido, naMesa = false) => (naMesa ? enviar(p, MODELO_MESA, [p.mesa]) : enviar(p, MODELO_PRONTO))
