/* Service worker do Ganê Painel (/garcom e /admin). Gerado no build com a versão atual. */
const VERSAO = '__VERSAO__'
const CACHE = 'gane-painel-' + VERSAO
const CASCA = '/index.html'
const ROTAS = /^\/(garcom|admin|qrcodes)(\/|$)/
const ARQUIVOS = __ARQUIVOS__

self.addEventListener('install', (e) => {
  e.waitUntil(
    caches
      .open(CACHE)
      .then((c) => c.addAll([CASCA, '/painel.webmanifest', '/painel/icone-192.png', ...ARQUIVOS]))
      .then(() => self.skipWaiting()),
  )
})

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k.startsWith('gane-painel-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  )
})

self.addEventListener('fetch', (e) => {
  const req = e.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== location.origin || url.pathname.startsWith('/api/')) return

  // Telas do painel: sempre a versão mais nova; sem internet, a última guardada
  if (req.mode === 'navigate') {
    if (!ROTAS.test(url.pathname)) return
    e.respondWith(
      fetch(req, { cache: 'no-store' })
        .then((r) => {
          if (r.ok) {
            const copia = r.clone()
            caches.open(CACHE).then((c) => c.put(CASCA, copia))
          }
          return r
        })
        .catch(() => caches.match(CASCA)),
    )
    return
  }

  // Arquivos com hash no nome nunca mudam: guarda e reaproveita
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/painel/')) {
    e.respondWith(
      caches.match(req).then(
        (achou) =>
          achou ||
          fetch(req).then((r) => {
            if (r.ok && !url.pathname.endsWith('.wasm')) {
              const copia = r.clone()
              caches.open(CACHE).then((c) => c.put(req, copia))
            }
            return r
          }),
      ),
    )
  }
})
