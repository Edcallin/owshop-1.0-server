import { useEffect, useState } from 'react'
import type { UrgencyId } from '../data/products'
import { readJsonArray, readRaw, removeRaw, writeRaw } from './storage'
import { api, refresh, useSnapshot, toClientOrder, toClientRequest } from './api'

// Корзина, избранное и язык остаются в браузере — это личные настройки.
// Заказы, заявки и профиль живут на сервере и общие для всех посетителей.

export interface CartItem {
  productId: string
  qty: number
  urgency: UrgencyId
  /** Выбранное предложение агента (см. data/offers.ts). Без него — источник товара. */
  offerId?: string
}

export interface OrderLine extends CartItem {
  name: string
  total: number
}

export interface Order {
  id: string
  createdAt: string
  customer: { name: string; contact: string }
  lines: OrderLine[]
  total: number
  statusStep: number // 0..7 — индекс статуса из словаря track.steps
}

export interface ProductRequest {
  id: string
  createdAt: string
  title: string
  brand: string
  series: string
  variant: string
  link: string
  imageName: string
  comment: string
  country: string
  contact: string
  /** Отметка администратора: заявка обработана. */
  processed?: boolean
}

/** Анкета демо-пользователя: регистрация хранится только в браузере. */
export interface Profile {
  name: string
  contact: string
  since: string
}

/** Проданная вещь: цена и этап доставки/выплаты. */
export interface Sale {
  id: string
  title: string
  price: number
  stage: number
  createdAt: string
}

/** Вывод заработанных денег (демо-операция). */
export interface Payout {
  id: string
  amount: number
  createdAt: string
}

const CART_KEY = 'owtoys_cart'
const WISHLIST_KEY = 'owtoys_wishlist'
const LANG_KEY = 'owtoys_lang'
const PROFILE_KEY = 'owtoys_profile'
const SALES_KEY = 'owtoys_sales'
const PAYOUTS_KEY = 'owtoys_payouts'

export const STORAGE_KEYS = [CART_KEY, WISHLIST_KEY, LANG_KEY, PROFILE_KEY, SALES_KEY, PAYOUTS_KEY]

const MAX_QTY = 9

const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v)

const isString = (v: unknown): v is string => typeof v === 'string'
const isNumber = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v)

const isCartItem = (v: unknown): v is CartItem =>
  isRecord(v) &&
  isString(v.productId) &&
  isNumber(v.qty) &&
  isString(v.urgency) &&
  (v.offerId === undefined || isString(v.offerId))

const isId = (v: unknown): v is string => isString(v)

function notify() {
  window.dispatchEvent(new Event('owtoys-store'))
}

function write(key: string, value: unknown) {
  const ok = writeRaw(key, JSON.stringify(value))
  notify()
  return ok
}

function useStored<T>(key: string, read: () => T): T {
  const [value, setValue] = useState<T>(read)
  useEffect(() => {
    const sync = () => setValue(read())
    window.addEventListener('owtoys-store', sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener('owtoys-store', sync)
      window.removeEventListener('storage', sync)
    }
  }, [key, read])
  return value
}

const readCart = () =>
  readJsonArray<CartItem>(CART_KEY, isCartItem).map((c) => ({
    ...c,
    qty: Math.min(MAX_QTY, Math.max(1, Math.round(c.qty))),
  }))

const readWishlist = () => readJsonArray<string>(WISHLIST_KEY, isId)

export function useCart(): [CartItem[], (items: CartItem[]) => void] {
  const items = useStored<CartItem[]>(CART_KEY, readCart)
  return [items, (v) => write(CART_KEY, v)]
}

// ── Заказы (сервер) ─────────────────────────────────────────────────────────

export function useOrders(): Order[] {
  const { orders } = useSnapshot()
  return orders.map(toClientOrder)
}

/** Новый заказ: уходит на сервер, затем снимок обновляется. */
export async function addOrder(o: Order): Promise<{ ok: boolean; id?: string }> {
  try {
    const res = await api<{ order: { id: string } }>('/orders', 'POST', {
      items: o.lines.map((l) => ({
        productId: l.productId,
        name: l.name,
        qty: l.qty,
        price: l.total / Math.max(1, l.qty),
        total: l.total,
      })),
      total: o.total,
      buyer: { name: o.customer.name, contact: o.customer.contact },
      urgency: o.lines[0]?.urgency ?? 'standard',
      comment: '',
    })
    await refresh()
    return { ok: true, id: res.order?.id }
  } catch {
    return { ok: false }
  }
}
/** Админка: перевести заказ на другой этап доставки. */
export async function setOrderStatus(id: string, step: number) {
  const safe = Math.max(0, Math.min(7, Math.round(step)))
  await api(`/admin/orders/${encodeURIComponent(id)}`, 'PATCH', { step: safe })
  await refresh()
}

// ── Заявки «найдите мне товар» (сервер) ─────────────────────────────────────

export function useRequests(): ProductRequest[] {
  const { requests } = useSnapshot()
  return requests.map(toClientRequest)
}

export async function addRequest(r: ProductRequest): Promise<boolean> {
  const title = [r.title, r.brand, r.series, r.variant].filter(Boolean).join(' · ').slice(0, 160)
  try {
    await api('/requests', 'POST', {
      title: title || r.title,
      contact: r.contact,
      note: [r.comment, r.link, r.country].filter(Boolean).join(' · ').slice(0, 400),
    })
    await refresh()
    return true
  } catch {
    return false
  }
}

/** Админка: отметить заявку обработанной. */
export async function markRequestProcessed(id: string, processed: boolean) {
  await api(`/admin/requests/${encodeURIComponent(id)}`, 'PATCH', { processed })
  await refresh()
}

// ── Избранное ───────────────────────────────────────────────────────────────

export function useWishlist(): [string[], (ids: string[]) => void] {
  const ids = useStored<string[]>(WISHLIST_KEY, readWishlist)
  return [ids, (v) => write(WISHLIST_KEY, v)]
}

export function useToggleWishlist(): [string[], (id: string) => void] {
  const ids = useStored<string[]>(WISHLIST_KEY, readWishlist)
  return [
    ids,
    (id: string) => {
      const current = readWishlist()
      write(WISHLIST_KEY, current.includes(id) ? current.filter((x) => x !== id) : [...current, id])
    },
  ]
}

// ── Личный кабинет: анкета, продажи, выплаты (локально) ─────────────────────

const isProfile = (v: unknown): v is Profile =>
  isRecord(v) && isString(v.name) && isString(v.contact) && isString(v.since)

const isSale = (v: unknown): v is Sale =>
  isRecord(v) && isString(v.id) && isString(v.title) && isNumber(v.price) && isNumber(v.stage) && isString(v.createdAt)

const isPayout = (v: unknown): v is Payout => isRecord(v) && isString(v.id) && isNumber(v.amount) && isString(v.createdAt)

const DEMO_SALES: Sale[] = [
  { id: 'S-1021', title: 'Labubu «Have a Seat»', price: 62, stage: 6, createdAt: '28.11.2026' },
  { id: 'S-1018', title: 'Skullpanda «Warmth» — 3 pcs', price: 84, stage: 3, createdAt: '24.11.2026' },
  { id: 'S-1012', title: 'Dimoo World', price: 39, stage: 7, createdAt: '15.11.2026' },
]

const readProfile = (): Profile | null => {
  const raw = readRaw(PROFILE_KEY)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    return isProfile(parsed) ? parsed : null
  } catch {
    return null
  }
}

const readSales = (): Sale[] => {
  const list = readJsonArray<Sale>(SALES_KEY, isSale)
  return list.length ? list : DEMO_SALES
}

const readPayouts = (): Payout[] => readJsonArray<Payout>(PAYOUTS_KEY, isPayout)

const clip = (value: string, max: number) => value.trim().slice(0, max)

export function useProfile(): Profile | null {
  return useStored<Profile | null>(PROFILE_KEY, readProfile)
}

export function saveProfile(name: string, contact: string) {
  const safe: Profile = {
    name: clip(name, 60),
    contact: clip(contact, 120),
    since: new Date().toLocaleDateString(),
  }
  write(PROFILE_KEY, safe)
}

export function useSales(): Sale[] {
  return useStored<Sale[]>(SALES_KEY, readSales)
}

export function usePayouts(): Payout[] {
  return useStored<Payout[]>(PAYOUTS_KEY, readPayouts)
}

export function addPayout(amount: number) {
  const safe = Math.max(0, Math.round(amount * 100) / 100)
  write(
    PAYOUTS_KEY,
    [{ id: nextId('PO'), amount: safe, createdAt: new Date().toLocaleDateString() }, ...readPayouts()].slice(0, 50),
  )
}

const LANGS_WITH_UI = ['ru', 'zh', 'en', 'uz'] as const

export function readLanguage(): 'ru' | 'zh' | 'en' | 'uz' {
  const saved = readRaw(LANG_KEY)
  const found = LANGS_WITH_UI.find((l) => l === saved)
  return found ?? 'ru'
}

export function writeLanguage(lang: 'ru' | 'zh' | 'en' | 'uz') {
  writeRaw(LANG_KEY, lang)
}

/** Удаляет личные локальные данные: корзину, избранное, язык, анкету. */
export function clearPersonalData() {
  for (const key of STORAGE_KEYS) removeRaw(key)
  notify()
}

const ID_ALPHABET = '0123456789ABCDEFGHJKLMNPQRSTUVWXYZ'

export function nextId(prefix: string): string {
  let id = ''
  try {
    const bytes = new Uint8Array(5)
    crypto.getRandomValues(bytes)
    id = Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join('')
  } catch {
    id = Math.floor(100000 + Math.random() * 900000).toString(36).toUpperCase()
  }
  return `${prefix}-${id}`
}
