import './pedidos.css'
import './cliente.css'
import './copinho.css'
import './garcom.css'
import './qrcodes.css'
import { Admin } from './Admin'
import { Convidado } from './Convidado'
import { Garcom } from './Garcom'
import { QrCodes } from './QrCodes'

/** Rotas do sistema de pedidos: /pedido, /garcom, /admin e /qrcodes. */
export default function PedidosApp({ rota }: { rota: string }) {
  if (rota === 'garcom') return <Garcom />
  if (rota === 'admin') return <Admin />
  if (rota === 'qrcodes') return <QrCodes />
  return <Convidado />
}
