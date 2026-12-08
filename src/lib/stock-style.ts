import type { Stock } from '../data/products'

/** Цветные плашки статуса наличия — общие для карточки и карточки товара. */
export const STOCK_CLS: Record<Stock, string> = {
  in_stock: 'bg-indigo text-white',
  limited: 'bg-gold text-deep',
  preorder: 'bg-deep text-lime',
}
