/**
 * Avisos automáticos pelo WhatsApp (API oficial da Meta, Cloud API).
 *
 *  1. Pedido feito  → modelo WHATSAPP_TEMPLATE_RECEBIDO (padrão: pedido_recebido)
 *     "Oi, {{1}}! Recebemos seu pedido na Ganê. Seu código é {{2}}. Avisamos aqui quando estiver pronto."
 *  2. Pedido pronto → modelo WHATSAPP_TEMPLATE (padrão: pedido_pronto)
 *     "Oi, {{1}}! Seu pedido {{2}} está pronto. Retire no carrinho da Ganê com o código."
 *  3. Pronto, com garçom levando na mesa → modelo WHATSAPP_TEMPLATE_MESA (padrão: pedido_na_mesa)
 *     "Oi, {{1}}! Seu pedido {{2}} está pronto e o garçom já vai levar na mesa {{3}}. Bom proveito!"
 *
 * Configurar na Vercel (Settings → Environment Variables):
 *   WHATSAPP_TOKEN      token permanente do app da Meta
 *   WHATSAPP_PHONE_ID   "Phone number ID" do número da Ganê
 *
 * Passo a passo para criar tudo na Meta: docs/WHATSAPP-META.md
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

const ERROS_META: Record<number, string> = {
  190: 'Token inválido ou vencido. Gere o token permanente de novo (usuário do sistema) e troque na Vercel.',
  100: 'Algum dado está errado: confira o WHATSAPP_PHONE_ID e o nome do modelo.',
  131030: 'Esse número não está na lista de teste da Meta. Use o número oficial da Ganê ou adicione o celular na lista de teste.',
  131026: 'A mensagem não chegou: esse número não tem WhatsApp ou não aceitou a mensagem.',
  131042: 'Problema de pagamento na conta do WhatsApp. Confira a forma de pagamento no Gerenciador do WhatsApp.',
  131047: 'Fora da janela de 24 h: só modelos aprovados podem ser enviados.',
  132000: 'O modelo tem um número diferente de variáveis. Confira o texto do modelo na Meta.',
  132001: 'Modelo não encontrado ou ainda não aprovado em português (pt_BR).',
  132015: 'O modelo foi pausado pela Meta por baixa qualidade.',
  133010: 'O número da Ganê ainda não foi registrado na API.',
}

interface Resultado {
  ok: boolean
  detalhe: string
}

async function mandar(telefone: string, modelo: string, parametros: string[]): Promise<Resultado> {
  if (!whatsAutomatico) return { ok: false, detalhe: 'WhatsApp automático ainda não configurado: faltam WHATSAPP_TOKEN e WHATSAPP_PHONE_ID na Vercel.' }
  try {
    const r = await fetch(`https://graph.facebook.com/v21.0/${PHONE_ID}/messages`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${TOKEN}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(6000),
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        to: `55${telefone}`,
        type: 'template',
        template: {
          name: modelo,
          language: { code: 'pt_BR' },
          components: [{ type: 'body', parameters: parametros.map((text) => ({ type: 'text', text })) }],
        },
      }),
    })
    if (r.ok) return { ok: true, detalhe: 'Enviado.' }
    const texto = await r.text()
    console.error('WhatsApp', modelo, r.status, texto.slice(0, 300))
    let codigo = 0
    let msg = ''
    try {
      const e = (JSON.parse(texto) as { error?: { code?: number; message?: string } }).error
      codigo = Number(e?.code ?? 0)
      msg = e?.message ?? ''
    } catch {
      /* resposta sem JSON */
    }
    return { ok: false, detalhe: `${ERROS_META[codigo] ?? 'A Meta recusou o envio.'}${codigo ? ` (código ${codigo}${msg ? `: ${msg}` : ''})` : ''}` }
  } catch (e) {
    console.error('WhatsApp', modelo, e)
    return { ok: false, detalhe: 'A Meta não respondeu a tempo. Tente de novo.' }
  }
}

async function enviar(p: Pedido, modelo: string, extras: string[] = []): Promise<boolean> {
  if (!whatsAutomatico || !p.telefone) return false
  return (await mandar(p.telefone, modelo, [p.nome.split(' ')[0], p.codigo, ...extras])).ok
}

/** Teste pelo /admin: manda um modelo com dados de exemplo e diz o que a Meta respondeu. */
export function testarWhats(telefone: string, tipo: 'recebido' | 'pronto' | 'mesa'): Promise<Resultado> {
  if (tipo === 'mesa') return mandar(telefone, MODELO_MESA, ['Teste', 'ABC', '4'])
  return mandar(telefone, tipo === 'pronto' ? MODELO_PRONTO : MODELO_RECEBIDO, ['Teste', 'ABC'])
}

export const avisarRecebido = (p: Pedido) => enviar(p, MODELO_RECEBIDO)
export const avisarPronto = (p: Pedido, naMesa = false) => (naMesa ? enviar(p, MODELO_MESA, [p.mesa]) : enviar(p, MODELO_PRONTO))
