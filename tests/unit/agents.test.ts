import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import ads from '@/data/job_ads.json'
import skillsJson from '@/data/skills.json'
import { checkCoach, coachByRules, coachContext, mapByRules, NO_PROMISE, parseByRules, runAnalyst, runCoach, runMapper, runOutcome, runParser } from '@/lib/agents'
import { validateOutput } from '@/lib/agents/harness'
import { runTestSet } from '@/lib/aitests'
import { audit, db, ensureReady, getThresholds } from '@/lib/db'
import { proposalPdf } from '@/lib/proposal'
import { AlreadyDecidedError, approveAd, decide, ReasonRequiredError, saveThresholds } from '@/lib/repo'
import { outcomeSummary } from '@/lib/rules'
import { AccessError, deptHead, PERSONAS } from '@/lib/session'
import type { JobAd, Skill } from '@/lib/types'
import { checkFile } from '@/lib/upload'

const skills = skillsJson as Skill[]
const actor = PERSONAS.auditor
const reply = (body: unknown) => vi.mocked(fetch).mockImplementation(async () => new Response(JSON.stringify(body)))
const good = { skills: [{ skill_id: 'sql', evidence_text: 'SQL', confidence: 0.9 }], unknown: [], program_family: 'cse', seniority: 'entry', measurable: true, confidence: 0.9, explanation: 'Found one skill.', rule_ids: ['R9'], record_ids: ['sql'] }

beforeAll(async () => { await ensureReady() })
beforeEach(() => { vi.mocked(fetch).mockClear() })

describe('harness with live answers', () => {
  it('accepts a valid answer and logs one decision and one audit row', async () => {
    reply({ ok: true, output: good })
    const [d, a] = [await db.ai_decisions.count(), await db.audit_log.count()]
    const r = await runParser('We need SQL', actor)
    expect(r).toMatchObject({ fallback: false, needsHuman: false })
    expect([await db.ai_decisions.count() - d, await db.audit_log.count() - a]).toEqual([1, 1])
  })
  it.each([
    ['a broken shape', { hello: 1 }, 'schema'], ['an unknown rule', { ...good, rule_ids: ['R42'] }, 'unknown rule'], ['an unknown record', { ...good, record_ids: ['nope'] }, 'unknown record'],
    ['evidence that is not in the ad', { ...good, skills: [{ ...good.skills[0], evidence_text: 'Oracle' }] }, 'evidence not in ad'], ['a long explanation', { ...good, explanation: 'word '.repeat(41) }, 'explanation too long'],
  ])('retries once, then falls back on %s', async (_n, output, reason) => {
    reply({ ok: true, output })
    const r = await runParser('We need SQL', actor)
    expect(r).toMatchObject({ fallback: true, reason })
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(r.output.skills.map((s) => s.skill_id)).toEqual(['sql'])
  })
  it('falls back when offline', async () => { vi.mocked(fetch).mockRejectedValue(new TypeError('failed')); expect(await runParser('We need SQL', actor)).toMatchObject({ fallback: true, reason: 'offline' }) })
  it('falls back after 8 seconds without a retry', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    vi.mocked(fetch).mockImplementation((_u, o) => new Promise((_r, no) => { o!.signal!.addEventListener('abort', () => no(new DOMException('x', 'AbortError'))) }))
    const p = runParser('We need SQL', actor)
    await vi.waitFor(() => expect(fetch).toHaveBeenCalled())
    vi.advanceTimersByTime(8000)
    vi.useRealTimers()
    expect(await p).toMatchObject({ fallback: true, reason: 'timeout' })
    expect(fetch).toHaveBeenCalledTimes(1)
  })
  it('sends low confidence to the human queue', async () => { reply({ ok: true, output: { ...good, confidence: 0.6 } }); const r = await runParser('We need SQL', actor); expect(r.needsHuman).toBe(true); expect((await db.ai_decisions.get(r.decisionId))!.needs_human).toBe(true) })
  it('refuses a coach link outside the list and a job promise', async () => {
    const student = (await db.students.get('STU-04'))!, c = await coachContext(student, (await db.programs.get(student.program_id))!), o = coachByRules(c)
    expect(checkCoach(o, c)).toBeNull()
    expect(checkCoach({ ...o, steps: o.steps.map((s) => ({ ...s, link_ids: ['L99'] })) }, c)).toMatch(/link/)
    expect(checkCoach({ ...o, steps: o.steps.map((s) => ({ ...s, detail: 'You will get a job' })) }, c)).toMatch(/promises/)
    expect(NO_PROMISE.test('নিশ্চিত চাকরি')).toBe(true)
  })
  it('checks confidence bounds', () => expect(validateOutput('parser', { ...good, confidence: 1.2 }, new Set(['sql']))).toEqual({ ok: false, reason: 'confidence' }))
})

// From here on there is no key, as on a fresh deployment.
describe('rule-based fallbacks', () => {
  beforeEach(() => reply({ ok: false, reason: 'no_key' }))
  it('parser recovers the skills of every sample ad', () => {
    const wrong = (ads as JobAd[]).filter((a) => parseByRules(a.text, skills).skills.map((s) => s.skill_id).sort().join() !== [...a.skill_ids].sort().join())
    expect(wrong.map((a) => a.id)).toEqual([])
  })
  it('mapper follows R2', async () => { const p = (await db.programs.where('slug').equals('cse').first())!; const r = await runMapper(['sql', 'cloud'], ['Prompt engineering'], p, actor); expect(r.fallback).toBe(true); expect(r.output.mappings.map((m) => m.coverage_level)).toEqual([0.5, 0]); expect(r.output.candidates).toEqual(['Prompt engineering']); expect(mapByRules([], [], []).confidence).toBeLessThan(0.7) })
  it('analyst drafts at most five changes, all within R4 to R6', async () => {
    for (const p of await db.programs.toArray()) {
      const r = await runAnalyst(p, deptHead(p.family)), recs = await db.recommendations.where('program_id').equals(p.id).toArray()
      expect(r.fallback).toBe(true)
      expect(r.output.items.length).toBeLessThanOrEqual(5)
      for (const x of recs) { expect(x.supporting_ads).toBeGreaterThanOrEqual(30); expect(x.po_check.ok).toBe(true); expect(p.credits_total + x.credit_impact).toBeLessThanOrEqual(p.credits_max); expect(x.evidence.length).toBeGreaterThan(0) }
    }
    expect((await db.recommendations.toArray()).some((r) => r.blocked_options.length)).toBe(true)
  })
  it('coach gives five gaps and three steps for every student with ads', async () => {
    for (const s of await db.students.toArray()) { const r = await runCoach(s, (await db.programs.get(s.program_id))!, actor); if ('noEvidence' in r) throw new Error(s.id); expect(r.result.output.gaps.length).toBe(5); expect(r.result.output.steps).toHaveLength(3); expect(r.result.output.steps.every((x) => x.link_ids.length)).toBe(true) }
  })
  it('outcome summary warns about low response', async () => { const list = (await db.graduates.toArray()).filter((g) => g.batch === 2024), p = (await db.programs.toArray()).filter((x) => x.family === 'bba').map((x) => x.id); const s = outcomeSummary(list.filter((g) => p.includes(g.program_id))); expect(s.lowResponse).toBe(true); expect((await runOutcome(s, 'x', PERSONAS.career, String)).output.low_response).toBe(true) })
  it('passes all 12 cases of the AI test set', async () => { await runTestSet(PERSONAS.auditor); const t = await db.ai_tests.toArray(); expect(t).toHaveLength(12); expect(t.filter((x) => !x.passed).map((x) => [x.id, x.last_result])).toEqual([]) })
})

describe('decisions and access', () => {
  const head = deptHead('cse')
  it('needs a reason, then lets only the first reviewer decide (E9)', async () => {
    const id = (await db.recommendations.where('status').equals('Draft').toArray()).find((r) => r.program_id === 'PRG-1' || r.id.includes('cse'))?.id ?? (await (async () => { const p = (await db.programs.where('slug').equals('cse').first())!; return (await db.recommendations.where('program_id').equals(p.id).toArray()).find((r) => r.status === 'Draft')!.id })())
    await expect(decide(id, 'Overridden', head, { reason: 'no' })).rejects.toBeInstanceOf(ReasonRequiredError)
    await expect(decide(id, 'Approved', deptHead('bba'))).rejects.toBeInstanceOf(AccessError)
    await expect(decide(id, 'Approved', PERSONAS.student)).rejects.toBeInstanceOf(AccessError)
    await decide(id, 'Overridden', head, { reason: 'Covered in the new lab manual' })
    await expect(decide(id, 'Approved', head)).rejects.toBeInstanceOf(AlreadyDecidedError)
    expect((await db.audit_log.orderBy('id').last())!.after).toContain('new lab manual')
  })
  it('keeps the audit log append-only', async () => { await audit(head, 'x', 'y'); const row = (await db.audit_log.orderBy('id').last())!; await expect(db.audit_log.delete(row.id!)).rejects.toThrow(); await expect(db.audit_log.update(row.id!, { after: 'z' })).rejects.toThrow() })
  it('logs a threshold change and refuses other roles', async () => { const th = await getThresholds(); await expect(saveThresholds({ ...th, critical: 12 }, head)).rejects.toBeInstanceOf(AccessError); await saveThresholds({ ...th, critical: 12 }, PERSONAS.admin); expect(await db.audit_log.orderBy('id').last()).toMatchObject({ entity: 'critical', before: '15', after: '12' }); await saveThresholds(th, PERSONAS.admin) })
  it('merges a repeated employer form', async () => { const a = { employer_id: 'EMP-01', title: 'Tester', text: 'Needs SQL', city: 'Dhaka' as const, family: 'cse' as const, skill_ids: ['sql'], unknown: [], decisionId: 'x' }; expect((await approveAd(a, PERSONAS.career)).kind).toBe('added'); const b = await approveAd(a, PERSONAS.career); expect(b.kind).toBe('merged'); expect(b.ad.sources).toHaveLength(2) })
  it('refuses wrong or large files (E10)', () => { expect(checkFile({ name: 'a.exe', size: 1 })).toBe('type'); expect(checkFile({ name: 'a.pdf', size: 5 * 1024 * 1024 + 1 })).toBe('size'); expect(checkFile({ name: 'a.PDF', size: 10 })).toBeNull() })
  it('builds a PDF, also when a reason is in Bangla', async () => {
    const program = (await db.programs.where('slug').equals('cse').first())!, courses = await db.courses.where('program_id').equals(program.id).toArray()
    const recs = (await db.recommendations.where('program_id').equals(program.id).toArray()).filter((r) => r.status === 'Approved' || r.status === 'Overridden').map((r) => ({ ...r, reason: 'নতুন ল্যাবে আছে' }))
    const { blob, name } = await proposalPdf({ program, institution: (await db.institutions.get(program.institution_id))!, courses, recs, skills: new Map(skills.map((s) => [s.id, s])), by: head.name })
    expect(name).toBe('estudios-proposal-cse.pdf')
    const bytes = new Uint8Array(await blob.arrayBuffer())
    expect(new TextDecoder('latin1').decode(bytes.slice(0, 5))).toBe('%PDF-')
    expect(bytes.length).toBeGreaterThan(5000)
  })
})
