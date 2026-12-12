import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/montserrat/wght.css'
import './styles/global.css'
import './styles/site.css'
import App from './App'
import { ehPainel, iniciarPainel } from './pedidos/pwa'

/**
 * Sistema de pedidos: fica no subdomínio pedidos.ganeeventos.com.br, escondido do site.
 *   /           convidado faz o pedido (link do QR)
 *   /garcom     painel Kanban
 *   /admin      administração
 *   /qrcodes    QR Codes para imprimir
 * Em testes (localhost, preview da Vercel) os mesmos caminhos funcionam com /pedido.
 */
const PedidosApp = lazy(() => import('./pedidos/PedidosApp'))
const rota = location.pathname.split('/')[1]?.toLowerCase() ?? ''
const noSubdominio = location.hostname.startsWith('pedidos.')
const ehPedidos = noSubdominio || ['pedido', 'garcom', 'admin', 'qrcodes'].includes(rota)

if (ehPedidos) {
  document.querySelector('meta[name="robots"]')?.remove()
  const robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex'
  document.head.appendChild(robots)
  document.title = 'Peça sem fila · Ganê'
  if (ehPainel(rota)) iniciarPainel()
}

const root = document.getElementById('root')
if (root) {
  createRoot(root).render(
    ehPedidos ? (
      <Suspense fallback={null}>
        <PedidosApp rota={rota} />
      </Suspense>
    ) : (
      <App />
    ),
  )
}
