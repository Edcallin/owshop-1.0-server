import { randomBytes, scryptSync, timingSafeEqual, createHash } from 'node:crypto'

/** Пароли: scrypt с индивидуальной солью. Формат: scrypt$N$salt$hash */
export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(String(password), salt, 32).toString('hex')
  return `scrypt$${salt}$${hash}`
}

export function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false
  const [algo, salt, hash] = stored.split('$')
  if (algo !== 'scrypt' || !salt || !hash) return false
  const candidate = scryptSync(String(password), salt, 32)
  const expected = Buffer.from(hash, 'hex')
  return candidate.length === expected.length && timingSafeEqual(candidate, expected)
}

export const newToken = () => randomBytes(32).toString('hex')
export const newId = (prefix) => `${prefix}-${createHash('sha1').update(randomBytes(16)).digest('hex').slice(0, 8).toUpperCase()}`

/** Разбор cookie без зависимостей */
export function parseCookies(header = '') {
  const out = {}
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i < 0) continue
    const key = part.slice(0, i).trim()
    if (!key) continue
    out[key] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}

export function cookie(name, value, { maxAge = 7 * 24 * 3600, secure = false } = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAge}`]
  if (secure) parts.push('Secure')
  return parts.join('; ')
}

export const clearCookie = (name) => `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`

/** Простое ограничение частоты запросов: окно на ключ (IP + маршрут) */
export function createLimiter({ windowMs = 15 * 60 * 1000, max = 10 } = {}) {
  const hits = new Map()
  return function limit(key) {
    const now = Date.now()
    const entry = hits.get(key)
    if (!entry || entry.reset < now) {
      hits.set(key, { count: 1, reset: now + windowMs })
      return { ok: true, left: max - 1 }
    }
    entry.count += 1
    if (entry.count > max) return { ok: false, retryAfter: Math.ceil((entry.reset - now) / 1000) }
    return { ok: true, left: max - entry.count }
  }
}

export const isEmail = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(v))
export const isPhone = (v) => String(v).replace(/\D/g, '').length >= 9
export const isStrongPassword = (v) =>
  typeof v === 'string' && v.length >= 8 && /[A-Za-zА-Яа-я]/.test(v) && /\d/.test(v)
export const isLogin = (v) => isEmail(v) || /^@\w{3,}$/.test(String(v))
export const clean = (v, max = 200) => String(v ?? '').trim().slice(0, max)
