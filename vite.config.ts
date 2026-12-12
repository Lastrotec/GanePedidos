import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

/**
 * Em desenvolvimento, responde /api/* com as mesmas funções da pasta api/
 * que rodam na Vercel em produção (assinatura Web: GET/POST/PATCH(Request)).
 */
function apiLocal(): Plugin {
  return {
    name: 'gane-api-local',
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const m = url.pathname.match(/^\/api\/([a-z0-9-]+)\/?$/)
        if (!m) return next()
        try {
          const mod = (await server.ssrLoadModule(`/api/${m[1]}.ts`)) as Record<string, unknown>
          const handler = mod[req.method ?? 'GET'] as ((r: Request) => Promise<Response>) | undefined
          if (!handler) {
            res.statusCode = 405
            return res.end()
          }
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const body = chunks.length ? Buffer.concat(chunks) : undefined
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const resp = await handler(new Request(url, { method: req.method, headers, body }))
          res.statusCode = resp.status
          resp.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await resp.arrayBuffer()))
        } catch (e) {
          server.ssrFixStacktrace(e as Error)
          next(e)
        }
      })
    },
  }
}

/**
 * Gera /painel-sw.js com a versão do build (hash dos arquivos gerados).
 * Cada publicação nova muda a versão e o app instalado se atualiza sozinho.
 */
function painelSw(): Plugin {
  return {
    name: 'gane-painel-sw',
    apply: 'build',
    generateBundle(_, bundle) {
      const versao = createHash('sha256').update(Object.keys(bundle).sort().join('|')).digest('hex').slice(0, 12)
      const fonte = readFileSync(new URL('./src/pedidos/painel-sw.js', import.meta.url), 'utf8')
      // Guarda já na instalação o que o painel precisa para abrir (sem o recorte de fotos, que é pesado)
      const arquivos = Object.keys(bundle)
        .filter((f) => /^assets\/((index|PedidosApp|rolldown-runtime)-.*\.(js|css)|montserrat-latin-wght-.*\.woff2)$/.test(f))
        .map((f) => '/' + f)
      const sw = fonte.replace('__VERSAO__', versao).replace('__ARQUIVOS__', JSON.stringify(arquivos))
      this.emitFile({ type: 'asset', fileName: 'painel-sw.js', source: sw })
    },
  }
}

export default defineConfig(({ mode }) => {
  // `npm run dev:banco` usa o Supabase de verdade (chaves em .env.local). `npm run dev` usa memória.
  if (process.env.USAR_SUPABASE === '1') Object.assign(process.env, loadEnv(mode, process.cwd(), 'SUPABASE_'))
  return { plugins: [react(), apiLocal(), painelSw()] }
})
