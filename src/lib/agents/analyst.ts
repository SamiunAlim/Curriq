// Agent C, rule-based core: turns gaps into proposals and checks each one against R5 and R6.
import { POS } from '../types'
import type { BlockedOption, Change, Course, CourseOutcome, JobAd, Program, Recommendation, Skill } from '../types'
import { checkCredits, missingPOs, withoutOutcome, type GapRow } from '../rules'

const NEW_COURSE_CREDITS = 3
/** Gaps this large first consider a full new course before cheaper options. */
const NEW_COURSE_FROM_GAP = 45

// Where a topic naturally belongs, tried before the generic "same skill group" match.
const HOSTS: Record<string, RegExp> = {
  git: /Software Engineering/, cloud: /Computer Networks/, docker: /Operating Systems/, 'ci-cd': /Software Engineering/, sql: /Database/, react: /Web Programming/,
  'software-testing': /Software Engineering/, 'english-communication': /English|Communication/, 'excel-modelling': /Computer Applications|Statistics/, plc: /Industrial Electronics/,
}

function hostCourse(skill: Skill, courses: Course[], groupOf: Map<string, string>): Course | undefined {
  const required = courses.filter((c) => c.kind === 'required')
  const hinted = HOSTS[skill.id] && required.find((c) => HOSTS[skill.id].test(c.title))
  if (hinted) return hinted
  const score = (c: Course) => c.outcomes.flatMap((o) => o.skill_ids).filter((s) => groupOf.get(s) === skill.group).length
  const best = [...required].sort((a, b) => score(b) - score(a))[0]
  return best && score(best) > 0 ? best : undefined
}

export interface Plan { change: Change | null; blocked: BlockedOption[]; po_check: { ok: boolean; missing: string[] } }

export function planChange(gap: GapRow, skill: Skill, program: Program, courses: Course[], demandOf: Map<string, number>, groupOf: Map<string, string>): Plan {
  const blocked: BlockedOption[] = []
  const ok = { ok: true, missing: [] as string[] }
  const host = hostCourse(skill, courses, groupOf)
  const newCourse = (): Change | null => {
    const c = checkCredits(program, NEW_COURSE_CREDITS)
    if (c.ok) return { kind: 'new_course', course_title: skill.name_en, credits: NEW_COURSE_CREDITS }
    blocked.push({ option: 'new_course', rule: 'R6', detail: { now: program.credits_total, total: c.total, max: c.max } })
    return null
  }
  if (gap.coverage === 0.5) {
    const lab = courses.find((c) => c.kind === 'required' && c.outcomes.some((o) => o.lab && o.skill_ids.includes(skill.id)))
    if (lab) return { change: { kind: 'add_outcome', course_id: lab.id, course_code: lab.code, course_title: lab.title, credits: 0 }, blocked, po_check: ok }
    const from = courses.find((c) => c.outcomes.some((o) => o.skill_ids.includes(skill.id)))
    if (host) return { change: { kind: 'move_to_required', course_id: host.id, course_code: host.code, course_title: host.title, from_code: from?.code, credits: 0 }, blocked, po_check: ok }
  }
  if (gap.gap >= NEW_COURSE_FROM_GAP) {
    const c = newCourse()
    if (c) return { change: c, blocked, po_check: ok }
  }
  if (host) {
    const demand = (o: CourseOutcome) => Math.max(0, ...o.skill_ids.map((s) => demandOf.get(s) ?? 0))
    for (const old of [...host.outcomes].sort((a, b) => demand(a) - demand(b))) {
      if (demand(old) >= gap.demand) break
      const next: CourseOutcome = { co_id: `${old.co_id}*`, text: skill.name_en, skill_ids: [skill.id], po_ids: ['PO5'] }
      const missing = missingPOs(withoutOutcome(courses, old.co_id, next), POS)
      if (missing.length) { blocked.push({ option: 'replace', rule: 'R5', detail: { co: old.co_id, text: old.text, po: missing.join(', ') } }); continue }
      return { change: { kind: 'replace_outcome', course_id: host.id, course_code: host.code, course_title: host.title, replaced_co: old.co_id, replaced_text: old.text, credits: 0 }, blocked, po_check: ok }
    }
    return { change: { kind: 'add_outcome', course_id: host.id, course_code: host.code, course_title: host.title, credits: 0 }, blocked, po_check: ok }
  }
  return { change: gap.gap >= NEW_COURSE_FROM_GAP ? null : newCourse(), blocked, po_check: ok }
}

export function proposalEn(c: Change, skill: Skill): string {
  const where = `${c.course_code} ${c.course_title}`
  switch (c.kind) {
    case 'new_course': return `Add a new ${c.credits}-credit required course on ${skill.name_en}.`
    case 'replace_outcome': return `In ${where}, replace the outcome "${c.replaced_text}" with an assessed outcome on ${skill.name_en}.`
    case 'move_to_required': return `Assess ${skill.name_en} in the required course ${where}. Today only the elective ${c.from_code} covers it.`
    case 'add_outcome': return `Add an assessed course outcome on ${skill.name_en} to ${where}.`
  }
}

export interface DraftInput { program: Program; courses: Course[]; gaps: GapRow[]; skills: Skill[]; ads: JobAd[]; now: string; max?: number }
/** At most five recommendations per program. R4 removes low-data skills before anything is proposed. */
export function draftRecommendations(i: DraftInput): Recommendation[] {
  const byId = new Map(i.skills.map((s) => [s.id, s]))
  const groupOf = new Map(i.skills.map((s) => [s.id, s.group as string]))
  const demandOf = new Map(i.gaps.map((g) => [g.skill_id, g.demand]))
  const out: Recommendation[] = []
  for (const g of i.gaps) {
    if (out.length >= (i.max ?? 5)) break
    const skill = byId.get(g.skill_id)
    if (!skill || g.low || g.severity === 'watch') continue
    const plan = planChange(g, skill, i.program, i.courses, demandOf, groupOf)
    if (!plan.change) continue
    const evidence = i.ads.filter((a) => a.status === 'active' && a.program_family === i.program.family && a.skill_ids.includes(skill.id)).slice(0, 5).map((a) => a.id)
    out.push({
      id: `REC-${i.program.slug}-${skill.id}`, program_id: i.program.id, order: out.length + 1, skill_id: skill.id, gap_score: g.gap, demand: g.demand, coverage: g.coverage,
      supporting_ads: g.ads, proposal: proposalEn(plan.change, skill), change: plan.change, evidence: [...evidence, ...(plan.change.course_id ? [plan.change.course_id] : [])],
      rule_ids: ['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7'], credit_impact: plan.change.credits, po_check: plan.po_check, blocked_options: plan.blocked,
      status: 'Draft', confidence: Math.min(0.95, Math.round((0.6 + g.ads / 150) * 100) / 100), explanation: '', fallback_used: true, created_at: i.now, history: [],
    })
  }
  return out
}
