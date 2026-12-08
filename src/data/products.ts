// ─────────────────────────────────────────────────────────────────────────────
// КАТАЛОГ OWTOYS — чтобы разместить свой товар, добавьте объект в массив ниже.
// price — цена в источнике, USD. weightKg — вес для расчёта доставки.
// dutyPct — оценка пошлины для страны назначения пилота (0 = беспошлинно).
// stock: 'in_stock' (в наличии) | 'limited' (осталось мало) | 'preorder' (предзаказ)
// dataQuality: 'verified' (источник проверен) | 'estimated' (оценка)
// ─────────────────────────────────────────────────────────────────────────────

export type Stock = 'in_stock' | 'limited' | 'preorder'
export type DataQuality = 'verified' | 'estimated'

export interface Product {
  id: string
  name: string
  brand: string
  category: string
  series: string
  size: string
  releaseAt: string
  packaging: string
  limited: boolean
  /** Плашка «ТОП» на фото: выбор витрины, а не свойство товара. */
  top?: boolean
  isNew?: boolean
  blurb: string
  price: number
  weightKg: number
  dutyPct: number
  stock: Stock
  dataQuality: DataQuality
  image: string
  source: {
    shop: string
    country: string
    capturedAt: string
  }
}

export const PRODUCTS: Product[] = [
  {
    id: 'bear-400',
    top: true,
    name: 'Виниловая фигура «Космо-Мишка» 400%',
    brand: 'ToyZero Studio',
    category: 'Арт-той',
    series: 'Cosmo Series',
    size: '28 см · формат 400%',
    releaseAt: 'окт 2026',
    packaging: 'Коллекционная коробка, новое',
    limited: true,
    isNew: true,
    blurb:
      'Лимитированная серия 800 шт., глянцевый винил, индиговое напыление. Высота 28 см.',
    price: 95,
    weightKg: 1.2,
    dutyPct: 0,
    stock: 'limited',
    dataQuality: 'verified',
    image: 'products/p1.jpg',
    source: { shop: 'Flagship Store, Tmall', country: 'Китай', capturedAt: '28.11.2026' },
  },
  {
    id: 'blindbox-pastel',
    name: 'Блайнд-бокс «Пастельный монстрик»',
    brand: 'Kawaii Lab',
    category: 'Блайнд-бокс',
    series: 'Pastel Monsters vol.2',
    size: '7–9 см',
    releaseAt: 'сен 2026',
    packaging: 'Запечатанный блайнд-бокс',
    limited: false,
    isNew: true,
    blurb:
      'Случайная фигурка из серии 12 + 2 секретных. Высота 7–9 см, ПВХ.',
    price: 18,
    weightKg: 0.15,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/p2.jpg',
    source: { shop: 'Official Store, Taobao', country: 'Китай', capturedAt: '28.11.2026' },
  },
  {
    id: 'mecha-144',
    name: 'Сборная модель мехи «Страж» 1/144',
    brand: 'MechaWorks',
    category: 'Модель',
    series: 'Guardians Line',
    size: '1/144 · ~13 см в сборе',
    releaseAt: 'авг 2026',
    packaging: 'Коробка, новое',
    limited: false,
    blurb:
      'Детализированный кит, 214 деталей, подвижные суставы, декали в комплекте.',
    price: 42,
    weightKg: 0.6,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/p3.jpg',
    source: { shop: 'Hobby Mall, JD.com', country: 'Китай', capturedAt: '27.11.2026' },
  },
  {
    id: 'plush-mohnatik',
    name: 'Плюшевый брелок «Мохнатик»',
    brand: 'Fluffy Gang',
    category: 'Плюш',
    series: 'Fluffy Gang S1',
    size: '12 см',
    releaseAt: 'ноя 2026',
    packaging: 'Фирменная бирка, новое',
    limited: true,
    isNew: true,
    blurb:
      'Вирусный брелок-монстрик с кольцом. Высота 12 см, гипоаллергенный плюш.',
    price: 24,
    weightKg: 0.1,
    dutyPct: 0,
    stock: 'limited',
    dataQuality: 'estimated',
    image: 'products/p4.jpg',
    source: { shop: 'Trend Toys, Taobao', country: 'Китай', capturedAt: '26.11.2026' },
  },
  {
    id: 'statue-17',
    top: true,
    name: 'Статуэтка «Танцующая с ветром» 1/7',
    brand: 'Atelier Hana',
    category: 'Статуэтка',
    series: 'Wind Dancers',
    size: '1/7 · 24 см',
    releaseAt: 'Q1 2027 · предзаказ',
    packaging: 'Коллекционная коробка, новое',
    limited: true,
    blurb:
      'Премиальная резиновая статуэтка 24 см, ручная покраска, нумерованное основание.',
    price: 160,
    weightKg: 1.8,
    dutyPct: 0,
    stock: 'preorder',
    dataQuality: 'verified',
    image: 'products/p5.jpg',
    source: { shop: 'Official Store, AmiAmi CN', country: 'Китай', capturedAt: '28.11.2026' },
  },
  {
    id: 'tin-robot',
    name: 'Ретро робот «Жестянка-60»',
    brand: 'Vintage Toy Co.',
    category: 'Ретро',
    series: 'Heritage 1962',
    size: '15 см',
    releaseAt: 'реплика 2024',
    packaging: 'Ретро-коробка, новое',
    limited: false,
    blurb:
      'Заводной жестяной робот по лицензионным формам 1962 года. Красный, 15 см.',
    price: 58,
    weightKg: 0.5,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'estimated',
    image: 'products/p6.jpg',
    source: { shop: 'Retro Bay, Taobao', country: 'Китай', capturedAt: '25.11.2026' },
  },
]

// ── Мини-витрина POP MART — только фигурки Pop Mart ─────────────────────────
export const POPMART_PRODUCTS: Product[] = [
  {
    id: 'pm-labubu-macaron',
    top: true,
    name: 'Labubu «Exciting Macaron» — плюшевый брелок',
    brand: 'Pop Mart',
    category: 'Блайнд-бокс',
    series: 'The Monsters · Exciting Macaron',
    size: '~17 см',
    releaseAt: '2025 · хит продаж',
    packaging: 'Запечатанный блайнд-бокс',
    limited: false,
    isNew: true,
    blurb: 'Вирусный плюшевый брелок Labubu из серии Exciting Macaron. Случайный цвет из 6 + секретный.',
    price: 28,
    weightKg: 0.15,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/pm1.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-labubu-haveaseat',
    name: 'Labubu «Have a Seat» — винил-плюш',
    brand: 'Pop Mart',
    category: 'Блайнд-бокс',
    series: 'The Monsters · Have a Seat',
    size: '~15 см',
    releaseAt: '2025',
    packaging: 'Запечатанный блайнд-бокс',
    limited: false,
    isNew: true,
    blurb: 'Сидячий Labubu из серии Have a Seat: виниловое лицо, мягкое тело. 6 базовых + секрет.',
    price: 25,
    weightKg: 0.2,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/pm2.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-labubu-fallinwild',
    top: true,
    name: 'Labubu «Fall in Wild» — большая фигура',
    brand: 'Pop Mart',
    category: 'Арт-той',
    series: 'The Monsters · Fall in Wild',
    size: '~38 см',
    releaseAt: 'лимитированный дроп',
    packaging: 'Коллекционная коробка, новое',
    limited: true,
    blurb: 'Большой Labubu в костюме из осенней серии. Лимитированный выпуск, быстро уходит из наличия.',
    price: 90,
    weightKg: 1.0,
    dutyPct: 0,
    stock: 'limited',
    dataQuality: 'verified',
    image: 'products/pm3.jpg',
    source: { shop: 'Pop Mart International', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-labubu-cola',
    name: 'Labubu × Coca-Cola — виниловая фигура',
    brand: 'Pop Mart',
    category: 'Арт-той',
    series: 'The Monsters × Coca-Cola',
    size: '~20 см',
    releaseAt: 'коллаборация 2025',
    packaging: 'Фирменная коробка коллаборации',
    limited: true,
    blurb: 'Коллаборация The Monsters и Coca-Cola: Labubu с бутылочкой. Ограниченный тираж.',
    price: 45,
    weightKg: 0.4,
    dutyPct: 0,
    stock: 'limited',
    dataQuality: 'estimated',
    image: 'products/pm4.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '30.11.2026' },
  },
  {
    id: 'pm-molly-space400',
    top: true,
    name: 'Mega Space Molly 400%',
    brand: 'Pop Mart',
    category: 'Арт-той',
    series: 'Mega Collection',
    size: 'формат 400% · ~28 см',
    releaseAt: '2025',
    packaging: 'Коллекционная коробка, новое',
    limited: true,
    blurb: 'Космическая Molly в скафандре формата 400%. Флагман коллекции Mega, тираж ограничен.',
    price: 150,
    weightKg: 1.4,
    dutyPct: 0,
    stock: 'limited',
    dataQuality: 'verified',
    image: 'products/pm5.jpg',
    source: { shop: 'Pop Mart International', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-molly-birthday',
    name: 'Molly «My Birthday» — фигурка',
    brand: 'Pop Mart',
    category: 'Фигурка',
    series: 'Molly Classic',
    size: '~10 см',
    releaseAt: '2025',
    packaging: 'Коробка, новое',
    limited: false,
    blurb: 'Классическая Molly с праздничным тортом. ПВХ, детализированная покраска.',
    price: 22,
    weightKg: 0.2,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/pm6.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-skullpanda-warmth',
    name: 'Skullpanda «Warmth» — блайнд-бокс',
    brand: 'Pop Mart',
    category: 'Блайнд-бокс',
    series: 'Skullpanda · Warmth',
    size: '~8–10 см',
    releaseAt: '2025 · новинка',
    packaging: 'Запечатанный блайнд-бокс',
    limited: false,
    isNew: true,
    blurb: 'Новая серия Skullpanda в тёплых тонах: 12 базовых фигурок + 2 секретных.',
    price: 20,
    weightKg: 0.15,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/pm7.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-dimoo-world',
    name: 'Dimoo World — фигурка',
    brand: 'Pop Mart',
    category: 'Фигурка',
    series: 'Dimoo World',
    size: '~9 см',
    releaseAt: '2025',
    packaging: 'Коробка, новое',
    limited: false,
    blurb: 'Мечтательный Dimoo из основной линейки. ПВХ, пастельная гамма.',
    price: 21,
    weightKg: 0.15,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/pm8.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-hirono-mime',
    name: 'Hirono «Mime» — блайнд-бокс',
    brand: 'Pop Mart',
    category: 'Блайнд-бокс',
    series: 'Hirono · Mime',
    size: '~8 см',
    releaseAt: '2025',
    packaging: 'Запечатанный блайнд-бокс',
    limited: false,
    blurb: 'Меланхоличный Hirono в серии Mime. 12 базовых + секретная фигурка.',
    price: 19,
    weightKg: 0.15,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'estimated',
    image: 'products/pm9.jpg',
    source: { shop: 'Pop Mart Official, JD.com', country: 'Китай', capturedAt: '30.11.2026' },
  },
  {
    id: 'pm-crybaby-sad',
    name: 'Crybaby «Sad Club» — плюшевая фигура',
    brand: 'Pop Mart',
    category: 'Плюш',
    series: 'Crybaby · Sad Club',
    size: '~18 см',
    releaseAt: '2025 · новинка',
    packaging: 'Фирменная упаковка, новое',
    limited: false,
    isNew: true,
    blurb: 'Плачущая Crybaby из серии Sad Club — мягкая плюшевая фигура с вышитыми слезами.',
    price: 35,
    weightKg: 0.3,
    dutyPct: 0,
    stock: 'in_stock',
    dataQuality: 'verified',
    image: 'products/pm10.jpg',
    source: { shop: 'Pop Mart International', country: 'Китай', capturedAt: '01.12.2026' },
  },
  {
    id: 'pm-pucky-festival',
    name: 'Pucky «Festival» — блайнд-бокс',
    brand: 'Pop Mart',
    category: 'Блайнд-бокс',
    series: 'Pucky · Festival',
    size: '~8 см',
    releaseAt: 'предзаказ · Q1 2027',
    packaging: 'Запечатанный блайнд-бокс',
    limited: false,
    blurb: 'Новая фестивальная серия Pucky. Предзаказ: выкуп в день релиза.',
    price: 18,
    weightKg: 0.15,
    dutyPct: 0,
    stock: 'preorder',
    dataQuality: 'estimated',
    image: 'products/pm11.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '28.11.2026' },
  },
  {
    id: 'pm-twinkle-dreamer',
    name: 'Twinkle Twinkle «Dreamer» — фигурка',
    brand: 'Pop Mart',
    category: 'Фигурка',
    series: 'Twinkle Twinkle',
    size: '~12 см',
    releaseAt: 'предзаказ · Q1 2027',
    packaging: 'Коробка, новое',
    limited: true,
    blurb: 'Звёздная новинка Twinkle Twinkle. Предзаказ лимитированного первого тиража.',
    price: 24,
    weightKg: 0.2,
    dutyPct: 0,
    stock: 'preorder',
    dataQuality: 'estimated',
    image: 'products/pm12.jpg',
    source: { shop: 'Pop Mart Official, Tmall', country: 'Китай', capturedAt: '28.11.2026' },
  },
]

// Все товары (для поиска, корзины и трекинга)
export const ALL_PRODUCTS: Product[] = [...PRODUCTS, ...POPMART_PRODUCTS]

// ── Правила ценообразования пилота (из бизнес-плана v1.0) ────────────────────
export const PRICING = {
  serviceFeePct: 0.15,
  serviceFeeMin: 5,
  shipBase: 8,
  shipPerKg: 4,
}

export const URGENCY = [
  { id: 'standard', name: 'Стандарт', time: '2–4 недели', feePct: 0 },
  { id: 'fast', name: 'Быстрый', time: '~2 недели', feePct: 0.1 },
  { id: 'priority', name: 'Приоритет', time: '~1 неделя', feePct: 0.2 },
  { id: 'express', name: 'Экспресс', time: '~3 дня', feePct: 0.5 },
] as const

export type UrgencyId = (typeof URGENCY)[number]['id']

export interface PriceBreakdown {
  item: number
  fee: number
  urgencyFee: number
  shipping: number
  duty: number
  total: number
}

/**
 * Цена «под ключ». Если выбран конкретный агент/страна, передайте его цену и
 * пошлину — остальные строки (сбор, доставка, надбавка) считаются так же.
 */
export function priceFor(
  p: Product,
  urgency: UrgencyId = 'standard',
  offer?: { price: number; duty: number },
): PriceBreakdown {
  const tier = URGENCY.find((u) => u.id === urgency) ?? URGENCY[0]
  const item = offer?.price ?? p.price
  const fee = Math.max(item * PRICING.serviceFeePct, PRICING.serviceFeeMin)
  const urgencyFee = fee * tier.feePct
  const shipping = PRICING.shipBase + p.weightKg * PRICING.shipPerKg
  const duty = offer?.duty ?? p.price * p.dutyPct
  return {
    item,
    fee,
    urgencyFee,
    shipping,
    duty,
    total: item + fee + urgencyFee + shipping + duty,
  }
}

export function fmt(n: number): string {
  return '$' + n.toFixed(n % 1 === 0 ? 0 : 2)
}

export const BRANDS = [...new Set(PRODUCTS.map((p) => p.brand))]
export const CATEGORIES = [...new Set(PRODUCTS.map((p) => p.category))]

export function relatedProducts(p: Product, all: Product[] = ALL_PRODUCTS, count = 3): Product[] {
  return all.filter((x) => x.id !== p.id)
    .sort(
      (a, b) =>
        Number(b.category === p.category) - Number(a.category === p.category) ||
        Number(b.brand === p.brand) - Number(a.brand === p.brand),
    )
    .slice(0, count)
}

// Галерея карточки товара: у части товаров есть доп. ракурсы (pNb.jpg, pNc.jpg)
const GALLERY_3 = new Set(['bear-400', 'blindbox-pastel', 'mecha-144', 'plush-mohnatik', 'statue-17', 'tin-robot'])

export function galleryFor(p: Product): string[] {
  if (!GALLERY_3.has(p.id)) return [p.image]
  return [p.image, p.image.replace('.jpg', 'b.jpg'), p.image.replace('.jpg', 'c.jpg')]
}

