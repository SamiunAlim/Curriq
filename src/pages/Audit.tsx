import { useLiveQuery } from 'dexie-react-hooks'
import { CheckCircle2, Play, XCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSession } from '@/components/session'
import { PageHead, RoleNotice } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, Td, Th } from '@/components/ui/table'
import check from '@/data/deploy-check.json'
import { useThresholds } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { runTestSet } from '@/lib/aitests'
import { db } from '@/lib/db'
import { demandIndex, outcomeSummary } from '@/lib/rules'
import { can, PERSONAS } from '@/lib/session'

interface Check { id: string; name: string; pass: boolean; ms: number; at: string }
const results = check.results as Check[]
export default function Audit() {
  const { t } = useTranslation()
  const f = useFmt()
  const toast = useToast()
  const th = useThresholds()
  const { persona } = useSession()
  const [busy, setBusy] = useState(false)
  const [rows, setRows] = useState(25)
  const tests = useLiveQuery(async () => ({ cases: await db.ai_tests.orderBy('id').toArray(), last: (await db.meta.get('tests'))?.value as { at: string; passed: number; total: number } | undefined }), [])
  const log = useLiveQuery(async () => ({ total: await db.audit_log.count(), rows: await db.audit_log.orderBy('id').reverse().limit(rows).toArray(), decisions: await db.ai_decisions.orderBy('created_at').reverse().limit(15).toArray() }), [rows])
  const fair = useLiveQuery(async () => {
    const [institutions, programs, students, grads, ads, plans] = await Promise.all([db.institutions.toArray(), db.programs.toArray(), db.students.toArray(), db.graduates.toArray(), db.job_ads.toArray(), db.coach_history.toArray()])
    return institutions.map((i) => {
      const own = programs.filter((p) => p.institution_id === i.id), ids = new Set(own.map((p) => p.id)), st = students.filter((s) => ids.has(s.program_id))
      const enough = st.filter((s) => !demandIndex(ads, { family: own.find((p) => p.id === s.program_id)!.family, city: s.preferred_area, now: new Date(), minAds: th.lowData }).lowProgram).length
      return { i, students: st.length, consent: st.filter((s) => s.consent).length, enough, plans: new Set(plans.filter((p) => st.some((s) => s.id === p.student_id)).map((p) => p.student_id)).size, rate: outcomeSummary(grads.filter((g) => ids.has(g.program_id))).responseRate }
    })
  }, [th.lowData])
  const run = async () => { setBusy(true); try { await runTestSet(persona) } catch (e) { toast.fail(e) } finally { setBusy(false) } }
  const Mark = ({ ok }: { ok: boolean }) => <Badge tone={ok ? 'watch' : 'bad'}>{ok ? <CheckCircle2 aria-hidden /> : <XCircle aria-hidden />}{t(ok ? 'audit.pass' : 'audit.fail')}</Badge>
  const share = (a: number, b: number) => (b ? `${f.n(a)} (${f.pct((a / b) * 100)})` : '–')
  return (
    <div className="page max-w-7xl">
      <PageHead title={t('audit.title')} lede={t('audit.lede')} />
      <RoleNotice perm="tests.run" want={PERSONAS.auditor} />
      <div className="grid gap-5">
        <Card><div className="flex flex-wrap items-start justify-between gap-3"><div><CardTitle>{t('audit.tests')}</CardTitle><CardDescription>{t('audit.testsBody')}</CardDescription></div><Button variant="cta" disabled={busy || !can(persona, 'tests.run')} onClick={run}><Play aria-hidden />{t(busy ? 'audit.running' : 'audit.run')}</Button></div>
          <p className="mt-3 text-sm" role="status" data-testid="accuracy">{tests?.last ? <><strong className="text-2xl">{t('audit.accuracy')} {f.pct((tests.last.passed / tests.last.total) * 100)}</strong><span className="ml-3 text-muted">{t('audit.accuracyOf', { pass: f.n(tests.last.passed), total: f.n(tests.last.total) })}. {t('audit.lastRun', { time: f.time(tests.last.at) })}</span></> : <span className="text-muted">{t('audit.never')}</span>}</p>
          <Table label={t('audit.tests')} className="mt-3" data-testid="tests"><thead><tr><Th>{t('audit.case')}</Th><Th>{t('audit.expected')}</Th><Th>{t('audit.actual')}</Th><Th>{t('audit.mode')}</Th><Th>{t('audit.result')}</Th></tr></thead>
            <tbody>{tests?.cases.map((c) => <tr key={c.id}><Td className="min-w-52"><strong>{c.id}</strong> {c.title}<span className="block break-words text-xs text-muted">{Object.values(c.input).join(', ').slice(0, 90)}</span></Td><Td className="max-w-64 break-words font-mono text-xs">{JSON.stringify(c.expected)}</Td><Td className="max-w-64 break-words font-mono text-xs">{c.last_result ?? '–'}</Td><Td>{c.mode ? t(c.mode === 'ai' ? 'audit.modeAi' : 'audit.modeRules') : '–'}</Td><Td>{c.passed === undefined ? '–' : <Mark ok={c.passed} />}</Td></tr>)}</tbody></Table></Card>
        <Card data-tour="log"><CardTitle>{t('audit.log')}</CardTitle><CardDescription>{t('audit.logBody')} {log && t('audit.rows', { n: f.n(log.total) })}</CardDescription>
          <Table label={t('audit.log')} className="mt-3" data-testid="log"><thead><tr><Th>{t('common.time')}</Th><Th>{t('audit.who')}</Th><Th>{t('audit.action')}</Th><Th>{t('audit.entity')}</Th><Th>{t('audit.before')}</Th><Th>{t('audit.after')}</Th></tr></thead>
            <tbody>{log?.rows.map((r) => <tr key={r.id}><Td className="whitespace-nowrap">{f.time(r.created_at)}</Td><Td>{r.actor}</Td><Td className="font-mono text-xs">{r.action}</Td><Td className="font-mono text-xs">{r.entity}</Td><Td className="max-w-48 break-words">{r.before || '–'}</Td><Td className="max-w-72 break-words">{r.after || '–'}</Td></tr>)}</tbody></Table>
          {!!log && log.total > rows && <Button variant="outline" size="sm" className="mt-3" onClick={() => setRows((n) => n + 50)}>{t('emp.more')}</Button>}</Card>
        <Card><CardTitle>{t('audit.decisions')}</CardTitle>{log?.decisions.length ? <Table label={t('audit.decisions')} className="mt-3"><thead><tr><Th>{t('common.time')}</Th><Th>{t('audit.agent')}</Th><Th>{t('audit.summary')}</Th><Th>{t('insight.confidence')}</Th><Th>{t('insight.rules')}</Th><Th>{t('audit.mode')}</Th><Th>{t('audit.latency')}</Th><Th>{t('audit.reviewed')}</Th></tr></thead>
          <tbody>{log.decisions.map((d) => <tr key={d.id}><Td className="whitespace-nowrap">{f.time(d.created_at)}</Td><Td>{d.agent}<span className="block font-mono text-xs text-muted">{d.id}</span></Td><Td className="max-w-64 break-words">{d.input_summary}</Td><Td className="num">{f.pct(d.confidence * 100)}</Td><Td>{d.rule_ids.join(', ')}</Td><Td>{t(d.fallback_used ? 'insight.fallback' : 'insight.live')}</Td><Td className="num">{t('audit.seconds', { n: f.n(d.latency_ms / 1000, 2) })}</Td><Td>{d.approved_by ?? (d.needs_human ? t('audit.waiting') : '–')}</Td></tr>)}</tbody></Table> : <p className="mt-3 text-sm">{t('audit.decisionsEmpty')}</p>}</Card>
        <Card><CardTitle>{t('audit.fair')}</CardTitle><CardDescription>{t('audit.fairBody')}</CardDescription><Table label={t('audit.fair')} className="mt-3"><thead><tr><Th>{t('out.institution')}</Th><Th>{t('common.city')}</Th><Th>{t('audit.fairStudents')}</Th><Th>{t('audit.fairConsent')}</Th><Th>{t('audit.fairEvidence')}</Th><Th>{t('audit.fairPlans')}</Th><Th>{t('audit.fairResponse')}</Th></tr></thead>
          <tbody>{fair?.map((r) => <tr key={r.i.id}><Td className="font-medium">{r.i.name}</Td><Td>{t(`city.${r.i.city}`)}</Td><Td className="num">{f.n(r.students)}</Td><Td className="num">{share(r.consent, r.students)}</Td><Td className="num">{share(r.enough, r.students)}</Td><Td className="num">{f.n(r.plans)}</Td><Td className="num">{f.pct(r.rate)}</Td></tr>)}</tbody></Table><p className="mt-3 text-sm">{t('audit.fairNote')}</p></Card>
        <Card data-testid="deploy"><CardTitle>{t('audit.deploy')}</CardTitle><CardDescription>{t('audit.deployBody')}</CardDescription>{!results.length ? <p className="mt-3 text-sm">{t('audit.deployNone')}</p> : <><p className="mt-3 text-sm font-semibold">{t('audit.deploySum', { pass: f.n(results.filter((r) => r.pass).length), total: f.n(results.length), time: f.time(check.checked_at) })}</p>
          <Table label={t('audit.deploy')} className="mt-3"><thead><tr><Th>{t('audit.check')}</Th><Th>{t('audit.result')}</Th><Th>{t('audit.took')}</Th><Th>{t('common.time')}</Th></tr></thead><tbody>{results.map((r) => <tr key={r.id}><Td><strong className="font-mono text-xs">{r.id}</strong> {r.name}</Td><Td><Mark ok={r.pass} /></Td><Td className="num">{t('audit.seconds', { n: f.n(r.ms / 1000) })}</Td><Td className="whitespace-nowrap">{f.time(r.at)}</Td></tr>)}</tbody></Table></>}</Card>
      </div>
    </div>
  )
}
