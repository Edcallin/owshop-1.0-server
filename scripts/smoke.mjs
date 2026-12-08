#!/usr/bin/env node
/**
 * Проверка живого сайта после деплоя: health, каталог, bootstrap, защита админки.
 *   node scripts/smoke.mjs https://owtoys.uz
 *   SMOKE_ADMIN_PASSWORD=… node scripts/smoke.mjs http://localhost:4000
 */
const BASE = (process.argv[2] || process.env.SMOKE_URL || 'http://127.0.0.1:4000').replace(/\/$/, '')
const ADMIN = process.env.SMOKE_ADMIN_PASSWORD || ''

let failed = 0
const ok = (name, cond, extra = '') => {
  console.log(`${cond ? '✓' : '✗'} ${name}${extra ? ' — ' + extra : ''}`)
  if (!cond) failed += 1
}

const call = async (path, init) => {
  const res = await fetch(`${BASE}${path}`, { redirect: 'manual', ...init })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = null
  }
  return { status: res.status, data, text, headers: res.headers }
}

const main = async () => {
  const health = await call('/api/health')
  ok('сервер отвечает', health.status === 200 && health.data?.ok === true)

  const index = await call('/')
  ok('главная страница отдаётся', index.status === 200 && /OWTOYS/.test(index.text))
  ok('CSP включён', Boolean(index.headers.get('content-security-policy')))
  ok('X-Frame-Options: DENY', index.headers.get('x-frame-options') === 'DENY')

  const boot = await call('/api/bootstrap')
  ok('каталог приходит', boot.status === 200 && Array.isArray(boot.data?.catalog) && boot.data.catalog.length > 0)

  const adminGuard = await call('/api/admin/users')
  ok('админка закрыта без входа', adminGuard.status === 401)

  const badLogin = await call('/api/admin/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ password: 'definitely-wrong' }),
  })
  ok('неверный пароль админки отклонён', badLogin.status === 401)

  if (ADMIN) {
    const login = await call('/api/admin/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password: ADMIN }),
    })
    ok('вход в админку работает', login.status === 200)
    const cookie = login.headers.get('set-cookie')?.split(';')[0] ?? ''
    const users = await call('/api/admin/users', { headers: { cookie } })
    ok('админка отдаёт данные', users.status === 200)
  } else {
    console.log('· SMOKE_ADMIN_PASSWORD не задан — проверка входа в админку пропущена')
  }

  console.log(failed ? `\nПроблем: ${failed}` : '\nВсе проверки пройдены')
  process.exit(failed ? 1 : 0)
}

main().catch((err) => {
  console.error('Ошибка проверки:', err.message)
  process.exit(1)
})
