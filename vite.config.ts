import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import type { Connect, Plugin } from 'vite'
import vercel from './vercel.json' with { type: 'json' }

// Locally there is no serverless runtime, so /api/ai answers "no key" and the app shows its fallback.
const localApi = (): Plugin => {
  const handler: Connect.NextHandleFunction = (req, res, next) => {
    if (!req.url?.startsWith('/api/ai')) return next()
    res.setHeader('content-type', 'application/json')
    res.end(JSON.stringify({ ok: false, reason: 'no_key' }))
  }
  return { name: 'local-api', configureServer: (s) => { s.middlewares.use(handler) }, configurePreviewServer: (s) => { s.middlewares.use(handler) } }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), localApi()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // The preview sends the production security headers, so the browser tests run under the same policy.
  preview: { headers: Object.fromEntries(vercel.headers.find((h) => h.source === '/(.*)')!.headers.map((h) => [h.key, h.value])) },
  build: { chunkSizeWarningLimit: 900 },
  test: { include: ['tests/unit/**/*.test.ts'], environment: 'node', setupFiles: ['tests/unit/setup.ts'] },
})
