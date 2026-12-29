import i18n from '../../i18n'
import { db, getThresholds } from '../db'
import { buildDictionary, inferFamily, matchPhrase, matchSkills, unknownPhrases } from '../matcher'
import { coverageLevel, demandIndex, gapScore, gapTable, isLowData, severity, type GapRow, type OutcomeSummary } from '../rules'
import type { Course, CourseLink, JobAd, Program, Recommendation, Skill, Student } from '../types'
import { assertCan, type Persona } from '../session'
import { draftRecommendations } from './analyst'
import { runAgent, type AgentResult } from './harness'
import { retrieveCourses, retrieveSkills } from './retrieve'
import type { Output } from './schemas'

const t = (k: string, o: Record<string, unknown> = {}) => i18n.t(k, o) as string
const avg = (n: number[]) => (n.length ? Math.round((n.reduce((a, b) => a + b, 0) / n.length) * 100) / 100 : 0)
export const NO_PROMISE = /\b(guarantee[ds]?|you will (get|earn|be hired)|assured (job|salary))\b|নিশ্চিত (চাকরি|বেতন)/i

// Agent A: Job Ad Parser
export function parseByRules(text: string, skills: Skill[]): Output<'parser'> {
  const dict = buildDictionary(skills)
  const matches = matchSkills(text, dict)
  const unknown = unknownPhrases(text, dict)
  const byId = new Map(skills.map((s) => [s.id, s]))
  const found = matches.map(({ skill_id, evidence_text, confidence }) => ({ skill_id, evidence_text, confidence }))
  return {
    skills: found, unknown, program_family: inferFamily(found.map((f) => f.skill_id), byId), seniority: /\b(senior|lead|[5-9]\+? years)\b/i.test(text) ? 'senior' : /\b(3|4)\+? years\b/i.test(text) ? 'mid' : 'entry',
    measurable: found.length > 0, confidence: found.length ? avg(found.map((f) => f.confidence)) : 0.55,
    explanation: found.length ? t('ai.parser.explain', { count: found.length, unknown: unknown.length }) : t('ai.parser.none'),
    rule_ids: found.length ? ['R9', 'R1'] : ['R1'], record_ids: found.map((f) => f.skill_id),
  }
}
export async function runParser(text: string, actor: Persona | { name: string; role: string }): Promise<AgentResult<'parser'>> {
  const skills = await db.skills.toArray()
  const known = new Set(skills.map((s) => s.id))
  const norm = (s: string) => s.normalize('NFC').toLowerCase()
  return runAgent({
    agent: 'parser', actor, known, summary: `Ad: ${text.slice(0, 90)}`,
    input: { ad_text: text.slice(0, 6000), skills: retrieveSkills(text, skills).map((s) => ({ id: s.id, name: s.name_en, name_bn: s.name_bn, synonyms: s.synonyms })) },
    check: (o) => (o.skills.some((s) => !known.has(s.skill_id)) ? 'unknown skill' : o.skills.some((s) => !norm(text).includes(norm(s.evidence_text))) ? 'evidence not in ad' : o.measurable !== o.skills.length > 0 ? 'inconsistent' : null),
    fallback: () => parseByRules(text, skills),
  })
}

// Agent B: Skill Mapper
export function mapByRules(skillIds: string[], unknown: string[], courses: Course[]): Output<'mapper'> {
  const mappings = skillIds.map((id) => ({ skill_id: id, course_ids: retrieveCourses([id], courses).map((c) => c.id), coverage_level: coverageLevel(id, courses) }))
  return {
    mappings, candidates: unknown, confidence: skillIds.length ? 0.92 : 0.5, explanation: t('ai.mapper.explain', { count: mappings.filter((m) => m.coverage_level < 1).length, total: mappings.length }),
    rule_ids: ['R2', 'R9'], record_ids: [...new Set(mappings.flatMap((m) => [m.skill_id, ...m.course_ids]))],
  }
}
export async function runMapper(skillIds: string[], unknown: string[], program: Program, actor: Persona | { name: string; role: string }): Promise<AgentResult<'mapper'>> {
  const courses = await db.courses.where('program_id').equals(program.id).toArray()
  const related = retrieveCourses(skillIds, courses)
  return runAgent({
    agent: 'mapper', actor, known: new Set([...skillIds, ...courses.map((c) => c.id)]), summary: `Map ${skillIds.length} skills to ${program.name}`,
    input: { skill_ids: skillIds, unknown, courses: related.map((c) => ({ id: c.id, title: c.title, kind: c.kind, outcomes: c.outcomes.map((o) => ({ text: o.text, skill_ids: o.skill_ids, lab: !!o.lab })) })) },
    check: (o) => (o.mappings.length !== skillIds.length || o.mappings.some((m) => !skillIds.includes(m.skill_id) || m.coverage_level !== coverageLevel(m.skill_id, courses)) ? 'coverage differs from R2' : null),
    fallback: () => mapByRules(skillIds, unknown, courses),
  })
}
export async function mapPhrase(phrase: string, program: Program) {
  const [skills, courses] = await Promise.all([db.skills.toArray(), db.courses.where('program_id').equals(program.id).toArray()])
  const skill_id = matchPhrase(phrase, buildDictionary(skills))
  return { skill_id, candidate: !skill_id, coverage_level: skill_id ? coverageLevel(skill_id, courses) : null }
}

// Agent C: Curriculum Analyst
export async function programGaps(program: Program): Promise<{ gaps: GapRow[]; totalAds: number; lowProgram: boolean; courses: Course[]; ads: JobAd[] }> {
  const [ads, courses, th] = await Promise.all([db.job_ads.toArray(), db.courses.where('program_id').equals(program.id).toArray(), getThresholds()])
  const d = demandIndex(ads, { family: program.family, now: new Date(), minAds: th.lowData })
  return { gaps: gapTable(d, courses, th), totalAds: d.totalAds, lowProgram: d.lowProgram, courses, ads }
}
export async function runAnalyst(program: Program, actor: Persona): Promise<AgentResult<'analyst'> & { created: number }> {
  assertCan(actor, 'program.analyse', { family: program.family })
  const { gaps, courses, ads } = await programGaps(program)
  const skills = await db.skills.toArray()
  const drafts = draftRecommendations({ program, courses, gaps, skills, ads, now: new Date().toISOString() })
  const name = new Map(skills.map((s) => [s.id, s.name_en]))
  const evidence = new Set(drafts.flatMap((d) => d.evidence))
  const result = await runAgent({
    agent: 'analyst', actor, known: new Set([...drafts.map((d) => d.skill_id), ...evidence]), summary: `Analyse ${program.name} (${program.id})`,
    input: { program: { id: program.id, name: program.name, credits: program.credits_total }, items: drafts.map((d) => ({ skill_id: d.skill_id, skill: name.get(d.skill_id), demand_index: d.demand, coverage: d.coverage, gap_score: d.gap_score, supporting_ads: d.supporting_ads, planned_change: d.change, credit_impact: d.credit_impact, evidence: d.evidence })) },
    check: (o) => {
      if (o.items.length !== drafts.length) return 'wrong number of items'
      for (const d of drafts) {
        const i = o.items.find((x) => x.skill_id === d.skill_id)
        if (!i || Math.abs(i.gap_score - d.gap_score) > 0.05 || i.credit_impact !== d.credit_impact || !i.po_check || i.evidence.some((e) => !evidence.has(e))) return 'numbers differ from R1-R6'
      }
      return null
    },
    fallback: () => ({
      items: drafts.map((d) => ({ skill_id: d.skill_id, gap_score: d.gap_score, proposal: d.proposal, evidence: d.evidence, credit_impact: d.credit_impact, po_check: d.po_check.ok, explanation: '' })),
      confidence: drafts.length ? avg(drafts.map((d) => d.confidence)) : 0.5, explanation: drafts.length ? t('ai.analyst.explain', { count: drafts.length, top: skillName(skills.find((s) => s.id === drafts[0].skill_id)) }) : t('ai.analyst.none'),
      rule_ids: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6'], record_ids: drafts.map((d) => d.skill_id),
    }),
  })
  let created = 0
  await db.transaction('rw', db.recommendations, db.meta, async () => {
    const existing = await db.recommendations.where('program_id').equals(program.id).toArray()
    const decided = existing.filter((r) => r.status !== 'Draft' && r.status !== 'Reviewed')
    await db.recommendations.bulkDelete(existing.filter((r) => !decided.includes(r)).map((r) => r.id))
    // Decisions already taken by a person are kept. Only open drafts are refreshed.
    const kept = new Map(existing.map((r) => [r.id, r]))
    const rows = drafts.filter((d) => !decided.some((r) => r.id === d.id)).map((d): Recommendation => {
      const ai = result.fallback ? undefined : result.output.items.find((i) => i.skill_id === d.skill_id)
      const old = kept.get(d.id)
      if (!old) created++
      return { ...d, status: old?.status ?? 'Draft', history: old?.history ?? [], ...(ai ? { proposal: ai.proposal, explanation: ai.explanation, fallback_used: false } : {}) }
    })
    const all = [...rows, ...decided].sort((a, b) => b.gap_score - a.gap_score).map((r, i) => ({ ...r, order: i + 1 }))
    await db.recommendations.bulkPut(all)
    await db.meta.put({ key: `analysed:${program.id}`, value: { at: new Date().toISOString(), decision: result.decisionId } })
  })
  return { ...result, created }
}
export function gapCase(i: { demand: number; coverage: number; ads: number }, th: { critical: number; important: number; lowData: number }) {
  const gap = gapScore(i.demand, i.coverage)
  const sev = severity(gap, th)
  return { gap, severity: sev, recommend: !isLowData(i.ads, th.lowData) && sev !== 'watch' }
}

// Agent D: Career Coach
export interface CoachContext { gaps: { skill_id: string; demand: number; ads: number; low: boolean }[]; totalAds: number; low: boolean; links: CourseLink[]; skills: Skill[] }
export async function coachContext(student: Student, program: Program): Promise<CoachContext> {
  const [ads, links, skills, th] = await Promise.all([db.job_ads.toArray(), db.links.toArray(), db.skills.toArray(), getThresholds()])
  const d = demandIndex(ads, { family: program.family, city: student.preferred_area, now: new Date(), minAds: th.lowData })
  const has = new Set(student.skill_ids)
  const gaps = d.rows.filter((r) => !has.has(r.skill_id)).slice(0, 5).map((r) => ({ skill_id: r.skill_id, demand: r.index, ads: r.ads, low: r.low }))
  return { gaps, totalAds: d.totalAds, low: d.lowProgram, links, skills }
}
export function linkFor(skillId: string, c: Pick<CoachContext, 'links' | 'skills'>): CourseLink | undefined {
  const group = c.skills.find((s) => s.id === skillId)?.group
  return c.links.find((l) => l.skill_ids.includes(skillId)) ?? c.links.find((l) => l.group === group)
}
export function coachByRules(c: CoachContext): Output<'coach'> {
  const ids = c.gaps.map((g) => g.skill_id)
  const parts: [number, number, string[]][] = [[1, 2, ids.slice(0, 2)], [3, 5, ids.slice(2, 4)], [6, 8, ids.slice(4, 5)]]
  return {
    gaps: ids,
    steps: parts.map(([week_from, week_to, skill_ids]) => ({ week_from, week_to, title: '', detail: '', skill_ids, link_ids: [...new Set(skill_ids.flatMap((s) => linkFor(s, c)?.id ?? []))] })),
    confidence: c.low ? 0.6 : c.gaps.every((g) => g.low) ? 0.74 : 0.86, explanation: t(c.low ? 'ai.coach.low' : 'ai.coach.explain', { ads: c.totalAds }), rule_ids: ['R1', 'R4', 'R9'], record_ids: ids,
  }
}
export function checkCoach(o: Output<'coach'>, c: CoachContext): string | null {
  const links = new Set(c.links.map((l) => l.id)), gaps = new Set(c.gaps.map((g) => g.skill_id))
  if (o.steps.length !== 3 || o.gaps.length !== gaps.size || o.gaps.some((g) => !gaps.has(g))) return 'plan does not match the gaps'
  if (o.steps.some((s) => s.link_ids.some((l) => !links.has(l)) || /https?:/i.test(s.detail))) return 'link outside the curated list'
  if (o.steps.some((s) => NO_PROMISE.test(`${s.title} ${s.detail}`))) return 'promises a job or salary'
  return null
}
export async function runCoach(student: Student, program: Program, actor: Persona | { name: string; role: string }): Promise<{ result: AgentResult<'coach'>; context: CoachContext } | { noEvidence: true }> {
  const context = await coachContext(student, program)
  if (!context.gaps.length) return { noEvidence: true }
  const name = (id: string) => context.skills.find((s) => s.id === id)?.name_en
  const wanted = new Set(context.gaps.map((g) => linkFor(g.skill_id, context)?.id))
  const result = await runAgent({
    agent: 'coach', actor, known: new Set(context.gaps.map((g) => g.skill_id)), summary: `Coach ${student.id} for ${student.preferred_area}`,
    input: {
      student: { year: student.year, skills: student.skill_ids, interests: student.interests, city: student.preferred_area, program: program.name },
      gaps: context.gaps.map((g) => ({ ...g, name: name(g.skill_id) })), courses: context.links.filter((l) => wanted.has(l.id)).map(({ id, title, provider, skill_ids }) => ({ id, title, provider, skill_ids })),
    },
    check: (o) => checkCoach(o, context), fallback: () => coachByRules(context),
  })
  return { result, context }
}

// Agent E: Outcome Analyst
export function outcomeText(s: OutcomeSummary, f: (n: number | null) => string): string {
  return t(s.lowResponse ? 'ai.outcome.low' : 'ai.outcome.explain', { inField: f(s.inField6), months: f(s.medianMonths), rate: f(s.responseRate), responded: f(s.responded) })
}
export async function runOutcome(s: OutcomeSummary, label: string, actor: Persona, f: (n: number | null) => string): Promise<AgentResult<'outcome'>> {
  assertCan(actor, 'outcomes.read')
  return runAgent({
    agent: 'outcome', actor, known: new Set(), summary: `Outcomes: ${label}`, input: { label, summary: s },
    check: (o) => (o.low_response !== s.lowResponse ? 'low response flag differs from R8' : null),
    fallback: () => ({ summary: outcomeText(s, f), low_response: s.lowResponse, confidence: s.lowResponse ? 0.55 : 0.88, explanation: t('ai.outcome.why'), rule_ids: ['R8'], record_ids: [] }),
  })
}

export function skillName(s: Skill | undefined): string {
  return s ? (i18n.language === 'bn' ? s.name_bn : s.name_en) : ''
}
