import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { extname, join, normalize, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { createHash } from 'node:crypto'
import { handleApi, HttpError, warnAboutDefaultPassword } from './api.mjs'
import { log } from './logger.mjs'
import { notificationsEnabled } from './notify.mjs'
import { getDb } from './db.mjs'

const here = fileURLToPath(new URL('.', import.meta.url))
const ROOT = resolve(here, '..')
const DIST = process.env.OWTOYS_DIST || join(ROOT, 'dist')
const PORT = Number(process.env.PORT) || 4000
const HOST = process.env.HOST || '0.0.0.0'
const PROD = process.env.NODE_ENV === 'production'
const HSTS = process.env.HSTS === '1' || PROD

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
  '.webmanifest': 'application/manifest+json',
}

const SECURITY_HEADERS = {
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'permissions-policy': 'geolocation=(), microphone=(), camera=()',
  'cross-origin-opener-policy': 'same-origin',
  'content-security-policy':
    "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob:; connect-src 'self'; base-uri 'self'; form-action 'self'; object-src 'none'; frame-ancestors 'none'",
}

if (HSTS) SECURITY_HEADERS['strict-transport-security'] = 'max-age=31536000; includeSubDomains'

const cache = new Map() // файл -> { body, gzip, etag, type }

async function loadAsset(file) {
  const info = await stat(file)
  const hit = cache.get(file)
  if (hit && hit.mtime === info.mtimeMs) return hit

  const raw = await readFile(file)
  const type = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'
  const compressible = /^(text\/|application\/(json|javascript)|image\/svg)/.test(type)
  const entry = {
    mtime: info.mtimeMs,
    body: raw,
    gzip: compressible && raw.length > 1024 ? gzipSync(raw, { level: 6 }) : null,
    etag: `"${createHash('sha1').update(raw).digest('hex').slice(0, 16)}"`,
    type,
  }
  if (compressible) cache.set(file, entry)
  return entry
}

async function serveStatic(req, res, url) {
  const pathname = decodeURIComponent(url.pathname)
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

  const asset = await loadAsset(file)
  const isHtml = file.endsWith('index.html') || file.endsWith('.html')

  if (req.headers['if-none-match'] === asset.etag) {
    return res.writeHead(304, { ...SECURITY_HEADERS, etag: asset.etag }).end()
  }

  const headers = {
    ...SECURITY_HEADERS,
    'content-type': asset.type,
    etag: asset.etag,
    'cache-control': isHtml ? 'no-cache' : 'public, max-age=31536000, immutable',
  }
  if (asset.gzip && /gzip/.test(req.headers['accept-encoding'] ?? '')) {
    headers['content-encoding'] = 'gzip'
    headers.vary = 'accept-encoding'
    return res.writeHead(200, headers).end(asset.gzip)
  }
  return res.writeHead(200, headers).end(asset.body)
}

const server = createServer(
  {
    // защита от медленных клиентов и гигантских заголовков
    requestTimeout: 30_000,
    headersTimeout: 20_000,
    keepAliveTimeout: 5_000,
    maxHeaderSize: 16 * 1024,
  },
  async (req, res) => {
    const started = Date.now()
    const url = new URL(req.url || '/', `http://${req.headers.host ?? 'localhost'}`)

    res.on('finish', () => {
      if (url.pathname.startsWith('/api/')) {
        log('info', 'request', {
          method: req.method,
          path: url.pathname,
          status: res.statusCode,
          ms: Date.now() - started,
        })
      }
    })

    // CORS для локальной разработки (vite на 3002)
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
          log('error', 'api_exception', { message: err?.message, path: url.pathname })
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
      log('error', 'static_failed', { message: err?.message, path: url.pathname })
      res.writeHead(500, SECURITY_HEADERS).end('Server error')
    }
  },
)

server.listen(PORT, HOST, () => {
  getDb()
  warnAboutDefaultPassword()
  log('info', 'started', {
    port: PORT,
    host: HOST,
    prod: PROD,
    data: process.env.OWTOYS_DATA_DIR || join(here, 'data'),
    notifications: notificationsEnabled,
  })
  console.log(`OWTOYS: http://localhost:${PORT}  ·  админка: /admin.html`)
})

// Аккуратное завершение: контейнеры и systemd шлют SIGTERM
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    log('info', 'shutdown', { signal })
    server.close(() => process.exit(0))
    setTimeout(() => process.exit(0), 5000).unref()
  })
}

process.on('unhandledRejection', (reason) => log('error', 'unhandled_rejection', { reason: String(reason) }))
process.on('uncaughtException', (err) => {
  log('error', 'uncaught_exception', { message: err?.message, stack: err?.stack?.slice(0, 500) })
})
