import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, LabelList, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { Kpi, PageHead } from '@/components/shared'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Field, Select } from '@/components/ui/field'
import { PageSkeleton } from '@/components/ui/skeleton'
import { Table, Td, Th } from '@/components/ui/table'
import { useThresholds } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { dashboard } from '@/lib/dashboard'
import { db } from '@/lib/db'
import { CITIES, FAMILIES, type City, type Family } from '@/lib/types'

export default function Dashboard() {
  const { t } = useTranslation()
  const f = useFmt()
  const thresholds = useThresholds()
  const [city, setCity] = useState<City | 'all'>('all')
  const [family, setFamily] = useState<Family | 'all'>('all')
  const data = useLiveQuery(async () => {
    const [programs, courses, ads, graduates] = await Promise.all([db.programs.toArray(), db.courses.toArray(), db.job_ads.toArray(), db.graduates.toArray()])
    return { programs, courses, ads, graduates }
  }, [])
  const view = useMemo(() => {
    if (!data) return null
    const input = { ...data, thresholds, now: new Date() }
    return { now: dashboard(input, city, family), cities: CITIES.map((c) => { const d = dashboard(input, c, family); return { city: c, name: t(`city.${c}`), inField: d.outcomes.inField6 ?? 0, coverage: d.coverage } }) }
  }, [data, thresholds, city, family, t])
  if (!view) return <PageSkeleton />
  const { now } = view
  const series = [{ key: 'inField', name: t('dash.inField'), color: 'var(--color-chart-1)' }, { key: 'coverage', name: t('dash.coverage'), color: 'var(--color-chart-2)' }] as const
  return (
    <div className="page">
      <PageHead title={t('dash.title')} lede={t('dash.lede')} />
      <div className="mb-5 grid gap-3 sm:grid-cols-2 lg:max-w-xl">
        <Field label={t('common.city')}>{(a) => <Select {...a} value={city} onChange={(e) => setCity(e.target.value as City | 'all')}><option value="all">{t('common.allCities')}</option>{CITIES.map((c) => <option key={c} value={c}>{t(`city.${c}`)}</option>)}</Select>}</Field>
        <Field label={t('common.program')}>{(a) => <Select {...a} value={family} onChange={(e) => setFamily(e.target.value as Family | 'all')}><option value="all">{t('dash.allPrograms')}</option>{FAMILIES.map((c) => <option key={c} value={c}>{t(`family.${c}`)}</option>)}</Select>}</Field>
      </div>
      <section data-tour="kpis" data-testid="kpis" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Kpi label={t('dash.inField')} value={f.pct(now.outcomes.inField6)} note={<>{t('dash.inFieldNote')} ({t('common.estimate')})</>} />
        <Kpi label={t('dash.coverage')} value={f.pct(now.coverage)} note={<>{t('dash.coverageNote')} ({t('common.estimate')})</>} />
        <Kpi label={t('dash.critical')} value={f.n(now.critical)} tone="red" note={t('dash.criticalNote', { n: f.n(now.programs) })} />
        <Kpi label={t('dash.adsMonth')} value={f.n(now.ads)} note={t('dash.adsNote')} />
      </section>
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <Card>
          <CardTitle>{t('dash.compare')}</CardTitle><CardDescription>{t('dash.compareBody')}</CardDescription>
          <div className="mt-4 h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={view.cities} barGap={2} margin={{ top: 18, right: 4, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--color-line)" /><XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'var(--color-axis)' }} tick={{ fill: 'var(--color-ink)', fontSize: 13 }} />
                <YAxis domain={[0, 100]} tickCount={5} tickFormatter={(v: number) => f.pct(v)} tickLine={false} axisLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} width={62} />
                <Tooltip cursor={{ fill: 'var(--color-paper)' }} formatter={(v) => f.pct(Number(v), 1)} contentStyle={{ borderRadius: 12, border: '1px solid var(--color-line)', color: 'var(--color-ink)' }} itemStyle={{ color: 'var(--color-ink)' }} />
                <Legend itemSorter={null} iconType="circle" formatter={(v) => <span style={{ color: 'var(--color-ink)', fontSize: 13 }}>{v}</span>} />
                {series.map((s) => <Bar isAnimationActive={false} key={s.key} dataKey={s.key} name={s.name} fill={s.color} maxBarSize={34} radius={[4, 4, 0, 0]}><LabelList dataKey={s.key} position="top" formatter={(v) => f.pct(Number(v))} fill="var(--color-ink)" fontSize={12} /></Bar>)}
              </BarChart>
            </ResponsiveContainer>
          </div>
          <details className="mt-3"><summary className="inline-flex min-h-11 items-center text-sm font-semibold text-brand">{t('dash.table')}</summary>
            <Table label={t('dash.compare')}><thead><tr><Th>{t('common.city')}</Th>{series.map((s) => <Th key={s.key}>{s.name}</Th>)}</tr></thead><tbody>{view.cities.map((c) => <tr key={c.city}><Td>{c.name}</Td><Td className="num">{f.pct(c.inField, 1)}</Td><Td className="num">{f.pct(c.coverage, 1)}</Td></tr>)}</tbody></Table>
          </details>
        </Card>
        <Card>
          <CardTitle>{t('dash.next')}</CardTitle>
          <ul className="mt-2 divide-y divide-line">{([['/app/demand', 'goDemand', 'demand'], ['/app/programs', 'goPrograms', 'programs'], ['/app/coach', 'goCoach', 'coach'], ['/app/outcomes', 'goOutcomes', 'outcomes'], ['/app/employers', 'goEmployers', 'employers']] as const).map(([to, k, n]) => (
            <li key={to}><Link to={to} className="group flex min-h-14 items-center justify-between gap-3 py-2"><span><span className="block font-semibold text-brand group-hover:underline">{t(`nav.${n}`)}</span><span className="text-sm text-muted">{t(`dash.${k}`)}</span></span><ArrowRight className="size-4 shrink-0 text-brand" aria-hidden /></Link></li>))}</ul>
        </Card>
      </div>
    </div>
  )
}
