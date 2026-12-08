import { useState } from 'react'
import { PackageSearch, Check } from 'lucide-react'
import { useOrders } from '../lib/store'
import { fmt } from '../data/products'
import { useLang } from '../lib/lang'

export default function TrackOrder() {
  const orders = useOrders()
  const [query, setQuery] = useState('')
  const [submitted, setSubmitted] = useState('')
  const { t, tarr } = useLang()
  const steps = tarr<string[]>('track.steps') ?? []
  // Ищем по номеру, который ввёл пользователь: фильтр обновляется при вводе,
  // кнопка нужна для поиска на мобильных клавиатурах (и как явное действие).
  const needle = (submitted || query).trim().toLowerCase()
  const found = needle ? orders.filter((o) => o.id.toLowerCase() === needle) : orders

  return (
    <div>
      <form
        className="flex max-w-md gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          setSubmitted(query.trim())
        }}
      >
        <input
          className="field"
          placeholder={t('track.ph')}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setSubmitted('')
          }}
          aria-label={t('track.ph')}
        />
        <button type="submit" className="btn-primary shrink-0" aria-label={t('track.find')}>
          <PackageSearch size={17} />
        </button>
      </form>

      {orders.length === 0 ? (
        <p className="mt-6 max-w-md border border-dashed border-[#C9CEDA] bg-white px-5 py-8 text-center text-[13px] text-steel">
          {t('track.empty')}
        </p>
      ) : found.length === 0 ? (
        <p className="mt-6 max-w-md border border-dashed border-[#C9CEDA] bg-white px-5 py-6 text-center text-[13px] text-steel">
          {t('track.notFound', { q: query.trim() })}
        </p>
      ) : (
        <div className="mt-8 space-y-6">
          {found.map((o) => {
            const stepIndex = Math.min(Math.max(0, Math.round(o.statusStep)), Math.max(0, steps.length - 1))
            return (
              <article key={o.id} className="border border-[#C9CEDA] bg-white p-5 md:p-7">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <span className="font-display text-[17px] font-bold text-indigo">{o.id}</span>
                    <span className="ml-3 text-[12px] text-steel">{o.createdAt}</span>
                  </div>
                  <span className="text-[14px] font-bold text-ink">{fmt(o.total)}</span>
                </div>
                <ul className="mt-2 text-[12.5px] text-steel">
                  {o.lines.map((l) => (
                    <li key={l.productId}>
                      {l.name} × {l.qty}
                    </li>
                  ))}
                </ul>

                <ol className="mt-6 grid gap-2 sm:grid-cols-4 lg:grid-cols-8">
                  {steps.map((s, i) => {
                    const done = i <= stepIndex
                    const current = i === stepIndex
                    return (
                      <li key={s} className={`flex items-start gap-2 sm:flex-col ${done ? '' : 'opacity-45'}`}>
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                            current ? 'bg-lime text-deep' : done ? 'bg-indigo text-white' : 'bg-mist text-steel'
                          }`}
                        >
                          {done && !current ? <Check size={12} /> : i + 1}
                        </span>
                        <span className={`text-[10.5px] font-semibold leading-tight sm:mt-1.5 ${current ? 'text-indigo' : 'text-ink'}`}>
                          {s}
                        </span>
                      </li>
                    )
                  })}
                </ol>
                <p className="mt-4 text-[11.5px] text-steel">
                  {t('track.current')} <strong className="text-indigo">{steps[stepIndex] ?? '—'}</strong>.{' '}
                  {t('track.note')}
                </p>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}
