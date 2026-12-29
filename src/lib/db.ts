import Dexie, { type Table } from 'dexie'
import type {
  AiDecision, AiTest, AuditRow, Course, CourseLink, DemoUser, Employer, Graduate, Institution, JobAd, Program, Recommendation, Rule, Skill, SkillCandidate, Student, Thresholds,
} from './types'
import { DEFAULT_THRESHOLDS } from './types'
import { demandIndex, gapTable, mergeDuplicates } from './rules'
import { draftRecommendations } from './agents/analyst'
import type { Persona } from './session'

export interface MemoryRow { id?: number; user: string; kind: 'action' | 'preference'; key: string; value: string; created_at: string }
export interface CoachRow { id?: number; student_id: string; plan: unknown; lang: string; created_at: string }
export interface Signup { id?: number; name: string; email: string; organisation: string; role: string; created_at: string }
export interface MetaRow { key: string; value: unknown }

class AppDb extends Dexie {
  institutions!: Table<Institution, string>; programs!: Table<Program, string>; courses!: Table<Course, string>
  employers!: Table<Employer, string>; job_ads!: Table<JobAd, string>; skills!: Table<Skill, string>
  students!: Table<Student, string>; graduates!: Table<Graduate, string>; links!: Table<CourseLink, string>
  recommendations!: Table<Recommendation, string>; users!: Table<DemoUser, string>; rules!: Table<Rule, string>
  ai_decisions!: Table<AiDecision, string>; audit_log!: Table<AuditRow, number>; ai_tests!: Table<AiTest, string>
  candidates!: Table<SkillCandidate, string>; memory!: Table<MemoryRow, number>; coach_history!: Table<CoachRow, number>
  signups!: Table<Signup, number>; meta!: Table<MetaRow, string>
  constructor() {
    super('estudios')
    this.version(1).stores({
      institutions: 'id', programs: 'id, slug', courses: 'id, program_id', employers: 'id, city', job_ads: 'id, status, program_family, city',
      skills: 'id, group', students: 'id', graduates: 'id, program_id, batch', links: 'id', recommendations: 'id, program_id, status',
      users: 'id', rules: 'id', ai_decisions: 'id, created_at, agent', audit_log: '++id, created_at', ai_tests: 'id', candidates: 'id, status',
      memory: '++id, user, created_at', coach_history: '++id, student_id', signups: '++id', meta: 'key',
    })
  }
}
export const db = new AppDb()

// The audit log is append-only. Only a full demo reset may clear it.
let resetting = false
db.audit_log.hook('updating', () => { throw new Error('audit_log is append-only') })
db.audit_log.hook('deleting', () => { if (!resetting) throw new Error('audit_log is append-only') })

export const nowIso = () => new Date().toISOString()
const DAY = 86_400_000
const today = () => new Date().toISOString().slice(0, 10)

export async function audit(actor: Persona | { name: string; role: string }, action: string, entity: string, before: unknown = '', after: unknown = '') {
  const s = (v: unknown) => (typeof v === 'string' ? v : JSON.stringify(v)).slice(0, 400)
  await db.audit_log.add({ actor: actor.name, role: actor.role, action, entity, before: s(before), after: s(after), created_at: nowIso() })
}

export async function getThresholds(): Promise<Thresholds> {
  return { ...DEFAULT_THRESHOLDS, ...((await db.meta.get('thresholds'))?.value as Partial<Thresholds> | undefined) }
}

const datedAds = (ads: JobAd[]) => ads.map((a) => (a.seed_age === undefined ? a : { ...a, posted_at: new Date(Date.now() - a.seed_age * DAY).toISOString() }))

async function seed() {
  const [skills, institutions, programs, courses, employers, ads, graduates, students, links, rules, users, tests] = (await Promise.all([
    import('../data/skills.json'), import('../data/institutions.json'), import('../data/programs.json'), import('../data/courses.json'),
    import('../data/employers.json'), import('../data/job_ads.json'), import('../data/graduates.json'), import('../data/students.json'),
    import('../data/links.json'), import('../data/rules.json'), import('../data/users.json'), import('../data/ai_tests.json'),
  ])).map((m) => m.default as unknown[])
  const jobAds = mergeDuplicates(datedAds(ads as JobAd[]))
  const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString()
  await db.transaction('rw', db.tables, async () => {
    await Promise.all([
      db.skills.bulkPut(skills as Skill[]), db.institutions.bulkPut(institutions as Institution[]), db.programs.bulkPut(programs as Program[]),
      db.courses.bulkPut(courses as Course[]), db.employers.bulkPut(employers as Employer[]), db.job_ads.bulkPut(jobAds),
      db.graduates.bulkPut(graduates as Graduate[]), db.students.bulkPut(students as Student[]), db.links.bulkPut(links as CourseLink[]),
      db.rules.bulkPut(rules as Rule[]), db.users.bulkPut(users as DemoUser[]), db.ai_tests.bulkPut(tests as AiTest[]),
      db.candidates.bulkPut([
        { id: 'CAN-prompt-engineering', phrase: 'Prompt engineering', source: 'AD-041', status: 'open', created_at: ago(6) },
        { id: 'CAN-cbam-reporting', phrase: 'CBAM reporting', source: 'AD-088', status: 'open', created_at: ago(4) },
        { id: 'CAN-drone-inspection', phrase: 'Drone inspection', source: 'AD-129', status: 'open', created_at: ago(2) },
      ]),
      db.meta.put({ key: 'thresholds', value: DEFAULT_THRESHOLDS }), db.meta.put({ key: 'dated', value: today() }),
    ])
    for (const p of programs as Program[]) {
      const own = (courses as Course[]).filter((c) => c.program_id === p.id)
      const gaps = gapTable(demandIndex(jobAds, { family: p.family, now: new Date() }), own, DEFAULT_THRESHOLDS)
      const recs = draftRecommendations({ program: p, courses: own, gaps, skills: skills as Skill[], ads: jobAds, now: ago(7) })
      const last = recs.at(-1)
      // One decision already taken in the demo department, so a visitor can export a proposal at once.
      if (p.slug === 'cse' && last) {
        const actor = 'Dept Head, CSE (synthetic)'
        Object.assign(last, { status: 'Approved', decided_by: actor, decided_at: ago(3), history: [{ at: ago(4), actor, from: 'Draft', to: 'Reviewed' }, { at: ago(3), actor, from: 'Reviewed', to: 'Approved' }] })
        await db.audit_log.add({ actor, role: 'dept_head', action: 'recommendation.approved', entity: last.id, before: 'Reviewed', after: 'Approved', created_at: ago(3) })
      }
      await db.recommendations.bulkPut(recs)
    }
    await db.audit_log.add({ actor: 'System', role: 'system', action: 'demo.seeded', entity: 'all tables', before: '', after: 'Synthetic demo data loaded', created_at: nowIso() })
    await db.meta.put({ key: 'seeded', value: nowIso() })
  })
}

let ready: Promise<void> | null = null
/** Opens the local database and loads the seed on the first visit. */
export function ensureReady(): Promise<void> {
  ready ??= (async () => {
    // The site had another name before. Its old local data must not stay behind where no page can delete it.
    void Dexie.delete('curriq').catch(() => undefined)
    await db.open()
    if (!(await db.meta.get('seeded'))) await seed()
    // Seed dates are relative to today, so returning visitors still see a current demo.
    else if ((await db.meta.get('dated'))?.value !== today()) {
      await db.job_ads.bulkPut(datedAds(await db.job_ads.toArray()))
      await db.meta.put({ key: 'dated', value: today() })
    }
    const cutoff = new Date(Date.now() - 90 * DAY).toISOString()
    await db.memory.where('created_at').below(cutoff).delete()
  })().catch((e) => { ready = null; throw e })
  return ready
}

export async function wipeAndReseed() {
  resetting = true
  try { await db.transaction('rw', db.tables, () => Promise.all(db.tables.map((t) => t.clear()))) } finally { resetting = false }
  await seed()
}

/** Keeps the last 20 actions per user. Preferences are kept one per key. */
export async function remember(user: string, kind: MemoryRow['kind'], key: string, value: string) {
  if (kind === 'preference') {
    const old = await db.memory.where('user').equals(user).filter((m) => m.kind === 'preference' && m.key === key).primaryKeys()
    await db.memory.bulkDelete(old)
  }
  await db.memory.add({ user, kind, key, value, created_at: nowIso() })
  const actions = await db.memory.where('user').equals(user).filter((m) => m.kind === 'action').primaryKeys()
  if (actions.length > 20) await db.memory.bulkDelete(actions.slice(0, actions.length - 20))
}
