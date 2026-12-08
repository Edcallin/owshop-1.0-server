import type { Lang } from './lang'
import type { Product } from '../data/products'
import type { ProductText } from '../data/products.en'
import { PRODUCT_EN, CATEGORY_EN, COUNTRY_EN } from '../data/products.en'
import { PRODUCT_ZH, CATEGORY_ZH, COUNTRY_ZH } from '../data/products.zh'
import { PRODUCT_UZ, CATEGORY_UZ, COUNTRY_UZ } from '../data/products.uz'

/**
 * Локализация данных каталога. Русский каталог — источник истины, переводы
 * подмешиваются на лету по id товара, поэтому корзина и заказы (они хранят
 * productId) остаются корректными при переключении языка.
 */
interface Texts {
  products: Record<string, ProductText>
  categories: Record<string, string>
  countries: Record<string, string>
}

const TEXTS: Partial<Record<Lang, Texts>> = {
  en: { products: PRODUCT_EN, categories: CATEGORY_EN, countries: COUNTRY_EN },
  zh: { products: PRODUCT_ZH, categories: CATEGORY_ZH, countries: COUNTRY_ZH },
  uz: { products: PRODUCT_UZ, categories: CATEGORY_UZ, countries: COUNTRY_UZ },
}

export const localeOf = (lang: Lang): string =>
  lang === 'zh' ? 'zh-CN' : lang === 'en' ? 'en-GB' : lang === 'uz' ? 'uz-UZ' : 'ru-RU'

export function localizeProduct(p: Product, lang: Lang): Product {
  const tr = TEXTS[lang]?.products[p.id]
  if (!tr) return p
  return {
    ...p,
    name: tr.name ?? p.name,
    category: tr.category ?? p.category,
    size: tr.size ?? p.size,
    releaseAt: tr.releaseAt ?? p.releaseAt,
    packaging: tr.packaging ?? p.packaging,
    blurb: tr.blurb ?? p.blurb,
    source: { ...p.source, country: tr.country ?? p.source.country },
  }
}

/** Подпись категории для фильтров и поиска (значение фильтра остаётся русским). */
export function categoryLabel(category: string, lang: Lang): string {
  return TEXTS[lang]?.categories[category] ?? category
}

export function countryLabel(country: string, lang: Lang): string {
  return TEXTS[lang]?.countries[country] ?? country
}
