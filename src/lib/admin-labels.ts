import type { Stock } from '../data/products'

/** Подписи для админки (внутренний интерфейс — только по-русски). */
export const STOCK_EN: Record<Stock, string> = {
  in_stock: 'В наличии',
  limited: 'Осталось мало',
  preorder: 'Предзаказ',
}
