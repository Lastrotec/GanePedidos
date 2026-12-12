/**
 * Ganê Painel instalável (iPhone, Android e computador) para /garcom e /admin.
 * Atualiza sozinho: procura versão nova a cada minuto e ao voltar para o app;
 * quando chega, recarrega assim que ninguém estiver digitando ou com uma janela aberta.
 */
const ROTAS_PAINEL = ['garcom', 'admin']

function meta(nome: string, conteudo: string) {
  let m = document.querySelector<HTMLMetaElement>(`meta[name="${nome}"]`)
  if (!m) {
    m = document.createElement('meta')
    m.name = nome
    document.head.appendChild(m)
  }
  m.content = conteudo
}

function link(rel: string, href: string) {
  let l = document.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!l) {
    l = document.createElement('link')
    l.rel = rel
    document.head.appendChild(l)
  }
  l.href = href
}

export const ehPainel = (rota: string) => ROTAS_PAINEL.includes(rota)

export const instalado = () =>
  window.matchMedia('(display-mode: standalone)').matches || (navigator as Navigator & { standalone?: boolean }).standalone === true

/* ----------------------------- Instalação ----------------------------- */

type PedidoInstalar = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let pedidoInstalar: PedidoInstalar | null = null
const ouvintes = new Set<() => void>()
const avisarOuvintes = () => ouvintes.forEach((f) => f())

export const podeInstalar = () => !!pedidoInstalar
export const ehIos = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
export function aoMudarInstalacao(f: () => void) {
  ouvintes.add(f)
  return () => void ouvintes.delete(f)
}
export async function instalar() {
  if (!pedidoInstalar) return false
  await pedidoInstalar.prompt()
  const { outcome } = await pedidoInstalar.userChoice
  pedidoInstalar = null
  avisarOuvintes()
  return outcome === 'accepted'
}

/* ----------------------------- Atualização ----------------------------- */

let parado = Date.now()
const mexeu = () => (parado = Date.now())

function seguroRecarregar() {
  if (document.hidden) return true
  const foco = document.activeElement
  if (foco instanceof HTMLInputElement || foco instanceof HTMLTextAreaElement) {
    if (foco.value) return false
  } else if (foco instanceof HTMLSelectElement) return false
  if (document.querySelector('[role="dialog"]')) return false
  return Date.now() - parado > 8000
}

function recarregarQuandoSeguro() {
  const tentar = () => {
    if (!seguroRecarregar()) return
    clearInterval(t)
    location.reload()
  }
  const t = setInterval(tentar, 2000)
  document.addEventListener('visibilitychange', tentar)
  tentar()
}

export function iniciarPainel() {
  meta('theme-color', '#ffffff')
  meta('mobile-web-app-capable', 'yes')
  meta('apple-mobile-web-app-capable', 'yes')
  meta('apple-mobile-web-app-title', 'Ganê Painel')
  meta('apple-mobile-web-app-status-bar-style', 'default')
  meta('application-name', 'Ganê Painel')
  link('manifest', '/painel.webmanifest')
  link('apple-touch-icon', '/painel/apple-180.png')

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault()
    pedidoInstalar = e as PedidoInstalar
    avisarOuvintes()
  })
  window.addEventListener('appinstalled', () => {
    pedidoInstalar = null
    avisarOuvintes()
  })

  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
  for (const ev of ['pointerdown', 'keydown', 'wheel', 'touchstart']) addEventListener(ev, mexeu, { passive: true })

  let anterior = navigator.serviceWorker.controller
  let recarregando = false
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    // Primeira instalação não recarrega; troca de versão sim
    const trocou = !!anterior
    anterior = navigator.serviceWorker.controller
    if (!trocou || recarregando) return
    recarregando = true
    recarregarQuandoSeguro()
  })

  navigator.serviceWorker
    .register('/painel-sw.js', { scope: '/', updateViaCache: 'none' })
    .then((reg) => {
      const procurar = () => void reg.update().catch(() => {})
      setInterval(procurar, 60_000)
      document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && procurar())
      addEventListener('online', procurar)
    })
    .catch(() => {})
}
