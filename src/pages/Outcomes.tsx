import { useLiveQuery } from 'dexie-react-hooks'
import { AlertTriangle, Sparkles } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AIInsight } from '@/components/insight'
import { useSession } from '@/components/session'
import { Empty, Kpi, PageHead, RoleNotice } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Field, Select } from '@/components/ui/field'
import { PageSkeleton } from '@/components/ui/skeleton'
import { Table, Td, Th } from '@/components/ui/table'
import { useThresholds } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { outcomeText, runOutcome } from '@/lib/agents'
import type { AgentResult } from '@/lib/agents/harness'
import { db } from '@/lib/db'
import { outcomeSummary } from '@/lib/rules'
import { can } from '@/lib/session'
import { CITIES, FAMILIES, type City, type Family } from '@/lib/types'

const BATCHES = [2023, 2024, 2025]
export default function Outcomes() {
  const { t } = useTranslation()
  const f = useFmt()
  const th = useThresholds()
  const toast = useToast()
  const { persona } = useSession()
  const [batch, setBatch] = useState<number | 'all'>('all')
  const [family, setFamily] = useState<Family | 'all'>('all')
  const [city, setCity] = useState<City | 'all'>('all')
  const [ai, setAi] = useState<{ key: string; r: AgentResult<'outcome'> } | null>(null)
  const [busy, setBusy] = useState(false)
  const data = useLiveQuery(async () => ({ programs: await db.programs.toArray(), institutions: await db.institutions.toArray(), grads: await db.graduates.toArray() }), [])
  const view = useMemo(() => {
    if (!data) return null
    const programs = data.programs.filter((p) => (family === 'all' || p.family === family) && (city === 'all' || p.city === city))
    const ids = new Set(programs.map((p) => p.id))
    const pool = data.grads.filter((g) => ids.has(g.program_id))
    const s = (list: typeof pool) => outcomeSummary(list, th.lowResponse)
    return {
      sum: s(pool.filter((g) => batch === 'all' || g.batch === batch)),
      batches: BATCHES.map((b) => ({ name: f.digits(String(b)), ...s(pool.filter((g) => g.batch === b)) })),
      rows: FAMILIES.filter((x) => family === 'all' || x === family).flatMap((fam) => BATCHES.filter((b) => batch === 'all' || b === batch).map((b) => ({ fam, b, s: s(pool.filter((g) => g.batch === b && programs.find((p) => p.id === g.program_id)?.family === fam)) }))),
    }
  }, [data, batch, family, city, th.lowResponse, f])
  if (!view) return <PageSkeleton />
  const { sum } = view
  const key = `${batch}|${family}|${city}`
  const plain = (n: number | null) => f.n(n)
  const summarise = async () => {
    setBusy(true)
    try { setAi({ key, r: await runOutcome(sum, `batch ${batch}, ${family}, ${city}`, persona, plain) }) } catch (e) { toast.fail(e) } finally { setBusy(false) }
  }
  const shown = ai?.key === key ? ai.r : null
  const low = <Badge tone="bad" data-testid="low-response"><AlertTriangle aria-hidden />{t('out.low')}</Badge>
  return (
    <div className="page">
      <PageHead title={t('out.title')} lede={t('out.lede')}><Button onClick={summarise} disabled={busy || !sum.graduates || !can(persona, 'outcomes.read')}><Sparkles aria-hidden />{t('out.summarise')}</Button></PageHead>
      <RoleNotice perm="outcomes.read" />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Field label={t('common.batch')}>{(a) => <Select {...a} value={batch} onChange={(e) => setBatch(e.target.value === 'all' ? 'all' : Number(e.target.value))}><option value="all">{t('out.allBatches')}</option>{BATCHES.map((b) => <option key={b} value={b}>{f.digits(String(b))}</option>)}</Select>}</Field>
        <Field label={t('common.program')}>{(a) => <Select {...a} value={family} onChange={(e) => setFamily(e.target.value as Family | 'all')}><option value="all">{t('dash.allPrograms')}</option>{FAMILIES.map((x) => <option key={x} value={x}>{t(`family.${x}`)}</option>)}</Select>}</Field>
        <Field label={t('common.city')}>{(a) => <Select {...a} value={city} onChange={(e) => setCity(e.target.value as City | 'all')}><option value="all">{t('common.allCities')}</option>{CITIES.map((x) => <option key={x} value={x}>{t(`city.${x}`)}</option>)}</Select>}</Field>
      </div>
      {!sum.graduates ? <Empty title={t('out.emptyTitle')} body={t('out.emptyBody')} /> : <>
        {sum.lowResponse && <Card className="mb-5 flex flex-wrap items-center gap-3 bg-red-soft">{low}<p className="text-sm">{t('out.lowBody', { n: f.n(th.lowResponse) })}</p></Card>}
        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="outcome-kpis">
          <Kpi label={t('out.inField')} value={f.pct(sum.inField6)} note={t('out.inField12', { n: f.pct(sum.inField12) })} />
          <Kpi label={t('out.months')} value={f.n(sum.medianMonths)} />
          <Kpi label={t('out.salary')} value={f.bdt(sum.medianSalary)} note={t('out.salaryNote')} />
          <Kpi label={t('out.rate')} value={f.pct(sum.responseRate)} note={t('out.rateNote', { r: f.n(sum.responded), n: f.n(sum.graduates), x: f.n(sum.nonResponse) })} />
        </section>
        {shown && <div className="mt-5"><AIInsight heading={shown.fallback ? outcomeText(sum, plain) : shown.output.summary} explanation={shown.fallback ? t('ai.outcome.why') : shown.output.explanation} confidence={shown.output.confidence} ruleIds={shown.output.rule_ids} fallback={shown.fallback} needsHuman={shown.needsHuman} decisionId={shown.decisionId} /></div>}
        <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_1.5fr]">
          <Card><CardTitle>{t('out.byBatch')}</CardTitle><CardDescription>{t('out.byBatchBody')}</CardDescription>
            <div className="mt-4 h-60"><ResponsiveContainer width="100%" height="100%"><BarChart data={view.batches} margin={{ top: 18, right: 0, left: -18, bottom: 0 }}>
              <CartesianGrid vertical={false} stroke="var(--color-line)" /><XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'var(--color-axis)' }} tick={{ fill: 'var(--color-ink)', fontSize: 13 }} /><YAxis domain={[0, 100]} tickCount={5} tickFormatter={(v: number) => f.pct(v)} tickLine={false} axisLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} width={62} />
              <Tooltip cursor={{ fill: 'var(--color-paper)' }} formatter={(v) => [f.pct(Number(v), 1), t('out.inField')]} contentStyle={{ borderRadius: 12, border: '1px solid var(--color-line)' }} itemStyle={{ color: 'var(--color-ink)' }} />
              <Bar isAnimationActive={false} dataKey="inField6" fill="var(--color-chart-1)" maxBarSize={40} radius={[4, 4, 0, 0]}><LabelList dataKey="inField6" position="top" formatter={(v) => f.pct(Number(v))} fill="var(--color-ink)" fontSize={12} /></Bar></BarChart></ResponsiveContainer></div></Card>
          <Card><CardTitle>{t('out.table')}</CardTitle><Table label={t('out.table')} className="mt-3"><thead><tr><Th>{t('common.program')}</Th><Th>{t('common.batch')}</Th><Th>{t('out.inField')}</Th><Th>{t('out.months')}</Th><Th>{t('out.salary')}</Th><Th>{t('out.rate')}</Th></tr></thead>
            <tbody>{view.rows.map(({ fam, b, s }) => <tr key={fam + b}><Td className="font-medium">{t(`family.${fam}`)}</Td><Td className="num">{f.digits(String(b))}</Td><Td className="num">{f.pct(s.inField6)}</Td><Td className="num">{f.n(s.medianMonths)}</Td><Td className="num">{f.bdt(s.medianSalary)}</Td><Td className="num"><span className="flex flex-wrap items-center gap-1.5">{f.pct(s.responseRate)}{s.lowResponse && <Badge tone="bad">{t('out.low')}</Badge>}</span></Td></tr>)}</tbody></Table></Card>
        </div>
      </>}
    </div>
  )
}
