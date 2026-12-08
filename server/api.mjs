import { getDb, save, nextId, analyticsSummary, dayKey } from './db.mjs'
import { notify } from './notify.mjs'
import {
  hashPassword,
  verifyPassword,
  newToken,
  parseCookies,
  cookie,
  clearCookie,
  createLimiter,
  isEmail,
  isPhone,
  isStrongPassword,
  isLogin,
  clean,
} from './security.mjs'

const ADMIN_PASSWORD = process.env.OWTOYS_ADMIN_PASSWORD || 'OwT!2026#Shop-9xK4q'
const SESSION_TTL = 7 * 24 * 3600 * 1000
const ADMIN_TTL = 8 * 3600 * 1000

const loginLimit = createLimiter({ windowMs: 15 * 60 * 1000, max: 10 })
const registerLimit = createLimiter({ windowMs: 60 * 60 * 1000, max: 10 })
const chatLimit = createLimiter({ windowMs: 60 * 1000, max: 30 })

export const USER_COOKIE = 'ow_sid'
export const ADMIN_COOKIE = 'ow_admin'

export class HttpError extends Error {
  constructor(status, message, extra = {}) {
    super(message)
    this.status = status
    this.extra = extra
  }
}

const json = (res, status, body, headers = {}) =>
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...headers }).end(JSON.stringify(body))

const pruneSessions = (db) => {
  const now = Date.now()
  for (const [token, s] of Object.entries(db.sessions)) if (!s || s.exp < now) delete db.sessions[token]
  for (const [token, s] of Object.entries(db.adminSessions)) if (!s || s.exp < now) delete db.adminSessions[token]
}

export function currentUser(req) {
  const db = getDb()
  pruneSessions(db)
  const token = parseCookies(req.headers.cookie)[USER_COOKIE]
  const session = token ? db.sessions[token] : null
  if (!session) return null
  return db.users.find((u) => u.id === session.userId) ?? null
}

export function isAdmin(req) {
  const db = getDb()
  pruneSessions(db)
  const token = parseCookies(req.headers.cookie)[ADMIN_COOKIE]
  return Boolean(token && db.adminSessions[token])
}

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  phone: u.phone,
  login: u.login,
  since: u.since,
  card: u.card ? { last4: u.card.last4, holder: u.card.holder, expiry: u.card.expiry, bank: u.card.bank } : undefined,
})

const ensureAdmin = (req) => {
  if (!isAdmin(req)) throw new HttpError(401, 'Требуется вход в админку')
}

const threadOf = (req, user) => {
  if (user) return user.id
  const header = req.headers['x-thread-id']
  return clean(header, 60) || 'guest'
}

export function warnAboutDefaultPassword() {
  if (process.env.NODE_ENV === 'production' && ADMIN_PASSWORD === 'OwT!2026#Shop-9xK4q') {
    console.warn(
      '[OWTOYS] ВНИМАНИЕ: используется пароль админки по умолчанию. Задайте OWTOYS_ADMIN_PASSWORD в .env',
    )
  }
}

export function adminPasswordReady() {
  const db = getDb()
  if (!db.adminPasswordHash) {
    db.adminPasswordHash = hashPassword(ADMIN_PASSWORD)
    save()
  }
  return db.adminPasswordHash
}

export async function handleApi(req, res, url) {
  const db = getDb()
  const path = url.pathname.replace(/\/+$/, '') || '/api'
  const method = req.method
  const user = currentUser(req)
  const ip =
    process.env.TRUST_PROXY === '1'
      ? String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || req.socket.remoteAddress || 'local'
      : req.socket.remoteAddress || 'local'

  // Защита от CSRF: изменяющие запросы принимаем только со своего источника
  if (method !== 'GET' && req.headers.origin) {
    try {
      if (new URL(req.headers.origin).host !== req.headers.host) {
        throw new HttpError(403, 'Запрос с чужого источника отклонён')
      }
    } catch (err) {
      if (err instanceof HttpError) throw err
    }
  }

  const body = async () => {
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const raw = Buffer.concat(chunks).toString('utf8')
    if (!raw) return {}
    if (raw.length > 4_000_000) throw new HttpError(413, 'Слишком большой запрос')
    try {
      return JSON.parse(raw)
    } catch {
      throw new HttpError(400, 'Некорректный JSON')
    }
  }

  // ── Служебное ────────────────────────────────────────────────────────────
  if (path === '/api/health') return json(res, 200, { ok: true, time: Date.now() })

  if (path === '/api/ready') {
    // Готовность: база читается и запись проходит
    try {
      db.__readyAt = Date.now()
      save()
      return json(res, 200, { ready: true })
    } catch (err) {
      return json(res, 503, { ready: false, error: String(err?.message ?? err) })
    }
  }

  // ── Авторизация покупателя ──────────────────────────────────────────────
  if (path === '/api/auth/register' && method === 'POST') {
    if (!registerLimit(ip).ok) throw new HttpError(429, 'Слишком много попыток, попробуйте позже')
    const b = await body()
    const name = clean(b.name, 60)
    const phone = clean(b.phone, 40)
    const login = clean(b.login, 120)
    const password = String(b.password ?? '')
    if (name.length < 2) throw new HttpError(400, 'Имя — минимум 2 символа', { field: 'name' })
    if (!isPhone(phone)) throw new HttpError(400, 'Телефон — минимум 9 цифр', { field: 'phone' })
    if (!isLogin(login)) throw new HttpError(400, 'Логин — почта или @ник', { field: 'login' })
    if (!isStrongPassword(password)) throw new HttpError(400, 'Пароль — минимум 8 символов, буквы и цифры', { field: 'password' })
    const key = login.toLowerCase()
    const digits = phone.replace(/\D/g, '')
    if (db.users.some((u) => u.login.toLowerCase() === key || u.phone.replace(/\D/g, '') === digits)) {
      throw new HttpError(409, 'Такой логин или телефон уже занят')
    }
    const created = {
      id: nextId('U'),
      name,
      phone,
      login,
      passHash: hashPassword(password),
      since: new Date().toLocaleDateString('ru-RU'),
      createdAt: Date.now(),
    }
    db.users.unshift(created)
    const token = newToken()
    db.sessions[token] = { userId: created.id, exp: Date.now() + SESSION_TTL }
    save()
    return json(res, 201, { user: publicUser(created) }, { 'set-cookie': cookie(USER_COOKIE, token, { maxAge: SESSION_TTL / 1000 }) })
  }

  if (path === '/api/auth/login' && method === 'POST') {
    const limit = loginLimit(`login:${ip}`)
    if (!limit.ok) throw new HttpError(429, `Слишком много попыток. Подождите ${limit.retryAfter} с.`)
    const b = await body()
    const identifier = clean(b.login, 120).toLowerCase()
    const digits = identifier.replace(/\D/g, '')
    const found = db.users.find(
      (u) => u.login.toLowerCase() === identifier || (digits.length >= 9 && u.phone.replace(/\D/g, '') === digits),
    )
    if (!found || !verifyPassword(String(b.password ?? ''), found.passHash)) {
      throw new HttpError(401, 'Неверный логин или пароль')
    }
    const token = newToken()
    db.sessions[token] = { userId: found.id, exp: Date.now() + SESSION_TTL }
    save()
    return json(res, 200, { user: publicUser(found) }, { 'set-cookie': cookie(USER_COOKIE, token, { maxAge: SESSION_TTL / 1000 }) })
  }

  if (path === '/api/auth/logout' && method === 'POST') {
    const token = parseCookies(req.headers.cookie)[USER_COOKIE]
    if (token) delete db.sessions[token]
    save()
    return json(res, 200, { ok: true }, { 'set-cookie': clearCookie(USER_COOKIE) })
  }

  if (path === '/api/auth/me' && method === 'GET') {
    return json(res, 200, { user: user ? publicUser(user) : null, admin: isAdmin(req) })
  }

  // ── Авторизация админа ──────────────────────────────────────────────────
  if (path === '/api/admin/login' && method === 'POST') {
    const limit = loginLimit(`admin:${ip}`)
    if (!limit.ok) throw new HttpError(429, `Слишком много попыток. Подождите ${limit.retryAfter} с.`)
    const b = await body()
    if (!verifyPassword(String(b.password ?? ''), adminPasswordReady())) {
      throw new HttpError(401, 'Неверный пароль')
    }
    const token = newToken()
    db.adminSessions[token] = { exp: Date.now() + ADMIN_TTL }
    save()
    return json(res, 200, { ok: true }, { 'set-cookie': cookie(ADMIN_COOKIE, token, { maxAge: ADMIN_TTL / 1000 }) })
  }

  if (path === '/api/admin/logout' && method === 'POST') {
    const token = parseCookies(req.headers.cookie)[ADMIN_COOKIE]
    if (token) delete db.adminSessions[token]
    save()
    return json(res, 200, { ok: true }, { 'set-cookie': clearCookie(ADMIN_COOKIE) })
  }

  if (path === '/api/admin/session' && method === 'GET') {
    return json(res, 200, { admin: isAdmin(req) })
  }

  // ── Данные для первого рендера ──────────────────────────────────────────
  if (path === '/api/bootstrap' && method === 'GET') {
    const admin = isAdmin(req)
    const threadId = threadOf(req, user)
    const myOrders = user ? db.orders.filter((o) => o.userId === user.id) : []
    const myRequests = user ? db.requests.filter((r) => r.userId === user.id) : []
    const myChat = db.chat.filter((m) => m.threadId === threadId).slice(-100)

    const payload = {
      user: user ? publicUser(user) : null,
      admin,
      catalog: db.catalog,
      settings: db.settings,
      orders: admin ? db.orders.slice(-200) : myOrders,
      requests: admin ? db.requests.slice(-200) : myRequests,
      chat: myChat,
      threadId,
      analytics: admin ? analyticsSummary(14) : [],
    }

    if (admin) {
      payload.users = db.users.map((u) => ({
        ...publicUser(u),
        passHash: undefined,
      }))
      const threads = new Map()
      for (const m of db.chat) {
        if (!threads.has(m.threadId)) {
          threads.set(m.threadId, { threadId: m.threadId, messages: [], lastAt: 0, author: '', userId: '' })
        }
        const t = threads.get(m.threadId)
        t.messages.push(m)
        t.lastAt = Math.max(t.lastAt, m.at)
        if (m.role === 'user') {
          t.author = m.author || t.author
          t.userId = m.userId || t.userId
        }
      }
      payload.threads = [...threads.values()].sort((a, b) => b.lastAt - a.lastAt).slice(0, 30)
    }

    return json(res, 200, payload)
  }

  // ── Каталог ─────────────────────────────────────────────────────────────
  if (path === '/api/catalog' && method === 'GET') return json(res, 200, { catalog: db.catalog, settings: db.settings })

  if (path === '/api/admin/catalog' && method === 'PUT') {
    ensureAdmin(req)
    const b = await body()
    if (!Array.isArray(b.products)) throw new HttpError(400, 'Ожидался массив товаров')
    if (b.products.length > 500) throw new HttpError(400, 'Слишком много товаров')
    db.catalog = b.products
    save()
    return json(res, 200, { ok: true, count: db.catalog.length })
  }

  if (path === '/api/admin/settings' && method === 'PUT') {
    ensureAdmin(req)
    const b = await body()
    db.settings = {
      heroProductId: clean(b.heroProductId, 80),
      announcement: clean(b.announcement, 200),
    }
    save()
    return json(res, 200, { settings: db.settings })
  }

  // ── Заказы ──────────────────────────────────────────────────────────────
  if (path === '/api/orders' && method === 'POST') {
    const b = await body()
    const items = Array.isArray(b.items) ? b.items : []
    if (!items.length) throw new HttpError(400, 'Корзина пуста')
    if (items.length > 50) throw new HttpError(400, 'Слишком много позиций')
    const order = {
      id: nextId('OW'),
      userId: user?.id ?? null,
      createdAt: Date.now(),
      date: new Date().toLocaleDateString('ru-RU'),
      items: items.map((i) => ({
        productId: clean(i.productId, 60),
        name: clean(i.name, 120),
        qty: Math.max(1, Math.min(99, Number(i.qty) || 1)),
        price: Math.max(0, Number(i.price) || 0),
        total: Math.max(0, Number(i.total) || 0),
      })),
      total: Math.max(0, Number(b.total) || 0),
      buyer: { name: clean(b.buyer?.name, 80), contact: clean(b.buyer?.contact, 120) },
      comment: clean(b.comment, 400),
      urgency: clean(b.urgency, 20),
      step: 0,
    }
    if (!order.buyer.name || !order.buyer.contact) throw new HttpError(400, 'Укажите имя и контакт')
    db.orders.push(order)
    save()
    notify('Новый заказ', `${order.id} · ${order.buyer.name} · ${order.buyer.contact} · $${order.total.toFixed(2)}`, {
      orderId: order.id,
      total: order.total,
    })
    return json(res, 201, { order })
  }

  if (path === '/api/admin/orders' && method === 'GET') {
    ensureAdmin(req)
    return json(res, 200, { orders: db.orders.slice(-200).reverse() })
  }

  const orderPatch = path.match(/^\/api\/admin\/orders\/([^/]+)$/)
  if (orderPatch && method === 'PATCH') {
    ensureAdmin(req)
    const b = await body()
    const order = db.orders.find((o) => o.id === orderPatch[1])
    if (!order) throw new HttpError(404, 'Заказ не найден')
    order.step = Math.max(0, Math.min(7, Number(b.step) || 0))
    save()
    return json(res, 200, { order })
  }

  // ── Заявки «найдите мне товар» ──────────────────────────────────────────
  if (path === '/api/requests' && method === 'POST') {
    const b = await body()
    const contact = clean(b.contact, 120)
    if (!contact) throw new HttpError(400, 'Укажите контакт')
    const request = {
      id: nextId('RQ'),
      userId: user?.id ?? null,
      createdAt: Date.now(),
      date: new Date().toLocaleDateString('ru-RU'),
      title: clean(b.title, 160),
      contact,
      budget: clean(b.budget, 40),
      note: clean(b.note, 400),
      processed: false,
    }
    db.requests.push(request)
    save()
    notify('Новая заявка на поиск', `${request.title || 'без названия'} · ${request.contact}`, { requestId: request.id })
    return json(res, 201, { request })
  }

  if (path === '/api/admin/requests' && method === 'GET') {
    ensureAdmin(req)
    return json(res, 200, { requests: db.requests.slice(-200).reverse() })
  }

  const requestPatch = path.match(/^\/api\/admin\/requests\/([^/]+)$/)
  if (requestPatch && method === 'PATCH') {
    ensureAdmin(req)
    const b = await body()
    const request = db.requests.find((r) => r.id === requestPatch[1])
    if (!request) throw new HttpError(404, 'Заявка не найдена')
    request.processed = Boolean(b.processed)
    save()
    return json(res, 200, { request })
  }

  // ── Аналитика ───────────────────────────────────────────────────────────
  if (path === '/api/events' && method === 'POST') {
    const b = await body()
    const type = clean(b.type, 20)
    if (!['view', 'product', 'cart', 'order', 'request'].includes(type)) throw new HttpError(400, 'Неизвестное событие')
    db.events.push({
      id: nextId('EV'),
      type,
      date: dayKey(),
      at: Date.now(),
      productId: b.productId ? clean(b.productId, 60) : undefined,
      revenue: Number(b.revenue) || 0,
    })
    if (db.events.length > 50000) db.events = db.events.slice(-40000)
    save()
    return json(res, 201, { ok: true })
  }

  if (path === '/api/admin/analytics' && method === 'GET') {
    ensureAdmin(req)
    const days = Math.max(1, Math.min(60, Number(url.searchParams.get('days')) || 14))
    return json(res, 200, { days: analyticsSummary(days) })
  }

  // ── Чат ─────────────────────────────────────────────────────────────────
  if (path === '/api/chat' && method === 'GET') {
    const threadId = threadOf(req, user)
    return json(res, 200, { messages: db.chat.filter((m) => m.threadId === threadId).slice(-100) })
  }

  if (path === '/api/chat' && method === 'POST') {
    const limit = chatLimit(`chat:${ip}`)
    if (!limit.ok) throw new HttpError(429, 'Слишком много сообщений, подождите минуту')
    const b = await body()
    const text = clean(b.text, 1000)
    if (!text) throw new HttpError(400, 'Пустое сообщение')
    const role = b.role === 'bot' ? 'bot' : 'user'
    const threadId = threadOf(req, user)
    const message = {
      id: nextId('M'),
      threadId,
      userId: user?.id ?? null,
      author: user ? user.name : clean(b.author, 60),
      role,
      text,
      at: Date.now(),
    }
    db.chat.push(message)
    if (db.chat.length > 20000) db.chat = db.chat.slice(-15000)
    save()
    if (role === 'user') {
      notify('Сообщение в чат', `${message.author || 'Гость'}: ${message.text.slice(0, 160)}`, { threadId })
    }
    return json(res, 201, { message })
  }

  if (path === '/api/admin/chat' && method === 'POST') {
    ensureAdmin(req)
    const b = await body()
    const text = clean(b.text, 1000)
    const threadId = clean(b.threadId, 60)
    if (!text) throw new HttpError(400, 'Пустое сообщение')
    if (!threadId) throw new HttpError(400, 'Не указан диалог')
    const message = { id: nextId('M'), threadId, userId: null, author: 'Администратор', role: 'admin', text, at: Date.now() }
    db.chat.push(message)
    save()
    return json(res, 201, { message })
  }

  // ── Пользователи (админка) ──────────────────────────────────────────────
  if (path === '/api/admin/users' && method === 'GET') {
    ensureAdmin(req)
    return json(res, 200, { users: db.users.map(publicUser) })
  }

  if (path === '/api/admin/users' && method === 'POST') {
    ensureAdmin(req)
    const b = await body()
    const name = clean(b.name, 60)
    const phone = clean(b.phone, 40)
    const login = clean(b.login, 120)
    const password = String(b.password ?? '')
    if (name.length < 2) throw new HttpError(400, 'Имя — минимум 2 символа')
    if (!isPhone(phone)) throw new HttpError(400, 'Телефон — минимум 9 цифр')
    if (!isLogin(login)) throw new HttpError(400, 'Логин — почта или @ник')
    if (!isStrongPassword(password)) throw new HttpError(400, 'Пароль — минимум 8 символов, буквы и цифры')
    if (db.users.some((u) => u.login.toLowerCase() === login.toLowerCase())) throw new HttpError(409, 'Логин занят')
    const created = {
      id: nextId('U'),
      name,
      phone,
      login,
      passHash: hashPassword(password),
      since: new Date().toLocaleDateString('ru-RU'),
      createdAt: Date.now(),
    }
    db.users.unshift(created)
    save()
    return json(res, 201, { user: publicUser(created) })
  }

  const userPatch = path.match(/^\/api\/admin\/users\/([^/]+)$/)
  if (userPatch && (method === 'PATCH' || method === 'DELETE')) {
    ensureAdmin(req)
    const target = db.users.find((u) => u.id === userPatch[1])
    if (!target) throw new HttpError(404, 'Пользователь не найден')
    if (method === 'DELETE') {
      db.users = db.users.filter((u) => u.id !== target.id)
      for (const [token, s] of Object.entries(db.sessions)) if (s.userId === target.id) delete db.sessions[token]
      save()
      return json(res, 200, { ok: true })
    }
    const b = await body()
    if (b.password !== undefined) {
      if (!isStrongPassword(String(b.password))) throw new HttpError(400, 'Пароль — минимум 8 символов, буквы и цифры')
      target.passHash = hashPassword(String(b.password))
    }
    if (b.card !== undefined) {
      target.card = b.card
        ? {
            last4: clean(b.card.last4, 4),
            holder: clean(b.card.holder, 40).toUpperCase(),
            expiry: clean(b.card.expiry, 7),
            bank: clean(b.card.bank, 30),
          }
        : undefined
    }
    save()
    return json(res, 200, { user: publicUser(target) })
  }

  // ── Резервная копия базы ────────────────────────────────────────────────
  if (path === '/api/admin/export' && method === 'GET') {
    ensureAdmin(req)
    return json(res, 200, {
      exportedAt: new Date().toISOString(),
      catalog: db.catalog,
      settings: db.settings,
      users: db.users.map(publicUser),
      orders: db.orders,
      requests: db.requests,
      analytics: analyticsSummary(30),
    })
  }

  throw new HttpError(404, 'Не найдено')
}

export { json }
