#!/usr/bin/env node
/**
 * Восстановление базы из копии. Сервер должен быть остановлен.
 *   node scripts/restore.mjs backups/db-2026-12-08T10-00-00.json
 * Перед заменой текущая база сохраняется рядом как db.json.before-restore.
 */
import { readFileSync, writeFileSync, copyFileSync, existsSync, mkdirSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.OWTOYS_DATA_DIR || join(here, '..', 'server', 'data')
const DB = join(DATA_DIR, 'db.json')
const source = process.argv[2]

if (!source) {
  console.error('Укажите файл копии: node scripts/restore.mjs backups/db-....json')
  process.exit(1)
}
if (!existsSync(source)) {
  console.error('Файл не найден:', source)
  process.exit(1)
}

const raw = readFileSync(resolve(source), 'utf8')
const parsed = JSON.parse(raw)
if (!Array.isArray(parsed.catalog) || !Array.isArray(parsed.users)) {
  console.error('Это не похоже на базу OWTOYS: нет catalog/users')
  process.exit(1)
}

mkdirSync(DATA_DIR, { recursive: true })
if (existsSync(DB)) {
  copyFileSync(DB, `${DB}.before-restore`)
  console.log('текущая база сохранена:', `${DB}.before-restore`)
}
writeFileSync(DB, raw)
console.log('восстановлено:', DB)
console.log(
  `товаров ${parsed.catalog.length}, пользователей ${parsed.users.length}, ` +
    `заказов ${parsed.orders?.length ?? 0}, заявок ${parsed.requests?.length ?? 0}`,
)
console.log('Теперь запустите сервер заново.')
