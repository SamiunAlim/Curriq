import { useLiveQuery } from 'dexie-react-hooks'
import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router-dom'
import { Empty, PageHead } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Select } from '@/components/ui/field'
import { PageSkeleton } from '@/components/ui/skeleton'
import { Table, Td, Th } from '@/components/ui/table'
import { useSkills } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { db } from '@/lib/db'
import { CITIES, type City, type JobAd } from '@/lib/types'

const FILTERS = { all: () => true, merged: (a: JobAd) => a.sources.length > 1, none: (a: JobAd) => a.status === 'no_skills', bangla: (a: JobAd) => a.language !== 'en' }
type F = keyof typeof FILTERS
export default function Employers() {
  const { t } = useTranslation()
  const f = useFmt()
  const { name } = useSkills()
  const [q, setQ] = useSearchParams()
  const filter = (q.get('show') ?? 'all') in FILTERS ? ((q.get('show') ?? 'all') as F) : 'all'
  const [city, setCity] = useState<City | 'all'>('all')
  const [limit, setLimit] = useState(12)
  const data = useLiveQuery(async () => ({ ads: await db.job_ads.toArray(), employers: await db.employers.toArray() }), [])
  const rows = useMemo(() => (data?.ads ?? []).filter((a) => a.status !== 'duplicate' && FILTERS[filter](a) && (city === 'all' || a.city === city)).sort((a, b) => b.posted_at.localeCompare(a.posted_at)), [data, filter, city])
  if (!data) return <PageSkeleton />
  const emp = new Map(data.employers.map((e) => [e.id, e]))
  return (
    <div className="page">
      <PageHead title={t('emp.title')} lede={t('emp.lede')}><Button asChild variant="cta"><Link to="/app/employers/new"><Plus aria-hidden />{t('emp.add')}</Link></Button></PageHead>
      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <Field label={t('emp.filter')}>{(a) => <Select {...a} value={filter} onChange={(e) => { setQ(e.target.value === 'all' ? {} : { show: e.target.value }); setLimit(12) }}>{(Object.keys(FILTERS) as F[]).map((k) => <option key={k} value={k}>{t(`emp.f.${k}`)}</option>)}</Select>}</Field>
        <Field label={t('common.city')}>{(a) => <Select {...a} value={city} onChange={(e) => setCity(e.target.value as City | 'all')}><option value="all">{t('common.allCities')}</option>{CITIES.map((x) => <option key={x} value={x}>{t(`city.${x}`)}</option>)}</Select>}</Field>
      </div>
      <p className="mb-3 text-sm font-semibold" role="status">{t('emp.count', { n: f.n(rows.length) })}</p>
      {!rows.length ? <Empty title={t('demand.emptyTitle')} body={t('demand.emptyBody')} action={<Button onClick={() => { setQ({}); setCity('all') }}>{t('emp.f.all')}</Button>} /> :
        <ul className="grid gap-4 md:grid-cols-2">{rows.slice(0, limit).map((a) => (
          <li key={a.id}><Card className="h-full" data-testid="ad">
            <div className="flex flex-wrap items-start justify-between gap-2"><h2 className="font-sans text-base font-semibold leading-snug" lang={a.language === 'bn' ? 'bn' : undefined}>{a.title}</h2><span className="font-mono text-xs text-muted">{a.id}</span></div>
            <p className="text-sm text-muted">{emp.get(a.employer_id)?.name}, {t(`city.${a.city}`)}. {f.date(a.posted_at)}</p>
            <p className="mt-2 flex flex-wrap gap-1.5"><Badge tone={a.sources.length > 1 ? 'warn' : 'neutral'} title={a.sources.join(', ')}>{a.sources.length > 1 ? t('emp.sources', { n: f.n(a.sources.length) }) : t('emp.source1')}</Badge>{a.language !== 'en' && <Badge>{t(`emp.lang.${a.language}`)}</Badge>}{a.status === 'no_skills' && <Badge tone="bad">{t('emp.noSkills')}</Badge>}</p>
            {a.status === 'no_skills' ? <p className="mt-2 text-sm">{t('emp.excluded')} (R1)</p> : <p className="mt-2 text-sm">{a.skill_ids.map(name).join(', ')}</p>}
            <details className="mt-1"><summary className="inline-flex min-h-11 items-center text-sm font-semibold text-brand">{t('emp.original')}</summary><p className="rounded-xl bg-paper p-3 text-sm" lang={a.language === 'en' ? 'en' : 'bn'}>{a.text}</p></details>
          </Card></li>))}</ul>}
      {rows.length > limit && <div className="mt-5 text-center"><Button variant="outline" onClick={() => setLimit((l) => l + 24)}>{t('emp.more')}</Button></div>}
      <h2 className="mb-3 mt-10 text-2xl">{t('emp.employers')}</h2>
      <Card><Table label={t('emp.employers')}><thead><tr><Th>{t('emp.employers')}</Th><Th>{t('emp.sector')}</Th><Th>{t('common.city')}</Th><Th>{t('emp.size')}</Th><Th>{t('common.status')}</Th></tr></thead>
        <tbody>{data.employers.map((e) => <tr key={e.id}><Td className="font-medium">{e.name}</Td><Td>{e.sector}</Td><Td>{e.area}, {t(`city.${e.city}`)}</Td><Td className="num">{f.digits(e.size)}</Td><Td><Badge tone={e.verified ? 'watch' : 'low'}>{t(e.verified ? 'emp.verified' : 'emp.unverified')}</Badge></Td></tr>)}</tbody></Table></Card>
    </div>
  )
}
