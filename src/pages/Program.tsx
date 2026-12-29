import { useLiveQuery } from 'dexie-react-hooks'
import { Check, Minus, Search } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { AIInsight } from '@/components/insight'
import { useSession } from '@/components/session'
import { Empty, LowBadge, PageHead, RoleNotice, SeverityBadge } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { PageSkeleton } from '@/components/ui/skeleton'
import { useSkills, useThresholds } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { programGaps, runAnalyst } from '@/lib/agents'
import type { AgentResult } from '@/lib/agents/harness'
import { db } from '@/lib/db'
import { courseCoverage } from '@/lib/rules'
import { can, deptHead } from '@/lib/session'
import { cn } from '@/lib/utils'

export default function ProgramPage() {
  const { slug = '' } = useParams()
  const { t } = useTranslation()
  const f = useFmt()
  const { persona } = useSession()
  const toast = useToast()
  const { name } = useSkills()
  const th = useThresholds()
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<AgentResult<'analyst'> | null>(null)
  const data = useLiveQuery(async () => {
    const program = await db.programs.where('slug').equals(slug).first()
    if (!program) return { program: null }
    const [institution, g, run] = await Promise.all([db.institutions.get(program.institution_id), programGaps(program), db.meta.get(`analysed:${program.id}`)])
    return { program, institution, ...g, analysed: !!run }
  }, [slug])
  if (!data) return <PageSkeleton />
  if (!data.program) return <div className="page"><Empty title={t('prog.unknown')} body={t('notFound.body')} action={<Button asChild><Link to="/app/programs">{t('prog.back')}</Link></Button>} /></div>
  const { program, institution, gaps, courses, totalAds, analysed } = data
  const rows = gaps.slice(0, 20)
  const allowed = can(persona, 'program.analyse', { family: program.family })
  const analyse = async () => { setBusy(true); try { setResult(await runAnalyst(program, persona)) } catch (e) { toast.fail(e) } finally { setBusy(false) } }
  return (
    <div className="page max-w-7xl">
      <PageHead title={t(`family.${program.family}`)} lede={`${institution?.name}, ${t(`city.${program.city}`)}. ${t('prog.creditsOf', { n: f.n(program.credits_total), max: f.n(program.credits_max) })}. ${t('prog.sample', { n: f.n(courses.length), credits: f.n(program.credits_total) })}`}>
        <Button variant="outline" asChild><Link to={`/app/programs/${slug}/recommendations`}>{t('prog.recs')}</Link></Button>
        <Button variant="cta" data-tour="analyse" disabled={busy || !allowed} onClick={analyse}><Search aria-hidden />{t(busy ? 'prog.analysing' : analysed ? 'prog.again' : 'prog.analyse')}</Button>
      </PageHead>
      <RoleNotice perm="program.analyse" family={program.family} want={deptHead(program.family)} />
      {result && <div className="mb-5"><AIInsight explanation={result.output.explanation} confidence={result.output.confidence} ruleIds={result.output.rule_ids} recordIds={result.output.record_ids} fallback={result.fallback} needsHuman={result.needsHuman} decisionId={result.decisionId} /></div>}
      {!analysed ? <Empty title={t('prog.startTitle')} body={t('prog.startBody', { courses: f.n(courses.length), ads: f.n(totalAds) })} action={<Button onClick={analyse} disabled={busy || !allowed}>{t('prog.analyse')}</Button>} /> : (
        <Card data-testid="heatmap">
          <CardTitle>{t('prog.heat')}</CardTitle>
          <p className="mt-1 text-sm text-muted">{t('prog.heatBody')} {t('prog.labels', { critical: f.n(th.critical), important: f.n(th.important) })}</p>
          <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm"><li className="flex items-center gap-2"><span className="grid size-5 place-items-center rounded bg-green text-white"><Check className="size-3.5" aria-hidden /></span>{t('prog.full')}</li><li className="flex items-center gap-2"><span className="grid size-5 place-items-center rounded bg-[#A9D3C1] text-ink"><Minus className="size-3.5" aria-hidden /></span>{t('prog.half')}</li><li className="flex items-center gap-2"><span className="size-5 rounded border border-line bg-paper" />{t('prog.none')}</li></ul>
          <div className="mt-4 overflow-x-auto" role="region" aria-label={t('prog.heat')} tabIndex={0}>
            <table className="border-separate border-spacing-0.5 text-sm">
              <thead><tr><th scope="col" className="sticky left-0 z-10 min-w-40 bg-white px-2 py-2 text-left text-xs">{t('common.skill')}</th><th scope="col" className="px-2 text-right text-xs">{t('prog.demand')}</th><th scope="col" className="px-2 text-right text-xs">{t('prog.cov')}</th><th scope="col" className="px-2 text-right text-xs">{t('prog.gap')}</th><th scope="col" className="px-2 text-left text-xs">{t('common.status')}</th>
                {courses.map((c) => <th key={c.id} scope="col" title={c.title} className="h-24 w-9 align-bottom"><span className="inline-block rotate-180 whitespace-nowrap font-mono text-[11px] font-medium [writing-mode:vertical-rl]">{c.code}</span></th>)}</tr></thead>
              <tbody>{rows.map((r) => (
                <tr key={r.skill_id} data-severity={r.severity}>
                  <th scope="row" className="sticky left-0 z-10 bg-white px-2 py-1.5 text-left font-semibold">{name(r.skill_id)}</th>
                  <td className="num px-2 text-right">{f.n(r.demand)}</td><td className="num px-2 text-right">{f.n(r.coverage)}</td>
                  <td className={cn('num rounded px-2 text-right font-semibold', r.severity === 'critical' ? 'bg-red-soft text-red-ink' : r.severity === 'important' ? 'bg-amber-soft text-amber-ink' : 'bg-green-soft text-green')}>{f.n(r.gap)}</td>
                  <td className="px-2"><span className="flex gap-1"><SeverityBadge s={r.severity} />{r.low && <LowBadge />}</span></td>
                  {courses.map((c) => { const v = courseCoverage(r.skill_id, c); const label = `${c.code} ${c.title}, ${name(r.skill_id)}: ${t(v === 1 ? 'prog.full' : v ? 'prog.half' : 'prog.none')}`; return <td key={c.id} title={label} className={cn('size-9 rounded text-center', v === 1 ? 'bg-green text-white' : v ? 'bg-[#A9D3C1] text-ink' : 'bg-paper hover:bg-[#ECE8DC]')}>{v === 1 ? <Check className="mx-auto size-4" aria-hidden /> : v ? <Minus className="mx-auto size-4" aria-hidden /> : null}<span className="sr-only">{f.n(v)}</span></td> })}
                </tr>))}</tbody>
            </table>
          </div>
        </Card>)}
    </div>
  )
}
