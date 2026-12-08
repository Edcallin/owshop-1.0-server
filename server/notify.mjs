/**
 * Уведомления о заказах и сообщениях.
 *
 * Работают через обычный HTTPS POST, без пакетов:
 *  - Telegram Bot API (TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID)
 *  - произвольный вебхук (WEBHOOK_URL), например Slack/Discord/n8n
 *
 * Если ничего не настроено — просто пишем событие в лог.
 */
import { log } from './logger.mjs'

const TOKEN = process.env.TELEGRAM_BOT_TOKEN || ''
const CHAT = process.env.TELEGRAM_CHAT_ID || ''
const WEBHOOK = process.env.WEBHOOK_URL || ''

async function sendTelegram(text) {
  if (!TOKEN || !CHAT) return
  try {
    await fetch(`https://api.telegram.org/bot${TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: CHAT, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    })
  } catch (err) {
    log('warn', 'telegram_failed', { error: err?.message })
  }
}

async function sendWebhook(payload) {
  if (!WEBHOOK) return
  try {
    await fetch(WEBHOOK, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    })
  } catch (err) {
    log('warn', 'webhook_failed', { error: err?.message })
  }
}

export function notify(type, text, data = {}) {
  log('info', 'notify', { type })
  void sendTelegram(`<b>${type}</b>\n${text}`)
  void sendWebhook({ type, text, at: new Date().toISOString(), ...data })
}

export const notificationsEnabled = Boolean((TOKEN && CHAT) || WEBHOOK)
