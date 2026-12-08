import { useEffect, useState } from 'react'
import { api, refresh, useSnapshot, getSnapshot, type ChatMessage } from './api'
import type { Lang } from './lang'

/**
 * Чат поддержки через сервер: покупатель пишет на витрине, автоответчик
 * отвечает на частые вопросы, администратор видит диалог в панели и отвечает.
 * Гостю выдаётся постоянный threadId, залогиненному — его id аккаунта.
 */
export type ChatRole = 'user' | 'bot' | 'admin'
export type { ChatMessage }

/** Кому принадлежит обращение: последний покупатель, писавший в чат. */
export interface ChatAuthor {
  userId?: string
  author?: string
}

const SEEN_USER = 'owtoys_chat_seen_user'
const SEEN_ADMIN = 'owtoys_chat_seen_admin'
const EVENT = 'owtoys-chat'

export function readChat(): ChatMessage[] {
  return getSnapshot().chat
}

const post = async (role: ChatRole, text: string, author?: ChatAuthor) => {
  try {
    await api('/chat', 'POST', { text: text.slice(0, 1000), role, author: author?.author })
    await refresh()
  } catch {
    /* сеть недоступна — сообщение не ушло */
  }
  window.dispatchEvent(new Event(EVENT))
}

export const sendUser = (text: string, author?: ChatAuthor) => post('user', text, author)
export const sendAdmin = async (text: string, threadId: string) => {
  await api('/admin/chat', 'POST', { text, threadId })
  await refresh()
  window.dispatchEvent(new Event(EVENT))
}

/** Последний покупатель, который писал в чат. */
export function lastAuthor(messages: ChatMessage[]): ChatAuthor | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const m = messages[i]
    if (m.role === 'user') return { userId: m.userId ?? undefined, author: m.author }
  }
  return null
}
export const answers: Record<Lang, Record<'greeting' | 'delivery' | 'price' | 'track' | 'payment' | 'fallback' | 'handoff', string>> = {
  ru: {
    greeting: 'Здравствуйте! Я автоматический помощник OWTOYS. Спросите про доставку, цену или статус заказа — или напишите администратору.',
    delivery: 'Доставка в Ташкент — 2–4 недели после подтверждения оффера. Ускоренно: ~1 неделя и ~3 дня. Точный срок — в карточке товара.',
    price: 'Цена «под ключ» считается сразу: товар + сбор 15% (мин. $5) + доставка по весу + пошлина. Раскладка построчно — в карточке товара.',
    track: 'Статус заказа — в разделе «Отследить заказ»: введите номер OW-… и увидите 8 этапов от заявки до выдачи.',
    payment: 'Оплата — только после подтверждения оффера. Сначала мы проверяем наличие и присылаем финальную цену.',
    fallback: 'Пока не понял вопрос. Спросите про доставку, цену, оплату или статус заказа — либо оставьте сообщение администратору, он ответит здесь.',
    handoff: 'Передал администратору — ответ придёт в этот чат.',
  },
  en: {
    greeting: 'Hi! I am the OWTOYS auto assistant. Ask about delivery, price or order status — or leave a message for the admin.',
    delivery: 'Delivery to Tashkent takes 2–4 weeks after the offer is confirmed. Faster tiers: ~1 week and ~3 days. Exact timing is on the product card.',
    price: 'The all-inclusive price is calculated up front: item + 15% fee (min. $5) + delivery by weight + duty. See the line-by-line breakdown on the product card.',
    track: 'Order status is in the “Track order” section: enter OW-… and see 8 stages from request to handover.',
    payment: 'Payment only after the offer is confirmed. First we check availability and send the final price.',
    fallback: 'I did not catch that. Ask about delivery, price, payment or order status — or leave a message for the admin.',
    handoff: 'Sent to the admin — the reply will appear in this chat.',
  },
  zh: {
    greeting: '您好！我是 OWTOYS 自动助手。可以问配送、价格或订单状态，也可以留言给管理员。',
    delivery: '确认报价后，塔什干配送约 2–4 周；加急约 1 周或 3 天。准确时效见商品卡。',
    price: '到手价即时计算：商品 + 15% 服务费（最低 $5）+ 按重量运费 + 关税，明细在商品卡中。',
    track: '订单状态在「订单追踪」：输入 OW-… 编号，可看到从下单到交付的 8 个阶段。',
    payment: '确认报价后才付款：我们先进货源确认库存，再发送最终价格。',
    fallback: '没太理解。可以问配送、价格、付款或订单状态，也可以留言给管理员。',
    handoff: '已转给管理员，回复会出现在这里。',
  },
  uz: {
    greeting: 'Assalomu alaykum! Men OWTOYS avto-yordamchisiman. Yetkazish, narx yoki buyurtma holati haqida so‘rang — yoki administratorga xabar qoldiring.',
    delivery: 'Toshkentga yetkazish taklif tasdiqlangandan 2–4 hafta. Tezlashtirilgan: ~1 hafta va ~3 kun. Aniq muddat kartochkada.',
    price: '“Hammasi ichida” narx darhol hisoblanadi: tovar + 15% xizmat haqi (min. $5) + vazn bo‘yicha yetkazish + boj. Taqsimot kartochkada.',
    track: 'Buyurtma holati — “Buyurtmani kuzatish” bo‘limida: OW-… raqamini kiriting, 8 bosqichni ko‘rasiz.',
    payment: 'To‘lov faqat taklif tasdiqlangandan keyin. Avval mavjudlikni tekshiramiz va yakuniy narxni yuboramiz.',
    fallback: 'Savolni tushunmadim. Yetkazish, narx, to‘lov yoki buyurtma holati haqida so‘rang — yoki administratorga xabar qoldiring.',
    handoff: 'Administratorga yuborildi — javob shu chatda keladi.',
  },
}
const pick = (text: string, lang: Lang): string => {
  const a = answers[lang] ?? answers.ru
  const t = text.toLowerCase()
  if (/доставк|срок|delivery|shipping|yetkaz|muddat|配送|运费/.test(t)) return a.delivery
  if (/цен|стоим|price|cost|narx|价格|多少钱|narxi/.test(t)) return a.price
  if (/заказ|статус|order|status|buyurtma|订单|где мой/.test(t)) return a.track
  if (/оплат|payment|pay|to‘lov|tolov|付款|支付/.test(t)) return a.payment
  return a.fallback
}

/** Ответ автоответчика: вызывается после сообщения покупателя. */
export function autoReply(message: string, lang: Lang) {
  void post('bot', pick(message, lang))
}

export function handoff(lang: Lang) {
  void post('bot', (answers[lang] ?? answers.ru).handoff)
}

export function greetIfEmpty(lang: Lang) {
  if (readChat().length === 0) void post('bot', (answers[lang] ?? answers.ru).greeting)
}

const readSeen = (key: string): number => Number(localStorage.getItem(key) ?? 0) || 0

export function markSeen(kind: 'user' | 'admin') {
  localStorage.setItem(kind === 'user' ? SEEN_USER : SEEN_ADMIN, String(Date.now()))
  window.dispatchEvent(new Event(EVENT))
}

export function useChat(kind: 'user' | 'admin'): { messages: ChatMessage[]; unread: number } {
  const snapshot = useSnapshot()
  const [tick, setTick] = useState(0)

  useEffect(() => {
    const sync = () => setTick((n) => n + 1)
    window.addEventListener(EVENT, sync)
    window.addEventListener('storage', sync)
    return () => {
      window.removeEventListener(EVENT, sync)
      window.removeEventListener('storage', sync)
    }
  }, [])

  // Админка видит все диалоги одной лентой, покупатель — только свой
  const messages = kind === 'admin' && snapshot.threads
    ? snapshot.threads.flatMap((t) => t.messages).sort((a, b) => a.at - b.at)
    : snapshot.chat

  const seen = readSeen(kind === 'user' ? SEEN_USER : SEEN_ADMIN) + tick * 0
  const unread = messages.filter((m) => m.at > seen && m.role !== (kind === 'user' ? 'user' : 'admin')).length

  return { messages, unread }
}