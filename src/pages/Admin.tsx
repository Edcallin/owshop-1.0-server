import { useEffect, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BarChart3,
  Check,
  CircleDollarSign,
  Eye,
  LayoutDashboard,
  LogOut,
  MessageCircle,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Settings2,
  ShoppingBag,
  Trash2,
  TrendingUp,
  Users,
  X,
} from 'lucide-react'
import type { Product, Stock } from '../data/products'
import { blankProduct, readCatalog, resetCatalog, saveCatalog, saveSettings, useCatalog, useSettings } from '../lib/catalog'
import { totals, useAnalytics } from '../lib/analytics'
import { useOrders, useRequests, setOrderStatus, markRequestProcessed } from '../lib/store'
import { useLang } from '../lib/lang'
import { STOCK_EN } from '../lib/admin-labels'
import { lastAuthor, markSeen, sendAdmin, useChat } from '../lib/chat'
import { useAutoClose } from '../lib/use-auto-close'
import { fileToImageData } from '../lib/image'
import { useUsers } from '../lib/auth'
import { api, ApiError, refresh, startPolling, stopPolling, useSnapshot } from '../lib/api'
import AdminUsers from './AdminUsers'

/** Вход в админку проверяет сервер: пароль хранится там, здесь только сессия. */
const ATTEMPTS_KEY = 'owtoys_admin_attempts'
const LOCK_MS = 60_000
const MAX_TRIES = 5

interface Attempts {
  count: number
  until: number
}

const readAttempts = (): Attempts => {
  try {
    const raw = JSON.parse(localStorage.getItem(ATTEMPTS_KEY) ?? '{}') as Partial<Attempts>
    return { count: Number(raw.count) || 0, until: Number(raw.until) || 0 }
  } catch {
    return { count: 0, until: 0 }
  }
}

async function login(password: string): Promise<{ ok: boolean; error?: string }> {
  const attempts = readAttempts()
  const now = Date.now()

  if (attempts.until > now) {
    const left = Math.ceil((attempts.until - now) / 1000)
    return { ok: false, error: `Слишком много попыток. Подождите ${left} с.` }
  }

  try {
    await api('/admin/login', 'POST', { password })
    localStorage.removeItem(ATTEMPTS_KEY)
    await refresh()
    return { ok: true }
  } catch (err) {
    if (err instanceof ApiError && err.status === 429) {
      localStorage.setItem(ATTEMPTS_KEY, JSON.stringify({ count: 0, until: now + LOCK_MS }))
      return { ok: false, error: 'Слишком много попыток. Вход заблокирован на минуту.' }
    }
    const count = attempts.count + 1
    if (count >= MAX_TRIES) {
      localStorage.setItem(ATTEMPTS_KEY, JSON.stringify({ count: 0, until: now + LOCK_MS }))
      return { ok: false, error: `Пароль неверный. Вход заблокирован на ${LOCK_MS / 1000} с.` }
    }
    localStorage.setItem(ATTEMPTS_KEY, JSON.stringify({ count, until: 0 }))
    return { ok: false, error: `Неверный пароль. Осталось попыток: ${MAX_TRIES - count}` }
  }
}

export default function Admin() {
  const { admin } = useSnapshot()

  useEffect(() => {
    startPolling(5000)
    return () => stopPolling()
  }, [])

  if (!admin) return <Login />

  return (
    <Shell
      onLogout={() => {
        void api('/admin/logout', 'POST').then(() => refresh())
      }}
    />
  )
}
type Tab = 'dash' | 'products' | 'users' | 'inbox' | 'chat' | 'settings'

const fmt = (n: number) => `$${n.toFixed(n % 1 === 0 ? 0 : 2)}`

function Login() {
  const [value, setValue] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    const res = await login(value)
    setBusy(false)
    if (!res.ok) setError(res.error ?? 'Неверный пароль')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink px-5">
      <form onSubmit={(e) => void submit(e)} className="w-full max-w-sm border border-white/10 bg-white p-7">
        <p className="font-display text-[20px] font-bold text-ink">
          OW<span className="text-lime">TOYS</span> · админка
        </p>
        <p className="mt-1.5 text-[12.5px] leading-relaxed text-steel">
          Доступ только по паролю. После пяти неверных попыток вход блокируется на минуту.
        </p>
        <label className="label mt-5" htmlFor="admin-pass">Пароль</label>
        <input
          id="admin-pass"
          type="password"
          className="field"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="••••••••"
          autoComplete="current-password"
          autoFocus
        />
        {error && <p className="mt-2 text-[12px] font-semibold text-rust">{error}</p>}
        <button type="submit" disabled={busy} className="btn-primary mt-5 w-full disabled:opacity-60">Войти</button>
        <a href="#/" className="mt-3 block text-center text-[12px] font-semibold text-steel hover:text-indigo">
          ← Вернуться на витрину
        </a>
      </form>
    </div>
  )
}

function Shell({ onLogout }: { onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>('dash')
  const { unread } = useChat('admin')

  const NAV: { id: Tab; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'dash', label: 'Аналитика', icon: LayoutDashboard },
    { id: 'products', label: 'Товары', icon: Package },
    { id: 'users', label: 'Пользователи', icon: Users },
    { id: 'inbox', label: 'Заказы и заявки', icon: ShoppingBag },
    { id: 'chat', label: 'Чат поддержки', icon: MessageCircle },
    { id: 'settings', label: 'Настройки сайта', icon: Settings2 },
  ]

  return (
    <div className="min-h-screen bg-mist font-body text-ink">
      <div className="flex min-h-screen flex-col lg:flex-row">
        <aside className="shrink-0 bg-ink px-4 py-5 text-white lg:w-60">
          <a href="#/" className="flex items-center gap-2 font-display text-[16px] font-bold">
            <span className="flex h-8 w-8 items-center justify-center rounded bg-lime text-[12px] text-deep">OW</span>
            TOYS <span className="text-[11px] font-semibold text-white/40">1.0</span>
          </a>
          <nav className="mt-6 flex gap-1 overflow-x-auto lg:flex-col" aria-label="Разделы админки">
            {NAV.map((n) => {
              const Icon = n.icon
              return (
                <button
                  key={n.id}
                  onClick={() => setTab(n.id)}
                  aria-current={tab === n.id}
                  className={`flex shrink-0 items-center gap-2 px-3 py-2.5 text-left text-[13px] font-semibold transition-colors ${
                    tab === n.id ? 'bg-white/10 text-lime' : 'text-white/60 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon size={16} aria-hidden="true" />
                  {n.id === 'chat' && unread > 0 && (
                    <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-rust px-1 text-[10px] font-bold text-white lg:ml-0">
                      {unread}
                    </span>
                  )}
                  {n.label}
                </button>
              )
            })}
          </nav>
          <button
            onClick={onLogout}
            className="mt-6 flex items-center gap-2 px-3 py-2 text-[12px] font-semibold text-white/40 hover:text-rust lg:mt-10"
          >
            <LogOut size={14} aria-hidden="true" />
            Выйти
          </button>

          <p className="mt-6 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-white/35">
            Данные и проверка доступа — на сервере. Резервная копия базы: /api/admin/export.
          </p>
        </aside>

        <main className="min-w-0 flex-1 p-5 md:p-8">
          {tab === 'dash' && <Dashboard onOpenChat={() => setTab('chat')} unread={unread} />}
          {tab === 'products' && <Products />}
          {tab === 'users' && <AdminUsers />}
          {tab === 'inbox' && <Inbox />}
          {tab === 'chat' && <AdminChat />}
          {tab === 'settings' && <Settings />}
        </main>
      </div>
    </div>
  )
}

function Dashboard({ onOpenChat, unread }: { onOpenChat: () => void; unread: number }) {
  const days = useAnalytics()
  const [period, setPeriod] = useState<7 | 14>(7)
  const catalog = useCatalog()
  const slice = days.slice(-period)
  const t = totals(slice)
  const maxView = Math.max(1, ...slice.map((d) => d.view))

  const top = (() => {
    const map = new Map<string, number>()
    slice.forEach((d) => Object.entries(d.products ?? {}).forEach(([id, n]) => map.set(id, (map.get(id) ?? 0) + n)))
    return [...map.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([id, n]) => ({ id, n, name: catalog.find((p) => p.id === id)?.name ?? id }))
  })()

  const KPIS = [
    { label: 'Просмотры', value: t.view, icon: Eye },
    { label: 'Карточки товаров', value: t.product, icon: BarChart3 },
    { label: 'Добавили в корзину', value: t.cart, icon: ShoppingBag },
    { label: 'Заказы', value: t.order, icon: Package },
    { label: 'Заявки на поиск', value: t.request, icon: Search },
    { label: 'Выручка', value: fmt(t.revenue), icon: CircleDollarSign },
  ]

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold">Аналитика витрины</h1>
          <p className="mt-1 text-[12.5px] text-steel">
            Данные с сервера: просмотры, корзины и заказы всех посетителей.
          </p>
        </div>
        <div className="flex gap-1">
          {[7, 14].map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p as 7 | 14)}
              aria-pressed={period === p}
              className={`border px-3 py-1.5 text-[12px] font-bold ${
                period === p ? 'border-indigo bg-indigo text-white' : 'border-[#C9CEDA] bg-white text-steel'
              }`}
            >
              {p} дней
            </button>
          ))}
        </div>
      </div>

      {unread > 0 && (
        <button
          onClick={onOpenChat}
          className="mt-5 flex w-full items-center justify-between gap-3 border border-rust/40 bg-rust/5 px-4 py-3 text-left transition-colors hover:bg-rust/10"
        >
          <span className="flex items-center gap-2 text-[13px] font-bold text-ink">
            <MessageCircle size={16} className="text-rust" aria-hidden="true" />
            Покупатель ждёт ответа в чате
          </span>
          <span className="flex items-center gap-2 text-[12px] font-bold text-rust">
            {unread} новых
            <ArrowRight size={14} aria-hidden="true" />
          </span>
        </button>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {KPIS.map((k) => {
          const Icon = k.icon
          return (
            <div key={k.label} className="border border-[#C9CEDA] bg-white p-4">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-wide text-steel">
                <Icon size={13} aria-hidden="true" />
                {k.label}
              </p>
              <p className="mt-1.5 font-display text-[24px] font-bold text-ink">{k.value}</p>
            </div>
          )
        })}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <section className="border border-[#C9CEDA] bg-white p-5">
          <p className="flex items-center gap-2 text-[13px] font-bold">
            <TrendingUp size={15} className="text-indigo" aria-hidden="true" />
            Просмотры по дням
          </p>
          <div className="mt-4 flex h-40 items-end gap-1.5">
            {slice.map((d) => (
              <div key={d.day} className="group flex flex-1 flex-col items-center justify-end gap-1">
                <span className="text-[9px] font-bold text-steel opacity-0 transition-opacity group-hover:opacity-100">
                  {d.view}
                </span>
                <div
                  className="w-full bg-indigo/80 transition-colors group-hover:bg-indigo"
                  style={{ height: `${Math.max(4, Math.round((d.view / maxView) * 130))}px` }}
                  title={`${d.day}: ${d.view}`}
                />
                <span className="text-[9px] text-steel">{d.day.slice(8)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="border border-[#C9CEDA] bg-white p-5">
          <p className="text-[13px] font-bold">Топ товаров по просмотрам</p>
          <ul className="mt-3 divide-y divide-[#C9CEDA]">
            {top.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 py-2">
                <span className="w-4 text-[11px] font-bold text-steel">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold">{p.name}</span>
                <span className="text-[12px] font-bold text-indigo">{p.n}</span>
              </li>
            ))}
            {top.length === 0 && <li className="py-3 text-[12px] text-steel">Пока нет данных</li>}
          </ul>
          <p className="mt-4 border-t border-[#C9CEDA] pt-3 text-[11.5px] text-steel">
            Конверсия в заказ: <strong className="text-ink">{t.conversion}%</strong>
          </p>
        </section>
      </div>
    </div>
  )
}

function Products() {
  const catalog = useCatalog()
  const [q, setQ] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)

  const list = catalog.filter((p) =>
    `${p.name} ${p.brand} ${p.category}`.toLowerCase().includes(q.trim().toLowerCase()),
  )

  const save = (p: Product) => {
    const exists = catalog.some((x) => x.id === p.id)
    const next = exists ? catalog.map((x) => (x.id === p.id ? p : x)) : [p, ...catalog]
    void saveCatalog(next)
    setEditing(null)
  }

  const remove = (id: string) => {
    if (!window.confirm('Удалить товар с витрины?')) return
    void saveCatalog(catalog.filter((p) => p.id !== id))
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold">Товары</h1>
          <p className="mt-1 text-[12.5px] text-steel">
            {catalog.length} позиций · правки сразу видны на витрине
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-steel/60" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Поиск по товарам"
              aria-label="Поиск по товарам"
              className="field !py-2 !pl-9 text-[12.5px]"
            />
          </div>
          <button onClick={() => setEditing(blankProduct())} className="btn-primary !py-2 !text-[12.5px]">
            <Plus size={15} />
            Добавить товар
          </button>
          <button
            onClick={() => {
              if (window.confirm('Вернуть заводской каталог? Ваши правки будут удалены.')) void resetCatalog()
            }}
            className="border border-[#C9CEDA] bg-white px-3 py-2 text-[12.5px] font-semibold text-steel hover:text-rust"
          >
            <RotateCcw size={14} className="mr-1 inline" />
            Сбросить
          </button>
        </div>
      </div>

      <div className="mt-5 overflow-x-auto border border-[#C9CEDA] bg-white">
        <table className="w-full min-w-[760px] text-left text-[12.5px]">
          <thead className="border-b border-[#C9CEDA] bg-mist text-[10.5px] uppercase tracking-wide text-steel">
            <tr>
              <th className="px-3 py-2.5 font-bold">Товар</th>
              <th className="px-3 py-2.5 font-bold">Категория</th>
              <th className="px-3 py-2.5 font-bold">Цена</th>
              <th className="px-3 py-2.5 font-bold">Наличие</th>
              <th className="px-3 py-2.5 font-bold">Метки</th>
              <th className="px-3 py-2.5 font-bold" />
            </tr>
          </thead>
          <tbody>
            {list.map((p) => (
              <tr key={p.id} className="border-b border-[#C9CEDA] last:border-b-0">
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-3">
                    <img src={p.image} alt="" className="h-10 w-10 shrink-0 object-cover" />
                    <div className="min-w-0">
                      <p className="truncate font-bold">{p.name || '— без названия —'}</p>
                      <p className="truncate text-[11px] text-steel">{p.brand} · {p.series}</p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-2.5 text-steel">{p.category}</td>
                <td className="px-3 py-2.5 font-bold">{fmt(p.price)}</td>
                <td className="px-3 py-2.5 text-steel">{STOCK_EN[p.stock]}</td>
                <td className="px-3 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {p.top && <span className="bg-gold px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-deep">ТОП</span>}
                    {p.limited && <span className="bg-lime px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-deep">Лимит</span>}
                    {p.isNew && <span className="bg-indigo/10 px-1.5 py-0.5 text-[9.5px] font-bold uppercase text-indigo">Новинка</span>}
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex justify-end gap-1">
                    <button
                      onClick={() => setEditing(p)}
                      aria-label={`Изменить ${p.name}`}
                      className="border border-[#C9CEDA] p-1.5 text-steel hover:border-indigo hover:text-indigo"
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      onClick={() => remove(p.id)}
                      aria-label={`Удалить ${p.name}`}
                      className="border border-[#C9CEDA] p-1.5 text-steel hover:border-rust hover:text-rust"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {list.length === 0 && <p className="px-3 py-6 text-center text-[12.5px] text-steel">Ничего не найдено</p>}
      </div>

      {editing && <ProductEditor product={editing} onCancel={() => setEditing(null)} onSave={save} />}
    </div>
  )
}

function ProductEditor({
  product,
  onSave,
  onCancel,
}: {
  product: Product
  onSave: (p: Product) => void
  onCancel: () => void
}) {
  const catalog = readCatalog()
  const [p, setP] = useState<Product>(product)
  const set = <K extends keyof Product>(key: K, value: Product[K]) => setP((prev) => ({ ...prev, [key]: value }))
  const setSource = (key: keyof Product['source'], value: string) =>
    setP((prev) => ({ ...prev, source: { ...prev.source, [key]: value } }))

  const images = [...new Set(catalog.map((x) => x.image))].slice(0, 60)

  const fileRef = useRef<HTMLInputElement>(null)
  const [drag, setDrag] = useState(false)
  const [imageError, setImageError] = useState('')

  const pickFile = async (file: File) => {
    setImageError('')
    try {
      const dataUrl = await fileToImageData(file)
      set('image', dataUrl)
    } catch (err) {
      const code = err instanceof Error ? err.message : ''
      setImageError(
        code === 'not-an-image'
          ? 'Это не изображение — нужен JPG, PNG или WebP'
          : code === 'too-large'
            ? 'Файл больше 12 МБ — выберите поменьше'
            : 'Не удалось прочитать файл',
      )
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/70 p-4 sm:items-center">
      <form
        onSubmit={(e) => {
          e.preventDefault()
          onSave(p)
        }}
        className="w-full max-w-2xl border border-[#C9CEDA] bg-white p-5 shadow-2xl"
      >
        <p className="font-display text-[18px] font-bold">
          {product.name ? 'Редактировать товар' : 'Новый товар'}
        </p>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <Field label="Название">
            <input className="field" value={p.name} onChange={(e) => set('name', e.target.value)} required />
          </Field>
          <Field label="Бренд">
            <input className="field" value={p.brand} onChange={(e) => set('brand', e.target.value)} />
          </Field>
          <Field label="Категория">
            <input className="field" value={p.category} onChange={(e) => set('category', e.target.value)} />
          </Field>
          <Field label="Серия">
            <input className="field" value={p.series} onChange={(e) => set('series', e.target.value)} />
          </Field>
          <Field label="Цена в источнике, $">
            <input
              className="field"
              type="number"
              min={0}
              step="0.5"
              value={p.price}
              onChange={(e) => set('price', Number(e.target.value))}
            />
          </Field>
          <Field label="Вес, кг">
            <input
              className="field"
              type="number"
              min={0}
              step="0.05"
              value={p.weightKg}
              onChange={(e) => set('weightKg', Number(e.target.value))}
            />
          </Field>
          <Field label="Наличие">
            <select className="field" value={p.stock} onChange={(e) => set('stock', e.target.value as Stock)}>
              <option value="in_stock">В наличии</option>
              <option value="limited">Осталось мало</option>
              <option value="preorder">Предзаказ</option>
            </select>
          </Field>
          <Field label="Размер">
            <input className="field" value={p.size} onChange={(e) => set('size', e.target.value)} />
          </Field>
          <Field label="Релиз">
            <input className="field" value={p.releaseAt} onChange={(e) => set('releaseAt', e.target.value)} />
          </Field>
          <Field label="Упаковка">
            <input className="field" value={p.packaging} onChange={(e) => set('packaging', e.target.value)} />
          </Field>
          <Field label="Магазин-источник">
            <input className="field" value={p.source.shop} onChange={(e) => setSource('shop', e.target.value)} />
          </Field>
          <Field label="Страна">
            <input className="field" value={p.source.country} onChange={(e) => setSource('country', e.target.value)} />
          </Field>
          <Field label="Фото товара">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault()
                  setDrag(true)
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault()
                  setDrag(false)
                  const file = e.dataTransfer.files?.[0]
                  if (file) void pickFile(file)
                }}
                aria-label="Добавить фото товара"
                className={`relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden border-2 border-dashed transition-colors ${
                  drag ? 'border-indigo bg-indigo/10' : 'border-[#C9CEDA] bg-mist hover:border-indigo'
                }`}
              >
                {p.image ? (
                  <img src={p.image} alt="" className="h-full w-full object-cover" />
                ) : (
                  <Plus size={26} className="text-steel" aria-hidden="true" />
                )}
              </button>
              <div className="min-w-0 flex-1">
                <p className="text-[11.5px] leading-relaxed text-steel">
                  Нажмите на «плюс» или перетащите файл сюда. Картинка уменьшится до 900 px и сохранится в браузере.
                </p>
                {p.image && (
                  <button
                    type="button"
                    onClick={() => set('image', '')}
                    className="mt-1.5 text-[11.5px] font-semibold text-steel hover:text-rust"
                  >
                    Убрать фото
                  </button>
                )}
                <input
                  value={p.image.startsWith('data:') ? '' : p.image}
                  onChange={(e) => set('image', e.target.value)}
                  list="admin-images"
                  placeholder="или путь к файлу: products/p1.jpg"
                  className="field mt-2 !py-1.5 text-[11.5px]"
                />
                <datalist id="admin-images">
                  {images.map((src) => (
                    <option key={src} value={src} />
                  ))}
                </datalist>
                {imageError && <p className="mt-1 text-[11px] font-semibold text-rust">{imageError}</p>}
              </div>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) void pickFile(file)
                  e.target.value = ''
                }}
              />
            </div>
          </Field>
          <Field label="Проверка данных">
            <select
              className="field"
              value={p.dataQuality}
              onChange={(e) => set('dataQuality', e.target.value as Product['dataQuality'])}
            >
              <option value="verified">Данные проверены</option>
              <option value="estimated">Оценка</option>
            </select>
          </Field>
        </div>

        <Field label="Описание" className="mt-3">
          <textarea className="field" rows={3} value={p.blurb} onChange={(e) => set('blurb', e.target.value)} />
        </Field>

        <div className="mt-4 flex flex-wrap gap-4 text-[12.5px] font-semibold">
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={Boolean(p.top)} onChange={(e) => set('top', e.target.checked)} />
            ТОП
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={p.limited} onChange={(e) => set('limited', e.target.checked)} />
            Лимит
          </label>
          <label className="inline-flex items-center gap-2">
            <input type="checkbox" checked={Boolean(p.isNew)} onChange={(e) => set('isNew', e.target.checked)} />
            Новинка
          </label>
        </div>

        <div className="mt-5 flex items-center gap-3">
          <button type="submit" className="btn-primary">
            <Check size={15} />
            Сохранить
          </button>
          <button type="button" onClick={onCancel} className="text-[12.5px] font-semibold text-steel hover:text-ink">
            Отмена
          </button>
          {p.image && <img src={p.image} alt="" className="ml-auto h-12 w-12 object-cover" />}
        </div>
      </form>
    </div>
  )
}

function Field({
  label,
  children,
  className = '',
}: {
  label: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      {children}
    </label>
  )
}

function Inbox() {
  const orders = useOrders()
  const requests = useRequests()
  const [tab, setTab] = useState<'orders' | 'requests'>('orders')

  return (
    <div>
      <h1 className="font-display text-[26px] font-bold">Заказы и заявки</h1>
      <p className="mt-1 text-[12.5px] text-steel">Всё, что пришло с витрины в этом браузере.</p>

      <div className="mt-4 flex gap-1">
        {(['orders', 'requests'] as const).map((k) => (
          <button
            key={k}
            onClick={() => setTab(k)}
            aria-pressed={tab === k}
            className={`border px-3.5 py-2 text-[12.5px] font-bold ${
              tab === k ? 'border-indigo bg-indigo text-white' : 'border-[#C9CEDA] bg-white text-steel'
            }`}
          >
            {k === 'orders' ? `Заказы (${orders.length})` : `Заявки (${requests.length})`}
          </button>
        ))}
      </div>

      {tab === 'orders' ? (
        <div className="mt-4 space-y-3">
          {orders.length === 0 && (
            <p className="border border-dashed border-[#C9CEDA] bg-white px-4 py-8 text-center text-[12.5px] text-steel">
              Заказов пока нет. Оформите заказ на витрине — он появится здесь.
            </p>
          )}
          {orders.map((o) => (
            <article key={o.id} className="border border-[#C9CEDA] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-display text-[14px] font-bold">{o.id}</p>
                  <p className="text-[11.5px] text-steel">{o.createdAt} · {o.customer.name} · {o.customer.contact}</p>
                </div>
                <p className="font-display text-[16px] font-bold text-indigo">{fmt(o.total)}</p>
              </div>
              <ul className="mt-3 space-y-1 border-t border-[#C9CEDA] pt-3 text-[12px] text-steel">
                {o.lines.map((l) => (
                  <li key={l.productId} className="flex justify-between gap-3">
                    <span className="truncate">{l.name} ×{l.qty}</span>
                    <span className="shrink-0 font-semibold text-ink">{fmt(l.total)}</span>
                  </li>
                ))}
              </ul>
              <label className="mt-3 flex items-center gap-2 text-[11.5px] font-semibold text-steel">
                Статус доставки
                <select
                  className="field !w-auto !py-1.5 text-[12px]"
                  value={o.statusStep}
                  onChange={(e) => setOrderStatus(o.id, Number(e.target.value))}
                >
                  {Array.from({ length: 8 }, (_, i) => (
                    <option key={i} value={i}>{i + 1}. {STAGE_RU[i]}</option>
                  ))}
                </select>
              </label>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-4 space-y-3">
          {requests.length === 0 && (
            <p className="border border-dashed border-[#C9CEDA] bg-white px-4 py-8 text-center text-[12.5px] text-steel">
              Заявок на поиск пока нет — их присылают через «Найдите мне товар».
            </p>
          )}
          {requests.map((r) => (
            <article key={r.id} className="border border-[#C9CEDA] bg-white p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-display text-[14px] font-bold">{r.title}</p>
                  <p className="text-[11.5px] text-steel">
                    {r.createdAt} · {r.contact} · {r.country}
                  </p>
                  {(r.brand || r.series) && (
                    <p className="mt-0.5 text-[11.5px] text-steel">{[r.brand, r.series].filter(Boolean).join(' · ')}</p>
                  )}
                </div>
                <button
                  onClick={() => markRequestProcessed(r.id, !r.processed)}
                  className={`border px-3 py-1.5 text-[11.5px] font-bold ${
                    r.processed ? 'border-indigo bg-indigo/10 text-indigo' : 'border-[#C9CEDA] text-steel'
                  }`}
                >
                  {r.processed ? 'Обработана' : 'В работе'}
                </button>
              </div>
              {r.comment && <p className="mt-2 text-[12px] text-steel">{r.comment}</p>}
            </article>
          ))}
        </div>
      )}
    </div>
  )
}

const STAGE_RU = [
  'Заявка получена',
  'Оффер подтверждён',
  'Оплата получена',
  'Выкуп агентом',
  'Склад: приём и инспекция',
  'Консолидация и экспорт',
  'Таможня и last-mile',
  'Выдан клиенту',
]

function AdminChat() {
  const { t } = useLang()
  const { messages: allMessages } = useChat('admin')
  // Показываем диалог последнего покупателя, а не все сразу
  const lastUserMessage = [...allMessages].reverse().find((m) => m.role === 'user')
  const threadIdForSend = lastUserMessage?.threadId ?? ''
  const messages = threadIdForSend ? allMessages.filter((m) => m.threadId === threadIdForSend) : allMessages
  const users = useUsers()
  const orders = useOrders()
  const requests = useRequests()
  const [text, setText] = useState('')
  const [open, setOpen] = useState(true)
  const listRef = useRef<HTMLDivElement>(null)
  // Если минуту никто не пишет — чат сворачивается сам
  const idleKey = messages.length * 1000 + text.length
  const secondsLeft = useAutoClose(open, 60, () => setOpen(false), idleKey)

  useEffect(() => {
    markSeen('admin')
  }, [messages.length])

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [messages.length])

  // Показываем диалог последнего покупателя, а не все сразу
  const author = lastAuthor(messages)
  const profile = author?.userId ? users.find((u) => u.id === author.userId) : undefined

  const keys = profile ? [profile.login.toLowerCase(), profile.phone.replace(/\D/g, '')].filter(Boolean) : []
  const matchContact = (contact: string) => {
    const c = contact.toLowerCase()
    const digits = contact.replace(/\D/g, '')
    return keys.some((k) => k && (c.includes(k) || (k.length >= 9 && digits.includes(k))))
  }
  const userOrders = profile ? orders.filter((o) => matchContact(o.customer.contact)) : []
  const userRequests = profile ? requests.filter((r) => matchContact(r.contact)) : []

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[26px] font-bold">{t('chat.adminTitle')}</h1>
          <p className="mt-1 text-[12.5px] text-steel">{t('chat.adminSub')}</p>
        </div>
        {open ? (
          <div className="flex items-center gap-3">
            <span className="text-[11px] text-steel">{t('chat.autoClose', { n: secondsLeft })}</span>
            <button
              onClick={() => setOpen(false)}
              className="inline-flex items-center gap-1.5 border border-[#C9CEDA] bg-white px-3 py-1.5 text-[12px] font-bold text-steel transition-colors hover:border-rust hover:text-rust"
            >
              <X size={14} />
              {t('chat.closeChat')}
            </button>
          </div>
        ) : (
          <button
            onClick={() => setOpen(true)}
            className="btn-primary !py-1.5 !text-[12px]"
          >
            <MessageCircle size={14} />
            {t('chat.reopen')}
          </button>
        )}
      </div>

      {!open && (
        <div className="mt-4 border border-dashed border-[#C9CEDA] bg-white px-5 py-10 text-center">
          <p className="font-display text-[16px] font-bold text-ink">{t('chat.closed')}</p>
          <p className="mx-auto mt-1.5 max-w-sm text-[12px] leading-relaxed text-steel">{t('chat.closedHint')}</p>
        </div>
      )}

      {open && (
      <div className="mt-4 grid gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="border border-[#C9CEDA] bg-white">
          <div ref={listRef} className="h-[420px] space-y-2 overflow-y-auto bg-mist p-4">
            {messages.length === 0 && (
              <p className="py-10 text-center text-[12.5px] text-steel">{t('chat.adminEmpty')}</p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'admin' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[80%] px-3 py-2 text-[12.5px] leading-relaxed ${
                    m.role === 'admin'
                      ? 'bg-indigo text-white'
                      : m.role === 'bot'
                        ? 'bg-white text-steel'
                        : 'border border-lime/50 bg-white text-ink'
                  }`}
                >
                  <span className="mb-0.5 block text-[9.5px] font-bold uppercase tracking-wide opacity-70">
                    {m.role === 'admin'
                      ? t('chat.admin')
                      : m.role === 'bot'
                        ? t('chat.bot')
                        : m.author || 'Покупатель'}
                  </span>
                  {m.text}
                </div>
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              const clean = text.trim()
              if (!clean) return
              void sendAdmin(clean, threadIdForSend)
              setText('')
            }}
            className="flex items-center gap-2 border-t border-[#C9CEDA] p-3"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('chat.adminPlaceholder')}
              aria-label={t('chat.adminPlaceholder')}
              className="field !py-2 text-[12.5px]"
            />
            <button type="submit" className="btn-primary !py-2 !text-[12.5px]">{t('chat.adminSend')}</button>
          </form>
        </div>

        <aside className="border border-[#C9CEDA] bg-white p-4">
          <p className="flex items-center gap-2 text-[13px] font-bold">
            <Users size={15} className="text-indigo" aria-hidden="true" />
            {profile ? 'Данные покупателя' : 'Обращение гостя'}
          </p>

          {!profile && (
            <>
              <p className="mt-2 text-[12px] leading-relaxed text-steel">
                {author?.author
                  ? `Пишет ${author.author}, но аккаунта в базе нет — гость без регистрации.`
                  : 'Покупатель ещё не писал в чат.'}
              </p>
              <p className="mt-3 border border-[#C9CEDA] bg-mist px-3 py-2 text-[11.5px] text-steel">
                После входа в аккаунт здесь появятся имя, телефон, логин, пароль, карта и статистика.
              </p>
            </>
          )}

          {profile && (
            <>
              <div className="mt-3 flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-indigo/10 font-display text-[16px] font-bold text-indigo">
                  {profile.name.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-bold text-ink">{profile.name}</p>
                  <p className="text-[11px] text-steel">в базе с {profile.since || '—'} · {profile.id}</p>
                </div>
              </div>

                <dl className="mt-4 space-y-2.5 text-[12px]">
                <Row label="Телефон" value={profile.phone || '—'} />
                <Row label="Логин" value={profile.login || '—'} />
                <Row label="Пароль" value="••••••" mono />
                <Row
                  label="Карта"
                  value={profile.card ? `•••• •••• •••• ${profile.card.last4} · ${profile.card.expiry} · ${profile.card.bank}` : '—'}
                  mono
                />
                <Row label="Держатель" value={profile.card?.holder || '—'} />
                <Row label="Заказы" value={userOrders.length ? `${userOrders.length} · ${fmt(userOrders.reduce((a, o) => a + o.total, 0))}` : '—'} />
                <Row label="Заявки" value={userRequests.length ? String(userRequests.length) : '—'} />
              </dl>

              <p className="mt-4 border-t border-[#C9CEDA] pt-3 text-[10.5px] leading-relaxed text-steel">
                Демо-база: пароль и карта видны только для теста. В продакшене эти поля закрыты, CVV не хранится.
              </p>
            </>
          )}
        </aside>
      </div>
      )}
    </div>
  )
}

function Row({
  label,
  value,
  mono,
  onToggle,
}: {
  label: string
  value: string
  mono?: boolean
  onToggle?: () => void
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-[#C9CEDA] pb-2 last:border-b-0">
      <dt className="shrink-0 text-[10.5px] font-bold uppercase tracking-wide text-steel">{label}</dt>
      <dd className={`flex min-w-0 items-center gap-1.5 text-right font-semibold text-ink ${mono ? 'font-mono text-[11.5px]' : ''}`}>
        <span className="truncate">{value}</span>
        {onToggle && (
          <button onClick={onToggle} aria-label="Показать или скрыть" className="shrink-0 text-steel hover:text-indigo">
            <Eye size={12} />
          </button>
        )}
      </dd>
    </div>
  )
}

function Settings() {
  const catalog = useCatalog()
  const current = useSettings()
  const [heroId, setHeroId] = useState(current.heroProductId)
  const [announcement, setAnnouncement] = useState(current.announcement)
  const [saved, setSaved] = useState(false)

  const save = (e: FormEvent) => {
    e.preventDefault()
    void saveSettings({ heroProductId: heroId, announcement })
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div>
      <h1 className="font-display text-[26px] font-bold">Настройки сайта</h1>
      <p className="mt-1 text-[12.5px] text-steel">Что показывать на первом экране витрины.</p>

      <form onSubmit={save} className="mt-5 max-w-xl border border-[#C9CEDA] bg-white p-5">
        <Field label="Товар на первом экране">
          <select className="field" value={heroId} onChange={(e) => setHeroId(e.target.value)}>
            <option value="">По умолчанию (первый в каталоге)</option>
            {catalog.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </Field>
        <Field label="Строка-объявление в шапке" className="mt-4">
          <input
            className="field"
            value={announcement}
            onChange={(e) => setAnnouncement(e.target.value)}
            placeholder="Например: бесплатная доставка от $150"
            maxLength={90}
          />
        </Field>
        <div className="mt-5 flex items-center gap-3">
          <button type="submit" className="btn-primary">
            <Check size={15} />
            Сохранить
          </button>
          {saved && <span className="text-[12px] font-semibold text-[#1E6B45]">Сохранено</span>}
        </div>
      </form>
    </div>
  )
}
