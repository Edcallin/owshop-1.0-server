import { useSnapshot, getSnapshot, api, refresh } from './api'
import { PRODUCTS, type Product } from '../data/products'

/**
 * Каталог с сервера. Базовый список — `data/products.ts`, дальше правки живут
 * в базе на бэкенде и видны всем посетителям.
 */
export interface SiteSettings {
  /** id товара, который показывается на первом экране */
  heroProductId: string
  /** Бегущая строка в шапке (пусто — стандартный текст) */
  announcement: string
}

export const DEFAULT_SETTINGS: SiteSettings = { heroProductId: '', announcement: '' }

export function readCatalog(): Product[] {
  return getSnapshot().catalog
}

export function useCatalog(): Product[] {
  return useSnapshot().catalog
}

/** Сохранение каталога админом: пишет в базу на сервере. */
export async function saveCatalog(products: Product[]): Promise<boolean> {
  try {
    await api('/admin/catalog', 'PUT', { products })
    await refresh()
    return true
  } catch {
    return false
  }
}

/** Сброс к заводскому каталогу. */
export async function resetCatalog(): Promise<boolean> {
  try {
    await api('/admin/catalog', 'PUT', { products: PRODUCTS })
    await refresh()
    return true
  } catch {
    return false
  }
}

export function readSettings(): SiteSettings {
  return getSnapshot().settings
}

export function useSettings(): SiteSettings {
  return useSnapshot().settings
}

export async function saveSettings(next: SiteSettings): Promise<boolean> {
  try {
    await api('/admin/settings', 'PUT', next)
    await refresh()
    return true
  } catch {
    return false
  }
}
/** Пустой товар для формы «добавить товар». */
export function blankProduct(): Product {
  const n = Date.now().toString(36).slice(-4).toUpperCase()
  return {
    id: `new-${n.toLowerCase()}`,
    name: '',
    brand: '',
    category: '',
    series: '',
    size: '',
    releaseAt: '',
    packaging: 'Коробка, новое',
    limited: false,
    top: false,
    isNew: true,
    blurb: '',
    price: 0,
    weightKg: 0.2,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'estimated',
    image: 'products/p1.jpg',
    source: { shop: '', country: 'Китай', capturedAt: new Date().toLocaleDateString('ru-RU') },
  }
}