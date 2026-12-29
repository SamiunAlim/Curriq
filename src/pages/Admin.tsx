import { zodResolver } from '@hookform/resolvers/zod'
import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import * as z from 'zod'
import '@/lib/zod-config'
import { useSession } from '@/components/session'
import { PageHead, RoleNotice } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Field, Input, Select } from '@/components/ui/field'
import { Table, Td, Th } from '@/components/ui/table'
import { useSkills, useThresholds } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { db } from '@/lib/db'
import { decideCandidate, resetDemo, reviewDecision, saveThresholds, setEmployerVerified, setUserRole } from '@/lib/repo'
import { can, PERSONAS } from '@/lib/session'
import { GROUPS, type Group, type Role, type SkillCandidate, type Thresholds } from '@/lib/types'

const RANGE: Record<keyof Thresholds, [number, number, number]> = { critical: [1, 100, 0.1], important: [1, 100, 0.1], lowData: [1, 200, 1], lowResponse: [1, 100, 1], aiConfidence: [0, 1, 0.01] }
const num = (k: keyof Thresholds) => z.number({ error: 'range' }).min(RANGE[k][0], 'range').max(RANGE[k][1], 'range')
const Schema = z.object({ critical: num('critical'), important: num('important'), lowData: num('lowData'), lowResponse: num('lowResponse'), aiConfidence: num('aiConfidence') }).refine((v) => v.important < v.critical, { path: ['important'], message: 'order' })
const KEYS = { critical: 'critical', important: 'important', lowData: 'lowData', lowResponse: 'lowResponse', aiConfidence: 'ai' } as const

function Limits({ locked }: { locked: boolean }) {
  const { t } = useTranslation()
  const f = useFmt()
  const toast = useToast()
  const { persona } = useSession()
  const th = useThresholds()
  const [saved, setSaved] = useState(false)
  const { register, handleSubmit, reset, formState: { errors, isDirty } } = useForm<Thresholds>({ resolver: zodResolver(Schema), values: th })
  useEffect(() => { if (isDirty) setSaved(false) }, [isDirty])
  const save = handleSubmit(async (v) => { try { await saveThresholds(v, persona); reset(v); setSaved(true) } catch (e) { toast.fail(e) } })
  return (
    <Card className="md:col-span-2"><CardTitle>{t('adm.limits')}</CardTitle>
      <form noValidate onSubmit={save} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {(Object.keys(KEYS) as (keyof Thresholds)[]).map((k) => { const m = errors[k]?.message; const [min, max, step] = RANGE[k]; return <Field key={k} label={t(`adm.${KEYS[k]}`)} hint={t(`adm.${KEYS[k]}Hint`)} error={m ? (m === 'order' ? t('adm.e.order') : t('adm.e.range', { min: f.n(min), max: f.n(max) })) : undefined}>{(a) => <Input {...a} type="number" inputMode="decimal" min={min} max={max} step={step} {...register(k, { valueAsNumber: true })} />}</Field> })}
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2 lg:col-span-3"><Button type="submit" disabled={locked}>{t('common.save')}</Button>
          {saved && <p role="status" className="flex flex-wrap items-center gap-x-3 text-sm font-semibold text-brand">{t('adm.saved')}<Link className="inline-flex min-h-11 items-center underline underline-offset-4" to="/app/programs/cse">{t('adm.seeHeat')}</Link><Link className="inline-flex min-h-11 items-center underline underline-offset-4" to="/audit">{t('adm.seeAudit')}</Link></p>}</div>
      </form></Card>
  )
}
function Candidate({ c, locked }: { c: SkillCandidate; locked: boolean }) {
  const { t } = useTranslation()
  const toast = useToast()
  const { persona } = useSession()
  const { list, name } = useSkills()
  const [group, setGroup] = useState<Group>('software')
  const [skill, setSkill] = useState('')
  const act = async (a: Parameters<typeof decideCandidate>[1]) => { try { await decideCandidate(c.id, a, persona); toast.show(t('toast.saved')) } catch (e) { toast.fail(e) } }
  return (
    <li className="grid gap-3 py-4 sm:grid-cols-2" data-testid="candidate"><p className="sm:col-span-2"><strong>{c.phrase}</strong> <span className="font-mono text-xs text-muted">{c.source}</span></p>
      <div className="flex items-end gap-2"><Field className="flex-1" label={t('adm.addTo')}>{(a) => <Select {...a} value={group} onChange={(e) => setGroup(e.target.value as Group)}>{GROUPS.map((g) => <option key={g} value={g}>{t(`group.${g}`)}</option>)}</Select>}</Field><Button variant="outline" disabled={locked} onClick={() => act({ type: 'accept', group })}>{t('adm.add')}</Button></div>
      <div className="flex items-end gap-2"><Field className="min-w-0 flex-1" label={t('adm.mapTo')}>{(a) => <Select {...a} value={skill} onChange={(e) => setSkill(e.target.value)}><option value="">–</option>{list?.map((s) => <option key={s.id} value={s.id}>{name(s.id)}</option>)}</Select>}</Field><Button variant="outline" disabled={locked || !skill} onClick={() => act({ type: 'map', skill_id: skill })}>{t('adm.map')}</Button></div>
      <Button variant="ghost" size="sm" className="justify-self-start text-red-ink" disabled={locked} onClick={() => act({ type: 'dismiss' })}>{t('adm.dismiss')}</Button></li>
  )
}
export default function Admin() {
  const { t, i18n } = useTranslation()
  const f = useFmt()
  const toast = useToast()
  const { persona } = useSession()
  const [ask, setAsk] = useState(false)
  const [busy, setBusy] = useState(false)
  const data = useLiveQuery(async () => ({ users: await db.users.toArray(), rules: await db.rules.toArray(), candidates: await db.candidates.where('status').equals('open').toArray(), pending: await db.employers.filter((e) => !e.verified).toArray(), verified: await db.employers.filter((e) => e.verified).count(), queue: await db.ai_decisions.filter((d) => d.needs_human).reverse().sortBy('created_at') }), [])
  const locked = !can(persona, 'rules.write')
  const run = async (p: Promise<unknown>) => { try { await p; toast.show(t('toast.saved')) } catch (e) { toast.fail(e) } }
  const reset = async () => { setBusy(true); try { await resetDemo(persona); setAsk(false); toast.show(t('adm.resetDone')) } catch (e) { toast.fail(e) } finally { setBusy(false) } }
  return (
    <div className="page">
      <PageHead title={t('adm.title')} lede={t('adm.lede')} />
      <RoleNotice perm="rules.write" want={PERSONAS.admin} />
      <div className="grid items-start gap-5 md:grid-cols-2">
        <Limits locked={locked} />
        <Card><CardTitle>{t('adm.candidates')}</CardTitle><CardDescription>{t('adm.candidatesBody')}</CardDescription>{data?.candidates.length ? <ul className="divide-y divide-line">{data.candidates.map((c) => <Candidate key={c.id} c={c} locked={locked} />)}</ul> : <p className="mt-4 text-sm">{t('adm.candidatesEmpty')}</p>}</Card>
        <div className="grid gap-5">
          <Card><CardTitle>{t('adm.queue')}</CardTitle><CardDescription>{t('adm.queueBody')}</CardDescription>{data?.queue.length ? <ul className="divide-y divide-line">{data.queue.slice(0, 8).map((d) => <li key={d.id} className="py-3 text-sm"><p><strong>{d.agent}</strong> <span className="font-mono text-xs text-muted">{d.id}</span> {f.pct(d.confidence * 100)}</p><p className="break-words text-muted">{d.input_summary}</p><div className="mt-2 flex gap-2"><Button size="sm" variant="outline" disabled={locked} onClick={() => run(reviewDecision(d.id, true, persona))}>{t('adm.accept')}</Button><Button size="sm" variant="ghost" className="text-red-ink" disabled={locked} onClick={() => run(reviewDecision(d.id, false, persona))}>{t('rec.reject')}</Button></div></li>)}</ul> : <p className="mt-4 text-sm">{t('adm.queueEmpty')}</p>}</Card>
          <Card><CardTitle>{t('adm.verify')}</CardTitle>{data?.pending.length ? <ul className="mt-2 divide-y divide-line">{data.pending.map((e) => <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><strong>{e.name}</strong><span className="block text-sm text-muted">{e.sector}, {e.area}</span></span><Button size="sm" variant="outline" disabled={locked} onClick={() => run(setEmployerVerified(e.id, true, persona))}>{t('adm.verifyBtn')}</Button></li>)}</ul> : <p className="mt-4 text-sm">{t('adm.verifyEmpty')}</p>}</Card>
        </div>
        <Card className="md:col-span-2"><CardTitle>{t('adm.users')}</CardTitle><Table label={t('adm.users')} className="mt-3"><thead><tr><Th>{t('adm.name')}</Th><Th>{t('adm.role')}</Th><Th>{t('adm.scope')}</Th></tr></thead><tbody>{data?.users.map((u) => <tr key={u.id}><Td className="font-medium">{u.name}</Td><Td><Select aria-label={`${t('adm.role')}: ${u.name}`} disabled={locked} value={u.role} className="w-48" onChange={(e) => void run(setUserRole(u.id, e.target.value as Role, persona))}>{(Object.keys(PERSONAS) as Role[]).map((r) => <option key={r} value={r}>{t(`role.${r}`)}</option>)}</Select></Td><Td className="font-mono text-xs">{u.scope}</Td></tr>)}</tbody></Table></Card>
        <Card className="md:col-span-2"><CardTitle>{t('adm.rules')}</CardTitle><dl className="mt-3 grid gap-3">{data?.rules.map((r) => <div key={r.id} className="grid gap-1 sm:grid-cols-[3rem_1fr]"><dt><Badge tone="watch">{r.id}</Badge></dt><dd className="text-sm">{i18n.language === 'bn' ? r.text_bn : r.text_en}</dd></div>)}</dl></Card>
        <Card className="md:col-span-2 flex flex-wrap items-center justify-between gap-4"><div><CardTitle>{t('adm.reset')}</CardTitle><CardDescription>{t('adm.resetBody')}</CardDescription></div><Button variant="outline" className="border-red text-red-ink" disabled={locked} onClick={() => setAsk(true)}>{t('adm.reset')}</Button></Card>
      </div>
      <Dialog open={ask} onOpenChange={setAsk} title={t('adm.resetTitle')} description={t('adm.resetBody')}><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => setAsk(false)}>{t('common.cancel')}</Button><Button variant="cta" disabled={busy} onClick={reset}>{t('adm.reset')}</Button></div></Dialog>
    </div>
  )
}
