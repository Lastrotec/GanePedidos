import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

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

export default defineConfig(({ mode }) => {
  // `npm run dev:banco` usa o Supabase de verdade (chaves em .env.local). `npm run dev` usa memória.
  if (process.env.USAR_SUPABASE === '1') Object.assign(process.env, loadEnv(mode, process.cwd(), 'SUPABASE_'))
  return { plugins: [react(), apiLocal()] }
})
