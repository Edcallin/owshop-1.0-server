import { useSnapshot, getSnapshot, api, refresh, ApiError, type ApiUser } from './api'

/**
 * Аккаунты покупателей на сервере. Пароль проверяется на бэкенде (scrypt),
 * в браузер приходят только данные профиля.
 */
export interface CardData {
  last4: string
  holder: string
  expiry: string
  bank: string
}

export type User = ApiUser

export type AuthError = 'errName' | 'errPhone' | 'errLogin' | 'errPass' | 'errExists' | 'errWrong'

export interface AuthResult {
  ok: boolean
  error?: AuthError
}

export const isValidLogin = (login: string) => {
  const v = login.trim()
  return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || /^@\w{3,}$/.test(v)
}

export const isValidPhone = (phone: string) => phone.replace(/\D/g, '').length >= 9

export const isStrongPassword = (password: string) =>
  password.length >= 8 && /[A-Za-zА-Яа-я]/.test(password) && /\d/.test(password)

const mapError = (err: unknown): AuthError => {
  if (!(err instanceof ApiError)) return 'errWrong'
  if (err.status === 409) return 'errExists'
  if (err.status === 401) return 'errWrong'
  switch (err.field) {
    case 'name':
      return 'errName'
    case 'phone':
      return 'errPhone'
    case 'login':
      return 'errLogin'
    case 'password':
      return 'errPass'
    default:
      return 'errWrong'
  }
}

export async function register(name: string, phone: string, login: string, password: string): Promise<AuthResult> {
  if (name.trim().length < 2) return { ok: false, error: 'errName' }
  if (!isValidPhone(phone)) return { ok: false, error: 'errPhone' }
  if (!isValidLogin(login)) return { ok: false, error: 'errLogin' }
  if (!isStrongPassword(password)) return { ok: false, error: 'errPass' }
  try {
    await api('/auth/register', 'POST', { name, phone, login, password })
    await refresh()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: mapError(err) }
  }
}

export async function login(identifier: string, password: string): Promise<AuthResult> {
  try {
    await api('/auth/login', 'POST', { login: identifier, password })
    await refresh()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: mapError(err) }
  }
}

export async function logout() {
  try {
    await api('/auth/logout', 'POST')
  } finally {
    await refresh()
  }
}

export function useSession(): User | null {
  return useSnapshot().user
}

export function readSession(): User | null {
  return getSnapshot().user
}

export function useUsers(): User[] {
  return useSnapshot().users ?? []
}

export async function adminCreateUser(name: string, phone: string, login: string, password: string): Promise<AuthResult> {
  if (name.trim().length < 2) return { ok: false, error: 'errName' }
  if (!isValidPhone(phone)) return { ok: false, error: 'errPhone' }
  if (!isValidLogin(login)) return { ok: false, error: 'errLogin' }
  if (!isStrongPassword(password)) return { ok: false, error: 'errPass' }
  try {
    await api('/admin/users', 'POST', { name, phone, login, password })
    await refresh()
    return { ok: true }
  } catch (err) {
    return { ok: false, error: mapError(err) }
  }
}

export async function adminDeleteUser(id: string) {
  await api(`/admin/users/${encodeURIComponent(id)}`, 'DELETE')
  await refresh()
}

export async function adminSetPassword(id: string, password: string) {
  await api(`/admin/users/${encodeURIComponent(id)}`, 'PATCH', { password })
  await refresh()
}

export async function adminSetCard(id: string, card: CardData | null) {
  await api(`/admin/users/${encodeURIComponent(id)}`, 'PATCH', {
    card: card ? { last4: card.last4, holder: card.holder, expiry: card.expiry, bank: card.bank } : null,
  })
  await refresh()
}
