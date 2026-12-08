import { Store } from 'lucide-react'
import type { Product } from '../data/products'
import { priceFor, fmt } from '../data/products'
import { shopStats } from '../lib/shops'
import { useAnalytics } from '../lib/analytics'
import { useOrders } from '../lib/store'
import { useCatalog } from '../lib/catalog'
import { useLang } from '../lib/lang'
import { localizeProduct, countryLabel } from '../lib/l10n'
import Reveal from './Reveal'

/** Раздел «Популярные магазины»: откуда чаще всего покупают. */
export default function PopularShops({ onOpen }: { onOpen: (p: Product) => void }) {
  const { t, lang } = useLang()
  const catalog = useCatalog()
  const orders = useOrders()
  const days = useAnalytics()
  const shops = shopStats(catalog, orders, days)

  if (shops.length === 0) return null

  return (
    <section id="shops" className="scroll-mt-24 py-14 md:py-20">
      <div className="container-x">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="kicker">{t('shops.kicker')}</p>
              <h2 className="mt-3 font-display text-[26px] font-bold text-ink sm:text-[34px]">
                {t('shops.title')}
              </h2>
              <p className="mt-2 max-w-xl text-[13.5px] leading-relaxed text-steel">{t('shops.sub')}</p>
            </div>
            <span className="hidden items-center gap-2 border border-[#C9CEDA] bg-white px-3 py-2 text-[11.5px] font-semibold text-steel sm:inline-flex">
              <Store size={14} aria-hidden="true" />
              {t('shops.count', { n: shops.length })}
            </span>
          </div>
        </Reveal>

        <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {shops.map((s, i) => {
            const p = localizeProduct(s.product, lang)
            return (
              <Reveal key={s.shop} delay={i * 80}>
                <button
                  onClick={() => onOpen(s.product)}
                  className="group flex h-full w-full flex-col border border-[#C9CEDA] bg-white text-left transition-all hover:-translate-y-1 hover:border-indigo hover:shadow-xl hover:shadow-ink/10"
                >
                  <div className="relative aspect-[4/3] overflow-hidden bg-mist">
                    <img
                      src={s.product.image}
                      alt={p.name}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute left-2 top-2 bg-ink/90 px-2 py-0.5 font-display text-[11px] font-bold text-white">
                      #{i + 1}
                    </span>
                  </div>
                  <div className="flex flex-1 flex-col p-3.5">
                    <p className="truncate text-[13.5px] font-bold text-ink">{s.shop}</p>
                    <p className="mt-0.5 text-[11px] text-steel">{countryLabel(s.country, lang)}</p>
                    <p className="mt-2 text-[11.5px] font-semibold text-indigo">
                      {t('shops.purchases', { n: s.orders || Math.max(1, Math.round(s.views / 3)) })}
                    </p>
                    <p className="mt-auto truncate pt-2 text-[11.5px] text-steel">
                      {p.name} · {fmt(priceFor(s.product).total)}
                    </p>
                  </div>
                </button>
              </Reveal>
            )
          })}
        </div>
      </div>
    </section>
  )
}
