import { ageInDays, demandIndex, gapTable, outcomeSummary, topCoverage } from './rules'
import type { City, Course, Family, Graduate, JobAd, Program, Thresholds } from './types'

export interface DashInput { programs: Program[]; courses: Course[]; ads: JobAd[]; graduates: Graduate[]; thresholds: Thresholds; now: Date }
export function dashboard(i: DashInput, city: City | 'all', family: Family | 'all') {
  const programs = i.programs.filter((p) => (city === 'all' || p.city === city) && (family === 'all' || p.family === family))
  const ids = new Set(programs.map((p) => p.id))
  let coverage = 0, critical = 0
  for (const p of programs) {
    const own = i.courses.filter((c) => c.program_id === p.id)
    const d = demandIndex(i.ads, { family: p.family, now: i.now, minAds: i.thresholds.lowData })
    coverage += topCoverage(d, own)
    critical += gapTable({ ...d, rows: d.rows.slice(0, 30) }, own, i.thresholds).filter((g) => g.severity === 'critical').length
  }
  const ads = i.ads.filter((a) => a.status !== 'duplicate' && (city === 'all' || a.city === city) && (family === 'all' || a.program_family === family) && ageInDays(a.posted_at, i.now) <= 30).length
  return { programs: programs.length, coverage: programs.length ? (coverage / programs.length) * 100 : 0, critical, ads, outcomes: outcomeSummary(i.graduates.filter((g) => ids.has(g.program_id)), i.thresholds.lowResponse) }
}
