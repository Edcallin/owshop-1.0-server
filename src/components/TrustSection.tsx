import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useLang } from '../lib/lang'

export default function TrustSection() {
  const [open, setOpen] = useState<number | null>(0)
  const { t, tarr } = useLang()
  const items = tarr<{ q: string; a: string }[]>('trust.items')

  return (
    <div className="mx-auto max-w-3xl">
      {items.map((item, i) => {
        const isOpen = open === i
        return (
          <div key={item.q} className="border-b border-[#C9CEDA]">
            <button
              onClick={() => setOpen(isOpen ? null : i)}
              aria-expanded={isOpen}
              className="flex w-full items-center justify-between gap-4 py-5 text-left"
            >
              <span className="text-[15px] font-bold text-ink">{item.q}</span>
              <ChevronDown
                size={18}
                className={`shrink-0 text-lime transition-transform ${isOpen ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
            {isOpen && (
              <p className="pb-5 text-[13.5px] leading-relaxed text-steel">{item.a}</p>
            )}
          </div>
        )
      })}
      <p className="mt-6 text-[11.5px] leading-relaxed text-steel">
        {t('trust.note')}
      </p>
    </div>
  )
}
