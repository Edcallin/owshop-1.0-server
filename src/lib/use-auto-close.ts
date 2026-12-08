import { useEffect, useRef, useState } from 'react'

/**
 * Автозакрытие окна после бездействия.
 *
 * Таймер перезапускается при изменении `resetKey` (новое сообщение, ввод текста),
 * поэтому минута считается от последнего действия. Возвращает, сколько секунд
 * осталось — чтобы показать подсказку в интерфейсе.
 */
export function useAutoClose(
  active: boolean,
  seconds: number,
  onClose: () => void,
  resetKey: number,
): number {
  const closeRef = useRef(onClose)
  useEffect(() => {
    closeRef.current = onClose
  }, [onClose])

  const [left, setLeft] = useState(seconds)

  useEffect(() => {
    if (!active) return
    const deadline = Date.now() + seconds * 1000
    const id = window.setInterval(() => {
      const rest = Math.max(0, Math.ceil((deadline - Date.now()) / 1000))
      setLeft(rest)
      if (rest === 0) {
        window.clearInterval(id)
        closeRef.current()
      }
    }, 500)
    return () => window.clearInterval(id)
  }, [active, seconds, resetKey])

  return active ? left : seconds
}
