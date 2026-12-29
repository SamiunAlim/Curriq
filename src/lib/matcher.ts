// Dictionary matcher: the rule-based fallback for Agent A (parser) and Agent B (mapper).
import type { Family, Skill } from './types.ts'

export interface Match { skill_id: string; evidence_text: string; confidence: number; start: number }
const BN = /[\u0980-\u09FF]/
const isWord = (ch: string | undefined) => !!ch && /[\p{L}\p{M}\p{N}]/u.test(ch)
const norm = (s: string) => s.normalize('NFC')

interface Entry { phrase: string; lower: string; skill_id: string; canonical: boolean; bangla: boolean }
export type Dictionary = Entry[]

export function buildDictionary(skills: Skill[]): Dictionary {
  const seen = new Map<string, Entry>()
  for (const s of skills) {
    for (const [i, raw] of [s.name_en, s.name_bn, ...s.synonyms].entries()) {
      const phrase = norm(raw)
      const lower = phrase.toLowerCase()
      if (!seen.has(lower)) seen.set(lower, { phrase, lower, skill_id: s.id, canonical: i < 2, bangla: BN.test(phrase) })
    }
  }
  return [...seen.values()].sort((a, b) => b.lower.length - a.lower.length)
}

export function matchSkills(text: string, dict: Dictionary): Match[] {
  const source = norm(text)
  const lower = source.toLowerCase()
  const taken = new Uint8Array(lower.length)
  const found = new Map<string, Match>()
  for (const e of dict) {
    let at = lower.indexOf(e.lower)
    while (at !== -1) {
      const end = at + e.lower.length
      // Bangla words take suffixes, so only their left edge has to be a word boundary.
      const free = !isWord(lower[at - 1]) && (e.bangla || !isWord(lower[end])) && !taken[at] && !taken[end - 1]
      if (free) {
        taken.fill(1, at, end)
        const confidence = e.lower.length <= 2 ? 0.75 : e.canonical ? 0.95 : 0.9
        const prev = found.get(e.skill_id)
        if (!prev || prev.confidence < confidence) found.set(e.skill_id, { skill_id: e.skill_id, evidence_text: source.slice(at, end), confidence, start: at })
      }
      at = lower.indexOf(e.lower, end)
    }
  }
  return [...found.values()].sort((a, b) => a.start - b.start)
}

export function matchPhrase(phrase: string, dict: Dictionary): string | null {
  const p = norm(phrase).trim().toLowerCase()
  return dict.find((e) => e.lower === p)?.skill_id ?? null
}

const VAGUE = /^(and|or|etc|smart|hard ?working|honest|energetic|motivated|good attitude|pleasant personality|self motivated|punctual|sincere|dynamic|স্মার্ট|পরিশ্রমী|সৎ|উদ্যমী)$/i
/** E4: items in an explicit skill list that the taxonomy does not know. */
export function unknownPhrases(text: string, dict: Dictionary): string[] {
  const out = new Set<string>()
  const list = /(?:skills?|requirements?|must know|দক্ষতা)\s*[:：]\s*([^\n।]+)/giu
  for (const m of norm(text).matchAll(list)) {
    for (const raw of m[1].split(/[,;،]|\s+and\s+|\s+ও\s+|\.\s|\.$/u)) {
      const item = raw.trim().replace(/^(good|strong|basic|knowledge of|experience in|experience with)\s+/i, '').trim()
      if (item.length < 3 || item.split(/\s+/).length > 4 || VAGUE.test(item)) continue
      if (!matchSkills(item, dict).length) out.add(item)
    }
  }
  return [...out]
}

const FAMILY_OF_GROUP: Partial<Record<Skill['group'], Family>> = { software: 'cse', data: 'cse', business: 'bba', finance: 'bba', marketing: 'bba', electrical: 'eet' }
export function inferFamily(skillIds: string[], skills: Map<string, Skill>, fallback: Family = 'cse'): Family {
  const score: Record<Family, number> = { cse: 0, bba: 0, eet: 0 }
  for (const id of skillIds) {
    const f = FAMILY_OF_GROUP[skills.get(id)?.group ?? 'readiness']
    if (f) score[f] += 1
  }
  const best = (Object.entries(score) as [Family, number][]).sort((a, b) => b[1] - a[1])[0]
  return best[1] ? best[0] : fallback
}

export function detectLanguage(text: string): 'en' | 'bn' | 'mixed' {
  const bn = (text.match(/[\u0980-\u09FF]/g) ?? []).length
  const en = (text.match(/[A-Za-z]/g) ?? []).length
  if (!bn) return 'en'
  return en / (bn + en) > 0.12 ? 'mixed' : 'bn'
}
