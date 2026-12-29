import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Meter, PageHead } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { PageSkeleton } from '@/components/ui/skeleton'
import { useFmt } from '@/hooks/useFmt'
import { db } from '@/lib/db'
import { demandIndex, topCoverage } from '@/lib/rules'
import { CITIES } from '@/lib/types'

export default function Programs() {
  const { t } = useTranslation()
  const f = useFmt()
  const data = useLiveQuery(async () => {
    const [programs, institutions, courses, ads] = await Promise.all([db.programs.toArray(), db.institutions.toArray(), db.courses.toArray(), db.job_ads.toArray()])
    const inst = new Map(institutions.map((i) => [i.id, i.name]))
    return programs.map((p) => ({ ...p, institution: inst.get(p.institution_id), cov: topCoverage(demandIndex(ads, { family: p.family, now: new Date() }), courses.filter((c) => c.program_id === p.id)) * 100 }))
  }, [])
  if (!data) return <PageSkeleton />
  return (
    <div className="page">
      <PageHead title={t('prog.title')} lede={t('prog.lede')} />
      {CITIES.map((city) => <section key={city} className="mb-8"><h2 className="mb-3 text-2xl">{t(`city.${city}`)}</h2>
        <ul className="grid gap-4 md:grid-cols-3">{data.filter((p) => p.city === city).map((p) => <li key={p.id}><Card className="flex h-full flex-col">
          <h3 className="text-lg font-semibold">{t(`family.${p.family}`)}</h3><p className="text-sm text-muted">{p.institution}</p>
          <p className="mt-2 flex flex-wrap gap-1.5"><Badge>{t('prog.level', { n: f.n(p.level) })}</Badge><Badge>{t('prog.creditsOf', { n: f.n(p.credits_total), max: f.n(p.credits_max) })}</Badge></p>
          <p className="mb-1.5 mt-4 flex justify-between text-sm"><span>{t('prog.coverage')}</span><strong className="num">{f.pct(p.cov)}</strong></p><Meter value={p.cov} label={t('prog.coverage')} />
          <Button asChild variant="outline" className="mt-5 self-start"><Link to={`/app/programs/${p.slug}`} aria-label={`${t('common.view')}: ${t(`family.${p.family}`)}, ${p.institution}`}>{t('common.view')}</Link></Button>
        </Card></li>)}</ul></section>)}
    </div>
  )
}
