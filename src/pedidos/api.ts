import type { EstadoFila, ItemEnviado, Pedido, StatusPedido, StatusPublico } from './cardapio'

async function chamar<T>(caminho: string, init?: RequestInit, pin?: string): Promise<T> {
  const headers = new Headers(init?.headers)
  if (init?.body) headers.set('Content-Type', 'application/json')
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

export const api = {
  fila: () => chamar<EstadoFila>('/api/fila'),
  criar: (nome: string, mesa: string, itens: ItemEnviado[]) =>
    chamar<{ id: string; numero: number }>('/api/pedidos', {
      method: 'POST',
      body: JSON.stringify({ nome, mesa, itens }),
    }),
  status: (id: string) => chamar<StatusPublico>(`/api/pedidos?id=${encodeURIComponent(id)}`),

  // Garçom
  listar: (pin: string) => chamar<{ pedidos: Pedido[]; pausado: boolean }>('/api/pedidos', undefined, pin),
  mudar: (pin: string, id: string, status: StatusPedido) =>
    chamar<Pedido>(`/api/pedidos?id=${encodeURIComponent(id)}`, { method: 'PATCH', body: JSON.stringify({ status }) }, pin),
  pausar: (pin: string, pausado: boolean) =>
    chamar<{ pausado: boolean }>('/api/fila', { method: 'POST', body: JSON.stringify({ pausado }) }, pin),
  salvarCardapio: (pin: string, desligados: string[]) =>
    chamar<{ desligados: string[] }>('/api/fila', { method: 'POST', body: JSON.stringify({ desligados }) }, pin),
  zerar: (pin: string) => chamar<{ pausado: boolean }>('/api/fila', { method: 'POST', body: JSON.stringify({ zerar: true }) }, pin),
}
