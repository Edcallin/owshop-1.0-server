import type { Product } from '../data/products'
import type { Order } from './store'
import type { DayStat } from './analytics'

/**
 * Популярные магазины: считаем, из каких источников чаще покупают.
 * Основа — реальные заказы этого браузера; если заказов ещё нет, рейтинг
 * строится по просмотрам товаров из аналитики. Совсем пустой магазин не
 * показываем.
 */
export interface ShopStat {
  shop: string
  country: string
  /** сколько раз покупали (заказы) */
  orders: number
  /** сколько раз открывали товары магазина */
  views: number
  /** выручка по магазину */
  revenue: number
  /** товар-витрина магазина */
  product: Product
}

export function shopStats(catalog: Product[], orders: Order[], days: DayStat[]): ShopStat[] {
  const byShop = new Map<string, ShopStat>()

  const push = (p: Product) => {
    const key = p.source.shop
    const existing = byShop.get(key)
    if (existing) return existing
    const stat: ShopStat = {
      shop: key,
      country: p.source.country,
      orders: 0,
      views: 0,
      revenue: 0,
      product: p,
    }
    byShop.set(key, stat)
    return stat
  }

  catalog.forEach(push)

  // Заказы: строки хранят productId, поэтому находим товар и его магазин
  orders.forEach((o) => {
    o.lines.forEach((line) => {
      const product = catalog.find((p) => p.id === line.productId)
      if (!product) return
      const stat = byShop.get(product.source.shop)
      if (!stat) return
      stat.orders += line.qty
      stat.revenue += line.total
    })
  })

  // Просмотры карточек — запасной сигнал спроса
  days.forEach((d) => {
    Object.entries(d.products ?? {}).forEach(([id, n]) => {
      const product = catalog.find((p) => p.id === id)
      if (!product) return
      const stat = byShop.get(product.source.shop)
      if (stat) stat.views += n
    })
  })

  return [...byShop.values()]
    .filter((s) => s.orders > 0 || s.views > 0)
    .sort((a, b) => b.orders - a.orders || b.revenue - a.revenue || b.views - a.views || a.shop.localeCompare(b.shop))
    .slice(0, 4)
}
