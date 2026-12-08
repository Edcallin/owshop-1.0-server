import type { Product } from './products'

/**
 * Английские тексты каталога. Русские данные в products.ts не трогаем:
 * переводы лежат рядом и подключаются только для языка EN. Если товар добавили,
 * а перевода нет — на английской версии покажется русский текст (без падения).
 */
export type ProductText = Partial<
  Pick<Product, 'name' | 'category' | 'size' | 'releaseAt' | 'packaging' | 'blurb'>
> & { country?: string }

export const PRODUCT_EN: Record<string, ProductText> = {
  'bear-400': {
    name: 'Vinyl figure “Cosmo Bear” 400%',
    category: 'Art toy',
    size: '28 cm · 400% format',
    releaseAt: 'Oct 2026',
    packaging: 'Collector box, new',
    blurb: 'Limited run of 800 pcs, glossy vinyl with an indigo finish. Height 28 cm.',
    country: 'China',
  },
  'blindbox-pastel': {
    name: 'Blind box “Pastel Monster”',
    category: 'Blind box',
    size: '7–9 cm',
    releaseAt: 'Sep 2026',
    packaging: 'Sealed blind box',
    blurb: 'A random figure from a series of 12 plus 2 secret ones. Height 7–9 cm, PVC.',
    country: 'China',
  },
  'mecha-144': {
    name: 'Mecha model kit “Guardian” 1/144',
    category: 'Model kit',
    size: '1/144 · ~13 cm assembled',
    releaseAt: 'Aug 2026',
    packaging: 'Box, new',
    blurb: 'Detailed kit, 214 parts, movable joints, decals included.',
    country: 'China',
  },
  'plush-mohnatik': {
    name: 'Plush keychain “Fuzzball”',
    category: 'Plush',
    size: '12 cm',
    releaseAt: 'Nov 2026',
    packaging: 'Brand tag, new',
    blurb: 'Viral monster keychain with a ring. Height 12 cm, hypoallergenic plush.',
    country: 'China',
  },
  'statue-17': {
    name: 'Statue “Dancing with the Wind” 1/7',
    category: 'Statue',
    size: '1/7 · 24 cm',
    releaseAt: 'Q1 2027 · pre-order',
    packaging: 'Collector box, new',
    blurb: 'Premium 24 cm resin statue, hand-painted, numbered base.',
    country: 'China',
  },
  'tin-robot': {
    name: 'Retro robot “Tin Can 60”',
    category: 'Retro',
    size: '15 cm',
    releaseAt: '2024 reissue',
    packaging: 'Retro box, new',
    blurb: 'Wind-up tin robot built from the licensed 1962 moulds. Red, 15 cm.',
    country: 'China',
  },
  'pm-labubu-macaron': {
    name: 'Labubu “Exciting Macaron” — plush keychain',
    category: 'Blind box',
    size: '~17 cm',
    releaseAt: '2025 · bestseller',
    packaging: 'Sealed blind box',
    blurb:
      'The viral Labubu plush keychain from the Exciting Macaron series. Random colour out of 6 plus a secret one.',
    country: 'China',
  },
  'pm-labubu-haveaseat': {
    name: 'Labubu “Have a Seat” — vinyl plush',
    category: 'Blind box',
    size: '~15 cm',
    releaseAt: '2025',
    packaging: 'Sealed blind box',
    blurb: 'Seated Labubu from the Have a Seat series: vinyl face, soft body. 6 regular plus a secret.',
    country: 'China',
  },
  'pm-labubu-fallinwild': {
    name: 'Labubu “Fall in Wild” — large figure',
    category: 'Art toy',
    size: '~38 cm',
    releaseAt: 'limited drop',
    packaging: 'Collector box, new',
    blurb: 'Large Labubu in an autumn-series costume. Limited release that sells out fast.',
    country: 'China',
  },
  'pm-labubu-cola': {
    name: 'Labubu × Coca-Cola — vinyl figure',
    category: 'Art toy',
    size: '~20 cm',
    releaseAt: '2025 collaboration',
    packaging: 'Collaboration box',
    blurb: 'The Monsters × Coca-Cola collaboration: Labubu with a bottle. Limited run.',
    country: 'China',
  },
  'pm-molly-space400': {
    name: 'Mega Space Molly 400%',
    category: 'Art toy',
    size: '400% format · ~28 cm',
    releaseAt: '2025',
    packaging: 'Collector box, new',
    blurb: 'Space Molly in a spacesuit, 400% format. The flagship of the Mega collection, limited run.',
    country: 'China',
  },
  'pm-molly-birthday': {
    name: 'Molly “My Birthday” — figure',
    category: 'Figure',
    size: '~10 cm',
    releaseAt: '2025',
    packaging: 'Box, new',
    blurb: 'Classic Molly with a birthday cake. PVC, detailed paintwork.',
    country: 'China',
  },
  'pm-skullpanda-warmth': {
    name: 'Skullpanda “Warmth” — blind box',
    category: 'Blind box',
    size: '~8–10 cm',
    releaseAt: '2025 · new',
    packaging: 'Sealed blind box',
    blurb: 'A new Skullpanda series in warm tones: 12 regular figures plus 2 secret ones.',
    country: 'China',
  },
  'pm-dimoo-world': {
    name: 'Dimoo World — figure',
    category: 'Figure',
    size: '~9 cm',
    releaseAt: '2025',
    packaging: 'Box, new',
    blurb: 'The dreamy Dimoo from the core line. PVC, pastel palette.',
    country: 'China',
  },
  'pm-hirono-mime': {
    name: 'Hirono “Mime” — blind box',
    category: 'Blind box',
    size: '~8 cm',
    releaseAt: '2025',
    packaging: 'Sealed blind box',
    blurb: 'A melancholic Hirono from the Mime series. 12 regular plus a secret figure.',
    country: 'China',
  },
  'pm-crybaby-sad': {
    name: 'Crybaby “Sad Club” — plush figure',
    category: 'Plush',
    size: '~18 cm',
    releaseAt: '2025 · new',
    packaging: 'Brand packaging, new',
    blurb: 'The crying Crybaby from the Sad Club series — a soft plush figure with embroidered tears.',
    country: 'China',
  },
  'pm-pucky-festival': {
    name: 'Pucky “Festival” — blind box',
    category: 'Blind box',
    size: '~8 cm',
    releaseAt: 'pre-order · Q1 2027',
    packaging: 'Sealed blind box',
    blurb: 'A new festival series by Pucky. Pre-order: we buy on release day.',
    country: 'China',
  },
  'pm-twinkle-dreamer': {
    name: 'Twinkle Twinkle “Dreamer” — figure',
    category: 'Figure',
    size: '~12 cm',
    releaseAt: 'pre-order · Q1 2027',
    packaging: 'Box, new',
    blurb: 'The starry new Twinkle Twinkle. Pre-order of the limited first run.',
    country: 'China',
  },
}

/** Категории каталога: русский ключ → английская подпись. */
export const CATEGORY_EN: Record<string, string> = {
  'Арт-той': 'Art toy',
  'Блайнд-бокс': 'Blind box',
  'Модель': 'Model kit',
  'Плюш': 'Plush',
  'Статуэтка': 'Statue',
  'Ретро': 'Retro',
  'Фигурка': 'Figure',
}

/** Страны источников — для строки «Источник: магазин, страна». */
export const COUNTRY_EN: Record<string, string> = {
  'Китай': 'China',
  'Япония': 'Japan',
  'США': 'USA',
  'Южная Корея': 'South Korea',
  'Любая': 'Any',
}
