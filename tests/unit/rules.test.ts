import { describe, expect, it } from 'vitest'
import { checkCredits, coverageLevel, demandIndex, gapScore, gapTable, isInField, isLowData, median, mergeDuplicates, missingPOs, outcomeSummary, severity, withoutOutcome } from '@/lib/rules'
import { DEFAULT_THRESHOLDS as TH, type Course, type Graduate, type JobAd } from '@/lib/types'

const now = new Date('2026-06-30T00:00:00Z')
const ad = (id: string, age: number, skills: string[], o: Partial<JobAd> = {}): JobAd => ({ id, employer_id: 'E', title: id, text: id, language: 'en', posted_at: new Date(+now - age * 864e5).toISOString(), sources: ['s'], skill_ids: skills, program_family: 'cse', city: 'Dhaka', status: 'active', ...o })
const course = (id: string, kind: Course['kind'], skills: string[], lab = false, pos = ['PO1']): Course => ({ id, program_id: 'P', code: id, title: id, credits: 3, kind, outcomes: [{ co_id: `${id}-1`, text: '', skill_ids: skills, po_ids: pos, ...(lab ? { lab } : {}) }] })
const grad = (o: Partial<Graduate>): Graduate => ({ id: 'G', program_id: 'P', batch: 2024, responded: true, employed: true, in_field: true, months_to_job: 4, salary_bdt: 30000, employer_sector: 'IT', job_skill_ids: [], ...o })

describe('R1 demand index', () => {
  it('counts ads older than 45 days as half', () => {
    const r = demandIndex([ad('a', 5, ['sql']), ad('b', 60, ['git'])], { family: 'cse', now })
    expect(r.rows.find((x) => x.skill_id === 'sql')!.index).toBeCloseTo(66.7, 1)
    expect(r.rows.find((x) => x.skill_id === 'git')!.index).toBeCloseTo(33.3, 1)
  })
  it('ignores ads outside the window, family, city or status', () => {
    const r = demandIndex([ad('a', 5, ['sql']), ad('b', 91, ['sql']), ad('c', 5, ['x'], { program_family: 'bba' }), ad('d', 5, ['y'], { city: 'Rajshahi' }), ad('e', 5, ['z'], { status: 'no_skills' }), ad('f', 5, ['z'], { status: 'duplicate' })], { family: 'cse', city: 'Dhaka', now })
    expect(r.totalAds).toBe(1)
    expect(r.rows).toHaveLength(1)
    expect(r.rows[0].index).toBe(100)
  })
  it('returns nothing for no ads', () => expect(demandIndex([], { family: 'cse', now })).toMatchObject({ rows: [], totalAds: 0, lowProgram: true }))
})
describe('R2 coverage level', () => {
  it('is 1 for a required course', () => expect(coverageLevel('sql', [course('A', 'required', ['sql'])])).toBe(1))
  it('is 0.5 for an elective or a single lab', () => { expect(coverageLevel('sql', [course('A', 'elective', ['sql'])])).toBe(0.5); expect(coverageLevel('sql', [course('A', 'required', ['sql'], true)])).toBe(0.5) })
  it('is 0 when nothing covers it', () => expect(coverageLevel('sql', [course('A', 'required', ['git'])])).toBe(0))
})
describe('R3 gap score', () => {
  it('multiplies demand by the uncovered share', () => { expect(gapScore(60, 0.5)).toBe(30); expect(gapScore(60, 1)).toBe(0); expect(gapScore(12, 0)).toBe(12) })
  it.each([[15, 'critical'], [14.9, 'important'], [8, 'important'], [7.9, 'watch'], [0, 'watch']])('labels %s as %s', (g, s) => expect(severity(g as number, TH)).toBe(s))
  it('follows the admin threshold', () => expect(severity(13, { critical: 12, important: 8 })).toBe('critical'))
})
describe('R4 low data', () => {
  it('needs 30 ads', () => { expect(isLowData(29)).toBe(true); expect(isLowData(30)).toBe(false) })
  it('marks gap rows', () => { const ads = Array.from({ length: 29 }, (_, i) => ad(`a${i}`, 3, ['sql'])); expect(gapTable(demandIndex(ads, { family: 'cse', now }), [], TH)[0].low).toBe(true); expect(gapTable(demandIndex([...ads, ad('z', 3, ['sql'])], { family: 'cse', now }), [], TH)[0].low).toBe(false) })
})
describe('R5 and R6', () => {
  it('finds an outcome that loses its last required course', () => { const c = [course('A', 'required', [], false, ['PO1']), course('B', 'elective', [], false, ['PO2'])]; expect(missingPOs(c, ['PO1', 'PO2'])).toEqual(['PO2']); expect(missingPOs(withoutOutcome(c, 'A-1'), ['PO1'])).toEqual(['PO1']) })
  it('keeps credits in range', () => { const p = { credits_total: 158, credits_min: 140, credits_max: 160 }; expect(checkCredits(p, 3).ok).toBe(false); expect(checkCredits(p, 2).ok).toBe(true) })
})
describe('R8 outcomes', () => {
  it('needs half of the job skills to match', () => { expect(isInField(['a', 'b'], new Set(['a']))).toBe(true); expect(isInField(['a', 'b', 'c'], new Set(['a']))).toBe(false); expect(isInField([], new Set(['a']))).toBe(false) })
  it('never counts non-response as unemployment (E6)', () => {
    const s = outcomeSummary([grad({}), grad({ responded: false, employed: false, in_field: false, months_to_job: null, salary_bdt: null }), grad({ months_to_job: 9 })])
    expect(s).toMatchObject({ graduates: 3, responded: 2, nonResponse: 1, inField6: 50, inField12: 100 })
  })
  it('flags a response rate below 30%', () => { const no = grad({ responded: false }); expect(outcomeSummary([grad({}), no, no, no]).lowResponse).toBe(true); expect(outcomeSummary([grad({}), no]).lowResponse).toBe(false) })
  it('finds the median', () => { expect(median([1, 9, 3])).toBe(3); expect(median([1, 3])).toBe(2); expect(median([])).toBeNull() })
})
it('E1 merges the same ad from three sources', () => {
  const m = mergeDuplicates([ad('1', 1, ['sql'], { title: 'T', text: 'Same text', sources: ['x'] }), ad('2', 2, ['sql'], { title: 'T', text: 'Same  text', sources: ['y'] }), ad('3', 3, ['sql'], { title: 'T', text: 'same text', sources: ['z'] })])
  expect(m.filter((a) => a.status === 'active')).toHaveLength(1)
  expect(m.find((a) => a.status === 'active')!.sources).toHaveLength(3)
})
