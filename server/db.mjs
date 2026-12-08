import { readFileSync, writeFileSync, mkdirSync, existsSync, renameSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.OWTOYS_DATA_DIR || join(here, 'data')
const DB_FILE = join(DATA_DIR, 'db.json')
const SEED_FILE = join(here, 'seed.json')

const seed = existsSync(SEED_FILE) ? JSON.parse(readFileSync(SEED_FILE, 'utf8')) : { catalog: [], settings: {} }

const emptyDb = () => ({
  version: 1,
  createdAt: new Date().toISOString(),
  catalog: seed.catalog ?? [],
  settings: { heroProductId: '', announcement: '', ...(seed.settings ?? {}) },
  users: [],
  orders: [],
  requests: [],
  events: [],
  chat: [],
  sessions: {},
  adminSessions: {},
})

let db = null
let writing = false

function load() {
  if (db) return db
  mkdirSync(DATA_DIR, { recursive: true })
  if (existsSync(DB_FILE)) {
    try {
      db = JSON.parse(readFileSync(DB_FILE, 'utf8'))
    } catch {
      // повреждённый файл — откладываем в сторону и начинаем с чистого
      renameSync(DB_FILE, `${DB_FILE}.broken-${Date.now()}`)
      db = emptyDb()
    }
  } else {
    db = emptyDb()
  }
  for (const key of ['users', 'orders', 'requests', 'events', 'chat']) {
    if (!Array.isArray(db[key])) db[key] = []
  }
  if (!db.sessions || typeof db.sessions !== 'object') db.sessions = {}
  if (!db.adminSessions || typeof db.adminSessions !== 'object') db.adminSessions = {}
  return db
}

export function getDb() {
  return load()
}

/** Атомарная запись: сначала временный файл, потом rename */
export function save() {
  if (writing) return
  writing = true
  try {
    const tmp = `${DB_FILE}.tmp`
    writeFileSync(tmp, JSON.stringify(db))
    renameSync(tmp, DB_FILE)
  } finally {
    writing = false
  }
}

export function nextId(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2, 5).toUpperCase()}`
}

export const dayKey = (ts = Date.now()) => new Date(ts).toISOString().slice(0, 10)

/** Сводка аналитики за N дней */
export function analyticsSummary(days = 14) {
  const d = getDb()
  const list = []
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10)
    list.push({ day: date, view: 0, product: 0, cart: 0, order: 0, request: 0, revenue: 0, products: {} })
  }
  const byDate = new Map(list.map((x) => [x.day, x]))
  for (const e of d.events) {
    const bucket = byDate.get(e.date)
    if (!bucket) continue
    if (e.type === 'view') bucket.view += 1
    if (e.type === 'product') {
      bucket.product += 1
      if (e.productId) bucket.products[e.productId] = (bucket.products[e.productId] ?? 0) + 1
    }
    if (e.type === 'cart') bucket.cart += 1
    if (e.type === 'order') {
      bucket.order += 1
      bucket.revenue += Number(e.revenue) || 0
    }
    if (e.type === 'request') bucket.request += 1
  }
  return list
}
