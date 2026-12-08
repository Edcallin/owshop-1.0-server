import { useEffect, useState, type ReactNode } from 'react'
import { X, ExternalLink, ShoppingBag, Heart, ShieldCheck, AlertTriangle, Crown } from 'lucide-react'
import type { Product, UrgencyId } from '../data/products'
import { URGENCY, priceFor, fmt, relatedProducts, galleryFor } from '../data/products'
import { STOCK_CLS } from '../lib/stock-style'
import { useToggleWishlist } from '../lib/store'
import { useLang } from '../lib/lang'
import { localizeProduct } from '../lib/l10n'
import { useCatalog } from '../lib/catalog'
import { track } from '../lib/analytics'

export default function ProductModal({
  p,
  onClose,
  onAdd,
  onSwitch,
}: {
  p: Product
  onClose: () => void
  onAdd: (p: Product, urgency: UrgencyId) => void
  onSwitch: (p: Product) => void
}) {
  const [urgency, setUrgency] = useState<UrgencyId>('standard')
  const [activeImg, setActiveImg] = useState(0)
  const price = priceFor(p, urgency)
  const [wishlist, toggle] = useToggleWishlist()
  const wished = wishlist.includes(p.id)
  const gallery = galleryFor(p)
  const tierIndex = Math.max(0, URGENCY.findIndex((u) => u.id === urgency))
  const tier = URGENCY[tierIndex] ?? URGENCY[0]
  const { t, tarr, lang } = useLang()
  const urgencyNames = tarr<string[]>('urgency')
  const urgencyTimes = tarr<string[]>('urgencyTime')
  const specLabels = tarr<string[]>('modal.specLabels')
  const tierTime = urgencyTimes[tierIndex] ?? tier.time
  const lp = localizeProduct(p, lang)
  const catalog = useCatalog()
  const related = relatedProducts(p, catalog).map((r) => localizeProduct(r, lang))

  // Событие аналитики: карточку открыли
  useEffect(() => {
    track('product', { productId: p.id })
  }, [p.id])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
  }, [onClose])

  const rows: [string, number, boolean?][] = [
    [t('modal.rowItem', { shop: lp.source.shop, country: lp.source.country }), price.item],
    [t('modal.rowFee'), price.fee],
    [t('modal.rowUrgency'), price.urgencyFee, true],
    [t('modal.rowShip', { kg: p.weightKg }), price.shipping],
    [t('modal.rowDuty', { pct: Math.round(p.dutyPct * 100) }), price.duty],
  ]

  const specValues = [
    lp.brand,
    lp.series,
    lp.size,
    lp.releaseAt,
    lp.packaging,
    `${lp.source.shop}, ${lp.source.country}`,
  ]

  const qualityText =
    p.dataQuality === 'verified'
      ? t('modal.verified', { date: p.source.capturedAt })
      : t('modal.estimated')

  // Разметку из переводов не вставляем как HTML: выделяем <b>…</b> безопасно.
  const richText = (text: string) => {
    const parts: ReactNode[] = []
    const re = /<b>([\s\S]*?)<\/b>/g
    let last = 0
    let match: RegExpExecArray | null = re.exec(text)
    let key = 0
    while (match) {
      if (match.index > last) parts.push(text.slice(last, match.index))
      parts.push(<strong key={key}>{match[1]}</strong>)
      key += 1
      last = match.index + match[0].length
      match = re.exec(text)
    }
    if (last < text.length) parts.push(text.slice(last))
    return parts
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={lp.name}
    >
      <div
        className="max-h-[92dvh] w-full max-w-xl overflow-y-auto bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div>
          <div className="relative bg-mist">
            <div className="relative">
              <img src={gallery[activeImg] ?? p.image} alt={lp.name} className="aspect-square w-full object-cover" />
              <span className={`absolute left-4 top-4 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide ${STOCK_CLS[p.stock]}`}>
                {t(`stock.${p.stock}`)}
              </span>
              {p.limited && (
                <span className="absolute bottom-4 left-4 bg-lime px-2.5 py-1 text-[10.5px] font-bold uppercase text-deep">
                  {t('modal.limitedBadge')}
                </span>
              )}
              {lp.top && (
                <span className="absolute right-4 top-4 inline-flex items-center gap-1 bg-gold px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide text-deep shadow-sm">
                  <Crown size={12} aria-hidden="true" />
                  {t('card.top')}
                </span>
              )}
            </div>
            <div className={`grid gap-1.5 bg-white p-1.5 ${gallery.length > 1 ? 'grid-cols-3' : 'hidden'}`}>
              {gallery.map((src, i) => (
                <button
                  key={src}
                  onClick={() => setActiveImg(i)}
                  aria-label={`${lp.name} — ${i + 1}`}
                  aria-pressed={activeImg === i}
                  className={`overflow-hidden border-2 transition-colors ${
                    activeImg === i ? 'border-lime' : 'border-transparent hover:border-lime/50'
                  }`}
                >
                  <img src={src} alt="" className="aspect-square w-full object-cover" />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-steel">
                  {lp.brand} · {lp.series}
                </p>
                <h3 className="mt-1 font-display text-[19px] font-semibold leading-snug text-ink">{lp.name}</h3>
              </div>
              <div className="flex shrink-0 gap-2">
                <button
                  onClick={() => toggle(p.id)}
                  aria-label={wished ? t('card.wishRemove') : t('card.wishAdd')}
                  aria-pressed={wished}
                  className={`inline-flex h-10 w-10 items-center justify-center border transition-colors ${
                    wished ? 'border-lime bg-lime text-deep' : 'border-[#C9CEDA] text-steel hover:border-lime hover:text-lime'
                  }`}
                >
                  <Heart size={17} fill={wished ? 'currentColor' : 'none'} />
                </button>
                <button
                  onClick={onClose}
                  className="inline-flex h-10 w-10 items-center justify-center border border-[#C9CEDA] text-steel transition-colors hover:border-rust hover:text-rust"
                  aria-label={t('modal.close')}
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <p className="mt-3 text-[13.5px] leading-relaxed text-steel">{lp.blurb}</p>

            <div
              className={`mt-4 flex items-start gap-2.5 border px-3.5 py-3 text-[12px] leading-relaxed ${
                p.dataQuality === 'verified'
                  ? 'border-lime/50 bg-lime/10 text-ink'
                  : 'border-gold/50 bg-gold/10 text-ink'
              }`}
            >
              {p.dataQuality === 'verified' ? (
                <ShieldCheck size={16} className="mt-0.5 shrink-0 text-lime" aria-hidden="true" />
              ) : (
                <AlertTriangle size={16} className="mt-0.5 shrink-0 text-brass" aria-hidden="true" />
              )}
              <p>{richText(qualityText)}</p>
            </div>

            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-[#C9CEDA] pt-4">
              {specLabels.map((k, i) => (
                <div key={k}>
                  <dt className="text-[10.5px] font-bold uppercase tracking-wide text-steel">{k}</dt>
                  <dd className="mt-0.5 text-[12.5px] font-semibold text-ink">{specValues[i]}</dd>
                </div>
              ))}
            </dl>

            <p className="mt-3 flex items-center gap-1.5 text-[12px] text-steel">
              <ExternalLink size={13} aria-hidden="true" />
              {t('modal.sourceLine', { shop: lp.source.shop, date: lp.source.capturedAt })}
            </p>


            <fieldset className="mt-5">
              <legend className="label">{t('modal.urgencyLegend')}</legend>
              <div className="grid grid-cols-2 gap-2">
                {URGENCY.map((u, i) => (
                  <button
                    key={u.id}
                    onClick={() => setUrgency(u.id)}
                    aria-pressed={urgency === u.id}
                    className={`border px-3 py-2.5 text-left transition-colors ${
                      urgency === u.id
                        ? 'border-lime bg-lime/15'
                        : 'border-[#C9CEDA] hover:border-lime/60'
                    }`}
                  >
                    <div className="text-[13px] font-bold text-ink">{urgencyNames[i] ?? u.name}</div>
                    <div className="text-[11.5px] text-steel">
                      {urgencyTimes[i] ?? u.time} · {u.feePct === 0 ? t('modal.noFee') : t('modal.feePlus', { pct: u.feePct * 100 })}
                    </div>
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="mt-5 border-t border-[#C9CEDA] pt-4">
              <p className="label">{t('modal.priceTitle')}</p>
              {rows.map(([label, value, dim]) => (
                <div key={label} className={`flex justify-between py-1 text-[13px] ${dim ? 'text-steel' : 'text-ink'}`}>
                  <span>{label}</span>
                  <span className="font-semibold">{fmt(value)}</span>
                </div>
              ))}
              <div className="mt-2 flex items-baseline justify-between border-t-2 border-lime pt-3">
                <span className="text-[14px] font-bold text-ink">{t('modal.total')}</span>
                <span className="font-display text-[24px] font-bold text-indigo">{fmt(price.total)}</span>
              </div>
              <p className="mt-1.5 text-[11.5px] text-steel">
                {t('modal.eta', { time: tierTime })}
              </p>
            </div>

            <button onClick={() => onAdd(p, urgency)} className="btn-lime mt-5 w-full">
              <ShoppingBag size={17} />
              {t('modal.add', { total: fmt(price.total) })}
            </button>
            <p className="mt-3 text-[11.5px] leading-relaxed text-steel">
              {t('modal.disclaimer')}
            </p>
          </div>
        </div>

        {related.length > 0 && (
          <div className="border-t border-[#C9CEDA] px-6 py-5">
            <p className="label">{t('modal.related')}</p>
            <div className="grid grid-cols-3 gap-3">
              {related.map((r) => (
                <button
                  key={r.id}
                  onClick={() => onSwitch(r)}
                  className="group border border-[#C9CEDA] bg-white text-left transition-colors hover:border-lime"
                >
                  <img src={r.image} alt={r.name} className="aspect-square w-full object-cover" />
                  <div className="p-2.5">
                    <p className="truncate text-[11.5px] font-bold text-ink group-hover:text-indigo">{r.name}</p>
                    <p className="mt-0.5 text-[12px] font-bold text-indigo">{fmt(priceFor(r).total)}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
