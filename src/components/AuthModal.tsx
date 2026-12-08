import { useState, type FormEvent } from 'react'
import { Eye, EyeOff, X } from 'lucide-react'
import { login, register, type AuthError } from '../lib/auth'
import { useLang } from '../lib/lang'

type Mode = 'login' | 'register'

const ERR_TEXT: Record<AuthError, string> = {
  errName: 'auth.errName',
  errPhone: 'auth.errPhone',
  errLogin: 'auth.errLogin',
  errPass: 'auth.errPass',
  errExists: 'auth.errExists',
  errWrong: 'auth.errWrong',
}

/** Модалка входа и регистрации покупателя. */
export default function AuthModal({
  initialMode = 'login',
  onClose,
}: {
  initialMode?: Mode
  onClose: () => void
}) {
  const { t } = useLang()
  const [mode, setMode] = useState<Mode>(initialMode)
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [loginValue, setLoginValue] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    const res =
      mode === 'register'
        ? await register(name, phone, loginValue, password)
        : await login(loginValue || phone, password)
    setBusy(false)
    if (!res.ok && res.error) setError(t(ERR_TEXT[res.error]))
    else onClose()
  }

  const switchMode = (next: Mode) => {
    setMode(next)
    setError('')
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={t('auth.title')}
    >
      <form
        onSubmit={submit}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92vh] w-full max-w-md overflow-y-auto border border-white/10 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-[19px] font-bold text-ink">
              {mode === 'login' ? t('auth.loginTitle') : t('auth.regTitle')}
            </p>
            <p className="mt-1 text-[12px] leading-relaxed text-steel">{t('auth.sub')}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('modal.close')}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center border border-[#C9CEDA] text-steel transition-colors hover:border-rust hover:text-rust"
          >
            <X size={16} />
          </button>
        </div>

        <div className="mt-4 flex border border-[#C9CEDA]">
          {(['login', 'register'] as Mode[]).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => switchMode(m)}
              aria-pressed={mode === m}
              className={`flex-1 px-3 py-2 text-[12.5px] font-bold transition-colors ${
                mode === m ? 'bg-indigo text-white' : 'bg-white text-steel hover:text-ink'
              }`}
            >
              {m === 'login' ? t('auth.tabLogin') : t('auth.tabRegister')}
            </button>
          ))}
        </div>

        <div className="mt-4 space-y-3">
          {mode === 'register' && (
            <>
              <label className="block">
                <span className="label">{t('auth.name')}</span>
                <input
                  id="auth-name"
                  className="field"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t('auth.namePh')}
                  autoComplete="name"
                />
              </label>
              <label className="block">
                <span className="label">{t('auth.phone')}</span>
                <input
                  id="auth-phone"
                  className="field"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('auth.phonePh')}
                  autoComplete="tel"
                  inputMode="tel"
                />
              </label>
            </>
          )}

          <label className="block">
            <span className="label">{mode === 'register' ? t('auth.login') : t('auth.loginOrPhone')}</span>
            <input
              id="auth-login"
              className="field"
              value={loginValue}
              onChange={(e) => setLoginValue(e.target.value)}
              placeholder={t('auth.loginPh')}
              autoComplete="username"
            />
          </label>

          <label className="block">
            <span className="label">{t('auth.password')}</span>
            <span className="relative block">
              <input
                id="auth-password"
                type={show ? 'text' : 'password'}
                className="field pr-11"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••"
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
              <button
                type="button"
                onClick={() => setShow(!show)}
                aria-label={show ? t('auth.hide') : t('auth.show')}
                className="absolute right-2 top-1/2 inline-flex h-8 w-8 -translate-y-1/2 items-center justify-center text-steel hover:text-indigo"
              >
                {show ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </span>
          </label>
        </div>

        {error && <p className="mt-3 text-[12.5px] font-semibold text-rust">{error}</p>}

        <button type="submit" disabled={busy} className="btn-primary mt-5 w-full disabled:opacity-60">
          {mode === 'login' ? t('auth.submitLogin') : t('auth.submitRegister')}
        </button>

        <p className="mt-3 text-center text-[11px] leading-relaxed text-steel">{t('auth.demo')}</p>
      </form>
    </div>
  )
}
