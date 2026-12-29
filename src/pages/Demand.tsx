import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Empty, LowBadge, PageHead, Trend } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Field, Select } from '@/components/ui/field'
import { PageSkeleton } from '@/components/ui/skeleton'
import { Table, Td, Th } from '@/components/ui/table'
import { useSkills, useThresholds } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { db } from '@/lib/db'
import { demandIndex } from '@/lib/rules'
import { CITIES, FAMILIES, type City, type Family } from '@/lib/types'

export default function Demand() {
  const { t } = useTranslation()
  const f = useFmt()
  const th = useThresholds()
  const { name, map } = useSkills()
  const [family, setFamily] = useState<Family>('cse')
  const [city, setCity] = useState<City | 'all'>('Dhaka')
  const [days, setDays] = useState(90)
  const ads = useLiveQuery(() => db.job_ads.toArray(), [])
  const d = useMemo(() => (ads ? demandIndex(ads, { family, city, windowDays: days, now: new Date(), minAds: th.lowData }) : null), [ads, family, city, days, th.lowData])
  if (!d) return <PageSkeleton />
  const rows = d.rows.slice(0, 20)
  const max = Math.max(1, ...rows.map((r) => r.index))
  return (
    <div className="page">
      <PageHead title={t('demand.title')} lede={t('demand.lede')} />
      <div className="mb-5 grid gap-3 sm:grid-cols-3">
        <Field label={t('common.program')}>{(a) => <Select {...a} value={family} onChange={(e) => setFamily(e.target.value as Family)}>{FAMILIES.map((x) => <option key={x} value={x}>{t(`family.${x}`)}</option>)}</Select>}</Field>
        <Field label={t('common.city')}>{(a) => <Select {...a} value={city} onChange={(e) => setCity(e.target.value as City | 'all')}>{CITIES.map((x) => <option key={x} value={x}>{t(`city.${x}`)}</option>)}<option value="all">{t('common.allCities')}</option></Select>}</Field>
        <Field label={t('demand.window')}>{(a) => <Select {...a} value={days} onChange={(e) => setDays(Number(e.target.value))}>{[30, 90, 180].map((x) => <option key={x} value={x}>{t('demand.days', { n: f.n(x) })}</option>)}</Select>}</Field>
      </div>
      {!rows.length ? <Empty title={t('demand.emptyTitle')} body={t('demand.emptyBody')} action={<Button onClick={() => { setCity('all'); setDays(90) }}>{t('common.allCities')}</Button>} /> : <>
        {d.lowProgram && <Card className="mb-5 bg-amber-soft"><p className="font-semibold">{t('demand.lowTitle')}</p><p className="text-sm">{t('demand.lowBody', { n: f.n(d.totalAds), min: f.n(th.lowData) })}</p></Card>}
        <Card data-tour="demand">
          <CardTitle>{t('demand.top', { n: f.n(rows.length) })}</CardTitle>
          <p className="mt-1 text-sm text-muted">{t('demand.basis', { n: f.n(d.totalAds) })} {t('demand.lowHint', { min: f.n(th.lowData) })}</p>
          <Table label={t('demand.title')} className="mt-3 max-sm:[&_td]:px-1.5 max-sm:[&_th]:px-1.5" data-testid="demand-table">
            <thead><tr><Th className="w-6 sm:w-10">#</Th><Th>{t('common.skill')}</Th><Th className="sm:w-2/5">{t('demand.index')}</Th><Th>{t('demand.trend')}</Th><Th className="text-right">{t('demand.ads')}</Th></tr></thead>
            <tbody>{rows.map((r, i) => (
              <tr key={r.skill_id} className="hover:bg-paper">
                <Td className="num text-muted">{f.n(i + 1)}</Td>
                <Td><span className="font-semibold">{name(r.skill_id)}</span><span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">{t(`group.${map.get(r.skill_id)?.group ?? 'software'}`)}{r.low && <LowBadge />}</span></Td>
                <Td><div className="flex min-w-14 flex-col-reverse gap-1 sm:min-w-32 sm:flex-row sm:items-center sm:gap-2"><div className="h-2 sm:h-3 sm:flex-1"><div className="h-full rounded-r bg-[#00805A]" style={{ width: `${(r.index / max) * 100}%` }} /></div><span className="num font-semibold sm:w-12 sm:text-right">{f.n(r.index)}</span></div></Td>
                <Td><Trend v={r.trend} label={r.trend === 'flat' ? t('demand.flat') : t(`demand.${r.trend}`, { n: f.n(Math.abs(r.change)) })} /></Td>
                <Td className="num text-right">{f.n(r.ads)}</Td>
              </tr>))}</tbody>
          </Table>
        </Card>
      </>}
    </div>
  )
}
