import { lazy, Suspense } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/montserrat/wght.css'
import './styles/global.css'
import './styles/site.css'
import App from './App'

/** /pedido, /garcom, /admin e /qrcodes abrem o sistema de pedidos; o resto é o site. */
const PedidosApp = lazy(() => import('./pedidos/PedidosApp'))
const rota = location.pathname.split('/')[1]?.toLowerCase() ?? ''
const ehPedidos = ['pedido', 'garcom', 'admin', 'qrcodes'].includes(rota)

if (ehPedidos) {
  document.querySelector('meta[name="robots"]')?.remove()
  const robots = document.createElement('meta')
  robots.name = 'robots'
  robots.content = 'noindex'
  document.head.appendChild(robots)
  document.title = 'Peça sem fila · Ganê'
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
