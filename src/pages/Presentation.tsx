import { AnimatePresence, m } from 'framer-motion'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useFmt } from '@/hooks/useFmt'
import { cn } from '@/lib/utils'

const BULLETS = [3, 3, 4, 3, 3, 3, 4, 2]
const N = BULLETS.length
const DEMO = ['/app/demand', '/app/programs/cse', '/app/programs/cse/recommendations', '/audit']
export default function Presentation() {
  const { t } = useTranslation()
  const f = useFmt()
  const [q, setQ] = useSearchParams()
  const [i, setI] = useState(() => Math.min(N, Math.max(1, Number(q.get('slide')) || 1)) - 1)
  useEffect(() => { setQ({ slide: String(i + 1) }, { replace: true }) }, [i, setQ])
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,select,textarea,[role=dialog]')) return
      if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); setI((n) => Math.min(N - 1, n + 1)) }
      if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); setI((n) => Math.max(0, n - 1)) }
      if (e.key === 'Home') setI(0)
      if (e.key === 'End') setI(N - 1)
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  const dark = i === 0 || i === 4 || i === 7
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
      <h1 className="sr-only">{t('pres.title')}</h1>
      <section aria-roledescription="slide" aria-label={t('pres.slide', { n: f.n(i + 1), total: f.n(N) })} data-testid="slide" className={cn('grid min-h-[min(68dvh,40rem)] content-center overflow-hidden rounded-hero border p-6 sm:p-14', dark ? 'on-dark border-brand-dark bg-brand-dark text-white' : 'border-line bg-white')}>
        <AnimatePresence mode="wait" initial={false}><m.div key={i} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: .2 }} aria-live="polite">
          <h2 className="max-w-4xl text-4xl sm:text-6xl">{t(`pres.s.${i}.t`)}</h2>
          {i === 4 && <div className="mt-8 grid max-w-2xl gap-3">{([[41, 'goalNow', 'bg-rose'], [60, 'goalAim', 'bg-cream']] as const).map(([v, k, c]) => <div key={k} className="grid grid-cols-[4rem_1fr_4rem] items-center gap-3"><span className="text-sm">{t(`land.${k}`)}</span><span className="h-5 rounded-r bg-white/10"><span className={cn('block h-full rounded-r', c)} style={{ width: `${v}%` }} /></span><strong className="text-2xl">{f.pct(v)}</strong></div>)}</div>}
          <ul className="mt-8 grid max-w-3xl gap-4 text-lg sm:text-xl">{Array.from({ length: BULLETS[i] }, (_, k) => <li key={k} className={cn('border-l-4 pl-4', dark ? 'border-cream' : 'border-brand')}>{i === 2 ? <Link to={DEMO[k]} className="underline decoration-1 underline-offset-4 hover:text-brand">{t(`pres.s.${i}.b.${k}`)}</Link> : t(`pres.s.${i}.b.${k}`)}</li>)}</ul>
          {(i === 2 || i === 7) && <Button asChild variant={dark ? 'cream' : 'cta'} size="lg" className="mt-8"><Link to="/demo-admin">{t('pres.openDemo')}</Link></Button>}
        </m.div></AnimatePresence>
      </section>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button variant="outline" disabled={i === 0} onClick={() => setI(i - 1)}><ArrowLeft aria-hidden />{t('common.back')}</Button>
        <Button disabled={i === N - 1} onClick={() => setI(i + 1)}>{t('common.next')}<ArrowRight aria-hidden /></Button>
        <p className="num text-sm font-medium">{t('pres.slide', { n: f.n(i + 1), total: f.n(N) })}</p><p className="text-sm text-muted">{t('pres.hint')}</p>
      </div>
    </div>
  )
}
