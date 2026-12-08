import { createContext, useContext } from 'react'

/**
 * Язык и контекст переводов. Здесь нет компонентов — только тип, список языков
 * и хук, поэтому файл не конфликтует с правилом react-refresh/only-export-components.
 * Сам провайдер и словари лежат в i18n.tsx.
 */
export type Lang = 'ru' | 'zh' | 'en' | 'uz'

/** Языки витрины. Порядок = порядок в переключателе: RU → 中文 → EN → UZ. */
export const LANGS: { id: Lang; label: string; short: string }[] = [
  { id: 'ru', label: 'Русский', short: 'RU' },
  { id: 'zh', label: '中文', short: '中文' },
  { id: 'en', label: 'English', short: 'EN' },
  { id: 'uz', label: 'O‘zbekcha', short: 'UZ' },
]

export const LangCtx = createContext<{
  lang: Lang
  setLang: (l: Lang) => void
  t: (key: string, vars?: Record<string, string | number>) => string
  tarr: <T>(key: string) => T
}>({ lang: 'ru', setLang: () => {}, t: (k) => k, tarr: () => undefined as never })

export const useLang = () => useContext(LangCtx)
