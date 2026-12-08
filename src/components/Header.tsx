import { ShoppingBag, Menu, X, ChevronLeft, ChevronDown, Search, User, Globe } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { priceFor, fmt, type Product, type Stock } from '../data/products'
import { clearPersonalData, useCart, useOrders, useRequests } from '../lib/store'
import { useLang, LANGS } from '../lib/lang'
import { logout, useSession } from '../lib/auth'
import { localizeProduct, categoryLabel } from '../lib/l10n'

export interface CatalogPreset {
  stock?: Stock | 'all'
  newOnly?: boolean
}

function SearchBar({ products, onOpenProduct }: { products: Product[]; onOpenProduct: (p: Product) => void }) {
  const { t, lang } = useLang()
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setFocus(false)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const query = q.trim().toLowerCase()
  // Ищем и по русским, и по локализованным названиям — на английской версии
  // посетитель набирает «labubu», а не «Лабубу».
  const results = query
    ? products.filter((raw) => {
        const p = localizeProduct(raw, lang)
        const haystack = `${p.name} ${raw.name} ${p.brand} ${p.series} ${categoryLabel(raw.category, lang)} ${raw.category}`
        return haystack.toLowerCase().includes(query)
      }).slice(0, 5)
    : []

  return (
    <div ref={ref} className="relative w-full">
      <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-white/40" aria-hidden="true" />
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onFocus={() => setFocus(true)}
        placeholder={t('search.ph')}
        aria-label={t('search.ph')}
        className="h-10 w-full border border-white/15 bg-white/5 pl-10 pr-4 text-[13.5px] text-white placeholder:text-white/35 focus:border-lime/60 focus:outline-none"
      />
      {focus && query && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 border border-white/15 bg-deep shadow-2xl">
          {results.length > 0 ? (
            results.map((raw) => {
              const p = localizeProduct(raw, lang)
              return (
              <button
                key={p.id}
                onClick={() => {
                  onOpenProduct(raw)
                  setFocus(false)
                  setQ('')
                }}
                className="flex w-full items-center gap-3 px-3 py-2.5 text-left transition-colors hover:bg-white/5"
              >
                <img src={p.image} alt="" className="h-10 w-10 shrink-0 object-cover" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-bold text-white">{p.name}</span>
                  <span className="block text-[11px] text-white/50">{p.brand} · {p.series}</span>
                </span>
                <span className="text-[13px] font-bold text-lime">{fmt(priceFor(p).total)}</span>
              </button>
              )
            })
          ) : (
            <div className="px-4 py-4 text-center">
              <p className="text-[13px] text-white/70">{t('search.empty', { q: q.trim() })}</p>
              <a
                href="#request"
                onClick={() => setFocus(false)}
                className="mt-1.5 inline-block text-[13px] font-bold text-lime hover:underline"
              >
                {t('search.cta')}
              </a>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default function Header({
  products,
  announcement,
  onOpenAuth,
  onOpenCart,
  onOpenProduct,
  onGoCatalog,
}: {
  products: Product[]
  announcement?: string
  onOpenAuth: (mode: 'login' | 'register') => void
  onOpenCart: () => void
  onOpenProduct: (p: Product) => void
  onGoCatalog: (preset: CatalogPreset) => void
}) {
  const [cart] = useCart()
  const orders = useOrders()
  const requests = useRequests()
  const { lang, setLang, t } = useLang()
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState<'account' | 'lang' | null>(null)
  const user = useSession()
  const count = cart.reduce((a, b) => a + b.qty, 0)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenu(null)
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [])

  const NAV: { label: string; action: () => void }[] = [
    { label: t('nav.catalog'), action: () => onGoCatalog({ stock: 'all' }) },
    { label: t('nav.fresh'), action: () => onGoCatalog({ stock: 'all', newOnly: true }) },
    { label: t('nav.preorder'), action: () => onGoCatalog({ stock: 'preorder' }) },
    { label: t('nav.find'), action: () => document.querySelector('#request')?.scrollIntoView({ behavior: 'smooth' }) },
  ]

  return (
    <header className="sticky top-0 z-40 bg-deep/95 shadow-lg shadow-black/40 backdrop-blur">
      <div className="border-b border-white/10 bg-black/60">
        <div className="container-x flex h-8 items-center justify-between text-[11px] font-semibold">
          <span className="inline-flex items-center gap-1 text-white/60">
            <ChevronLeft size={13} aria-hidden="true" />
            {t('strip.back')}
          </span>
          <span className="hidden text-white/40 sm:inline">{announcement || t('strip.tag')}</span>
        </div>
      </div>

      <div className="container-x flex h-16 items-center gap-4">
        <a href="#top" className="flex shrink-0 items-center font-display text-lg font-bold text-white">
          OW<span className="text-lime">TOYS</span>
        </a>

        <div className="hidden max-w-md flex-1 md:block">
          <SearchBar products={products} onOpenProduct={onOpenProduct} />
        </div>

        <nav className="ml-auto hidden items-center gap-5 xl:flex" aria-label="Shop">
          {NAV.map((n) => (
            <button
              key={n.label}
              onClick={n.action}
              className="text-[13px] font-semibold text-white/75 transition-colors hover:text-lime"
            >
              {n.label}
            </button>
          ))}
        </nav>

        <div ref={menuRef} className="ml-auto flex items-center gap-1 xl:ml-0">
          {!user ? (
            <button
              onClick={() => onOpenAuth('login')}
              className="inline-flex h-11 items-center gap-2 border border-white/20 px-2.5 text-[12.5px] font-bold text-white transition-colors hover:border-lime hover:text-lime sm:px-3"
            >
              <User size={17} />
              <span className="hidden sm:inline">{t('auth.signIn')}</span>
            </button>
          ) : (
          <div className="relative">
            <button
              onClick={() => setMenu(menu === 'account' ? null : 'account')}
              className="inline-flex h-11 items-center gap-2 px-2 text-white transition-colors hover:text-lime"
              aria-label={t('account.title')}
              aria-expanded={menu === 'account'}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lime text-[12px] font-bold text-deep">
                {user.name.slice(0, 1).toUpperCase()}
              </span>
              <span className="hidden max-w-[9rem] truncate text-[12.5px] font-bold sm:inline">{user.name}</span>
            </button>
            {menu === 'account' && (
              <div className="absolute right-0 top-full z-50 mt-1 w-64 border border-white/15 bg-deep p-4 shadow-2xl">
                <p className="text-[13px] font-bold text-white">{user.name}</p>
                <p className="mt-0.5 text-[11.5px] text-white/50">{user.phone || user.login}</p>
                <div className="mt-3 space-y-1.5 text-[12.5px] text-white/75">
                  <p>{t('account.orders')} <strong className="text-lime">{orders.length}</strong></p>
                  <p>{t('account.requests')} <strong className="text-lime">{requests.length}</strong></p>
                </div>
                <a
                  href="#track"
                  onClick={() => setMenu(null)}
                  className="mt-3 block border border-lime/50 px-3 py-2 text-center text-[12.5px] font-bold text-lime transition-colors hover:bg-lime hover:text-deep"
                >
                  {t('account.track')}
                </a>
                <button
                  onClick={() => {
                    logout()
                    setMenu(null)
                  }}
                  className="mt-2 block w-full px-3 py-1.5 text-center text-[11.5px] font-semibold text-white/60 transition-colors hover:text-white"
                >
                  {t('auth.logout')}
                </button>
                <button
                  onClick={() => {
                    clearPersonalData()
                    setMenu(null)
                  }}
                  className="mt-1 block w-full px-3 py-1.5 text-center text-[11px] font-semibold text-white/40 underline-offset-4 transition-colors hover:text-rust hover:underline"
                >
                  {t('account.clear')}
                </button>
              </div>
            )}
          </div>
          )}

          <div className="relative">
            <button
              onClick={() => setMenu(menu === 'lang' ? null : 'lang')}
              className="inline-flex h-11 items-center gap-1 px-2 text-white transition-colors hover:text-lime"
              aria-label="Language"
              aria-expanded={menu === 'lang'}
            >
              <Globe size={18} />
              <span className="text-[12px] font-bold">{LANGS.find((l) => l.id === lang)?.short ?? 'RU'}</span>
              <ChevronDown size={13} />
            </button>
            {menu === 'lang' && (
              <div className="absolute right-0 top-full z-50 mt-1 w-44 border border-white/15 bg-deep py-1 shadow-2xl">
                {LANGS.map((l) => (
                  <button
                    key={l.id}
                    onClick={() => {
                      setLang(l.id)
                      setMenu(null)
                    }}
                    className={`flex w-full items-center justify-between px-4 py-2 text-left text-[13px] transition-colors ${
                      lang === l.id ? 'font-bold text-white' : 'text-white/60 hover:text-white'
                    }`}
                  >
                    {l.label}
                    {lang === l.id && (
                      <span className="text-[10px] font-semibold uppercase text-lime">{t('lang.active')}</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={onOpenCart}
            className="relative inline-flex h-11 w-11 items-center justify-center text-white transition-colors hover:text-lime"
            aria-label={`${t('cart.title')}, ${count}`}
          >
            <ShoppingBag size={21} />
            {count > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-lime px-1 text-[11px] font-bold text-deep">
                {count}
              </span>
            )}
          </button>
          <button
            className="inline-flex h-11 w-11 items-center justify-center text-white xl:hidden"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
            aria-expanded={open}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      <div className="container-x pb-3 md:hidden">
        <SearchBar products={products} onOpenProduct={onOpenProduct} />
      </div>

      {open && (
        <nav className="border-t border-white/10 bg-deep px-5 pb-5 pt-2 xl:hidden" aria-label="Mobile">
          {NAV.map((n) => (
            <button
              key={n.label}
              onClick={() => {
                n.action()
                setOpen(false)
              }}
              className="block w-full py-3 text-left text-[15px] font-semibold text-white/85 hover:text-lime"
            >
              {n.label}
            </button>
          ))}
        </nav>
      )}
    </header>
  )
}
