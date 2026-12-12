/**
 * /api/pedidos
 *   POST              convidado cria um pedido       { e, nome, telefone, mesa, itens }
 *   GET  ?id=...      convidado acompanha o pedido
 *   GET  ?tel=&e=     convidado reencontra os pedidos em aberto pelo WhatsApp
 *   GET  ?e=...       garçom lista a fila do evento (PIN)
 *   PATCH ?id=...     garçom muda o status (PIN)    { status } ou { avisadoWhats: true }
 */
import {
  chaveItens,
  emAndamento,
  cardapioAtivo,
  gerarCodigo,
  levaNaMesa,
  limites,
  limparMesa,
  limparNome,
  limparTelefone,
  nomeValido,
  AVISO_TELEFONE,
  telefoneValido,
  validarItens,
  type Pedido,
  type StatusPedido,
  type StatusPublico,
} from '../src/pedidos/cardapio.js'
import { erro, garcomAutorizado, json, semBanco } from './_lib/http.js'
import { acharEvento, store } from './_lib/store.js'
import { avisarPronto, whatsAutomatico } from './_lib/whatsapp.js'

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

  const nome = limparNome(corpo.nome)
  const telefone = limparTelefone(corpo.telefone)
  const mesa = limparMesa(corpo.mesa)
  if (!nomeValido(nome)) return erro('Informe seu nome.')
  if (!telefoneValido(telefone)) return erro(AVISO_TELEFONE)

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
    ...(corpo.idioma === 'en' ? { idioma: 'en' as const } : {}),
  }
  for (let tentativa = 0; tentativa < 8; tentativa++) {
    pedido.codigo = gerarCodigo()
    if (await store.inserir(pedido)) {
      // WhatsApp só quando fica pronto (cada mensagem tem custo): o código aparece na tela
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
    const [ev, ativos] = await Promise.all([p.mesa ? acharEvento(p.evento) : Promise.resolve(null), emAndamento(p.status) ? store.ativos(p.evento) : Promise.resolve(null)])
    if (ativos) naFrente = ativos.filter((a) => emAndamento(a.status) && a.criadoEm < p.criadoEm).length
    const publico: StatusPublico = {
      codigo: p.codigo,
      nome: p.nome,
      status: p.status,
      itens: p.itens,
      naFrente,
      avisoWhats: Boolean(p.telefone),
      ...(p.mesa ? { mesa: p.mesa } : {}),
      ...(levaNaMesa(ev, p.mesa) ? { naMesa: true } : {}),
    }
    return json(publico)
  }

  // Convidado que fechou a página: acha os pedidos em aberto pelo WhatsApp.
  const tel = url.searchParams.get('tel')
  if (tel !== null) {
    const t = limparTelefone(tel)
    if (!telefoneValido(t)) return erro(AVISO_TELEFONE)
    const ev = await acharEvento(url.searchParams.get('e'))
    if (!ev) return json({ pedidos: [] })
    const meus = (await store.ativos(ev.id)).filter((p) => p.telefone === t && p.status !== 'cancelado')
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

  let corpo: { status?: StatusPedido; avisadoWhats?: boolean; cancelar?: boolean; sobra?: 'sobra' | 'descartado'; usarSobra?: string }
  try {
    corpo = (await req.json()) as typeof corpo
  } catch {
    return erro('Pedido inválido.')
  }
  const id = new URL(req.url).searchParams.get('id')
  const p = id ? await store.buscar(id) : null

  // Convidado cancela o próprio pedido (o id do pedido, longo e secreto, é a chave)
  if (corpo.cancelar) {
    if (!p) return erro('Pedido não encontrado.', 404)
    if (p.status === 'cancelado') return json({ ok: true })
    if (p.status === 'entregue') return erro('Este pedido já foi entregue.')
    const antes = p.status
    const comecou = antes !== 'novo'
    p.status = 'cancelado'
    // Já estava sendo feito: o garçom decide se reaproveita
    p.sobra = comecou ? 'pendente' : 'cancelou'
    if (!(await store.atualizar(p, comecou, antes))) return erro('O pedido acabou de mudar. Tente de novo.', 409)
    return json({ ok: true })
  }

  if (!garcomAutorizado(req)) return erro('PIN inválido.', 401)
  if (!p) return erro('Pedido não encontrado.', 404)
  const ativo = (st: StatusPedido) => emAndamento(st) || st === 'pronto'

  // Garçom decide o que fazer com o que o convidado cancelou
  if (corpo.sobra) {
    if (p.sobra !== 'pendente' && !(p.sobra === 'sobra' && corpo.sobra === 'descartado')) return erro('Este pedido não está esperando decisão.')
    const antes = p.sobra
    p.sobra = corpo.sobra
    if (!(await store.atualizar(p, corpo.sobra === 'sobra', 'cancelado', antes))) return erro('Outro aparelho já decidiu.', 409)
    return json(p)
  }

  // Pedido novo igual a uma sobra: entrega a sobra e o pedido vai direto para Pronto
  if (corpo.usarSobra) {
    if (!emAndamento(p.status)) return erro('Este pedido já não está em preparo.')
    const s = await store.buscar(corpo.usarSobra)
    if (!s || s.sobra !== 'sobra' || s.evento !== p.evento) return erro('Essa sobra não está mais disponível.', 409)
    if (chaveItens(s.itens) !== chaveItens(p.itens)) return erro('A sobra não é igual a este pedido.')
    s.sobra = 'usado'
    if (!(await store.atualizar(s, false, 'cancelado', 'sobra'))) return erro('Outro aparelho já usou essa sobra.', 409)
    const antes = p.status
    p.status = 'pronto'
    p.prontoEm = Date.now()
    if (!(await store.atualizar(p, true, antes))) {
      s.sobra = 'sobra'
      await store.atualizar(s, true)
      return erro('Outro aparelho já mudou este pedido.', 409)
    }
    if (!p.avisadoWhats && (await avisarPronto(p, levaNaMesa(await acharEvento(p.evento), p.mesa)))) {
      p.avisadoWhats = true
      await store.atualizar(p, true, 'pronto')
    }
    return json(p)
  }

  if (corpo.avisadoWhats) {
    p.avisadoWhats = true
    await store.atualizar(p, ativo(p.status))
    return json(p)
  }
  if (!corpo.status) return erro('Nada para mudar.')
  if (corpo.status === p.status) return json(p)
  if (p.sobra) return erro('Pedido cancelado pelo convidado.')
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
  if (corpo.status === 'pronto' && !p.avisadoWhats && (await avisarPronto(p, levaNaMesa(await acharEvento(p.evento), p.mesa)))) {
    p.avisadoWhats = true
    await store.atualizar(p, true, 'pronto')
  }
  return json(p)
}
