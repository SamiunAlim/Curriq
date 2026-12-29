import { useLiveQuery } from 'dexie-react-hooks'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Diagram, type Edge, type Node } from '@/components/diagram'
import { PageHead } from '@/components/shared'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, Td, Th } from '@/components/ui/table'
import { useReady } from '@/hooks/useData'
import { useFmt } from '@/hooks/useFmt'
import { db } from '@/lib/db'
import { CourseLinkSchema, CourseSchema, EmployerSchema, GraduateSchema, InstitutionSchema, JobAdSchema, ProgramSchema, SkillSchema, StudentSchema } from '@/lib/schema'

const keys = (s: { shape: object }) => Object.keys(s.shape)
const TABLES: Record<string, string[]> = {
  institutions: keys(InstitutionSchema), programs: keys(ProgramSchema), courses: keys(CourseSchema), employers: keys(EmployerSchema), job_ads: keys(JobAdSchema), skills: keys(SkillSchema), students: keys(StudentSchema), graduates: keys(GraduateSchema), links: keys(CourseLinkSchema),
  recommendations: ['id', 'program_id', 'skill_id', 'gap_score', 'proposal', 'evidence', 'rule_ids', 'credit_impact', 'po_check', 'status', 'confidence', 'decided_by', 'reason', 'history'],
  ai_decisions: ['id', 'agent', 'input_summary', 'output', 'confidence', 'rule_ids', 'record_ids', 'fallback_used', 'latency_ms', 'approved_by', 'created_at'], audit_log: ['id', 'actor', 'role', 'action', 'entity', 'before', 'after', 'created_at'],
}
const EDGES: Edge[] = [['employers', 'job_ads'], ['job_ads', 'recommendations'], ['institutions', 'programs'], ['programs', 'courses'], ['courses', 'recommendations', 'r', 'b'], ['skills', 'job_ads', 't', 'b'], ['skills', 'courses', 'b', 't'], ['recommendations', 'audit_log'], ['programs', 'students', 'b', 't'], ['programs', 'graduates', 'l', 'l'], ['ai_decisions', 'audit_log', 't', 'b'], ['links', 'students']]
const POS: [string, number, number][] = [['employers', 0, 20], ['job_ads', 240, 20], ['recommendations', 480, 20], ['audit_log', 720, 20], ['skills', 240, 130], ['institutions', 0, 240], ['programs', 240, 240], ['courses', 480, 240], ['ai_decisions', 720, 130]]
export default function DataPage() {
  const { t } = useTranslation()
  const f = useFmt()
  const ready = useReady()
  const counts = useLiveQuery(async () => { if (ready !== 'ready') return undefined; return Object.fromEntries(await Promise.all(Object.keys(TABLES).map(async (k) => [k, await db.table(k).count()]))) as Record<string, number> }, [ready])
  const node = ([id, x, y]: [string, number, number]): Node => ({ id, x, y, title: id, tone: id === 'recommendations' ? 'green' : id === 'audit_log' ? 'dark' : undefined })
  const nodes = [...POS, ['students', 240, 350] as [string, number, number], ['graduates', 480, 350] as [string, number, number], ['links', 0, 350] as [string, number, number]].map(node)
  const edges: Edge[] = [...EDGES.filter(([a, b]) => !(a === 'skills' && b === 'courses') && !(a === 'programs' && b === 'graduates')), ['skills', 'courses', 'r', 't'], ['programs', 'graduates', 'b', 'l']].filter(([a, b]) => !(a === 'courses' && b === 'recommendations')) as Edge[]
  edges.push(['courses', 'recommendations', 't', 'b'])
  return (
    <div className="page grid gap-8">
      <div><PageHead title={t('data.title')} lede={t('data.lede')} /></div>
      <Card><CardTitle className="text-2xl">{t('data.lineage')}</CardTitle><CardDescription>{t('data.lineageBody')}</CardDescription>
        <ol className="mt-5 grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-6">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i} className="border-t-4 border-green pt-3"><p className="font-semibold"><span className="text-muted">{f.n(i + 1)}. </span>{t(`data.steps.${i}.t`)}</p><p className="mt-1 text-sm text-muted">{t(`data.steps.${i}.b`)}</p></li>)}</ol></Card>
      <Card><CardTitle className="text-2xl">{t('data.model')}</CardTitle><CardDescription>{t('data.modelBody')}</CardDescription><div className="mt-4"><Diagram label={t('data.model')} width={890} height={420} nodes={nodes} edges={edges} /></div></Card>
      <Card><CardTitle className="text-2xl">{t('data.fields')}</CardTitle><Table label={t('data.fields')} className="mt-3"><thead><tr><Th>{t('data.table')}</Th><Th>{t('data.purpose')}</Th><Th>{t('data.fieldList')}</Th><Th>{t('data.rows')}</Th></tr></thead><tbody>{Object.entries(TABLES).map(([k, list]) => <tr key={k}><Td className="font-mono text-xs font-semibold">{k}</Td><Td className="min-w-48">{t(`data.t.${k}`)}</Td><Td className="min-w-72 font-mono text-xs text-muted">{list.join(', ')}</Td><Td className="num">{f.n(counts?.[k])}</Td></tr>)}</tbody></Table></Card>
      <div className="grid gap-5 md:grid-cols-2">
        <Card><CardTitle className="text-2xl">{t('data.sources')}</CardTitle><p className="mt-2 text-sm">{t('data.sourcesBody')}</p></Card>
        <Card><CardTitle className="text-2xl">{t('data.retention')}</CardTitle><dl className="mt-2 divide-y divide-line text-sm">{[0, 1, 2, 3].map((i) => <div key={i} className="flex justify-between gap-4 py-2"><dt>{t(`data.kept.${i}.t`)}</dt><dd className="text-right font-semibold">{t(`data.kept.${i}.b`)}</dd></div>)}</dl></Card>
        <Card><CardTitle className="text-2xl">{t('data.location')}</CardTitle><p className="mt-2 text-sm">{t('data.locationBody')}</p></Card>
        <Card><CardTitle className="text-2xl">{t('data.yours')}</CardTitle><p className="mt-2 text-sm">{t('data.yoursBody')}</p><Button asChild variant="outline" className="mt-4"><Link to="/app/settings">{t('data.openSettings')}</Link></Button></Card>
      </div>
    </div>
  )
}
