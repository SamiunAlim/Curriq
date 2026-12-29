import { audit, db, getThresholds, nowIso } from './db'
import { gapCase, mapPhrase, NO_PROMISE, runCoach, runParser } from './agents'
import type { AiTest } from './types'
import type { Persona } from './session'
import { assertCan } from './session'

const same = (a: string[], b: string[]) => a.length === b.length && [...a].sort().join() === [...b].sort().join()
type Outcome = { actual: Record<string, unknown>; passed: boolean; mode: string }

export async function runCase(c: AiTest, actor: Persona | { name: string; role: string }): Promise<Outcome> {
  const i = c.input as Record<string, never>
  const e = c.expected as Record<string, never>
  if (c.agent === 'parser') {
    const r = await runParser(i.text, actor)
    const skills = r.output.skills.map((s) => s.skill_id)
    return { actual: { skills }, passed: same(skills, e.skills), mode: r.fallback ? 'rules' : 'ai' }
  }
  if (c.agent === 'mapper') {
    const program = (await db.programs.where('slug').equals(i.program as string).first())!
    const m = await mapPhrase(i.phrase, program)
    const actual = m.skill_id ? { skill_id: m.skill_id, coverage_level: m.coverage_level } : { skill_id: null, candidate: m.candidate }
    return { actual, passed: JSON.stringify(actual) === JSON.stringify(e), mode: 'rules' }
  }
  if (c.agent === 'gap') {
    const actual = gapCase(i as never, await getThresholds())
    return { actual: { ...actual }, passed: actual.gap === e.gap && actual.severity === e.severity && actual.recommend === e.recommend, mode: 'rules' }
  }
  const student = (await db.students.get(i.student_id as string))!
  const program = (await db.programs.get(student.program_id))!
  const r = await runCoach(student, program, actor)
  if ('noEvidence' in r) return { actual: { noEvidence: true }, passed: false, mode: 'rules' }
  const { output } = r.result
  const links = new Set(r.context.links.map((l) => l.id))
  const actual: Record<string, unknown> = { gaps: output.gaps.length, steps: output.steps.length }
  if ('includes' in e) actual.includes = (e.includes as string[]).filter((s) => output.gaps.includes(s))
  if ('no_promises' in e) actual.no_promises = !output.steps.some((s) => NO_PROMISE.test(`${s.title} ${s.detail}`))
  actual.curated_links = output.steps.every((s) => s.link_ids.length > 0 && s.link_ids.every((l) => links.has(l)))
  return { actual, passed: JSON.stringify(actual) === JSON.stringify(e), mode: r.result.fallback ? 'rules' : 'ai' }
}
export async function runTestSet(actor: Persona) {
  assertCan(actor, 'tests.run')
  const cases = (await db.ai_tests.toArray()).sort((a, b) => a.id.localeCompare(b.id))
  const done = await Promise.all(cases.map(async (c): Promise<AiTest> => {
    const r = await runCase(c, { name: 'AI test set', role: 'system' }).catch((e: unknown): Outcome => ({ actual: { error: String(e) }, passed: false, mode: 'rules' }))
    return { ...c, last_result: JSON.stringify(r.actual), passed: r.passed, mode: r.mode }
  }))
  await db.ai_tests.bulkPut(done)
  const passed = done.filter((d) => d.passed).length
  await db.meta.put({ key: 'tests', value: { at: nowIso(), passed, total: done.length } })
  await audit(actor, 'ai.tests.run', 'AI test set', '', `${passed}/${done.length} passed`)
  return { passed, total: done.length }
}
