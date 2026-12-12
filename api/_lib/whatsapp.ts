/**
 * Aviso automático de "pedido pronto" pelo WhatsApp (API oficial da Meta, Cloud API).
 *
 * Só funciona depois de configurar na Vercel:
 *   WHATSAPP_TOKEN      token permanente do app da Meta
 *   WHATSAPP_PHONE_ID   "Phone number ID" do número da Ganê
 *   WHATSAPP_TEMPLATE   nome do modelo aprovado (padrão: pedido_pronto)
 *
 * Modelo sugerido (categoria Utilidade, pt_BR), com 2 variáveis:
 *   "Oi, {{1}}! Seu pedido {{2}} está pronto. Retire no carrinho da Ganê."
 *
 * Sem essas variáveis, o painel do garçom mostra o botão para avisar manualmente.
 */
import type { Pedido } from '../../src/pedidos/cardapio.js'

const TOKEN = process.env.WHATSAPP_TOKEN
const PHONE_ID = process.env.WHATSAPP_PHONE_ID
const TEMPLATE = process.env.WHATSAPP_TEMPLATE || 'pedido_pronto'

export const whatsAutomatico = Boolean(TOKEN && PHONE_ID)

export async function avisarPronto(p: Pedido): Promise<boolean> {
  if (!whatsAutomatico || !p.telefone) return false
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: `55${p.telefone}`,
        type: 'template',
        template: {
          name: TEMPLATE,
          language: { code: 'pt_BR' },
          components: [
            {
              type: 'body',
              parameters: [
                { type: 'text', text: p.nome.split(' ')[0] },
                { type: 'text', text: p.codigo },
              ],
            },
          ],
        },
      }),
    })
    return r.ok
  } catch {
    return false
  }
}
