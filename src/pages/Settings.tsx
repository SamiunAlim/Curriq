import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { LanguageToggle } from '@/components/layout'
import { usePersonaName, useSession } from '@/components/session'
import { PageHead, RoleNotice } from '@/components/shared'
import { useToast } from '@/components/toast'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Dialog } from '@/components/ui/dialog'
import { Table, Td, Th } from '@/components/ui/table'
import { useFmt } from '@/hooks/useFmt'
import { audit, db, type MemoryRow } from '@/lib/db'
import { download } from '@/lib/proposal'

const cell = (v: unknown) => { const s = String(v ?? ''); return `"${(/^[=+\-@]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"` }
export default function SettingsPage() {
  const { t } = useTranslation()
  const f = useFmt()
  const toast = useToast()
  const { persona } = useSession()
  const personaName = usePersonaName()
  const [ask, setAsk] = useState(false)
  const student = persona.role === 'student' ? persona.scope : null
  const data = useLiveQuery(async () => ({
    memory: await db.memory.where('user').equals(persona.name).toArray(), plans: student ? await db.coach_history.where('student_id').equals(student).toArray() : [], profile: student ? await db.students.get(student) : undefined,
  }), [persona.name, student])
  const memory: MemoryRow[] = data?.memory ?? []
  const json = () => download(new Blob([JSON.stringify({ persona, profile: data?.profile, memory, plans: data?.plans }, null, 2)], { type: 'application/json' }), 'estudios-my-data.json')
  const csv = () => download(new Blob([['kind', 'key', 'value', 'created_at'].join(','), ...memory.map((m) => [m.kind, m.key, m.value, m.created_at].map(cell).join(',')), ...(data?.plans ?? []).map((p) => ['plan', p.lang, JSON.stringify(p.plan), p.created_at].map(cell).join(','))].map((l) => l + '\n'), { type: 'text/csv' }), 'estudios-my-data.csv')
  const wipe = async () => {
    try {
      await db.memory.where('user').equals(persona.name).delete()
      if (student) await db.coach_history.where('student_id').equals(student).delete()
      await audit(persona, 'memory.deleted', persona.name)
      setAsk(false); toast.show(t('set.deleted'))
    } catch (e) { toast.fail(e) }
  }
  const consent = async (on: boolean) => { try { await db.students.update(student!, { consent: on }); await audit(persona, on ? 'consent.given' : 'consent.withdrawn', student!, String(!on), String(on)) } catch (e) { toast.fail(e) } }
  return (
    <div className="page">
      <PageHead title={t('set.title')} lede={t('set.lede')} />
      <RoleNotice perm="memory.own" />
      <div className="grid gap-5 md:grid-cols-2">
        <Card><CardTitle>{t('set.language')}</CardTitle><LanguageToggle className="mt-4" /></Card>
        <Card><CardTitle>{t('set.consent')}</CardTitle><CardDescription>{t('set.consentBody')}</CardDescription>
          {data?.profile ? <label className="mt-3 flex min-h-11 items-center gap-3 font-medium"><input type="checkbox" className="size-5 accent-brand" checked={data.profile.consent} onChange={(e) => void consent(e.target.checked)} />{t('set.consentLabel')}</label> : <p className="mt-3 text-sm">{t('set.studentOnly')}</p>}</Card>
        <Card className="md:col-span-2" data-tour="memory"><CardTitle>{t('set.memory')}</CardTitle><CardDescription>{t('set.memoryBody')}</CardDescription>
          {!memory.length ? <p className="mt-4 text-sm">{t('set.memoryEmpty', { name: personaName(persona) })}</p> : <Table label={t('set.memory')} className="mt-3"><thead><tr><Th>{t('common.time')}</Th><Th>{t('audit.action')}</Th><Th>{t('audit.entity')}</Th></tr></thead><tbody>{[...memory].reverse().map((m) => <tr key={m.id}><Td>{f.time(m.created_at)}</Td><Td>{m.key}</Td><Td className="font-mono text-xs">{m.value}</Td></tr>)}</tbody></Table>}
          {!!data?.plans.length && <p className="mt-3 text-sm font-medium">{t('set.plans', { n: f.n(data.plans.length) })}</p>}
          <p className="mt-5 text-sm font-semibold">{t('set.export')}</p>
          <div className="mt-2 flex flex-wrap gap-2"><Button variant="outline" onClick={json}>{t('set.json')}</Button><Button variant="outline" onClick={csv}>{t('set.csv')}</Button><Button variant="ghost" className="text-red-ink" onClick={() => setAsk(true)}>{t('set.delete')}</Button></div></Card>
      </div>
      <Dialog open={ask} onOpenChange={setAsk} title={t('set.deleteTitle', { name: personaName(persona) })} description={t('set.deleteBody')}><div className="flex flex-wrap justify-end gap-2"><Button variant="outline" onClick={() => setAsk(false)}>{t('common.cancel')}</Button><Button variant="cta" onClick={wipe}>{t('set.delete')}</Button></div></Dialog>
    </div>
  )
}
