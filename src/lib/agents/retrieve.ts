// Selects the records an agent may see. Nothing else is sent to the model.
import type { Course, Skill } from '../types'
import { buildDictionary, matchSkills } from '../matcher'

export function retrieveSkills(text: string, skills: Skill[], limit = 60): Skill[] {
  const hits = new Set(matchSkills(text, buildDictionary(skills)).map((m) => m.skill_id))
  const words = new Set(text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}\p{N}+#.]+/u).filter((w) => w.length > 2))
  const groups = new Set(skills.filter((s) => hits.has(s.id)).map((s) => s.group))
  const score = (s: Skill) => (hits.has(s.id) ? 100 : 0) + (groups.has(s.group) ? 10 : 0)
    + [s.name_en, ...s.synonyms].join(' ').toLowerCase().split(/\s+/).filter((w) => words.has(w)).length
  return skills.map((s) => ({ s, v: score(s) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, limit).map((x) => x.s)
}
export function retrieveCourses(skillIds: string[], courses: Course[]): Course[] {
  const wanted = new Set(skillIds)
  return courses.filter((c) => c.outcomes.some((o) => o.skill_ids.some((s) => wanted.has(s))))
}
