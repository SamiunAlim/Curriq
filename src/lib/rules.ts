// Pure implementations of rules R1-R8. No I/O, no clock reads: callers pass `now`.
import type { Course, CourseOutcome, Family, Graduate, JobAd, Program, Thresholds, City } from './types.ts'

const DAY = 86_400_000
export const HALF_WEIGHT_AFTER_DAYS = 45

export function ageInDays(postedAt: string, now: Date): number {
  return Math.floor((now.getTime() - new Date(postedAt).getTime()) / DAY)
}

export interface DemandOptions { family: Family; city?: City | 'all'; windowDays?: number; now: Date; minAds?: number }
export interface DemandRow { skill_id: string; index: number; ads: number; trend: 'up' | 'down' | 'flat'; change: number; low: boolean }
export interface DemandResult { rows: DemandRow[]; totalAds: number; lowProgram: boolean; usedAds: JobAd[] }

const weight = (age: number) => (age > HALF_WEIGHT_AFTER_DAYS ? 0.5 : 1)

/** R1: demand index, with ads older than 45 days counted at half weight. E1 duplicates and E2 ads without skills are left out. */
export function demandIndex(ads: JobAd[], o: DemandOptions): DemandResult {
  const windowDays = o.windowDays ?? 90
  const minAds = o.minAds ?? 30
  const used = ads.filter((a) => {
    if (a.status !== 'active' || a.program_family !== o.family) return false
    if (o.city && o.city !== 'all' && a.city !== o.city) return false
    const age = ageInDays(a.posted_at, o.now)
    return age >= 0 && age <= windowDays
  })
  let total = 0, recentN = 0, olderN = 0
  const acc = new Map<string, { w: number; n: number; recent: number; older: number }>()
  for (const ad of used) {
    const age = ageInDays(ad.posted_at, o.now)
    const w = weight(age)
    const recent = age <= windowDays / 2
    total += w
    if (recent) recentN++; else olderN++
    for (const id of new Set(ad.skill_ids)) {
      const s = acc.get(id) ?? { w: 0, n: 0, recent: 0, older: 0 }
      s.w += w; s.n++
      if (recent) s.recent++; else s.older++
      acc.set(id, s)
    }
  }
  const lowProgram = isLowData(used.length, minAds)
  const rows = [...acc.entries()].map(([skill_id, s]): DemandRow => {
    const change = recentN && olderN ? (s.recent / recentN - s.older / olderN) * 100 : 0
    return {
      skill_id, ads: s.n, index: total ? round1((s.w / total) * 100) : 0, change: round1(change),
      trend: change >= 3 ? 'up' : change <= -3 ? 'down' : 'flat', low: lowProgram || isLowData(s.n, minAds),
    }
  })
  rows.sort((a, b) => b.index - a.index || b.ads - a.ads || a.skill_id.localeCompare(b.skill_id))
  return { rows, totalAds: used.length, lowProgram, usedAds: used }
}

/** Coverage contributed by one course: 1 for an assessed outcome in a required course, 0.5 for an elective or a single lab. */
export function courseCoverage(skillId: string, course: Course): number {
  const hits = course.outcomes.filter((o) => o.skill_ids.includes(skillId))
  if (!hits.length) return 0
  return course.kind === 'required' && hits.some((o) => !o.lab) ? 1 : 0.5
}

/** R2: coverage level of a skill in a program. */
export function coverageLevel(skillId: string, courses: Course[]): 0 | 0.5 | 1 {
  let best = 0
  for (const c of courses) best = Math.max(best, courseCoverage(skillId, c))
  return best as 0 | 0.5 | 1
}

/** R3: gap score. */
export function gapScore(demand: number, coverage: number): number {
  return round1(demand * (1 - coverage))
}
export type Severity = 'critical' | 'important' | 'watch'
export function severity(gap: number, t: Pick<Thresholds, 'critical' | 'important'>): Severity {
  return gap >= t.critical ? 'critical' : gap >= t.important ? 'important' : 'watch'
}

/** R4: fewer than `min` ads means low confidence and monitor only. */
export function isLowData(adCount: number, min = 30): boolean {
  return adCount < min
}

export interface GapRow { skill_id: string; demand: number; ads: number; coverage: 0 | 0.5 | 1; gap: number; severity: Severity; low: boolean; trend: DemandRow['trend'] }
export function gapTable(demand: DemandResult, courses: Course[], t: Thresholds): GapRow[] {
  return demand.rows
    .map((r) => {
      const coverage = coverageLevel(r.skill_id, courses)
      const gap = gapScore(r.index, coverage)
      return { skill_id: r.skill_id, demand: r.index, ads: r.ads, coverage, gap, severity: severity(gap, t), low: r.low, trend: r.trend }
    })
    .sort((a, b) => b.gap - a.gap || b.demand - a.demand)
}

/** Average R2 coverage of the 30 most demanded skills. */
export function topCoverage(demand: DemandResult, courses: Course[], top = 30): number {
  const rows = demand.rows.slice(0, top)
  if (!rows.length) return 0
  return rows.reduce((s, r) => s + coverageLevel(r.skill_id, courses), 0) / rows.length
}

/** R5: which program outcomes no longer have a required course. */
export function missingPOs(courses: Course[], pos: string[]): string[] {
  const covered = new Set(courses.filter((c) => c.kind === 'required').flatMap((c) => c.outcomes.flatMap((o) => o.po_ids)))
  return pos.filter((p) => !covered.has(p))
}
export function withoutOutcome(courses: Course[], coId: string, replacement?: CourseOutcome): Course[] {
  return courses.map((c) =>
    c.outcomes.some((o) => o.co_id === coId)
      ? { ...c, outcomes: c.outcomes.flatMap((o) => (o.co_id === coId ? (replacement ? [replacement] : []) : [o])) }
      : c)
}

/** R6: credits must stay inside the approved range. */
export function checkCredits(program: Pick<Program, 'credits_total' | 'credits_min' | 'credits_max'>, delta: number) {
  const total = program.credits_total + delta
  return { ok: total >= program.credits_min && total <= program.credits_max, total, max: program.credits_max }
}

/** R8: a job is in field when at least half of its required skills are in the program's skill profile. */
export function isInField(jobSkills: string[], profile: Set<string>): boolean {
  if (!jobSkills.length) return false
  return jobSkills.filter((s) => profile.has(s)).length / jobSkills.length >= 0.5
}
export function skillProfile(courses: Course[]): Set<string> {
  return new Set(courses.flatMap((c) => c.outcomes.flatMap((o) => o.skill_ids)))
}
export function median(values: number[]): number | null {
  if (!values.length) return null
  const v = [...values].sort((a, b) => a - b)
  const m = Math.floor(v.length / 2)
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2
}
export interface OutcomeSummary {
  graduates: number; responded: number; nonResponse: number; responseRate: number; lowResponse: boolean
  employedPct: number | null; inField6: number | null; inField12: number | null; medianMonths: number | null; medianSalary: number | null
}
/** R8: tracer study summary. Non-response (E6) is counted on its own and never treated as unemployed. */
export function outcomeSummary(grads: Graduate[], lowResponsePct = 30): OutcomeSummary {
  const r = grads.filter((g) => g.responded)
  const employed = r.filter((g) => g.employed)
  const pct = (n: number) => (r.length ? round1((n / r.length) * 100) : null)
  const inField = (months: number) => employed.filter((g) => g.in_field && g.months_to_job !== null && g.months_to_job <= months).length
  const responseRate = grads.length ? round1((r.length / grads.length) * 100) : 0
  return {
    graduates: grads.length, responded: r.length, nonResponse: grads.length - r.length, responseRate,
    lowResponse: grads.length > 0 && responseRate < lowResponsePct,
    employedPct: pct(employed.length), inField6: pct(inField(6)), inField12: pct(inField(12)),
    medianMonths: median(employed.flatMap((g) => (g.months_to_job === null ? [] : [g.months_to_job]))),
    medianSalary: median(employed.flatMap((g) => (g.salary_bdt === null ? [] : [g.salary_bdt]))),
  }
}

/** E1: the same ad on several sites is one ad with several sources. */
export function adFingerprint(a: Pick<JobAd, 'employer_id' | 'title' | 'text'>): string {
  const n = (s: string) => s.normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, ' ').trim()
  return `${a.employer_id}|${n(a.title)}|${n(a.text).slice(0, 160)}`
}
export function mergeDuplicates(ads: JobAd[]): JobAd[] {
  const first = new Map<string, JobAd>()
  return ads.map((ad) => {
    const key = adFingerprint(ad)
    const primary = first.get(key)
    if (!primary) {
      const copy = { ...ad, sources: [...ad.sources] }
      first.set(key, copy)
      return copy
    }
    primary.sources = [...new Set([...primary.sources, ...ad.sources])]
    return { ...ad, status: 'duplicate' as const, merged_into: primary.id }
  })
}

export function round1(n: number): number {
  return Math.round(n * 10) / 10
}
