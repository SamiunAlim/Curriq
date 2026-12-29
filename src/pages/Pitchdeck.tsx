import { useTranslation } from 'react-i18next'
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { PageHead } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, Td, Th } from '@/components/ui/table'
import { useFmt } from '@/hooks/useFmt'

const YEARS = [0.4, 3, 15, 45, 100]
const PAYERS = [[8000, 6000], [1500, 20000], [55000, 400]] as const
export default function Pitchdeck() {
  const { t } = useTranslation()
  const f = useFmt()
  const P = () => <Badge tone="warn" className="font-sans">{t('common.projection')}</Badge>
  const data = YEARS.map((v, i) => ({ name: t('pitch.year', { n: f.n(i + 1) }), v }))
  return (
    <div className="page grid gap-8">
      <div><PageHead title={t('pitch.title')} lede={t('pitch.lede')} synthetic={false}><P /></PageHead></div>
      <Card><CardTitle className="flex flex-wrap items-center gap-3 text-2xl">{t('pitch.revenue')}<P /></CardTitle><CardDescription>{t('pitch.revenueBody')}</CardDescription>
        <div className="mt-4 grid items-center gap-6 lg:grid-cols-2">
          <div className="h-72"><ResponsiveContainer width="100%" height="100%"><BarChart data={data} margin={{ top: 22, right: 0, left: 0, bottom: 0 }}><CartesianGrid vertical={false} stroke="var(--color-line)" /><XAxis dataKey="name" tickLine={false} axisLine={{ stroke: 'var(--color-axis)' }} tick={{ fill: 'var(--color-ink)', fontSize: 12 }} /><YAxis tickLine={false} axisLine={false} tick={{ fill: 'var(--color-muted)', fontSize: 12 }} tickFormatter={(v: number) => f.n(v)} width={40} />
            <Tooltip cursor={{ fill: 'var(--color-paper)' }} formatter={(v) => [f.usd(Number(v) * 1e6), t('common.projection')]} contentStyle={{ borderRadius: 12, border: '1px solid var(--color-line)' }} itemStyle={{ color: 'var(--color-ink)' }} /><Bar isAnimationActive={false} dataKey="v" fill="var(--color-chart-1)" maxBarSize={48} radius={[4, 4, 0, 0]}><LabelList dataKey="v" position="top" formatter={(v) => f.n(Number(v))} fill="var(--color-ink)" fontSize={13} fontWeight={600} /></Bar></BarChart></ResponsiveContainer></div>
          <Table label={t('pitch.revenue')}><thead><tr><Th>{t('pitch.year', { n: '' })}</Th><Th>{t('pitch.amount')}</Th><Th>{t('pitch.where')}</Th></tr></thead><tbody>{YEARS.map((v, i) => <tr key={i}><Td className="num">{f.n(i + 1)}</Td><Td className="num font-semibold">{f.usd(v * 1e6)}</Td><Td>{t(`pitch.y.${i}`)}</Td></tr>)}</tbody></Table>
        </div></Card>
      <Card><CardTitle className="flex flex-wrap items-center gap-3 text-2xl">{t('pitch.payers')}<P /></CardTitle><Table label={t('pitch.payers')} className="mt-3"><thead><tr><Th>{t('pitch.payer')}</Th><Th>{t('pitch.why')}</Th><Th className="text-right">{t('pitch.price')}</Th><Th className="text-right">{t('pitch.count')}</Th><Th className="text-right">{t('pitch.total')}</Th></tr></thead>
        <tbody>{PAYERS.map(([price, count], i) => <tr key={i}><Td className="min-w-44 font-semibold">{t(`pitch.p.${i}.n`)}</Td><Td className="min-w-48">{t(`pitch.p.${i}.w`)}</Td><Td className="num text-right">{f.usd(price)}</Td><Td className="num text-right">{f.n(count)}</Td><Td className="num text-right">{f.usd(price * count)}</Td></tr>)}<tr><Td colSpan={4} className="font-semibold">{t('pitch.sum')}</Td><Td className="num text-right text-lg font-semibold">{f.usd(PAYERS.reduce((s, [p, c]) => s + p * c, 0))}</Td></tr></tbody></Table>
        <p className="mt-3 text-sm text-muted">{t('pitch.launchPrice', { p: f.usd(1500) })}</p></Card>
      <div className="grid gap-5 md:grid-cols-2">
        <Card><CardTitle className="flex flex-wrap items-center gap-3 text-2xl">{t('pitch.margin')}<P /></CardTitle><p className="mt-3 text-6xl font-semibold tracking-tight">{f.pct(75)}</p><p className="mt-2 text-sm">{t('pitch.marginBody')}</p></Card>
        <Card><CardTitle className="flex flex-wrap items-center gap-3 text-2xl">{t('pitch.assume')}<P /></CardTitle><ul className="mt-3 grid list-disc gap-2 pl-5 text-sm">{[0, 1, 2, 3].map((i) => <li key={i}>{t(`pitch.a.${i}`)}</li>)}</ul></Card>
      </div>
      <Card><CardTitle className="text-2xl">{t('pitch.expand')}</CardTitle><Table label={t('pitch.expand')} className="mt-3"><thead><tr>{['place', 'lang', 'pay', 'law', 'host'].map((k) => <Th key={k}>{t(`pitch.${k}`)}</Th>)}</tr></thead><tbody>{[0, 1, 2, 3, 4].map((i) => <tr key={i}>{['n', 'l', 'p', 'r', 'h'].map((k) => <Td key={k} className={k === 'n' ? 'min-w-40 font-semibold' : 'min-w-32'}>{t(`pitch.m.${i}.${k}`)}</Td>)}</tr>)}</tbody></Table></Card>
    </div>
  )
}
