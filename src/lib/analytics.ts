import { api, useSnapshot, type DayStat } from './api'

/**
 * Аналитика на сервере: события пишутся в базу, сводка приходит в снимке.
 * `track` не ждёт ответа — счётчик не должен тормозить интерфейс.
 */
export type { DayStat }

export type TrackType = 'view' | 'product' | 'cart' | 'order' | 'request'

export function track(type: TrackType, extra: { productId?: string; revenue?: number } = {}) {
  void api('/events', 'POST', { type, ...extra }).catch(() => undefined)
}

export function useAnalytics(): DayStat[] {
  return useSnapshot().analytics
}

export interface Totals {
  view: number
  product: number
  cart: number
  order: number
  request: number
  revenue: number
  conversion: number
}

export function totals(days: DayStat[]): Totals {
  const sum = (k: 'view' | 'product' | 'cart' | 'order' | 'request' | 'revenue') =>
    days.reduce((a, d) => a + d[k], 0)
  const view = sum('view')
  const order = sum('order')
  return {
    view,
    product: sum('product'),
    cart: sum('cart'),
    order,
    request: sum('request'),
    revenue: sum('revenue'),
    conversion: view ? Math.round((order / view) * 1000) / 10 : 0,
  }
}
