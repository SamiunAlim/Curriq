import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight, Pause, Play } from 'lucide-react'
import { lazy, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Trend } from '@/components/shared'
import { Skyline } from '@/components/skyline'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useReady, useSkills } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { db } from '@/lib/db'
import { demandIndex } from '@/lib/rules'
import { CITIES, FAMILIES } from '@/lib/types'
import { cn } from '@/lib/utils'

const Signup = lazy(() => import('@/components/signup').then((m) => ({ default: m.Signup })))
const LINKS = ['/app/demand', '/app/programs/cse', '/app/outcomes']
export default function Landing() {
  const { t } = useTranslation()
  const f = useFmt()
  const { name } = useSkills()
  const [paused, setPaused] = useState(false)
  const ready = useReady()
  const data = useLiveQuery(async () => {
    if (ready !== 'ready') return undefined
    const ads = await db.job_ads.toArray(), now = new Date()
    const cards = CITIES.flatMap((city) => FAMILIES.flatMap((family) => demandIndex(ads, { family, city, now }).rows.filter((r) => r.ads >= 5).slice(0, 2).map((r) => ({ ...r, city, family }))))
    return { cards: cards.sort((a, b) => b.ads - a.ads).slice(0, 12), skyline: demandIndex(ads, { family: 'cse', city: 'Dhaka', now }).rows.slice(0, 12).map((r) => r.index) }
  }, [ready])
  // Tall and short buildings alternate, so the ranking reads as a skyline.
  const order = [8, 4, 2, 10, 5, 0, 7, 1, 11, 3, 6, 9]
  const card = (c: NonNullable<typeof data>['cards'][number], i: number, copy: number) => (
    <li key={`${copy}-${c.city}-${c.family}-${c.skill_id}`} className={cn('w-64 shrink-0 rounded-card border bg-white p-4', i === 0 && !copy ? 'pulse-ring border-brand' : 'border-line')} data-testid={i === 0 && !copy ? 'top-card' : undefined}>
      <p className="text-xs text-muted">{t(`city.${c.city}`)}, {t(`family.${c.family}`)}</p>
      <p className="mt-1 flex items-center gap-1.5 font-semibold">{name(c.skill_id)}<Trend v={c.trend} label={t(`demand.${c.trend}`, { n: f.n(Math.abs(c.change)) })} /></p>
      <p className="mt-2 text-sm"><strong className="num text-2xl font-semibold">{f.pct(c.index)}</strong> {t('land.ofAds')}</p>
      {i === 0 && <p className="mt-1 text-xs font-semibold text-brand">{t('land.top')}</p>}
    </li>
  )
  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-16 pt-4 sm:px-6">
      <figure><div className="overflow-hidden rounded-hero"><Skyline heights={data && order.map((i) => data.skyline[i] ?? 20)} className="block h-56 w-full sm:h-80 lg:h-[23rem]" /></div><figcaption className="mt-2 text-xs text-muted">{t('land.heroCaption')} {t('common.synthetic')}.</figcaption></figure>
      <section className="mt-6 grid items-end gap-6 lg:grid-cols-[1.5fr_1fr] lg:gap-12">
        <h1 className="text-5xl sm:text-7xl lg:text-8xl">{t('land.title')}</h1>
        <div><p className="text-lg">{t('land.sub')}</p><div className="mt-4 flex flex-wrap gap-3"><Button asChild variant="cta" size="lg"><Link to="/demo-admin">{t('land.tryHead')}</Link></Button><Button asChild variant="outline" size="lg"><Link to="/demo-user">{t('land.tryStudent')}</Link></Button></div><p className="mt-3 text-sm text-muted">{t('land.noLogin')}</p></div>
      </section>
      {ready !== 'error' && <section className="mt-12" aria-labelledby="strip">
        <div className="mb-3 flex items-end justify-between gap-3"><div><h2 id="strip" className="text-2xl">{t('land.strip')}</h2><p className="text-sm text-muted">{t('land.stripBody')}</p></div><Button variant="ghost" onClick={() => setPaused((p) => !p)} className="motion-reduce:hidden">{paused ? <Play aria-hidden /> : <Pause aria-hidden />}{t(paused ? 'land.play' : 'land.pause')}</Button></div>
        <div role="group" aria-labelledby="strip" tabIndex={0} className="strip-wrap -mx-4 overflow-hidden sm:-mx-6">
          {!data ? <div className="flex gap-4 p-4" role="status" aria-label={t('common.loading')}>{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-32 w-64 shrink-0" />)}</div>
            : <div className="strip flex w-max" style={paused ? { animationPlayState: 'paused' } : undefined}><ul className="flex gap-4 py-4 pl-4 sm:gap-6 sm:pl-6">{data.cards.map((c, i) => card(c, i, 0))}</ul><ul className="flex gap-4 py-4 pl-4 sm:gap-6 sm:pl-6 motion-reduce:hidden" aria-hidden="true">{data.cards.map((c, i) => card(c, i, 1))}</ul></div>}
        </div>
      </section>}
      <section className="mt-14">
        <h2 className="max-w-2xl text-3xl sm:text-4xl">{t('land.benefitsTitle')}</h2>
        <div className="mt-6 grid gap-x-8 border-t border-line md:grid-cols-3">{LINKS.map((to, i) => (
          <div key={to} className="flex flex-col border-b border-line py-6 md:border-b-0"><h3 className="text-lg font-semibold">{t(`land.benefits.${i}.title`)}</h3><p className="mt-2 flex-1 text-muted">{t(`land.benefits.${i}.body`)}</p><Link to={to} className="mt-3 inline-flex min-h-11 items-center gap-1.5 self-start font-semibold text-brand underline-offset-4 hover:underline">{t(`land.benefits.${i}.link`)}<ArrowRight className="size-4" aria-hidden /></Link></div>))}</div>
      </section>
      <section className="on-dark my-14 grid gap-8 rounded-hero bg-linear-to-br from-brand to-brand-dark p-6 text-white sm:p-10 md:grid-cols-[1fr_1.2fr] md:items-center">
        <div><h2 className="text-3xl sm:text-4xl">{t('land.goalTitle')}</h2><p className="mt-3 text-white/85">{t('land.goalBody')}</p><p className="mt-3 text-sm text-white/75">{t('land.goalNote')}</p></div>
        <dl className="grid gap-5">{([[41, 'goalNow', 'bg-rose'], [60, 'goalAim', 'bg-cream']] as const).map(([v, k, c]) => <div key={k} className="grid grid-cols-[1fr_auto] items-baseline"><dt className="text-sm text-white/85">{t(`land.${k}`)}</dt><dd className="text-4xl font-semibold">{f.pct(v)}</dd><dd aria-hidden="true" className="col-span-2 mt-1.5 h-3 rounded-full bg-white/10"><div className={cn('h-full rounded-full', c)} style={{ width: `${v}%` }} /></dd></div>)}</dl>
      </section>
      <Suspense fallback={<Skeleton className="h-80" />}><Signup /></Suspense>
    </div>
  )
}
