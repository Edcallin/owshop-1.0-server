import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { handleApi, HttpError } from './api.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const ROOT = resolve(here, '..')
const DIST = process.env.OWTOYS_DIST || join(ROOT, 'dist')
const PORT = Number(process.env.PORT) || 4000
const HOST = process.env.HOST || '0.0.0.0'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
}

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'geolocation=(), microphone=(), camera=()',
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'",
}

async function serveStatic(req, res, url) {
  let pathname = decodeURIComponent(url.pathname)
  if (pathname.includes('\0')) return res.writeHead(400).end('Bad request')

  // защита от выхода за пределы dist
  const target = normalize(join(DIST, pathname))
  if (!target.startsWith(DIST)) return res.writeHead(403).end('Forbidden')

  let file = target
  try {
    const info = await stat(file)
    if (info.isDirectory()) file = join(file, 'index.html')
  } catch {
    file = join(DIST, 'index.html') // SPA: любой путь отдаёт приложение
  }

  if (!existsSync(file)) return res.writeHead(404, SECURITY_HEADERS).end('Not found')

  const data = await readFile(file)
  const type = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'
  const cache = file.endsWith('index.html') ? 'no-cache' : 'public, max-age=31536000, immutable'
  res.writeHead(200, { ...SECURITY_HEADERS, 'content-type': type, 'cache-control': cache }).end(data)
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host ?? 'localhost'}`)

  // CORS для локальной разработки (vite на 3001/3002)
  const origin = req.headers.origin
  if (origin && /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
    res.setHeader('access-control-allow-origin', origin)
    res.setHeader('access-control-allow-credentials', 'true')
    res.setHeader('access-control-allow-headers', 'content-type, x-thread-id')
    res.setHeader('access-control-allow-methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
    if (req.method === 'OPTIONS') return res.writeHead(204).end()
  }

  if (url.pathname.startsWith('/api/')) {
    try {
      await handleApi(req, res, url)
    } catch (err) {
      if (err instanceof HttpError) {
        res.writeHead(err.status, { 'content-type': 'application/json; charset=utf-8' }).end(
          JSON.stringify({ error: err.message, ...err.extra }),
        )
      } else {
        console.error('[api]', err?.message ?? err)
        res.writeHead(500, { 'content-type': 'application/json; charset=utf-8' }).end(
          JSON.stringify({ error: 'Внутренняя ошибка сервера' }),
        )
      }
    }
    return
  }

  try {
    await serveStatic(req, res, url)
  } catch (err) {
    console.error('[static]', err?.message ?? err)
    res.writeHead(500).end('Server error')
  }
})

server.listen(PORT, HOST, () => {
  console.log(`OWTOYS API + сайт: http://localhost:${PORT}`)
  console.log(`  админка:        http://localhost:${PORT}/admin.html`)
  console.log(`  данные:         ${process.env.OWTOYS_DATA_DIR || join(here, 'data')}`)
})
