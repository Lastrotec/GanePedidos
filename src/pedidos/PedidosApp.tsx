import './pedidos.css'
import { Convidado } from './Convidado'
import { Garcom } from './Garcom'
import { QrCodes } from './QrCodes'

/** Rotas do sistema de pedidos: /pedido, /garcom e /qrcodes. */
export default function PedidosApp({ rota }: { rota: string }) {
  if (rota === 'garcom') return <Garcom />
  if (rota === 'qrcodes') return <QrCodes />
  return <Convidado />
}
