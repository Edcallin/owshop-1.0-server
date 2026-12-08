import { useSyncExternalStore } from 'react'
import type { Product, UrgencyId as OrderUrgency } from '../data/products'

/**
 * Клиент API и общий снимок данных с сервера.
 *
 * Схема: при старте приложение загружает один снимок (`/api/bootstrap`) и
 * раздаёт его компонентам синхронно — интерфейс остаётся простым, без
 * «загрузка…» в каждом хуке. Любая запись идёт через API и обновляет снимок.
 */
export interface ApiUser {
  id: string
  name: string
  phone: string
  login: string
  since: string
  card?: { last4: string; holder: string; expiry: string; bank: string }
}

export interface ApiOrderLine {
  productId: string
  name: string
  qty: number
  price: number
  total: number
}

export interface ApiOrder {
  id: string
  userId: string | null
  createdAt: number
  date: string
  items: ApiOrderLine[]
  total: number
  buyer: { name: string; contact: string }
  comment: string
  urgency: string
  step: number
}

export interface ApiRequest {
  id: string
  userId: string | null
  createdAt: number
  date: string
  title: string
  contact: string
  budget: string
  note: string
  processed: boolean
}

export interface ChatMessage {
  id: string
  threadId?: string
  role: 'user' | 'bot' | 'admin'
  text: string
  at: number
  userId?: string | null
  author?: string
}

export interface ChatThread {
  threadId: string
  messages: ChatMessage[]
  lastAt: number
  author: string
  userId: string
}

export interface DayStat {
  day: string
  view: number
  product: number
  cart: number
  order: number
  request: number
  revenue: number
  products: Record<string, number>
}

export interface Snapshot {
  user: ApiUser | null
  admin: boolean
  catalog: Product[]
  settings: { heroProductId: string; announcement: string }
  orders: ApiOrder[]
  requests: ApiRequest[]
  chat: ChatMessage[]
  threadId: string
  analytics: DayStat[]
  users?: ApiUser[]
  threads?: ChatThread[]
}

const EMPTY: Snapshot = {
  user: null,
  admin: false,
  catalog: [],
  settings: { heroProductId: '', announcement: '' },
  orders: [],
  requests: [],
  chat: [],
  threadId: '',
  analytics: [],
}

let snapshot: Snapshot = EMPTY
let loaded = false
const listeners = new Set<() => void>()

export const getSnapshot = () => snapshot
export const isLoaded = () => loaded

function emit() {
  listeners.forEach((fn) => fn())
}

function subscribe(fn: () => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

export function useSnapshot(): Snapshot {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot)
}

// ── Идентификатор гостевого диалога ──────────────────────────────────────────

const THREAD_KEY = 'owtoys_thread'

export function threadId(): string {
  let id = localStorage.getItem(THREAD_KEY)
  if (!id) {
    const bytes = new Uint8Array(8)
    crypto.getRandomValues(bytes)
    id = `guest-${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`
    localStorage.setItem(THREAD_KEY, id)
  }
  return id
}

// ── HTTP ────────────────────────────────────────────────────────────────────

export class ApiError extends Error {
  status: number
  field?: string

  constructor(status: number, message: string, field?: string) {
    super(message)
    this.status = status
    this.field = field
  }
}

export async function api<T>(path: string, method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET', body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    headers: {
      'content-type': 'application/json',
      'x-thread-id': threadId(),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

  const text = await res.text()
  const data = text ? (JSON.parse(text) as unknown) : null

  if (!res.ok) {
    const payload = (data ?? {}) as { error?: string; field?: string }
    throw new ApiError(res.status, payload.error ?? `Ошибка ${res.status}`, payload.field)
  }
  return data as T
}

// ── Снимок ─────────────────────────────────────────────────────────────────

export async function boot(): Promise<Snapshot> {
  const data = await api<Snapshot>('/bootstrap')
  snapshot = { ...EMPTY, ...data, threadId: data.threadId || threadId() }
  loaded = true
  emit()
  return snapshot
}

export async function refresh(): Promise<Snapshot> {
  return boot()
}

/** Мягкое обновление: ошибки не ломают интерфейс (например, сервер недоступен). */
export function refreshQuietly() {
  void refresh().catch(() => undefined)
}

let poller: number | null = null
let pollers = 0

/**
 * Опрос сервера, пока открыта админка или чат: без WebSocket, но живо.
 * Счётчик подписчиков, чтобы два компонента не гасили таймер друг друга.
 */
export function startPolling(ms = 5000) {
  pollers += 1
  if (poller !== null) return
  poller = window.setInterval(refreshQuietly, ms)
}

export function stopPolling() {
  pollers = Math.max(0, pollers - 1)
  if (pollers > 0 || poller === null) return
  window.clearInterval(poller)
  poller = null
}

/** Преобразования между серверной и клиентской формой заказа/заявки. */
export const toClientOrder = (o: ApiOrder) => ({
  id: o.id,
  createdAt: o.date,
  customer: { name: o.buyer.name, contact: o.buyer.contact },
  lines: o.items.map((i) => ({ productId: i.productId, qty: i.qty, urgency: o.urgency as OrderUrgency, name: i.name, total: i.total })),
  total: o.total,
  statusStep: o.step,
})

export const toClientRequest = (r: ApiRequest) => ({
  id: r.id,
  createdAt: r.date,
  title: r.title,
  brand: '',
  series: '',
  variant: '',
  link: '',
  imageName: '',
  comment: r.note,
  country: '',
  contact: r.contact,
  processed: r.processed,
})
