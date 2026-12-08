// Безопасная работа с localStorage: браузер может запретить хранилище
// (Safari «блокировать все cookie», встроенные браузеры, iframe), а квота может
// закончиться. Ни один из этих случаев не должен ронять сайт.

export function readRaw(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  } catch {
    return null
  }
}

export function writeRaw(key: string, value: string): boolean {
  try {
    window.localStorage.setItem(key, value)
    return true
  } catch {
    return false
  }
}

export function removeRaw(key: string) {
  try {
    window.localStorage.removeItem(key)
  } catch {
    /* хранилище недоступно — удалять нечего */
  }
}

export function readJsonArray<T>(key: string, isValid: (item: unknown) => item is T): T[] {
  const raw = readRaw(key)
  if (!raw) return []
  try {
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter(isValid) : []
  } catch {
    return []
  }
}

export function readJsonString(key: string): string | null {
  return readRaw(key)
}

export function storageAvailable(): boolean {
  const probe = '__owshop_probe__'
  const ok = writeRaw(probe, '1')
  removeRaw(probe)
  return ok
}
