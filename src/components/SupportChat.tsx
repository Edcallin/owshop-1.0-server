import { useEffect, useRef, useState } from 'react'
import { MessageCircle, Send, X } from 'lucide-react'
import { autoReply, greetIfEmpty, handoff, markSeen, sendUser, useChat } from '../lib/chat'
import { useLang } from '../lib/lang'
import { useSession } from '../lib/auth'
import { useAutoClose } from '../lib/use-auto-close'
import { startPolling, stopPolling } from '../lib/api'

/** Плавающая кнопка чата поддержки в правом нижнем углу витрины. */
export default function SupportChat() {
  const { t, lang } = useLang()
  const user = useSession()
  const me = user ? { userId: user.id, author: user.name } : undefined
  const { messages, unread } = useChat('user')
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const listRef = useRef<HTMLDivElement>(null)
  // Окно закрывается само, если минуту ничего не происходит
  const idleKey = messages.length * 1000 + text.length
  const secondsLeft = useAutoClose(open, 60, () => setOpen(false), idleKey)

  const openChat = () => {
    setOpen(true)
    greetIfEmpty(lang)
    markSeen('user')
  }

  useEffect(() => {
    if (!open) return
    startPolling(4000)
    return () => stopPolling()
  }, [open])

  useEffect(() => {
    if (open) markSeen('user')
  }, [open, messages.length])

  useEffect(() => {
    if (open && listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight
  }, [open, messages.length])

  const send = (value: string) => {
    const clean = value.trim()
    if (!clean) return
    sendUser(clean, me)
    setText('')
    // Автоответчик отвечает с небольшой паузой, как живой оператор
    window.setTimeout(() => autoReply(clean, lang), 600)
  }

  return (
    <>
      {!open && (
        <button
          onClick={openChat}
          className="fixed bottom-5 right-5 z-40 inline-flex h-14 w-14 items-center justify-center rounded-full bg-lime text-deep shadow-2xl shadow-black/40 transition-transform hover:-translate-y-0.5"
          aria-label={t('chat.title')}
        >
          <MessageCircle size={24} />
          {unread > 0 && (
            <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-rust px-1 text-[11px] font-bold text-white">
              {unread}
            </span>
          )}
        </button>
      )}

      {open && (
        <section
          className="fixed bottom-4 right-4 z-40 flex h-[540px] max-h-[85vh] w-[min(94vw,380px)] flex-col border border-white/10 bg-white shadow-2xl shadow-black/40"
          aria-label={t('chat.title')}
        >
          <header className="flex items-center justify-between gap-3 bg-ink px-4 py-3 text-white">
            <div>
              <p className="text-[13.5px] font-bold">{t('chat.title')}</p>
              <p className="text-[11px] text-white/50">{t('chat.sub')}</p>
            </div>
            <button
              onClick={() => setOpen(false)}
              aria-label={t('chat.closeChat')}
              title={t('chat.closeChat')}
              className="inline-flex h-8 w-8 items-center justify-center text-white/60 hover:text-white"
            >
              <X size={17} />
            </button>
          </header>

          <div ref={listRef} className="flex-1 space-y-2 overflow-y-auto bg-mist px-3 py-3">
            {messages.length === 0 && (
              <p className="mx-auto max-w-[85%] bg-white px-3 py-2 text-center text-[11.5px] text-steel">
                {t('chat.empty')}
              </p>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] px-3 py-2 text-[12.5px] leading-relaxed ${
                    m.role === 'user'
                      ? 'bg-indigo text-white'
                      : m.role === 'admin'
                        ? 'border border-lime/50 bg-white text-ink'
                        : 'bg-white text-ink shadow-sm'
                  }`}
                >
                  {m.role === 'admin' && <span className="mb-0.5 block text-[10px] font-bold uppercase text-lime">{t('chat.admin')}</span>}
                  {m.role === 'bot' && <span className="mb-0.5 block text-[10px] font-bold uppercase text-steel">{t('chat.bot')}</span>}
                  {m.text}
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-1.5 border-t border-[#C9CEDA] bg-white px-3 pt-2.5">
            {[t('chat.qDelivery'), t('chat.qPrice'), t('chat.qTrack')].map((q) => (
              <button
                key={q}
                onClick={() => send(q)}
                className="border border-[#C9CEDA] px-2 py-1 text-[11px] font-semibold text-steel transition-colors hover:border-indigo hover:text-indigo"
              >
                {q}
              </button>
            ))}
            <button
              onClick={() => handoff(lang)}
              className="ml-auto border border-[#C9CEDA] px-2 py-1 text-[11px] font-semibold text-steel transition-colors hover:border-rust hover:text-rust"
            >
              {t('chat.callAdmin')}
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#C9CEDA] bg-white px-3 pt-2 text-[10.5px] text-steel">
            <span>{t('chat.autoClose', { n: secondsLeft })}</span>
            <button
              onClick={() => setOpen(false)}
              className="font-semibold text-steel hover:text-rust"
            >
              {t('chat.closeChat')}
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              send(text)
            }}
            className="flex items-center gap-2 bg-white px-3 py-3"
          >
            <input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={t('chat.placeholder')}
              aria-label={t('chat.placeholder')}
              className="field min-w-0 !py-2 text-[12.5px]"
            />
            <button
              type="submit"
              aria-label={t('chat.send')}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-indigo text-white transition-colors hover:bg-indigo-2"
            >
              <Send size={16} />
            </button>
          </form>
        </section>
      )}
    </>
  )
}
