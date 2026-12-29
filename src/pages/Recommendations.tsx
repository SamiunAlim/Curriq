import { useLiveQuery } from 'dexie-react-hooks'
import { Ban, Check, ChevronDown, FileDown, PenLine } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useParams } from 'react-router-dom'
import { AIInsight, ReasonDialog } from '@/components/insight'
import { useSession } from '@/components/session'
import { Empty, PageHead, RoleNotice, SeverityBadge, StatusBadge } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Button } from '@/components/ui/button'
import { Card, CardTitle } from '@/components/ui/card'
import { PageSkeleton } from '@/components/ui/skeleton'
import { useSkills, useThresholds } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { programGaps } from '@/lib/agents'
import { db } from '@/lib/db'
import { download, exportable, proposalPdf } from '@/lib/proposal'
import { decide, markExported } from '@/lib/repo'
import { severity } from '@/lib/rules'
import { can, deptHead } from '@/lib/session'
import type { Recommendation } from '@/lib/types'

export default function Recommendations() {
  const { slug = '' } = useParams()
  const { t, i18n } = useTranslation()
  const f = useFmt()
  const toast = useToast()
  const { persona } = useSession()
  const { name, map } = useSkills()
  const th = useThresholds()
  const [open, setOpen] = useState<string | null>(null)
  const [ask, setAsk] = useState<{ rec: Recommendation; to: 'Overridden' | 'Rejected' } | null>(null)
  const [busy, setBusy] = useState(false)
  const data = useLiveQuery(async () => {
    const program = await db.programs.where('slug').equals(slug).first()
    if (!program) return { program: null }
    const [institution, recs, g] = await Promise.all([db.institutions.get(program.institution_id), db.recommendations.where('program_id').equals(program.id).sortBy('order'), programGaps(program)])
    return { program, institution: institution!, recs, courses: g.courses, monitor: g.gaps.filter((x) => x.low && x.severity !== 'watch') }
  }, [slug])
  if (!data) return <PageSkeleton />
  if (!data.program) return <div className="page"><Empty title={t('prog.unknown')} body={t('notFound.body')} action={<Button asChild><Link to="/app/programs">{t('prog.back')}</Link></Button>} /></div>
  const { program, institution, recs, courses, monitor } = data
  const allowed = can(persona, 'rec.decide', { family: program.family })
  const text = (r: Recommendation) => r.edited_proposal ?? (r.fallback_used ? t(`rec.${r.change.kind}`, { skill: name(r.skill_id), course: `${r.change.course_code ?? ''} ${r.change.course_title ?? ''}`.trim(), old: r.change.replaced_text, from: r.change.from_code, credits: f.n(r.change.credits) }) : r.proposal)
  const why = (r: Recommendation) => (r.fallback_used || !r.explanation ? t('rec.why', { n: f.n(r.supporting_ads), skill: name(r.skill_id), demand: f.n(r.demand), coverage: f.n(r.coverage), gap: f.n(r.gap_score) }) : r.explanation)
  const act = async (r: Recommendation, to: 'Reviewed' | 'Approved' | 'Overridden' | 'Rejected', o?: { reason?: string; edited?: string }, who = persona) => {
    try { await decide(r.id, to, who, o); if (to !== 'Reviewed') toast.show(t('toast.saved')) } catch (e) { toast.fail(e) }
  }
  const toggle = (r: Recommendation) => { setOpen(open === r.id ? null : r.id); if (open !== r.id && r.status === 'Draft' && allowed) void act(r, 'Reviewed') }
  const exportPdf = async () => {
    const chosen = recs.filter(exportable)
    if (!chosen.length) { toast.show(t('rec.exportNone'), true); return }
    setBusy(true)
    try {
      const pdf = await proposalPdf({ program, institution, courses, recs: chosen, skills: map, by: persona.name })
      await markExported(chosen.map((r) => r.id), persona, program.family)
      download(pdf.blob, pdf.name); toast.show(t('rec.exported'))
    } catch (e) { toast.fail(e) } finally { setBusy(false) }
  }
  const role = i18n.language === 'bn' ? t('role.dept_head') : 'Dept Head'
  const decided = (r: Recommendation) => [...r.history].reverse().find((h) => h.to === 'Approved' || h.to === 'Overridden' || h.to === 'Rejected')
  return (
    <div className="page">
      <PageHead title={t('rec.title')} lede={t('rec.lede', { program: t(`family.${program.family}`), institution: institution.name })}>
        <Button variant="outline" asChild><Link to={`/app/programs/${slug}`}>{t('prog.heat')}</Link></Button>
        <Button variant="cta" disabled={busy || !can(persona, 'rec.export', { family: program.family })} onClick={exportPdf}><FileDown aria-hidden />{t(busy ? 'rec.exporting' : 'rec.export')}</Button>
      </PageHead>
      <RoleNotice perm="rec.decide" family={program.family} want={deptHead(program.family)} />
      {!recs.length ? <Empty title={t('rec.emptyTitle')} body={t('rec.emptyBody')} action={<Button asChild><Link to={`/app/programs/${slug}`}>{t('prog.heat')}</Link></Button>} /> : (
        <ol className="grid gap-4" data-tour="recs">{recs.map((r) => { const d = decided(r); const isOpen = open === r.id; return (
          <li key={r.id} data-testid={`rec-${r.order}`}>
            <Card className="p-0">
              <div className="flex flex-wrap items-start justify-between gap-3 p-5">
                <div className="min-w-0 flex-1"><p className="flex flex-wrap items-center gap-2 text-sm text-muted">{t('rec.n', { n: f.n(r.order) })}<SeverityBadge s={severity(r.gap_score, th)} /><StatusBadge s={r.status} /></p>
                  <h2 className="mt-1.5 font-sans text-lg font-semibold leading-snug">{text(r)}</h2>
                  {d && <p className="mt-1 text-sm"><strong data-testid="decision">{i18n.language === 'bn' ? t('rec.byLine', { status: t(`status.${d.to}`), role }) : `${d.to} by ${role}`}</strong>{d.reason && <span className="text-muted">. {t('rec.reasonLine', { reason: d.reason })}</span>}</p>}
                </div>
                <Button variant="outline" size="sm" aria-expanded={isOpen} onClick={() => toggle(r)}>{isOpen ? t('rec.hide') : t('rec.open', { n: f.n(r.order) })}<ChevronDown aria-hidden className={isOpen ? 'rotate-180' : ''} /></Button>
              </div>
              {isOpen && <div className="border-t border-line bg-paper/60 p-4">
                <AIInsight explanation={why(r)} confidence={r.confidence} ruleIds={r.rule_ids} recordIds={[r.skill_id, ...r.evidence]} fallback={r.fallback_used}
                  actions={r.status === 'Draft' || r.status === 'Reviewed' ? <>
                    <Button size="sm" disabled={!allowed} onClick={() => act(r, 'Approved')}><Check aria-hidden />{t('insight.approve')}</Button>
                    <Button size="sm" variant="outline" disabled={!allowed} onClick={() => setAsk({ rec: r, to: 'Overridden' })}><PenLine aria-hidden />{t('insight.override')}</Button>
                    <Button size="sm" variant="ghost" className="text-red-ink" disabled={!allowed} onClick={() => setAsk({ rec: r, to: 'Rejected' })}><Ban aria-hidden />{t('rec.reject')}</Button>
                  </> : <Button size="sm" variant="outline" onClick={() => act(r, 'Approved', undefined, { ...deptHead(program.family), name: 'Committee Member 2 (synthetic)' })}>{t('rec.second')} (E9)</Button>}>
                  <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div><dt className="font-semibold">{t('rec.credit')}</dt><dd>{r.credit_impact ? `+${f.n(r.credit_impact)} (R6)` : t('rec.creditNone')}</dd></div>
                    <div><dt className="font-semibold">{t('rec.po')}</dt><dd>{t('rec.poOk')}</dd></div>
                    {!!r.blocked_options.length && <div className="rounded-xl bg-red-soft p-3 sm:col-span-2" data-testid="blocked"><dt className="font-semibold text-red-ink">{t('rec.blocked')}</dt>{r.blocked_options.map((b, i) => <dd key={i} className="mt-1">{b.rule === 'R6' ? t('rec.blockedR6', { total: f.n(Number(b.detail.total)), max: f.n(Number(b.detail.max)) }) : t('rec.blockedR5', { text: b.detail.text, po: b.detail.po })}</dd>)}</div>}
                    {!!r.history.length && <div className="sm:col-span-2"><dt className="font-semibold">{t('rec.history')}</dt>{r.history.map((h, i) => <dd key={i} className="text-muted">{f.time(h.at)}: {t(`status.${h.from}`)} → {t(`status.${h.to}`)}, {h.actor}</dd>)}</div>}
                  </dl>
                </AIInsight>
              </div>}
            </Card>
          </li>) })}</ol>)}
      {!!monitor.length && <Card className="mt-6"><CardTitle>{t('rec.monitor')}</CardTitle><p className="mt-1 text-sm text-muted">{t('rec.monitorBody')}</p><ul className="mt-3 flex flex-wrap gap-2 text-sm">{monitor.slice(0, 14).map((m) => <li key={m.skill_id} className="rounded-full border border-dashed border-[#8A8371] px-3 py-1">{name(m.skill_id)}: {t('common.ads', { n: f.n(m.ads) })}</li>)}</ul></Card>}
      {ask && <ReasonDialog key={ask.rec.id + ask.to} open onOpenChange={(o) => !o && setAsk(null)} title={t(ask.to === 'Overridden' ? 'rec.overrideTitle' : 'rec.rejectTitle')} submitLabel={t(ask.to === 'Overridden' ? 'insight.override' : 'rec.reject')}
        edited={ask.to === 'Overridden' ? { label: t('rec.edited'), value: text(ask.rec) } : undefined} onSubmit={(reason, edited) => act(ask.rec, ask.to, { reason, ...(ask.to === 'Overridden' && edited.trim() !== text(ask.rec) ? { edited } : {}) })} />}
    </div>
  )
}
