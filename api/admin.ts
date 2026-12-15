/**
 * /api/admin (PIN)
 *   GET                                   catálogo e eventos
 *   POST { acao: 'catalogo', catalogo }   salva o catálogo inteiro
 *   POST { acao: 'evento', evento }       cria/edita um evento { id?, nome, data?, ativo?, tema?, temas? }
 *                                         temas: o que o evento serve (Aroska, copinho, fondue); o primeiro é o visual principal
 *   POST { acao: 'excluirEvento', id }
 *   POST { acao: 'apagarEncerrados', id? }  apaga pedidos já encerrados (de um evento ou de todos)
 *   POST { acao: 'apagarTudo', confirmar: 'APAGAR' }  zera todos os pedidos
 *   POST { acao: 'testeWhats', telefone, tipo }  manda um modelo de teste pelo WhatsApp
 *   GET  ?relatorio=<evento>              todos os pedidos do evento, para a planilha
 */
import { EVENTO_PADRAO, trocarTemas, limparTelefone, limparTexto, novoEvento, telefoneValido, AVISO_TELEFONE, slug, TEMAS, validarCatalogo, validarPagina, type Evento, type Tema } from '../src/pedidos/cardapio.js'
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { store } from './_lib/store.js'
import { testarWhats, whatsAutomatico } from './_lib/whatsapp.js'

export async function GET(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)
  const rel = new URL(req.url).searchParams.get('relatorio')
  if (rel) return json({ pedidos: await store.historico(rel) })
  const [catalogo, eventos] = await Promise.all([store.catalogo(), store.eventos()])
  return json({ catalogo, eventos, whatsAutomatico })
}

export async function POST(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)

  let corpo: { acao?: string; catalogo?: unknown; evento?: Partial<Evento> & { temas?: unknown[] }; id?: string; confirmar?: string; telefone?: string; tipo?: string }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Pedido inválido.')
  }

  if (corpo.acao === 'testeWhats') {
    const t = limparTelefone(String(corpo.telefone ?? ''))
    if (!telefoneValido(t)) return erro(AVISO_TELEFONE)
    const tipo = corpo.tipo === 'mesa' ? 'mesa' : corpo.tipo === 'pronto-en' ? 'pronto-en' : 'pronto'
    return json(await testarWhats(t, tipo))
  }

  if (corpo.acao === 'catalogo') {
    const c = validarCatalogo(corpo.catalogo)
    if (typeof c === 'string') return erro(c)
    if (!c.length) return erro('O catálogo precisa de pelo menos um produto.')
    await store.setCatalogo(c)
    return json({ catalogo: c })
  }

  const [eventos, catalogo] = await Promise.all([store.eventos(), store.catalogo()])

  if (corpo.acao === 'evento' && corpo.evento) {
    const nome = limparTexto(corpo.evento.nome, 60)
    if (!nome) return erro('Dê um nome ao evento.')
    const data = /^\d{4}-\d{2}-\d{2}$/.test(String(corpo.evento.data ?? '')) ? String(corpo.evento.data) : undefined
    const pedidos = Array.isArray(corpo.evento.temas) ? [...new Set(corpo.evento.temas.filter((t): t is Tema => TEMAS.some((x) => x.id === t)))] : []
    const tema: Tema = pedidos[0] ?? (TEMAS.some((t) => t.id === corpo.evento!.tema) ? (corpo.evento.tema as Tema) : 'refresh')
    const existente = corpo.evento.id ? eventos.find((e) => e.id === corpo.evento!.id) : undefined
    if (existente) {
      existente.nome = nome
      existente.data = data
      existente.tema = tema
      if (pedidos.length) existente.desligados = trocarTemas(existente.desligados, pedidos, catalogo)
      if (typeof corpo.evento.ativo === 'boolean') existente.ativo = corpo.evento.ativo
      if (corpo.evento.pagina !== undefined) existente.pagina = validarPagina(corpo.evento.pagina)
      if (typeof corpo.evento.naMesa === 'boolean') existente.naMesa = corpo.evento.naMesa
    } else {
      let id = slug(nome) || 'evento'
      for (let n = 2; eventos.some((e) => e.id === id); n++) id = `${slug(nome)}-${n}`
      eventos.unshift(novoEvento(id, nome, catalogo, data, tema, pedidos.length ? pedidos : [tema]))
    }
    await store.setEventos(eventos)
    return json({ eventos })
  }

  if (corpo.acao === 'excluirEvento' && corpo.id) {
    if (corpo.id === EVENTO_PADRAO) return erro('O evento padrão não pode ser excluído.')
    await store.encerrar(corpo.id)
    const restantes = eventos.filter((e) => e.id !== corpo.id)
    await store.setEventos(restantes)
    return json({ eventos: restantes })
  }

  if (corpo.acao === 'apagarEncerrados') {
    await store.apagarEncerrados(corpo.id || undefined)
    return json({ ok: true })
  }

  if (corpo.acao === 'apagarTudo') {
    if (corpo.confirmar !== 'APAGAR') return erro('Confirmação inválida.')
    await store.apagarTudo()
    return json({ ok: true })
  }

  return erro('Ação desconhecida.')
}
