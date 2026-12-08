/** Структурный лог в stdout: строки JSON, удобно для journald и облачных логов. */
const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 }
const MIN = LEVELS[process.env.LOG_LEVEL] ?? LEVELS.info

export function log(level, event, fields = {}) {
  if ((LEVELS[level] ?? 20) < MIN) return
  const line = JSON.stringify({ t: new Date().toISOString(), level, event, ...fields })
  if (level === 'error') console.error(line)
  else if (level === 'warn') console.warn(line)
  else console.log(line)
}
