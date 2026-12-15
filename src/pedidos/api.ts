import { emIngles as emInglesAgora } from '../idioma'
import { AVISO_TELEFONE, AVISO_TELEFONE_EN } from './cardapio'
import { emIngles } from './traducao'
import type { EstadoFila, Evento, ItemEnviado, Pedido, Produto, StatusPedido, StatusPublico, Tema } from './cardapio'

/** Mensagens da API para o convidado que usa o site em inglês. */
const ERROS_EN: Record<string, string> = {
  'Pedido inválido.': 'Invalid order.',
  'Informe seu nome.': 'Please enter your name.',
  [AVISO_TELEFONE]: AVISO_TELEFONE_EN,
  'Este evento não está recebendo pedidos.': 'This event is not taking orders.',
  'Os pedidos estão pausados no momento. Fale com a equipe da Ganê.': 'Orders are paused right now. Please talk to the Ganê team.',
  'Estamos com muitos pedidos agora. Tente de novo em alguns minutos.': 'We have lots of orders right now. Please try again in a few minutes.',
  'Você já tem pedidos em preparo. Aguarde ficarem prontos para pedir de novo.': 'You already have orders being made. Please wait until they are ready to order again.',
  'Não consegui gerar o código. Tente de novo.': 'Could not create your code. Please try again.',
  'Pedido não encontrado.': 'Order not found.',
  'Evento não encontrado.': 'Event not found.',
  'Este pedido já foi entregue.': 'This order was already delivered.',
  'O pedido acabou de mudar. Tente de novo.': 'The order just changed. Please try again.',
  'Escolha pelo menos um item.': 'Please choose at least one item.',
  'Um dos itens não está disponível agora.': 'One of the items is not available right now.',
  'Sem conexão. Verifique a internet e tente de novo.': 'No connection. Check your internet and try again.',
  'Algo deu errado. Tente de novo.': 'Something went wrong. Please try again.',
}
function erroEmIngles(m: string): string {
  if (ERROS_EN[m]) return ERROS_EN[m]
  let x: RegExpMatchArray | null
  if ((x = m.match(/^Máximo de (\d+) itens por pedido\.$/))) return `Up to ${x[1]} items per order.`
  if ((x = m.match(/^(.+): essa opção acabou\. Escolha outra\.$/))) return `${emIngles(x[1])}: this option ran out. Please pick another.`
  if ((x = m.match(/^(.+): escolha uma das opções prontas\.$/))) return `${emIngles(x[1])}: please pick one of the house options.`
  if ((x = m.match(/^Confira a escolha de (.+)\.$/))) return `Please check your ${emIngles(x[1]).toLowerCase()} choice.`
  if ((x = m.match(/^Uma opção de (.+) acabou\. Escolha outra\.$/))) return `A ${emIngles(x[1]).toLowerCase()} option ran out. Please pick another.`
  return m
}

async function chamar<T>(caminho: string, init?: RequestInit, pin?: string): Promise<T> {
  try {
    return await chamar_<T>(caminho, init, pin)
  } catch (e) {
    // Só as telas do convidado mudam de idioma (as chamadas com PIN são do garçom/admin)
    if (e instanceof ErroApi && !pin && emInglesAgora()) throw new ErroApi(erroEmIngles(e.message), e.status)
    throw e
  }
}

async function chamar_<T>(caminho: string, init?: RequestInit, pin?: string): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body && typeof init.body === 'string') headers.set('Content-Type', 'application/json')
  if (pin) headers.set('x-garcom-pin', pin)
  let r: Response
  try {
    r = await fetch(caminho, { ...init, headers, cache: 'no-store' })
  } catch {
    throw new ErroApi('Sem conexão. Verifique a internet e tente de novo.', 0)
  }
  const dados = (await r.json().catch(() => ({}))) as T & { erro?: string }
  if (!r.ok) throw new ErroApi(dados.erro || 'Algo deu errado. Tente de novo.', r.status)
  return dados
}

export class ErroApi extends Error {
  constructor(
    message: string,
    public status: number,
  ) {
    super(message)
  }
}

const q = (e: string | null | undefined) => (e ? `e=${encodeURIComponent(e)}` : '')

export const api = {
  // Convidado
  fila: (e?: string | null) => chamar<EstadoFila>(`/api/fila?${q(e)}`),
  criar: (dados: { e?: string | null; nome: string; telefone: string; mesa: string; itens: ItemEnviado[]; idioma?: 'en' }) =>
    chamar<{ id: string; codigo: string }>('/api/pedidos', { method: 'POST', body: JSON.stringify(dados) }),
  status: (id: string) => chamar<StatusPublico>(`/api/pedidos?id=${encodeURIComponent(id)}`),
  cancelar: (id: string) => chamar<{ ok: true }>(`/api/pedidos?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ cancelar: true }) }),
  meusPedidos: (tel: string, e?: string | null) =>
    chamar<{ pedidos: { id: string; codigo: string; status: StatusPedido }[] }>(`/api/pedidos?tel=${encodeURIComponent(tel)}&${q(e)}`),

  // Garçom
  listar: (pin: string, e?: string | null) =>
    chamar<{ pedidos: Pedido[]; evento: Evento; whatsAutomatico: boolean }>(`/api/pedidos?${q(e)}`, undefined, pin),
  mudar: (pin: string, id: string, corpo: { status?: StatusPedido; avisadoWhats?: boolean; sobra?: 'sobra' | 'descartado'; usarSobra?: string }) =>
    chamar<Pedido>(`/api/pedidos?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify(corpo) }, pin),
  fila_: (pin: string, corpo: { e: string; pausado?: boolean; naMesa?: boolean; encerrar?: boolean; desligados?: string[] }) =>
    chamar<{ evento: Evento }>('/api/fila', { method: 'POST', body: JSON.stringify(corpo) }, pin),

  // Admin
  admin: (pin: string) => chamar<{ catalogo: Produto[]; eventos: Evento[]; whatsAutomatico?: boolean }>('/api/admin', undefined, pin),
  testeWhats: (pin: string, telefone: string, tipo: 'pronto' | 'mesa' | 'pronto-en') =>
    chamar<{ ok: boolean; detalhe: string }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'testeWhats', telefone, tipo }) }, pin),
  salvarCatalogo: (pin: string, catalogo: Produto[]) =>
    chamar<{ catalogo: Produto[] }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'catalogo', catalogo }) }, pin),
  salvarEvento: (pin: string, evento: Partial<Evento> & { temas?: Tema[] }) =>
    chamar<{ eventos: Evento[] }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'evento', evento }) }, pin),
  excluirEvento: (pin: string, id: string) =>
    chamar<{ eventos: Evento[] }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'excluirEvento', id }) }, pin),
  relatorio: (pin: string, e: string) => chamar<{ pedidos: Pedido[] }>(`/api/admin?relatorio=${encodeURIComponent(e)}`, undefined, pin),
  apagarEncerrados: (pin: string, id?: string) =>
    chamar<{ ok: true }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'apagarEncerrados', id }) }, pin),
  apagarTudo: (pin: string) =>
    chamar<{ ok: true }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'apagarTudo', confirmar: 'APAGAR' }) }, pin),
  upload: (pin: string, arquivo: Blob) =>
    chamar<{ url: string }>('/api/upload', { method: 'POST', body: arquivo, headers: { 'Content-Type': arquivo.type } }, pin),
}
