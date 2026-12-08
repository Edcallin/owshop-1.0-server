import { useEffect, useState } from 'react'
import { Check, Clock, Copy, Ticket } from 'lucide-react'
import { readRaw, writeRaw } from '../lib/storage'
import { useLang } from '../lib/lang'

/**
 * Купон-полоса с обратным отсчётом: одна строка во всю ширину экрана —
 * без внешних отступов, чтобы полоса примыкала к краям.
 * Дедлайн (72 часа с первого визита) хранится в localStorage.
 */
const CODE = 'OWTOYS10'
const KEY = 'owtoys_coupon_until'
const WINDOW_MS = 72 * 60 * 60 * 1000

function deadline(): number {
  const saved = Number(readRaw(KEY) ?? 0)
  if (saved && saved > Date.now()) return saved
  const next = Date.now() + WINDOW_MS
  writeRaw(KEY, String(next))
  return next
}

function split(msLeft: number): { days: number; h: string; m: string; s: string } {
  const total = Math.max(0, Math.floor(msLeft / 1000))
  const days = Math.floor(total / 86400)
  const h = String(Math.floor((total % 86400) / 3600)).padStart(2, '0')
  const m = String(Math.floor((total % 3600) / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return { days, h, m, s }
}

export default function CouponBanner() {
  const { t } = useLang()
  const [left, setLeft] = useState(() => deadline() - Date.now())
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const id = window.setInterval(() => setLeft(deadline() - Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])

  const expired = left <= 0
  const part = split(left)
  const time =
    part.days > 0
      ? `${part.days}${t('coupon.day')} ${part.h}:${part.m}:${part.s}`
      : `${part.h}:${part.m}:${part.s}`

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(CODE)
    } catch {
      // браузер без clipboard API — код всё равно виден на экране
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  return (
    <section
      aria-label={t('coupon.title')}
      className="relative overflow-hidden bg-[#E4002B] bg-gradient-to-r from-[#C4001F] via-[#E4002B] to-[#F0193C] text-white"
    >
      <span className="pointer-events-none absolute -left-10 -top-16 h-40 w-40 rounded-full bg-white/10" aria-hidden="true" />
      <span className="pointer-events-none absolute -bottom-20 left-1/3 h-40 w-40 rounded-full bg-black/10" aria-hidden="true" />

      <div className="relative flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-2.5 md:py-3 md:pl-8 md:pr-28">
        {/* Скидка */}
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/20">
            <Ticket size={17} aria-hidden="true" />
          </span>
          <p className="font-display text-[23px] font-extrabold leading-none sm:text-[27px] md:text-[31px]">
            10% <span className="text-white/85">OFF</span>
          </p>
          <div className="hidden min-w-0 sm:block">
            <p className="text-[10px] font-bold uppercase tracking-[0.28em] text-white/75">{t('coupon.shopName')}</p>
            <p className="truncate text-[12.5px] font-bold text-white/90">{t('coupon.sitewide')}</p>
          </div>
        </div>

        {/* Таймер */}
        <div className="flex items-center gap-2 text-[11.5px] font-semibold text-white/85">
          <Clock size={14} aria-hidden="true" />
          <span className="hidden md:inline">{expired ? t('coupon.expired') : t('coupon.until')}</span>
          <span
            className={`rounded bg-black/25 px-2 py-0.5 font-mono text-[13px] font-bold tabular-nums md:text-[15px] ${
              expired ? 'text-white/60' : 'text-white'
            }`}
          >
            {time}
          </span>
        </div>

        {/* Код и копирование */}
        <div className="flex items-center gap-2 border-white/40 md:border-l-2 md:border-dashed md:pl-5">
          <button
            onClick={copy}
            aria-label={copied ? t('coupon.copied') : t('coupon.copyCode')}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-bold text-[#E4002B] transition-colors hover:bg-white/90"
          >
            {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
            <span className="hidden sm:inline">{copied ? t('coupon.copied') : t('coupon.copyCode')}</span>
          </button>
          <span className="rounded-md border border-dashed border-white/70 bg-white/10 px-2.5 py-1.5 font-mono text-[12.5px] font-extrabold tracking-[0.1em] text-white">
            {CODE}
          </span>
        </div>
      </div>
    </section>
  )
}
