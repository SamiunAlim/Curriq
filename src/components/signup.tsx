import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import * as z from 'zod'
import '@/lib/zod-config'
import { useToast } from '@/components/toast'
import { Button } from '@/components/ui/button'
import { Field, Input, Select } from '@/components/ui/field'
import { db, ensureReady, nowIso } from '@/lib/db'
import type { Role } from '@/lib/types'

const Schema = z.object({ name: z.string().trim().min(2, 'eName').max(80, 'eName'), email: z.string().trim().max(120, 'eEmail').regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'eEmail'), organisation: z.string().trim().min(2, 'eOrg').max(120, 'eOrg'), role: z.enum(['dept_head', 'career', 'student', 'employer']) })
type Form = z.infer<typeof Schema>
export function Signup() {
  const { t } = useTranslation()
  const toast = useToast()
  const [done, setDone] = useState(false)
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<Form>({ resolver: zodResolver(Schema), defaultValues: { name: '', email: '', organisation: '', role: 'dept_head' } })
  const e = (k: keyof Form) => (errors[k]?.message ? t(`land.f.${errors[k].message}`) : undefined)
  const save = handleSubmit(async (v) => { try { await ensureReady(); await db.signups.add({ ...v, created_at: nowIso() }); reset(); setDone(true) } catch (x) { toast.fail(x) } })
  return (
    <section aria-labelledby="signup" className="grid gap-8 rounded-hero border border-line bg-white p-6 sm:p-10 lg:grid-cols-[1fr_1.3fr]">
      <div><h2 id="signup" className="text-3xl sm:text-4xl">{t('land.signTitle')}</h2><p className="lede">{t('land.signBody')}</p></div>
      <form noValidate onSubmit={save} className="grid content-start gap-4 sm:grid-cols-2" data-testid="signup">
        <Field label={t('land.f.name')} error={e('name')}>{(a) => <Input {...a} autoComplete="name" {...register('name')} />}</Field>
        <Field label={t('land.f.email')} error={e('email')}>{(a) => <Input {...a} type="email" autoComplete="email" {...register('email')} />}</Field>
        <Field label={t('land.f.org')} error={e('organisation')}>{(a) => <Input {...a} autoComplete="organization" {...register('organisation')} />}</Field>
        <Field label={t('land.f.role')}>{(a) => <Select {...a} {...register('role')}>{(['dept_head', 'career', 'student', 'employer'] as Role[]).map((r) => <option key={r} value={r}>{t(`role.${r}`)}</option>)}</Select>}</Field>
        <div className="flex flex-wrap items-center gap-3 sm:col-span-2"><Button type="submit" disabled={isSubmitting}>{t('land.f.submit')}</Button>{done && <p role="status" className="text-sm font-medium text-green">{t('land.f.done')} <Link to="/demo-admin" className="underline underline-offset-4">{t('nav.demoAdmin')}</Link></p>}</div>
      </form>
    </section>
  )
}
