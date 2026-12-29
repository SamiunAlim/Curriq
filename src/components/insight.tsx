import { Check, PenLine, Sparkles, UserCheck } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field, Textarea } from '@/components/ui/field'
import { useFmt } from '@/hooks/useFmt'
import { recordVerdict } from '@/lib/repo'
import { usePersonaName, useSession } from './session'
import { Meter, RuleChips } from './shared'
import { useToast } from './toast'

export function ReasonDialog({ open, onOpenChange, title, edited, submitLabel, onSubmit }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; edited?: { label: string; value: string }; submitLabel: string; onSubmit: (reason: string, edited: string) => Promise<void> }) {
  const { t } = useTranslation()
  const [reason, setReason] = useState('')
  const [text, setText] = useState(edited?.value ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} description={t('insight.reasonBody')}>
      <form className="grid gap-4" noValidate onSubmit={async (e) => {
        e.preventDefault()
        if (reason.trim().length < 5) { setError(t('insight.reasonError')); return }
        setBusy(true)
        try { await onSubmit(reason.trim(), text); onOpenChange(false); setReason('') } finally { setBusy(false) }
      }}>
        {edited && <Field label={edited.label}>{(a) => <Textarea {...a} value={text} onChange={(e) => setText(e.target.value)} maxLength={400} />}</Field>}
        <Field label={t('insight.reason')} error={error || undefined} hint={t('insight.reasonHint')}>{(a) => <Textarea {...a} value={reason} onChange={(e) => { setReason(e.target.value); setError('') }} maxLength={300} />}</Field>
        <div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => onOpenChange(false)}>{t('common.cancel')}</Button><Button type="submit" disabled={busy}>{submitLabel}</Button></div>
      </form>
    </Dialog>
  )
}

export interface InsightProps {
  heading?: string; explanation: string; confidence: number; ruleIds: string[]; recordIds?: string[]; fallback: boolean; needsHuman?: boolean; children?: ReactNode
  /** Default actions record the verdict on this AI decision. Pass `actions` to replace them. */
  decisionId?: string; actions?: ReactNode
}
export function AIInsight(p: InsightProps) {
  const { t } = useTranslation()
  const f = useFmt()
  const { persona } = useSession()
  const personaName = usePersonaName()
  const toast = useToast()
  const [verdict, setVerdict] = useState<{ id: string; ok: boolean; name: string } | null>(null)
  const [ask, setAsk] = useState(false)
  const done = verdict && verdict.id === p.decisionId ? verdict : null
  const settle = async (ok: boolean, reason = '') => {
    try { await recordVerdict(p.decisionId!, ok, reason, persona); setVerdict({ id: p.decisionId!, ok, name: personaName(persona) }) } catch (e) { toast.fail(e) }
  }
  const pct = Math.round(p.confidence * 100)
  return (
    <Card className="border-green/35" data-testid="ai-insight">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="inline-flex items-center gap-2 font-semibold text-green"><Sparkles className="size-4" aria-hidden />{t('insight.title')}</p>
        <Badge tone={p.fallback ? 'warn' : 'watch'}>{t(p.fallback ? 'insight.fallback' : 'insight.live')}</Badge>
      </div>
      {p.heading && <h3 className="mt-2 text-lg font-semibold leading-snug">{p.heading}</h3>}
      {p.children && <div className="mt-3">{p.children}</div>}
      <dl className="mt-4 grid gap-x-6 gap-y-3 border-t border-line pt-4 text-sm sm:grid-cols-[1fr_12rem]">
        <div><dt className="font-semibold">{t('insight.why')}</dt><dd className="mt-0.5 text-muted">{p.explanation}</dd></div>
        <div><dt className="flex justify-between font-semibold"><span>{t('insight.confidence')}</span><span className="num">{f.pct(pct)}</span></dt><dd className="mt-2"><Meter value={pct} label={t('insight.confidence')} className={pct < 70 ? 'bg-amber' : undefined} /></dd></div>
        <div className="sm:col-span-2 flex flex-wrap items-center gap-2"><dt className="font-semibold">{t('insight.rules')}</dt><dd><RuleChips ids={p.ruleIds} /></dd></div>
        {!!p.recordIds?.length && <div className="sm:col-span-2"><dt className="font-semibold">{t('insight.records')}</dt><dd className="mt-0.5 break-words font-mono text-xs text-muted">{p.recordIds.slice(0, 14).join(', ')}</dd></div>}
      </dl>
      {p.needsHuman && <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-soft px-3 py-2 text-sm text-amber-ink"><UserCheck className="mt-0.5 size-4 shrink-0" aria-hidden />{t('insight.human')}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        {p.actions ?? (p.decisionId && (done
          ? <p role="status" className="text-sm font-semibold text-green">{t(done.ok ? 'insight.approved' : 'insight.overridden', { name: done.name })}</p>
          : <><Button size="sm" onClick={() => settle(true)}><Check aria-hidden />{t('insight.approve')}</Button><Button size="sm" variant="outline" onClick={() => setAsk(true)}><PenLine aria-hidden />{t('insight.override')}</Button></>))}
      </div>
      <ReasonDialog open={ask} onOpenChange={setAsk} title={t('insight.reasonTitle')} submitLabel={t('insight.override')} onSubmit={(r) => settle(false, r)} />
    </Card>
  )
}
