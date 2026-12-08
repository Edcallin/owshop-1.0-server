import { useRef, useState } from 'react'
import { Send, CheckCircle2, ImagePlus, X } from 'lucide-react'
import { addRequest, nextId, useRequests } from '../lib/store'
import { useLang } from '../lib/lang'
import { localeOf } from '../lib/l10n'
import { track } from '../lib/analytics'

type FormState = { title: string; brand: string; series: string; variant: string; link: string; comment: string; country: string; contact: string }

export default function RequestForm() {
  const requests = useRequests()
  const { t, tarr, lang } = useLang()
  const countries = tarr<string[]>('req.countries')
  const emptyForm: FormState = { title: '', brand: '', series: '', variant: '', link: '', comment: '', country: countries[0], contact: '' }

  const [form, setForm] = useState<FormState>(emptyForm)
  const [imageName, setImageName] = useState('')
  const [error, setError] = useState('')
  const [done, setDone] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const set = (k: keyof FormState) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value })

  const submit = () => {
    if (form.title.trim().length < 3) return setError(t('req.errTitle'))
    if (!form.contact.trim() || form.contact.trim().length < 5) return setError(t('req.errContact'))
    const id = nextId('REQ')
    addRequest({ id, createdAt: new Date().toLocaleString(localeOf(lang)), imageName, ...form })
    track('request')
    setDone(id)
    setError('')
  }

  const reset = () => {
    setDone(null)
    setForm(emptyForm)
    setImageName('')
  }

  return (
    <div className="grid gap-10 lg:grid-cols-[1.1fr_1fr]">
      <div className="border border-white/15 bg-white/5 p-6 md:p-8">
        {done ? (
          <div className="py-10 text-center">
            <CheckCircle2 size={52} className="mx-auto text-lime" aria-hidden="true" />
            <h4 className="mt-4 font-display text-[18px] font-semibold text-white">{t('req.doneTitle', { id: done })}</h4>
            <p className="mx-auto mt-3 max-w-sm text-[13.5px] leading-relaxed text-white/70">
              {t('req.doneSub', { contact: form.contact })}
            </p>
            <button onClick={reset} className="btn-lime mt-6">
              {t('req.again')}
            </button>
          </div>
        ) : (
          <>
            <h3 className="font-display text-[18px] font-semibold text-white">{t('req.title')}</h3>
            <p className="mt-2 text-[13px] leading-relaxed text-white/70">
              {t('req.sub')}
            </p>
            <div className="mt-6 space-y-4">
              <div>
                <label className="label !text-white/60" htmlFor="req-title">{t('req.name')}</label>
                <input id="req-title" className="field" placeholder={t('req.namePh')} value={form.title} onChange={set('title')} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label !text-white/60" htmlFor="req-brand">{t('req.brand')}</label>
                  <input id="req-brand" className="field" placeholder={t('req.brandPh')} value={form.brand} onChange={set('brand')} />
                </div>
                <div>
                  <label className="label !text-white/60" htmlFor="req-series">{t('req.series')}</label>
                  <input id="req-series" className="field" placeholder={t('req.seriesPh')} value={form.series} onChange={set('series')} />
                </div>
              </div>
              <div>
                <label className="label !text-white/60" htmlFor="req-variant">{t('req.variant')}</label>
                <input id="req-variant" className="field" placeholder={t('req.variantPh')} value={form.variant} onChange={set('variant')} />
              </div>
              <div>
                <label className="label !text-white/60" htmlFor="req-link">{t('req.link')}</label>
                <input id="req-link" className="field" placeholder="https://…" value={form.link} onChange={set('link')} />
              </div>
              <div>
                <span className="label !text-white/60">{t('req.photo')}</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => setImageName(e.target.files?.[0]?.name ?? '')}
                />
                {imageName ? (
                  <div className="flex items-center justify-between border border-white/20 bg-white/5 px-3.5 py-2.5">
                    <span className="truncate text-[13px] text-white/80">{imageName}</span>
                    <button onClick={() => { setImageName(''); if (fileRef.current) fileRef.current.value = '' }} aria-label={t('req.photoRemove')} className="ml-3 text-white/50 hover:text-lime">
                      <X size={15} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => fileRef.current?.click()}
                    className="flex w-full items-center justify-center gap-2 border border-dashed border-white/25 px-4 py-3 text-[13px] font-semibold text-white/60 transition-colors hover:border-lime/60 hover:text-lime"
                  >
                    <ImagePlus size={16} />
                    {t('req.photoBtn')}
                  </button>
                )}
                <p className="mt-1 text-[11px] text-white/40">
                  {t('req.photoNote')}
                </p>
              </div>
              <div>
                <label className="label !text-white/60" htmlFor="req-comment">{t('req.comment')}</label>
                <textarea id="req-comment" className="field min-h-20" placeholder={t('req.commentPh')} value={form.comment} onChange={set('comment')} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label !text-white/60" htmlFor="req-country">{t('req.country')}</label>
                  <select id="req-country" className="field" value={form.country} onChange={set('country')}>
                    {countries.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label !text-white/60" htmlFor="req-contact">{t('req.contact')}</label>
                  <input id="req-contact" className="field" placeholder={t('cart.contactPh')} value={form.contact} onChange={set('contact')} />
                </div>
              </div>
              {error && <p className="text-[12.5px] font-semibold text-lime" role="alert">{error}</p>}
              <button onClick={submit} className="btn-lime w-full sm:w-auto">
                <Send size={16} />
                {t('req.submit')}
              </button>
            </div>
          </>
        )}
      </div>

      <div>
        <h3 className="text-[14px] font-bold uppercase tracking-wider text-lime">{t('req.listTitle')}</h3>
        {requests.length === 0 ? (
          <p className="mt-4 border border-dashed border-white/20 px-5 py-8 text-center text-[13px] text-white/50">
            {t('req.listEmpty')}
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {requests.map((r) => (
              <li key={r.id} className="border border-white/15 bg-white/5 px-5 py-4">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-display text-[13px] font-semibold text-lime">{r.id}</span>
                  <span className="text-[11px] text-white/50">{r.createdAt}</span>
                </div>
                <p className="mt-1.5 text-[13.5px] font-semibold text-white">{r.title}</p>
                <p className="mt-1 text-[12px] text-white/60">
                  {[r.brand, r.series].filter(Boolean).join(' · ') || t('req.brandUnknown')} · {t('req.source')}{' '}
                  {r.country} · <span className="font-bold text-lime">{t('req.statusOpen')}</span>
                </p>
              </li>
            ))}
          </ul>
        )}
        <p className="mt-5 text-[11.5px] leading-relaxed text-white/45">
          {t('req.note')}
        </p>
      </div>
    </div>
  )
}
