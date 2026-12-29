import { zodResolver } from '@hookform/resolvers/zod'
import { useLiveQuery } from 'dexie-react-hooks'
import { Check, X } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import * as z from 'zod'
import '@/lib/zod-config'
import { AIInsight } from '@/components/insight'
import { useSession } from '@/components/session'
import { Empty, PageHead, RoleNotice } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Field, Input, Select, Textarea } from '@/components/ui/field'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, Td, Th } from '@/components/ui/table'
import samples from '@/data/sample-ads.json'
import { useSkills } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { runMapper, runParser } from '@/lib/agents'
import type { AgentResult } from '@/lib/agents/harness'
import { db } from '@/lib/db'
import { approveAd } from '@/lib/repo'
import { can } from '@/lib/session'
import type { Program } from '@/lib/types'
import { checkFile, readFileText } from '@/lib/upload'

const Schema = z.object({ employer_id: z.string().min(1, 'employer'), title: z.string().trim().min(2, 'title').max(120, 'title'), text: z.string().trim().min(20, 'text').max(6000, 'long') })
type Form = z.infer<typeof Schema>
interface Result { parser: AgentResult<'parser'>; mapper: AgentResult<'mapper'> | null; program: Program; form: Form }

export default function EmployerNew() {
  const { t } = useTranslation()
  const f = useFmt()
  const { persona } = useSession()
  const toast = useToast()
  const { name } = useSkills()
  const employers = useLiveQuery(() => db.employers.toArray(), [])
  const { register, handleSubmit, setValue, reset, clearErrors, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(Schema), defaultValues: { employer_id: '', title: '', text: '' } })
  const [result, setResult] = useState<Result | null>(null)
  const [skipped, setSkipped] = useState<string[]>([])
  const [done, setDone] = useState<{ kind: 'added' | 'merged' | 'no_skills'; sources: number } | null>(null)
  const [fileError, setFileError] = useState('')
  const err = (m?: string) => (m ? t(`intake.e.${m}`) : undefined)
  const allowed = can(persona, 'ad.write')

  const extract = handleSubmit(async (form) => {
    setDone(null); setSkipped([]); setResult(null)
    try {
      const parser = await runParser(form.text, persona)
      const program = (await db.programs.where('slug').equals(parser.output.program_family).first())!
      const ids = parser.output.skills.map((s) => s.skill_id)
      setResult({ parser, mapper: ids.length ? await runMapper(ids, parser.output.unknown, program, persona) : null, program, form })
    } catch (e) { toast.fail(e) }
  })
  const approve = async () => {
    if (!result) return
    try {
      const city = employers?.find((e) => e.id === result.form.employer_id)?.city ?? 'Dhaka'
      const r = await approveAd({ ...result.form, city, family: result.parser.output.program_family, skill_ids: result.parser.output.skills.map((s) => s.skill_id).filter((s) => !skipped.includes(s)), unknown: result.parser.output.unknown, decisionId: result.parser.decisionId }, persona)
      setDone({ kind: r.kind, sources: r.ad.sources.length })
    } catch (e) { toast.fail(e) }
  }
  const upload = async (file: File | undefined) => {
    setFileError('')
    if (!file) return
    const bad = checkFile(file)
    if (bad) { setFileError(t(`intake.e.${bad}`)); return }
    try { const text = await readFileText(file); if (text.length < 20) throw new Error('empty'); setValue('text', text.slice(0, 6000)); clearErrors('text') } catch { setFileError(t('intake.e.read')) }
  }
  const out = result?.parser.output
  return (
    <div className="page">
      <PageHead title={t('intake.title')} lede={t('intake.lede')} />
      <RoleNotice perm="ad.write" />
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Card>
          <p className="text-sm font-semibold">{t('intake.samples')}</p>
          <div className="mt-2 flex flex-wrap gap-2">{samples.map((s) => <Button key={s.id} variant="outline" size="sm" onClick={() => { reset({ employer_id: s.employer_id, title: s.title, text: s.text }); setResult(null); setDone(null); setFileError('') }}>{t('intake.sample', { n: f.n(s.id) })}</Button>)}</div>
          <form className="mt-5 grid gap-4" noValidate onSubmit={extract}>
            <Field label={t('intake.employer')} error={err(errors.employer_id?.message)}>{(a) => <Select {...a} {...register('employer_id')}><option value="">–</option>{employers?.map((e) => <option key={e.id} value={e.id}>{e.name}, {t(`city.${e.city}`)}</option>)}</Select>}</Field>
            <Field label={t('intake.jobTitle')} error={err(errors.title?.message)}>{(a) => <Input {...a} {...register('title')} autoComplete="off" />}</Field>
            <Field label={t('intake.text')} hint={t('intake.textHint')} error={err(errors.text?.message)}>{(a) => <Textarea {...a} {...register('text')} rows={7} />}</Field>
            <Field label={t('intake.file')} error={fileError || undefined}>{(a) => <Input {...a} type="file" accept=".pdf,.txt" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = '' }} className="file:mr-3 file:rounded-full file:border-0 file:bg-green-soft file:px-3 file:py-1 file:font-semibold file:text-green" />}</Field>
            <Button type="submit" variant="cta" disabled={isSubmitting || !allowed}>{t(isSubmitting ? 'intake.extracting' : 'intake.extract')}</Button>
          </form>
        </Card>
        <div aria-live="polite">
          {isSubmitting && !result && <Card className="grid gap-3"><Skeleton className="h-6 w-1/2" /><Skeleton className="h-40" /><Skeleton className="h-10" /></Card>}
          {!isSubmitting && !out && <Empty title={t('intake.emptyTitle')} body={t('intake.emptyBody')} />}
          {result && out && (
            <AIInsight heading={out.measurable ? t('intake.found', { n: f.n(out.skills.length) }) : t('intake.none')} explanation={out.explanation} confidence={out.confidence} ruleIds={[...new Set([...out.rule_ids, ...(result.mapper?.output.rule_ids ?? [])])].sort()} recordIds={out.record_ids} fallback={result.parser.fallback} needsHuman={result.parser.needsHuman && !done}
              actions={done ? <div role="status" className="grid gap-2"><p className="font-semibold text-green">{t(`intake.done.${done.kind}`, { n: f.n(done.sources) })}</p><Button asChild size="sm" variant="outline" className="justify-self-start"><Link to="/app/employers">{t('intake.seeAds')}</Link></Button></div> : <Button onClick={approve} disabled={!allowed}><Check aria-hidden />{t('intake.approve')}</Button>}>
              {out.measurable ? (
                <Table label={t('intake.found', { n: f.n(out.skills.length) })}>
                  <thead><tr><Th>{t('common.skill')}</Th><Th>{t('intake.inAd')}</Th><Th>{t('insight.confidence')}</Th><Th>{t('intake.taught', { program: t(`family.${out.program_family}`) })}</Th><Th><span className="sr-only">{t('intake.remove', { skill: '' })}</span></Th></tr></thead>
                  <tbody>{out.skills.filter((s) => !skipped.includes(s.skill_id)).map((s) => { const m = result.mapper?.output.mappings.find((x) => x.skill_id === s.skill_id); return (
                    <tr key={s.skill_id} data-testid="extracted"><Td className="font-semibold">{name(s.skill_id)}</Td><Td className="text-muted">{s.evidence_text}</Td><Td className="num">{f.pct(s.confidence * 100)}</Td><Td>{m?.coverage_level === 1 ? <Badge tone="watch">{t('intake.full')}</Badge> : m?.coverage_level === 0.5 ? <Badge tone="important">{t('intake.half')}</Badge> : <Badge tone="bad">{t('intake.not')}</Badge>}</Td><Td>{!done && <button type="button" aria-label={t('intake.remove', { skill: name(s.skill_id) })} onClick={() => setSkipped((x) => [...x, s.skill_id])} className="-my-2 grid size-11 place-items-center rounded-full hover:bg-paper"><X className="size-4" /></button>}</Td></tr>) })}</tbody>
                </Table>) : <p className="text-sm">{t('intake.noneBody')}</p>}
              {!!out.unknown.length && <div className="mt-3 rounded-xl bg-amber-soft p-3 text-sm"><p className="font-semibold">{t('intake.unknown')}: {out.unknown.join(', ')}</p><p>{t('intake.unknownBody')}</p></div>}
            </AIInsight>)}
        </div>
      </div>
    </div>
  )
}
