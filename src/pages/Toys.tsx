import { useState } from 'react'
import { ArrowRight, ShieldCheck, Receipt, FileCheck } from 'lucide-react'
import Header, { type CatalogPreset } from '../components/Header'
import Catalog from '../components/Catalog'
import ProductModal from '../components/ProductModal'
import CartDrawer from '../components/CartDrawer'
import RequestForm from '../components/RequestForm'
import TrackOrder from '../components/TrackOrder'
import HowItWorks from '../components/HowItWorks'
import TrustSection from '../components/TrustSection'
import AuthModal from '../components/AuthModal'
import SupportChat from '../components/SupportChat'
import CouponBanner from '../components/CouponBanner'
import PopularShops from '../components/PopularShops'
import Reveal from '../components/Reveal'
import { priceFor, fmt, type Product, type UrgencyId } from '../data/products'
import { useCart } from '../lib/store'
import { useCatalog, useSettings } from '../lib/catalog'
import { useLang, LANGS } from '../lib/lang'
import { localizeProduct } from '../lib/l10n'

const CHIP_ICONS = [Receipt, FileCheck, ShieldCheck]

export default function Toys() {
  const [cart, setCart] = useCart()
  const [cartOpen, setCartOpen] = useState(false)
  const [selected, setSelected] = useState<Product | null>(null)
  const [preset, setPreset] = useState<CatalogPreset>({ stock: 'all' })
  const [auth, setAuth] = useState<'login' | 'register' | null>(null)
  const { t, tarr, lang, setLang } = useLang()
  const heroChips = tarr<string[]>('hero.chips')
  const products = useCatalog()
  const settings = useSettings()
  const heroProduct = products.find((p) => p.id === settings.heroProductId) ?? products[0]
  const featured = products.filter((p) => p.limited || p.isNew)

  const addToCart = (p: Product, urgency: UrgencyId) => {
    setCart(
      cart.some((c) => c.productId === p.id)
        ? cart.map((c) => (c.productId === p.id ? { ...c, qty: Math.min(9, c.qty + 1), urgency } : c))
        : [...cart, { productId: p.id, qty: 1, urgency }],
    )
    setSelected(null)
    setCartOpen(true)
  }

  const goCatalog = (next: CatalogPreset) => {
    setPreset({ ...next })
    document.querySelector('#catalog')?.scrollIntoView({ behavior: 'smooth' })
  }

  return (
    <div id="top" className="relative min-h-screen bg-mist font-body text-ink">
      <Header products={products} announcement={settings.announcement} onOpenAuth={setAuth} onOpenCart={() => setCartOpen(true)} onOpenProduct={setSelected} onGoCatalog={goCatalog} />

      {/* Hero — затемнённый переливающийся фон только здесь */}
      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <img src="media/bg-hero.jpg" alt="" className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-deep/85" />
          <div className="shimmer absolute inset-0 opacity-40" />
        </div>
        <div className="absolute -right-40 -top-40 h-[480px] w-[480px] rounded-full bg-lime/15 blur-[120px]" aria-hidden="true" />
        <div className="container-x relative grid items-center gap-12 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
          <Reveal>
          <div>
            <p className="kicker !text-lime">{t('hero.kicker')}</p>
            <h1 className="mt-4 font-display text-[32px] font-bold leading-[1.08] text-white sm:text-[46px] lg:text-[52px]">
              {t('hero.t1')} <span className="text-lime">{t('hero.t2')}</span> {t('hero.t3')}
            </h1>
            <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-white/70 sm:text-[16px]">
              {t('hero.sub')}
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <a href="#catalog" className="btn-lime">
                {t('hero.cta1')}
              </a>
              <a href="#request" className="btn-primary !bg-transparent !text-white ring-1 ring-white/40 hover:!text-lime hover:ring-lime">
                {t('hero.cta2')}
                <ArrowRight size={16} />
              </a>
            </div>
            <ul className="mt-9 grid max-w-lg grid-cols-1 gap-3 sm:grid-cols-3">
              {heroChips.map((text, i) => {
                const Icon = CHIP_ICONS[i] ?? ShieldCheck
                return (
                  <li key={text} className="flex items-center gap-2.5 border border-white/10 bg-white/5 px-3.5 py-3">
                    <Icon size={17} className="shrink-0 text-lime" aria-hidden="true" />
                    <span className="text-[12px] font-semibold leading-snug text-white/80">{text}</span>
                  </li>
                )
              })}
            </ul>
          </div>
          </Reveal>

          <Reveal delay={180}>
          <div className="relative mx-auto w-full max-w-md lg:max-w-none">
            <div className="absolute inset-0 translate-x-4 translate-y-4 border border-lime/30" aria-hidden="true" />
            {heroProduct && (
            <button
              onClick={() => setSelected(heroProduct)}
              className="animate-float relative block w-full cursor-pointer"
              aria-label={t('card.open', { name: localizeProduct(heroProduct, lang).name })}
            >
              <img
                src={heroProduct.image}
                alt={localizeProduct(heroProduct, lang).name}
                className="relative w-full object-cover shadow-2xl shadow-black/60"
              />
              <span className="absolute bottom-4 left-4 bg-deep/90 px-4 py-2.5 text-left backdrop-blur">
                <span className="block text-[11px] font-bold uppercase tracking-wide text-lime">{t('hero.hit')}</span>
                <span className="mt-0.5 block text-[13px] font-bold text-white">{localizeProduct(heroProduct, lang).name}</span>
                <span className="mt-0.5 block font-display text-[16px] font-bold text-lime">
                  {fmt(priceFor(heroProduct).total)} <span className="text-[10.5px] font-semibold text-white/50">{t('hero.landed')}</span>
                </span>
              </span>
            </button>
            )}
          </div>
          </Reveal>
        </div>
      </section>

      {/* Купон с обратным отсчётом */}
      <CouponBanner />

      {/* Featured — лимитки и новинки */}
      <section className="border-b border-[#C9CEDA] bg-deep py-12">
        <div className="container-x">
          <Reveal>
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-[20px] font-bold text-white sm:text-[24px]">
                {t('featured.title')}
              </h2>
            </div>
            <button onClick={() => goCatalog({ stock: 'all' })} className="hidden shrink-0 items-center gap-1.5 text-[13px] font-bold text-lime hover:underline sm:inline-flex">
              {t('featured.all')} <ArrowRight size={14} />
            </button>
          </div>
          <div className="mt-7 flex gap-4 overflow-x-auto pb-2 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {featured.map((p) => (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className="group w-44 shrink-0 border border-white/15 bg-white/5 text-left transition-colors hover:border-lime/70"
              >
                <img src={p.image} alt={localizeProduct(p, lang).name} className="aspect-square w-full object-cover" />
                <div className="p-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-lime">
                    {p.limited ? t('featured.limited') : t('featured.fresh')} · {p.brand}
                  </p>
                  <p className="mt-1 line-clamp-2 text-[12.5px] font-bold leading-snug text-white">{localizeProduct(p, lang).name}</p>
                  <p className="mt-1.5 text-[13px] font-bold text-lime">{fmt(priceFor(p).total)}</p>
                </div>
              </button>
            ))}
          </div>
          </Reveal>
        </div>
      </section>

      {/* Популярные магазины — между «Топ предложения» и каталогом */}
      <PopularShops onOpen={setSelected} />

      {/* Catalog */}
      <section id="catalog" className="scroll-mt-24 py-16 md:py-24">
        <div className="container-x">
          <Reveal>
          <h2 className="font-display text-[26px] font-bold text-ink sm:text-[34px]">
            {t('sec.catalogT')}
          </h2>
          <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-steel">
            {t('sec.catalogSub')}
          </p>
          </Reveal>
          <div className="mt-9">
            <Catalog
              key={`${preset.stock ?? 'all'}-${preset.newOnly ? 'new' : 'all'}`}
              products={products}
              preset={preset}
              onOpen={setSelected}
            />
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how" className="scroll-mt-24 bg-white py-16 md:py-24">
        <div className="container-x">
          <Reveal>
          <p className="kicker">{t('sec.howK')}</p>
          <h2 className="mt-3 font-display text-[26px] font-bold text-ink sm:text-[34px]">
            {t('sec.howT')}
          </h2>
          </Reveal>
          <div className="mt-10">
            <HowItWorks />
          </div>
        </div>
      </section>

      {/* Trust */}
      <section id="trust" className="scroll-mt-24 py-16 md:py-24">
        <div className="container-x">
          <Reveal>
          <p className="kicker">{t('sec.trustK')}</p>
          <h2 className="mt-3 font-display text-[26px] font-bold text-ink sm:text-[34px]">
            {t('sec.trustT')}
          </h2>
          </Reveal>
          <div className="mt-10">
            <TrustSection />
          </div>
        </div>
      </section>

      {/* Sourcing request */}
      <section id="request" className="scroll-mt-24 bg-deep py-16 md:py-24">
        <div className="container-x">
          <Reveal>
          <p className="kicker !text-lime">{t('sec.requestK')}</p>
          <h2 className="mt-3 max-w-2xl font-display text-[26px] font-bold text-white sm:text-[34px]">
            {t('sec.requestT')}
          </h2>
          </Reveal>
          <div className="mt-10">
            <RequestForm />
          </div>
        </div>
      </section>

      {/* Tracking */}
      <section id="track" className="scroll-mt-24 py-16 md:py-24">
        <div className="container-x">
          <Reveal>
          <p className="kicker">{t('sec.trackK')}</p>
          <h2 className="mt-3 font-display text-[26px] font-bold text-ink sm:text-[34px]">
            {t('sec.trackT')}
          </h2>
          <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-steel">
            {t('sec.trackSub')}
          </p>
          </Reveal>
          <div className="mt-8">
            <TrackOrder />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-deep py-12">
        <div className="container-x">
          <div className="grid gap-10 md:grid-cols-[1.3fr_1fr_1fr_1fr]">
            <div>
              <p className="font-display text-[16px] font-bold text-white">
                OW<span className="text-lime">TOYS</span>
              </p>
              <p className="mt-3 max-w-xs text-[12.5px] leading-relaxed text-white/55">
                {t('footer.desc')}
              </p>
            </div>
            <nav aria-label={t('sec.catalogK')}>
              <p className="text-[11px] font-bold uppercase tracking-widest text-lime">{t('footer.shop')}</p>
              <ul className="mt-3 space-y-2 text-[13px] font-semibold text-white/70">
                <li><a href="#catalog" className="hover:text-lime">{t('nav.catalog')}</a></li>
                <li><button onClick={() => goCatalog({ stock: 'all', newOnly: true })} className="hover:text-lime">{t('nav.fresh')}</button></li>
                <li><button onClick={() => goCatalog({ stock: 'preorder' })} className="hover:text-lime">{t('nav.preorder')}</button></li>
                <li><a href="#request" className="hover:text-lime">{t('nav.find')}</a></li>
              </ul>
            </nav>
            <nav aria-label={t('footer.buyers')}>
              <p className="text-[11px] font-bold uppercase tracking-widest text-lime">{t('footer.buyers')}</p>
              <ul className="mt-3 space-y-2 text-[13px] font-semibold text-white/70">
                <li><a href="#how" className="hover:text-lime">{t('footer.how')}</a></li>
                <li><a href="#trust" className="hover:text-lime">{t('footer.shipping')}</a></li>
                <li><a href="#trust" className="hover:text-lime">{t('footer.returns')}</a></li>
                <li><a href="#trust" className="hover:text-lime">{t('footer.faq')}</a></li>
                <li><a href="#track" className="hover:text-lime">{t('footer.track')}</a></li>
              </ul>
            </nav>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-lime">{t('footer.contact')}</p>
              <ul className="mt-3 space-y-2 text-[13px] leading-relaxed text-white/70">
                <li>{t('footer.contactNote')}</li>
                <li>{t('footer.city')}</li>
              </ul>
            </div>
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-white/10 pt-6 text-[12px] font-bold">
            {LANGS.map((l) => (
              <button
                key={l.id}
                onClick={() => setLang(l.id)}
                aria-pressed={lang === l.id}
                className={`border px-2.5 py-1 transition-colors ${
                  lang === l.id
                    ? 'border-lime bg-lime/15 text-lime'
                    : 'border-white/20 text-white/60 hover:border-white/40 hover:text-white'
                }`}
              >
                {l.label}
              </button>
            ))}
          </div>
          <div className="mt-6 border-t border-white/10 pt-6 text-[11.5px] leading-relaxed text-white/40">
            <p>{t('footer.demo')}</p>
            <p className="mt-2">{t('footer.policies')}</p>
            <p className="mt-2">
              <a href="#/admin" className="font-semibold text-white/60 underline-offset-4 hover:text-lime hover:underline">
                Админка витрины
              </a>
            </p>
          </div>
        </div>
      </footer>

      {selected && (
        <ProductModal key={selected.id} p={selected} onClose={() => setSelected(null)} onAdd={addToCart} onSwitch={setSelected} />
      )}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      {auth && <AuthModal initialMode={auth} onClose={() => setAuth(null)} />}
      <SupportChat />
    </div>
  )
}
