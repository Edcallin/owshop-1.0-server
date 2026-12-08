import { useEffect } from 'react'
import { useLocation } from 'react-router'
import Toys from './pages/Toys'
import Admin from './pages/Admin'
import { useLang } from './lib/lang'
import { track } from './lib/analytics'

/**
 * Версия 1.0 — тестовый запуск: одна витрина OWTOYS + админка.
 * `/admin` — панель управления каталогом, заказами и аналитикой.
 */

/**
 * HashRouter использует хэш как маршрут, поэтому обычные ссылки вида
 * `<a href="#track">` уводят на другой маршрут вместо прокрутки к секции.
 * Перехватываем такие клики и прокручиваем страницу, не меняя адрес.
 */
function useSmoothAnchors() {
  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null
      const link = target?.closest?.('a[href^="#"]') as HTMLAnchorElement | null
      if (!link) return
      const href = link.getAttribute('href') ?? ''
      if (href.length < 2 || href.startsWith('#/')) return
      const section = document.getElementById(href.slice(1))
      if (!section) return
      event.preventDefault()
      section.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    document.addEventListener('click', onClick)
    return () => document.removeEventListener('click', onClick)
  }, [])
}

function useDocumentTitle(pathname: string) {
  const { t, lang } = useLang()
  useEffect(() => {
    document.title = pathname.startsWith('/admin') ? 'Админка — OWTOYS 1.0' : t('titles.toys')
  }, [t, lang, pathname])
}

export default function App() {
  const { pathname } = useLocation()
  const isAdmin = pathname.startsWith('/admin')

  useSmoothAnchors()
  useDocumentTitle(pathname)

  // Просмотр витрины — событие аналитики (один раз за монтирование страницы)
  useEffect(() => {
    if (!isAdmin) track('view')
  }, [isAdmin])

  return isAdmin ? <Admin /> : <Toys />
}
