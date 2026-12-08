import { Crown, Heart } from 'lucide-react'
import type { Product } from '../data/products'
import { priceFor, fmt } from '../data/products'
import { useToggleWishlist } from '../lib/store'
import { useLang } from '../lib/lang'
import { localizeProduct } from '../lib/l10n'
import { STOCK_CLS } from '../lib/stock-style'

export default function ProductCard({
  p,
  onOpen,
}: {
  p: Product
  onOpen: (p: Product) => void
}) {
  const landed = priceFor(p)
  const [wishlist, toggle] = useToggleWishlist()
  const wished = wishlist.includes(p.id)
  const { t, lang } = useLang()
  const lp = localizeProduct(p, lang)

  return (
    <article className="group relative flex h-full flex-col border border-[#C9CEDA] bg-white transition-all hover:-translate-y-1 hover:border-lime hover:shadow-xl hover:shadow-lime/10">
      <button
        onClick={() => toggle(p.id)}
        aria-label={wished ? t('card.wishRemove') : t('card.wishAdd')}
        aria-pressed={wished}
        className={`absolute right-3 top-3 z-10 inline-flex h-9 w-9 items-center justify-center border transition-colors ${
          wished
            ? 'border-lime bg-lime text-deep'
            : 'border-white/70 bg-white/80 text-steel hover:border-lime hover:text-lime'
        }`}
      >
        <Heart size={16} fill={wished ? 'currentColor' : 'none'} />
      </button>

      <button
        onClick={() => onOpen(p)}
        className="block w-full cursor-pointer text-left"
        aria-label={t('card.open', { name: lp.name })}
      >
        <div className="relative aspect-square overflow-hidden bg-mist">
          <img
            src={p.image}
            alt={lp.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
          <span className={`absolute left-3 top-3 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-wide ${STOCK_CLS[p.stock]}`}>
            {t(`stock.${p.stock}`)}
          </span>
          {p.limited && (
            <span className="absolute bottom-3 left-3 bg-lime px-2 py-0.5 text-[10px] font-bold uppercase text-deep">
              {t('card.limited')}
            </span>
          )}
          {p.top && (
            <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 bg-gold px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-deep shadow-sm">
              <Crown size={11} aria-hidden="true" />
              {t('card.top')}
            </span>
          )}
        </div>
        <div className="flex flex-1 flex-col p-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-steel">
            {p.brand} · {p.series}
          </p>
          <h3 className="mt-1.5 text-[15px] font-bold leading-snug text-ink">{lp.name}</h3>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="font-display text-[19px] font-bold text-indigo">{fmt(landed.total)}</span>
            <span className="text-[11.5px] text-steel">{t('card.landed')}</span>
          </div>
        </div>
      </button>
    </article>
  )
}
