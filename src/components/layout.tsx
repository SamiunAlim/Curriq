import { Bot, Building2, ChevronDown, GraduationCap, LayoutDashboard, Menu, Radar, Settings, ShieldCheck, SlidersHorizontal, School } from 'lucide-react'
import { Suspense, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Dialog } from '@/components/ui/dialog'
import { Select } from '@/components/ui/field'
import { PageSkeleton } from '@/components/ui/skeleton'
import { setLanguage } from '@/i18n'
import { PERSONAS } from '@/lib/session'
import type { Role } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ErrorBoundary } from './error-boundary'
import { usePersonaName, useSession } from './session'
import { Tour } from './tour'

const MENU = [
  { key: 'nav.groupProduct', links: [['/app', 'dashboard'], ['/app/demand', 'demand'], ['/app/programs', 'programs'], ['/app/programs/cse/recommendations', 'recs'], ['/app/coach', 'coach'], ['/app/outcomes', 'outcomes'], ['/app/employers', 'employers'], ['/app/settings', 'settings'], ['/admin', 'admin']] },
  { key: 'nav.groupDemo', links: [['/demo-user', 'demoUser'], ['/demo-admin', 'demoAdmin'], ['/features', 'features']] },
  { key: 'nav.groupTrust', links: [['/audit', 'audit'], ['/data', 'data'], ['/security', 'security'], ['/architecture', 'architecture'], ['/docs', 'docs']] },
  { key: 'nav.groupAbout', links: [['/', 'home'], ['/presentation', 'presentation'], ['/pitchdeck', 'pitchdeck'], ['/launch', 'launch']] },
] as const

export const Logo = () => <span className="inline-flex items-center gap-2 font-display text-2xl leading-none"><img src="/favicon.svg" alt="" width="28" height="28" />estudios</span>

export function LanguageToggle({ className }: { className?: string }) {
  const { t, i18n } = useTranslation()
  const next = i18n.language === 'bn' ? 'en' : 'bn'
  return <button type="button" lang={next} data-testid="lang" aria-label={`${t('nav.languageShort')}. ${t('nav.language')}`} onClick={() => void setLanguage(next)} className={cn('min-h-11 rounded-full border border-field bg-white px-4 text-sm font-semibold hover:border-brand', className)}>{t('nav.languageShort')}</button>
}

function Header() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => setOpen(false), [pathname])
  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-paper/95 backdrop-blur">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">{t('common.skip')}</a>
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Link to="/" aria-label="estudios" className="mr-auto inline-flex min-h-11 items-center">{<Logo />}</Link>
        <nav aria-label={t('nav.menu')} className="hidden items-center lg:flex">
          {(['/app', '/features', '/docs', '/pitchdeck'] as const).map((to) => <NavLink key={to} to={to} className={({ isActive }) => cn('inline-flex min-h-11 items-center rounded-full px-4 text-sm font-medium hover:bg-cream', isActive && 'text-brand underline decoration-2 underline-offset-8')}>{t(to === '/app' ? 'nav.openApp' : `nav.${to.slice(1)}`)}</NavLink>)}
        </nav>
        <LanguageToggle />
        <Button variant="outline" onClick={() => setOpen(true)} aria-haspopup="dialog" data-testid="menu" className="px-4"><Menu aria-hidden /><span className="hidden sm:inline">{t('nav.menu')}</span><span className="sr-only sm:hidden">{t('nav.menu')}</span></Button>
      </div>
      <Dialog open={open} onOpenChange={setOpen} title={t('nav.menu')} side>
        <nav className="grid gap-5">{MENU.map((g) => <div key={g.key}><p className="text-sm font-semibold text-muted">{t(g.key)}</p><ul className="mt-1">{g.links.map(([to, k]) => <li key={to}><Link to={to} onClick={() => setOpen(false)} className="flex min-h-11 items-center rounded-lg px-2 font-medium hover:bg-cream">{t(`nav.${k}`)}</Link></li>)}</ul></div>)}</nav>
      </Dialog>
    </header>
  )
}
function Footer() {
  const { t } = useTranslation()
  return (
    <footer className="no-print on-dark mt-auto bg-brand-dark text-white">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-8 text-sm sm:px-6 md:grid-cols-[1fr_auto]">
        <div className="max-w-xl"><p className="font-display text-2xl">estudios</p><p className="mt-2 text-white/85">{t('footer.about')}</p><p className="text-white/85">{t('footer.draft')}</p></div>
        <nav aria-label={t('nav.groupTrust')} className="flex flex-wrap gap-x-2">{(['features', 'security', 'data', 'audit', 'docs'] as const).map((k) => <Link key={k} to={`/${k}`} className="inline-flex min-h-11 items-center px-2 underline-offset-4 hover:underline">{t(`nav.${k}`)}</Link>)}</nav>
      </div>
    </footer>
  )
}
function ScrollTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (!hash) { window.scrollTo({ top: 0, behavior: 'instant' }); return }
    let tries = 0
    const find = () => { const el = document.getElementById(hash.slice(1)); if (el) el.scrollIntoView(); else if (tries++ < 20) timer = window.setTimeout(find, 100) }
    let timer = window.setTimeout(find, 50)
    return () => clearTimeout(timer)
  }, [pathname, hash])
  return null
}
export function RootLayout() {
  const { pathname } = useLocation()
  return <div className="flex min-h-dvh flex-col"><ScrollTop /><Header /><main id="main" tabIndex={-1} className="flex-1 outline-none"><ErrorBoundary at={pathname}><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></ErrorBoundary></main><Footer /><Tour /></div>
}

const SIDE = [['/app', 'dashboard', LayoutDashboard], ['/app/demand', 'demand', Radar], ['/app/programs', 'programs', School], ['/app/coach', 'coach', Bot], ['/app/outcomes', 'outcomes', GraduationCap], ['/app/employers', 'employers', Building2], ['/audit', 'audit', ShieldCheck], ['/admin', 'admin', SlidersHorizontal], ['/app/settings', 'settings', Settings]] as const

function PersonaSwitcher({ id }: { id: string }) {
  const { t } = useTranslation()
  const { persona, mode, choose, auto } = useSession()
  const personaName = usePersonaName()
  return (
    <div className="grid gap-1.5"><label htmlFor={id} className="text-xs font-semibold text-white/80">{t('persona.choose')}</label>
      <Select id={id} value={mode === 'auto' ? 'auto' : persona.role} onChange={(e) => (e.target.value === 'auto' ? auto() : choose(PERSONAS[e.target.value as Role]))} className="border-white/30 bg-brand text-white">
        <option value="auto">{t('persona.autoOption')}</option>{(Object.keys(PERSONAS) as Role[]).map((r) => <option key={r} value={r}>{t(`role.${r}`)}</option>)}
      </Select>
      <p className="text-xs text-white/80">{personaName(persona)}</p>
    </div>
  )
}
export function AppLayout() {
  const { t } = useTranslation()
  const item = ({ isActive }: { isActive: boolean }) => cn('inline-flex min-h-11 items-center gap-2.5 whitespace-nowrap rounded-xl px-3 text-sm font-medium text-white/90 hover:bg-white/10', isActive && 'bg-white text-brand-dark hover:bg-white')
  const links = SIDE.map(([to, k, I]) => <NavLink key={to} to={to} end={to === '/app'} className={item}><I className="size-4 shrink-0" aria-hidden />{t(`nav.${k}`)}</NavLink>)
  return (
    <div className="lg:grid lg:min-h-[calc(100dvh-4rem)] lg:grid-cols-[15rem_minmax(0,1fr)]">
      <aside className="no-print on-dark bg-linear-to-b from-brand to-brand-dark text-white">
        <div className="lg:sticky lg:top-16 lg:grid lg:gap-6 lg:p-4">
          <nav aria-label={t('nav.groupProduct')} className="flex gap-1 overflow-x-auto p-2 lg:grid lg:overflow-visible lg:p-0">{links}</nav>
          <div className="hidden border-t border-white/15 pt-4 lg:block"><PersonaSwitcher id="persona-side" /></div>
          <details className="border-t border-white/15 px-4 lg:hidden"><summary className="flex min-h-11 items-center justify-between text-sm font-medium">{t('persona.choose')}<ChevronDown className="size-4" aria-hidden /></summary><div className="pb-4"><PersonaSwitcher id="persona-top" /></div></details>
        </div>
      </aside>
      <div className="min-w-0"><Suspense fallback={<PageSkeleton />}><Outlet /></Suspense></div>
    </div>
  )
}
