import { Search, ShieldCheck, ShoppingBag, PackageCheck } from 'lucide-react'
import Reveal from './Reveal'
import { useLang } from '../lib/lang'

const ICONS = [Search, ShieldCheck, ShoppingBag, PackageCheck]

export default function HowItWorks() {
  const { tarr } = useLang()
  const steps = tarr<{ en: string; ru: string; text: string }[]>('how')

  return (
    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((s, i) => {
        const Icon = ICONS[i] ?? Search
        return (
          <Reveal key={s.en} delay={i * 100}>
          <article className="relative h-full border border-[#C9CEDA] bg-mist p-6">
            <span className="font-display text-[13px] font-bold tracking-[0.2em] text-lime">
              {s.en}
            </span>
            <div className="mt-4 flex items-center justify-between">
              <Icon size={26} className="text-indigo" aria-hidden="true" />
              <span className="font-display text-[26px] font-bold text-indigo-3">0{i + 1}</span>
            </div>
            <h3 className="mt-4 text-[15px] font-bold text-ink">{s.ru}</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-steel">{s.text}</p>
          </article>
          </Reveal>
        )
      })}
    </div>
  )
}
