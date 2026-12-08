import { useMemo, useState } from 'react'
import { Search, SlidersHorizontal } from 'lucide-react'
import type { Product, Stock } from '../data/products'
import ProductCard from './ProductCard'
import type { CatalogPreset } from './Header'
import { useLang } from '../lib/lang'
import { localizeProduct, categoryLabel } from '../lib/l10n'

type Sort = 'default' | 'price_asc' | 'price_desc' | 'limited'

const STOCK_IDS: (Stock | 'all')[] = ['all', 'in_stock', 'limited', 'preorder']
const SORT_IDS: Sort[] = ['default', 'price_asc', 'price_desc', 'limited']

export default function Catalog({
  products,
  preset,
  onOpen,
}: {
  products: Product[]
  preset: CatalogPreset
  onOpen: (p: Product) => void
}) {
  const [q, setQ] = useState('')
  const [brand, setBrand] = useState('all')
  const [category, setCategory] = useState('all')
  const [stock, setStock] = useState<Stock | 'all'>(preset.stock ?? 'all')
  const [limitedOnly, setLimitedOnly] = useState(false)
  const [sort, setSort] = useState<Sort>('default')
  const { t, tarr, lang } = useLang()
  const stockLabels = tarr<string[]>('filters.stock')
  const sortLabels = tarr<string[]>('filters.sorts')

  const newOnly = preset.newOnly ?? false

  // Бренды и категории берём из текущего каталога: админ может добавить новые.
  const brands = useMemo(() => [...new Set(products.map((p) => p.brand))], [products])
  const categories = useMemo(() => [...new Set(products.map((p) => p.category))], [products])

  // Фильтр наличия задаётся пресетом из шапки. Родитель пересоздаёт компонент
  // по key при смене пресета (см. pages/Toys.tsx), поэтому эффект не нужен.

  const items = useMemo(() => {
    const query = q.trim().toLowerCase()
    let list = products.filter((p) => {
      const lp = localizeProduct(p, lang)
      if (newOnly && !p.isNew) return false
      if (limitedOnly && !p.limited) return false
      if (stock !== 'all' && p.stock !== stock) return false
      if (brand !== 'all' && p.brand !== brand) return false
      if (category !== 'all' && p.category !== category) return false
      if (query) {
        const haystack = `${lp.name} ${p.name} ${p.brand} ${p.series} ${categoryLabel(p.category, lang)} ${p.category}`
        if (!haystack.toLowerCase().includes(query)) return false
      }
      return true
    })
    if (sort === 'price_asc') list = [...list].sort((a, b) => a.price - b.price)
    if (sort === 'price_desc') list = [...list].sort((a, b) => b.price - a.price)
    if (sort === 'limited') list = [...list].sort((a, b) => Number(b.limited) - Number(a.limited))
    return list
  }, [q, brand, category, stock, limitedOnly, sort, newOnly, lang, products])

  return (
    <div>
      <div className="border border-[#C9CEDA] bg-white p-4 md:p-5">
        <div className="flex items-center gap-2 text-[12px] font-bold uppercase tracking-wide text-steel">
          <SlidersHorizontal size={14} aria-hidden="true" />
          {t('filters.title')}
          {newOnly && (
            <span className="ml-2 bg-lime px-2 py-0.5 text-[10.5px] font-bold uppercase text-deep">
              {t('filters.newOnly')}
            </span>
          )}
        </div>
        <div className="mt-3 grid gap-3 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-steel/60" aria-hidden="true" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder={t('filters.searchPh')}
              aria-label={t('filters.searchPh')}
              className="field !pl-9"
            />
          </div>
          <select value={brand} onChange={(e) => setBrand(e.target.value)} className="field" aria-label={t('filters.brands')}>
            <option value="all">{t('filters.brands')}</option>
            {brands.map((b) => (
              <option key={b}>{b}</option>
            ))}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="field" aria-label={t('filters.cats')}>
            <option value="all">{t('filters.cats')}</option>
            {categories.map((c) => (
              <option key={c} value={c}>{categoryLabel(c, lang)}</option>
            ))}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field" aria-label={t('filters.title')}>
            {SORT_IDS.map((id, i) => (
              <option key={id} value={id}>{sortLabels[i]}</option>
            ))}
          </select>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {STOCK_IDS.map((id, i) => (
            <button
              key={id}
              onClick={() => setStock(id)}
              aria-pressed={stock === id}
              className={`border px-3 py-1.5 text-[12px] font-bold transition-colors ${
                stock === id
                  ? 'border-indigo bg-indigo text-white'
                  : 'border-[#C9CEDA] text-steel hover:border-indigo'
              }`}
            >
              {stockLabels[i]}
            </button>
          ))}
          <label className="ml-auto inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-semibold text-steel">
            <input
              type="checkbox"
              checked={limitedOnly}
              onChange={(e) => setLimitedOnly(e.target.checked)}
              className="h-4 w-4 accent-[#A855F7]"
            />
            {t('filters.limited')}
          </label>
        </div>
      </div>

      <p className="mt-5 text-[12.5px] font-semibold text-steel">
        {t('filters.found')} <strong className="text-ink">{items.length}</strong> / {products.length}
      </p>

      {items.length === 0 ? (
        <div className="mt-6 border border-dashed border-[#C9CEDA] bg-white px-6 py-12 text-center">
          <p className="font-display text-[16px] font-semibold text-ink">{t('filters.emptyTitle')}</p>
          <p className="mx-auto mt-2 max-w-sm text-[13px] leading-relaxed text-steel">
            {t('filters.emptySub')}
          </p>
          <a href="#request" className="btn-lime mt-5">
            {t('filters.emptyCta')}
          </a>
        </div>
      ) : (
        <div className="mt-4 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p, i) => (
            <div key={p.id} className="card-in h-full" style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}>
              <ProductCard p={p} onOpen={onOpen} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
