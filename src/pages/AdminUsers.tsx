import { useState, type FormEvent } from 'react'
import { CreditCard, KeyRound, Plus, Trash2, Users as UsersIcon } from 'lucide-react'
import { adminCreateUser, adminDeleteUser, adminSetCard, adminSetPassword, useUsers, type CardData } from '../lib/auth'
import { useOrders, useRequests } from '../lib/store'

const fmt = (n: number) => `$${n.toFixed(n % 1 === 0 ? 0 : 2)}`

/** База покупателей: имя, телефон, логин и пароль отдельными полями. */
export default function AdminUsers() {
  const users = useUsers()
  const orders = useOrders()
  const requests = useRequests()
  const [formOpen, setFormOpen] = useState(false)
  const [cardFor, setCardFor] = useState<string | null>(null)

  const stats = (login: string, phone: string) => {
    const keys = [login.toLowerCase(), phone.replace(/\D/g, '')].filter(Boolean)
    const match = (contact: string) => {
      const c = contact.toLowerCase()
      const digits = contact.replace(/\D/g, '')
      return keys.some((k) => k && (c.includes(k) || (k.length >= 9 && digits.includes(k))))
    }
    const userOrders = orders.filter((o) => match(o.customer.contact))
    return {
      orders: userOrders.length,
      spent: userOrders.reduce((a, o) => a + o.total, 0),
      requests: requests.filter((r) => match(r.contact)).length,
    }
  }

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 font-display text-[26px] font-bold">
            <UsersIcon size={22} className="text-indigo" aria-hidden="true" />
            Пользователи
          </h1>
          <p className="mt-1 text-[12.5px] text-steel">
            {users.length} аккаунтов · база этого браузера
          </p>
        </div>
        <button onClick={() => setFormOpen(true)} className="btn-primary !py-2 !text-[12.5px]">
          <Plus size={15} />
          Добавить пользователя
        </button>
      </div>

      <p className="mt-4 border border-lime/40 bg-lime/10 px-4 py-3 text-[11.5px] leading-relaxed text-ink/80">
        <strong className="text-ink">Безопасность.</strong> Пароли хранятся только хешем (sha256 + соль) — увидеть или
        восстановить их нельзя, можно лишь задать новый кнопкой с ключом. От карты хранятся последние 4 цифры, срок,
        держатель и банк: полный номер и CVV не сохраняются (PCI DSS).
      </p>

      <div className="mt-5 overflow-x-auto border border-[#C9CEDA] bg-white">
        <table className="w-full min-w-[900px] text-left text-[12.5px]">
          <thead className="border-b border-[#C9CEDA] bg-mist text-[10.5px] uppercase tracking-wide text-steel">
            <tr>
              <th className="px-3 py-2.5 font-bold">Имя</th>
              <th className="px-3 py-2.5 font-bold">Телефон</th>
              <th className="px-3 py-2.5 font-bold">Логин</th>
              <th className="px-3 py-2.5 font-bold">Пароль</th>
              <th className="px-3 py-2.5 font-bold">Карта</th>
              <th className="px-3 py-2.5 font-bold">Регистрация</th>
              <th className="px-3 py-2.5 font-bold">Заказы</th>
              <th className="px-3 py-2.5 font-bold">Заявки</th>
              <th className="px-3 py-2.5 font-bold">ID</th>
              <th className="px-3 py-2.5 font-bold" />
            </tr>
          </thead>
          <tbody>
            {users.map((u) => {
              const s = stats(u.login, u.phone)
              return (
                <tr key={u.id} className="border-b border-[#C9CEDA] last:border-b-0">
                  <td className="px-3 py-2.5 font-bold">{u.name}</td>
                  <td className="px-3 py-2.5 text-steel">{u.phone || '—'}</td>
                  <td className="px-3 py-2.5 text-steel">{u.login || '—'}</td>
                  <td className="px-3 py-2.5">
                    <span className="font-mono text-[12px] text-steel" title="Пароль хранится только хешем">
                      ••••••
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {u.card ? (
                      <span className="font-mono text-[11.5px] text-steel">•••• {u.card.last4}</span>
                    ) : (
                      <span className="text-steel">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-steel">{u.since || '—'}</td>
                  <td className="px-3 py-2.5">
                    {s.orders ? (
                      <span className="font-semibold text-ink">
                        {s.orders} · {fmt(s.spent)}
                      </span>
                    ) : (
                      <span className="text-steel">—</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-steel">{s.requests || '—'}</td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-steel">{u.id}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex justify-end gap-1">
                      <button
                        onClick={() => {
                          const next = window.prompt('Новый пароль: минимум 8 символов, буквы и цифры', '')
                          if (next && next.length >= 8) void adminSetPassword(u.id, next)
                        }}
                        aria-label={`Сменить пароль ${u.name}`}
                        className="border border-[#C9CEDA] p-1.5 text-steel hover:border-indigo hover:text-indigo"
                      >
                        <KeyRound size={13} />
                      </button>
                      <button
                        onClick={() => setCardFor(u.id)}
                        aria-label={`Карта ${u.name}`}
                        className="border border-[#C9CEDA] p-1.5 text-steel hover:border-indigo hover:text-indigo"
                      >
                        <CreditCard size={13} />
                      </button>
                      <button
                        onClick={() => {
                          if (window.confirm(`Удалить пользователя ${u.name}?`)) adminDeleteUser(u.id)
                        }}
                        aria-label={`Удалить ${u.name}`}
                        className="border border-[#C9CEDA] p-1.5 text-steel hover:border-rust hover:text-rust"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {users.length === 0 && (
          <p className="px-3 py-8 text-center text-[12.5px] text-steel">
            Пока никто не зарегистрировался. Аккаунты появляются здесь после регистрации на витрине.
          </p>
        )}
      </div>

      {formOpen && <NewUserForm onClose={() => setFormOpen(false)} />}
      {cardFor && (
        <CardForm
          userId={cardFor}
          initial={users.find((u) => u.id === cardFor)?.card}
          onClose={() => setCardFor(null)}
        />
      )}
    </div>
  )
}

function CardForm({
  userId,
  initial,
  onClose,
}: {
  userId: string
  initial?: CardData
  onClose: () => void
}) {
  const [number, setNumber] = useState(initial ? `•••• •••• •••• ${initial.last4}` : '')
  const [holder, setHolder] = useState(initial?.holder ?? '')
  const [expiry, setExpiry] = useState(initial?.expiry ?? '')
  const [bank, setBank] = useState(initial?.bank ?? 'Uzcard')
  const [error, setError] = useState('')

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const digits = number.replace(/\D/g, '')
    if (digits.length < 16) return setError('Номер карты — 16 цифр')
    if (!/^\d{2}\/\d{2}$/.test(expiry)) return setError('Срок в формате ММ/ГГ')
    setError('')
    void adminSetCard(userId, {
      last4: digits.slice(-4),
      holder: holder.trim().toUpperCase().slice(0, 40),
      expiry,
      bank,
    })
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4">
      <form onSubmit={(e) => void submit(e)} className="w-full max-w-md border border-[#C9CEDA] bg-white p-5">
        <p className="font-display text-[17px] font-bold">Карта пользователя</p>
        <p className="mt-1 text-[11.5px] leading-relaxed text-steel">
          Демо-поле. Реальные платежи должны идти через платёжного провайдера: номер карты не хранят, CVV не хранят никогда.
        </p>
        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="label">Номер карты</span>
            <input
              className="field font-mono"
              value={number}
              onChange={(e) => setNumber(e.target.value)}
              placeholder="8600 0000 0000 0000"
              inputMode="numeric"
            />
          </label>
          <label className="block">
            <span className="label">Держатель</span>
            <input className="field" value={holder} onChange={(e) => setHolder(e.target.value)} placeholder="AZIZ KARIMOV" />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Срок</span>
              <input className="field" value={expiry} onChange={(e) => setExpiry(e.target.value)} placeholder="09/28" />
            </label>
            <label className="block">
              <span className="label">Банк</span>
              <select className="field" value={bank} onChange={(e) => setBank(e.target.value)}>
                <option>Uzcard</option>
                <option>Humo</option>
                <option>Visa</option>
                <option>Mastercard</option>
                <option>Другой</option>
              </select>
            </label>
          </div>
        </div>
        {error && <p className="mt-3 text-[12px] font-semibold text-rust">{error}</p>}
        <div className="mt-5 flex items-center gap-3">
          <button type="submit" className="btn-primary">Сохранить</button>
          {initial && (
            <button
              type="button"
              onClick={() => {
                adminSetCard(userId, null)
                onClose()
              }}
              className="text-[12px] font-semibold text-steel hover:text-rust"
            >
              Удалить карту
            </button>
          )}
          <button type="button" onClick={onClose} className="ml-auto text-[12.5px] font-semibold text-steel hover:text-ink">
            Отмена
          </button>
        </div>
      </form>
    </div>
  )
}

function NewUserForm({ onClose }: { onClose: () => void }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [login, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    const res = await adminCreateUser(name, phone, login, password)
    if (!res.ok) {
      setError(
        res.error === 'errName'
          ? 'Имя — минимум 2 символа'
          : res.error === 'errPhone'
            ? 'Телефон — минимум 9 цифр'
            : res.error === 'errLogin'
              ? 'Логин — почта или @ник'
              : res.error === 'errPass'
                ? 'Пароль — минимум 8 символов, буквы и цифры'
                : 'Такой логин уже занят',
      )
      return
    }
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/70 p-4">
      <form onSubmit={(e) => void submit(e)} className="w-full max-w-md border border-[#C9CEDA] bg-white p-5">
        <p className="font-display text-[17px] font-bold">Новый пользователь</p>
        <div className="mt-4 space-y-3">
          <label className="block">
            <span className="label">Имя</span>
            <input className="field" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block">
            <span className="label">Телефон</span>
            <input className="field" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998 90 000 00 00" />
          </label>
          <label className="block">
            <span className="label">Логин (почта или @ник)</span>
            <input className="field" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="you@mail.com" />
          </label>
          <label className="block">
            <span className="label">Пароль</span>
            <input className="field" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="минимум 8 символов, буквы и цифры" />
          </label>
        </div>
        {error && <p className="mt-3 text-[12px] font-semibold text-rust">{error}</p>}
        <div className="mt-5 flex items-center gap-3">
          <button type="submit" className="btn-primary">Создать</button>
          <button type="button" onClick={onClose} className="text-[12.5px] font-semibold text-steel hover:text-ink">
            Отмена
          </button>
        </div>
      </form>
    </div>
  )
}
