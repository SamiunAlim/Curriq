import { useLiveQuery } from 'dexie-react-hooks'
import { ExternalLink, Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AIInsight } from '@/components/insight'
import { useSession } from '@/components/session'
import { Empty, LowBadge, PageHead, RoleNotice } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { Field, Select } from '@/components/ui/field'
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton'
import { useSkills } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { runCoach, type CoachContext } from '@/lib/agents'
import type { AgentResult } from '@/lib/agents/harness'
import { audit, db, nowIso, remember } from '@/lib/db'
import { can } from '@/lib/session'

interface Made { student: string; lang: string; result: AgentResult<'coach'>; context: CoachContext }
export default function Coach() {
  const { t, i18n } = useTranslation()
  const f = useFmt()
  const toast = useToast()
  const { persona, choose } = useSession()
  const { name } = useSkills()
  const isStudent = persona.role === 'student'
  const [picked, setPicked] = useState('STU-01')
  const id = isStudent ? persona.scope : picked
  const [agree, setAgree] = useState(false)
  const [busy, setBusy] = useState(false)
  const [made, setMade] = useState<Made | null>(null)
  const [none, setNone] = useState(false)
  const data = useLiveQuery(async () => {
    const [students, programs, student, history] = await Promise.all([db.students.toArray(), db.programs.toArray(), db.students.get(id), db.coach_history.where('student_id').equals(id).toArray()])
    const program = programs.find((p) => p.id === student?.program_id)
    const institution = program && (await db.institutions.get(program.institution_id))
    return { students: students.map((s) => ({ id: s.id, institution: programs.find((p) => p.id === s.program_id)?.institution_id })), student, program, institution, history }
  }, [id])
  const allowed = can(persona, 'coach.own') || can(persona, 'coach.institution')
  const label = (sid: string) => (sid === 'STU-01' ? t('coach.rahim') : t('coach.sample', { n: f.n(Number(sid.slice(4))) }))
  const make = async () => {
    if (!data?.student || !data.program) return
    setBusy(true); setNone(false)
    try {
      if (!data.student.consent) { await db.students.update(id, { consent: true }); await audit(persona, 'consent.given', id, 'no', 'yes') }
      const r = await runCoach(data.student, data.program, persona)
      if ('noEvidence' in r) { setNone(true); setMade(null); return }
      const lang = i18n.language
      setMade({ student: id, lang, ...r })
      await db.coach_history.add({ student_id: id, plan: r.result.output, lang, created_at: nowIso() })
      await remember(persona.name, 'action', 'coach.plan', id)
    } catch (e) { toast.fail(e) } finally { setBusy(false) }
  }
  const remake = useRef(make)
  remake.current = make
  const current = made?.student === id ? made : null
  // A live AI answer is written in one language, so ask again after a language switch. The rule-based plan is translated on screen.
  useEffect(() => { if (current && !current.result.fallback && current.lang !== i18n.language) void remake.current() }, [i18n.language, current])
  if (!data) return <PageSkeleton />
  const { student, program, institution, history } = data
  if (!student || !program) return <div className="page"><Empty title={t('common.error')} body={t('common.errorBody')} /></div>
  const options = isStudent || persona.role !== 'career' ? data.students : data.students.filter((s) => s.institution === persona.scope)
  const city = t(`city.${student.preferred_area}`)
  const o = current?.result.output
  const names = (ids: string[]) => new Intl.ListFormat(i18n.language, { type: 'conjunction' }).format(ids.map(name))
  return (
    <div className="page">
      <PageHead title={t('coach.title')} lede={t('coach.lede')} />
      <RoleNotice perm={persona.role === 'career' ? 'coach.institution' : 'coach.own'} />
      <div className="grid items-start gap-5 lg:grid-cols-[20rem_minmax(0,1fr)]">
        <div className="grid gap-5">
          <Card data-tour="profile">
            <Field label={t('coach.pick')} hint={t('coach.pickHint')}>{(a) => <Select {...a} data-testid="student" value={id} onChange={(e) => { const v = e.target.value; setNone(false); setAgree(false); if (isStudent) choose({ role: 'student', name: v === 'STU-01' ? 'Rahim (synthetic)' : `Student ${Number(v.slice(4))} (synthetic)`, scope: v }); else setPicked(v) }}>{options.map((s) => <option key={s.id} value={s.id}>{s.id === 'STU-01' ? `${t('coach.sample', { n: f.n(1) })}: ${t('coach.rahim')}` : label(s.id)}</option>)}</Select>}</Field>
            <h2 className="mt-5 text-2xl">{label(id)}</h2>
            <p className="text-sm text-muted">{t(`family.${program.family}`)}, {institution?.name}. {t('coach.year', { n: f.n(student.year) })}</p>
            <dl className="mt-4 grid gap-3 text-sm">
              <div><dt className="font-semibold">{t('coach.has')}</dt><dd className="mt-1 flex flex-wrap gap-1.5">{student.skill_ids.map((s) => <Badge key={s} tone="watch">{name(s)}</Badge>)}</dd></div>
              <div><dt className="font-semibold">{t('coach.city')}</dt><dd>{city}</dd></div>
            </dl>
            <div className="mt-4 border-t border-line pt-4 text-sm">{student.consent ? <p className="text-muted">{t('coach.consentOk')}</p> : <label className="flex items-start gap-3"><input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1 size-5 accent-brand" />{t('coach.consentAsk')}</label>}</div>
            <Button variant="cta" className="mt-4 w-full" data-tour="make-plan" disabled={busy || !allowed || (!student.consent && !agree)} onClick={make}><Sparkles aria-hidden />{t(busy ? 'coach.making' : 'coach.make')}</Button>
          </Card>
          {!!history.length && <Card><h2 className="font-sans text-base font-semibold">{t('coach.history')}</h2><ul className="mt-2 text-sm text-muted">{history.slice(-5).reverse().map((h) => <li key={h.id}>{f.time(h.created_at)}</li>)}</ul></Card>}
        </div>
        <div aria-live="polite" className="grid gap-5">
          {busy && !current && <Card className="grid gap-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-28" /><Skeleton className="h-40" /></Card>}
          {none && <Empty title={t('insight.noEvidence')} body={t('demand.emptyBody')} />}
          {!busy && !current && !none && <Empty title={t('coach.emptyTitle')} body={t('coach.emptyBody', { city })} />}
          {current && o && <AIInsight heading={t('coach.gaps', { city })} explanation={current.result.fallback ? t(current.context.low ? 'ai.coach.low' : 'ai.coach.explain', { ads: f.n(current.context.totalAds) }) : o.explanation} confidence={o.confidence} ruleIds={o.rule_ids} recordIds={o.record_ids} fallback={current.result.fallback} needsHuman={current.result.needsHuman} decisionId={current.result.decisionId}>
            <ol className="divide-y divide-line" data-testid="gaps">{current.context.gaps.map((g, i) => <li key={g.skill_id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5"><span className="num w-5 font-display text-xl text-brand">{f.n(i + 1)}</span><strong className="flex-1">{name(g.skill_id)}</strong><span className="text-sm text-muted">{t('coach.gapAds', { n: f.n(g.ads), d: f.n(g.demand) })}</span>{g.low && <LowBadge />}</li>)}</ol>
            <CardTitle className="mt-6">{t('coach.plan')}</CardTitle>
            <ol className="mt-3 grid gap-3" data-testid="plan">{o.steps.map((s, i) => (
              <li key={i} className="rounded-xl border border-line bg-paper/70 p-4">
                <p className="text-sm font-semibold text-brand">{t('coach.weeks', { a: f.n(s.week_from), b: f.n(s.week_to) })}</p>
                <p className="mt-0.5 font-semibold">{current.result.fallback ? t(`coach.step.${i}`, { skills: names(s.skill_ids) }) : s.title}</p>
                <p className="mt-1 text-sm text-muted">{current.result.fallback ? t(`coach.detail.${i}`) : s.detail}</p>
                <ul className="mt-1">{s.link_ids.map((l) => current.context.links.find((x) => x.id === l)).map((l) => l && <li key={l.id}><a href={l.url} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand underline underline-offset-4"><ExternalLink className="size-4 shrink-0" aria-hidden />{l.title}, {l.provider}</a> <span className="text-xs text-muted">{t('coach.free')}</span></li>)}</ul>
              </li>))}</ol>
            <p className="mt-4 text-sm text-muted">{t('coach.noPromise')}</p>
          </AIInsight>}
        </div>
      </div>
    </div>
  )
}
