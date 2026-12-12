/**
 * /api/pedidos
 *   POST              convidado cria um pedido       { e, nome, telefone, mesa, itens }
 *   GET  ?id=...      convidado acompanha o pedido
 *   GET  ?tel=&e=     convidado reencontra os pedidos em aberto pelo WhatsApp
 *   GET  ?e=...       garçom lista a fila do evento (PIN)
 *   PATCH ?id=...     garçom muda o status (PIN)    { status } ou { avisadoWhats: true }
 */
import {
  emAndamento,
  cardapioAtivo,
  gerarCodigo,
  limites,
  limparTelefone,
  telefoneValido,
  validarItens,
  type Pedido,
  type StatusPedido,
  type StatusPublico,
} from '../src/pedidos/cardapio.js'
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { acharEvento, store } from './_lib/store.js'
import { avisarPronto, avisarRecebido, whatsAutomatico } from './_lib/whatsapp.js'

const limpar = (v: unknown, max: number) =>
  String(v ?? '')
    .replace(/[\u0000-\u001f<>]/g, '')
    .trim()
    .slice(0, max)

function novoId(): string {
  const b = new Uint8Array(12)
  crypto.getRandomValues(b)
  return Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')
}

export async function POST(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio

  let corpo: Record<string, unknown>
  try {
    corpo = (await req.json()) as Record<string, unknown>
  } catch {
    return erro('Pedido inválido.')
  }

  const nome = limpar(corpo.nome, 30)
  const telefone = limparTelefone(corpo.telefone)
  const mesa = limpar(corpo.mesa, 12)
  if (!nome) return erro('Informe seu nome.')
  if (!telefoneValido(telefone)) return erro('Confira seu WhatsApp com DDD.')

  const eId = typeof corpo.e === 'string' ? corpo.e : null
  const [ev, catalogo, adiantados] = await Promise.all([acharEvento(eId), store.catalogo(), eId ? store.ativos(eId) : Promise.resolve(null)])
  if (!ev || !ev.ativo) return erro('Este evento não está recebendo pedidos.', 409)
  const ativos = adiantados ?? (await store.ativos(ev.id))
  const emPreparo = ativos.filter((p) => emAndamento(p.status)).length
  if (ev.pausado) return erro('Os pedidos estão pausados no momento. Fale com a equipe da Ganê.', 409)
  if (emPreparo >= limites.maxPedidosAbertos) {
    return erro('Estamos com muitos pedidos agora. Tente de novo em alguns minutos.', 409)
  }
  // Um mesmo WhatsApp não enche a fila sozinho.
  if (ativos.filter((p) => p.telefone === telefone && emAndamento(p.status)).length >= limites.maxAbertosPorTelefone) {
    return erro('Você já tem pedidos em preparo. Aguarde ficarem prontos para pedir de novo.', 429)
  }
  const itens = validarItens(corpo.itens, cardapioAtivo(catalogo, ev.desligados))
  if (typeof itens === 'string') return erro(itens)

  const pedido: Pedido = {
    id: novoId(),
    codigo: '',
    evento: ev.id,
    nome,
    telefone,
    mesa,
    itens,
    status: 'novo',
    criadoEm: Date.now(),
  }
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    pedido.codigo = gerarCodigo()
    if (await store.inserir(pedido)) {
      // Manda o código no WhatsApp do convidado (não segura o pedido se a Meta falhar)
      await avisarRecebido(pedido)
      return json({ id: pedido.id, codigo: pedido.codigo }, 201)
    }
  }
  return erro('Não consegui gerar o código. Tente de novo.', 500)
}

export async function GET(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  const url = new URL(req.url)
  const id = url.searchParams.get('id')

  if (id) {
    const p = await store.buscar(id)
    if (!p) return erro('Pedido não encontrado.', 404)
    let naFrente = 0
    if (emAndamento(p.status)) {
      const ativos = await store.ativos(p.evento)
      naFrente = ativos.filter((a) => emAndamento(a.status) && a.criadoEm < p.criadoEm).length
    }
    const publico: StatusPublico = {
      codigo: p.codigo,
      nome: p.nome,
      status: p.status,
      itens: p.itens,
      naFrente,
      avisoWhats: Boolean(p.telefone),
    }
    return json(publico)
  }

  // Convidado que fechou a página: acha os pedidos em aberto pelo WhatsApp.
  const tel = url.searchParams.get('tel')
  if (tel !== null) {
    const t = limparTelefone(tel)
    if (!telefoneValido(t)) return erro('Confira seu WhatsApp com DDD.')
    const ev = await acharEvento(url.searchParams.get('e'))
    if (!ev) return json({ pedidos: [] })
    const meus = (await store.ativos(ev.id)).filter((p) => p.telefone === t)
    return json({ pedidos: meus.map((p) => ({ id: p.id, codigo: p.codigo, status: p.status })) })
  }

  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)
  const eId = url.searchParams.get('e')
  // Com o id do evento em mãos, busca evento e fila ao mesmo tempo (uma ida ao banco a menos)
  const [ev, adiantados] = await Promise.all([acharEvento(eId), eId ? store.ativos(eId) : Promise.resolve(null)])
  if (!ev) return erro('Evento não encontrado.', 404)
  const pedidos = adiantados ?? (await store.ativos(ev.id))
  return json({ pedidos, evento: ev, whatsAutomatico })
}

const PROXIMO: Record<StatusPedido, StatusPedido[]> = {
  novo: ['preparando', 'pronto', 'cancelado'],
  preparando: ['pronto', 'novo', 'cancelado'],
  pronto: ['entregue', 'preparando', 'cancelado'],
  // Só para o "Desfazer" do painel
  entregue: ['pronto'],
  cancelado: ['novo', 'preparando', 'pronto'],
}

export async function PATCH(req: Request): Promise<Response> {
  const bloqueio = semBanco()
  if (bloqueio) return bloqueio
  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)

  const id = new URL(req.url).searchParams.get('id')
  const p = id ? await store.buscar(id) : null
  if (!p) return erro('Pedido não encontrado.', 404)

  let corpo: { status?: StatusPedido; avisadoWhats?: boolean }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Pedido inválido.')
  }

  const ativo = (st: StatusPedido) => emAndamento(st) || st === 'pronto'

  if (corpo.avisadoWhats) {
    p.avisadoWhats = true
    await store.atualizar(p, ativo(p.status))
    return json(p)
  }
  if (!corpo.status) return erro('Nada para mudar.')
  if (corpo.status === p.status) return json(p)
  if (!PROXIMO[p.status].includes(corpo.status)) return erro('Mudança de status não permitida.')

  const antes = p.status
  p.status = corpo.status
  if (corpo.status === 'pronto') p.prontoEm = Date.now()
  // Só grava se ninguém mudou o pedido no meio do caminho (outro aparelho).
  if (!(await store.atualizar(p, ativo(p.status), antes))) {
    const atual = await store.buscar(p.id)
    return json({ erro: 'Outro aparelho já mudou este pedido.', pedido: atual }, 409)
  }
  // Aviso de pronto: só quem venceu a gravação manda, então sai uma vez só.
  if (corpo.status === 'pronto' && !p.avisadoWhats && (await avisarPronto(p))) {
    p.avisadoWhats = true
    await store.atualizar(p, true, 'pronto')
  }
  return json(p)
}
