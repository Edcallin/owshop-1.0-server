#!/usr/bin/env node
/**
 * Резервная копия базы.
 *   node scripts/backup.mjs                 # в ./backups
 *   OWTOYS_DATA_DIR=/var/lib/owtoys node scripts/backup.mjs /mnt/backups
 * Хранит последние 30 копий и проверяет, что JSON читается.
 */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, unlinkSync, statSync } from 'node:fs'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.OWTOYS_DATA_DIR || join(here, '..', 'server', 'data')
const OUT_DIR = resolve(process.argv[2] || join(here, '..', 'backups'))
const DB = join(DATA_DIR, 'db.json')
const KEEP = 30

const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
const raw = readFileSync(DB, 'utf8')
const parsed = JSON.parse(raw) // падаем, если файл битый

mkdirSync(OUT_DIR, { recursive: true })
const file = join(OUT_DIR, `db-${stamp}.json`)
writeFileSync(file, raw)

const size = (statSync(file).size / 1024).toFixed(1)
console.log(`копия: ${file} (${size} КБ)`)
console.log(
  `в базе: товаров ${parsed.catalog?.length ?? 0}, пользователей ${parsed.users?.length ?? 0}, ` +
    `заказов ${parsed.orders?.length ?? 0}, заявок ${parsed.requests?.length ?? 0}`,
)

const old = readdirSync(OUT_DIR)
  .filter((f) => f.startsWith('db-') && f.endsWith('.json'))
  .map((f) => ({ f, t: statSync(join(OUT_DIR, f)).mtimeMs }))
  .sort((a, b) => b.t - a.t)
  .slice(KEEP)

for (const item of old) {
  unlinkSync(join(OUT_DIR, item.f))
  console.log('удалена старая копия:', item.f)
}
