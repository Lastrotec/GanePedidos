import type { EstadoFila, Evento, ItemEnviado, Pedido, Produto, StatusPedido, StatusPublico } from './cardapio'

async function chamar<T>(caminho: string, init?: RequestInit, pin?: string): Promise<T> {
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
  criar: (dados: { e?: string | null; nome: string; telefone: string; mesa: string; itens: ItemEnviado[] }) =>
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
  testeWhats: (pin: string, telefone: string, tipo: 'recebido' | 'pronto' | 'mesa') =>
    chamar<{ ok: boolean; detalhe: string }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'testeWhats', telefone, tipo }) }, pin),
  salvarCatalogo: (pin: string, catalogo: Produto[]) =>
    chamar<{ catalogo: Produto[] }>('/api/admin', { method: 'POST', body: JSON.stringify({ acao: 'catalogo', catalogo }) }, pin),
  salvarEvento: (pin: string, evento: Partial<Evento>) =>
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
