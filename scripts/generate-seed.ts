// Builds the synthetic demo data in src/data. Deterministic: the same input always gives the same files.
// Run: npm run seed
import { writeFileSync, mkdirSync } from 'node:fs'
import { SKILL_SOURCE } from './skills-source.ts'
import { CITY_TILT, CURRICULA, DEMAND, EMPLOYERS, FALLING, RISING } from './curricula-source.ts'
import { coverageLevel, demandIndex, mergeDuplicates, missingPOs, outcomeSummary, skillProfile, topCoverage } from '../src/lib/rules.ts'
import { POS } from '../src/lib/types.ts'
import type { City, Course, Employer, Family, Graduate, JobAd, Program, Skill, Student } from '../src/lib/types.ts'

let state = 20260101
const rnd = () => { state = (state + 0x6d2b79f5) | 0; let t = Math.imul(state ^ (state >>> 15), 1 | state); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
const int = (a: number, b: number) => a + Math.floor(rnd() * (b - a + 1))
const pick = <T,>(a: readonly T[]) => a[Math.floor(rnd() * a.length)]
const shuffle = <T,>(a: T[]) => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = int(0, i); [r[i], r[j]] = [r[j], r[i]] } return r }
const NOW = new Date('2026-01-01T12:00:00Z')
const dateFor = (age: number) => new Date(NOW.getTime() - age * 86_400_000).toISOString()
const pad = (n: number, w = 3) => String(n).padStart(w, '0')

// Skills
const skills: Skill[] = Object.entries(SKILL_SOURCE).flatMap(([group, block]) => block.trim().split('\n').map((line) => {
  const [id, name_en, name_bn, syn, level] = line.split('|')
  return { id, name_en, name_bn, group: group as Skill['group'], synonyms: syn.split(';'), bnqf_level: Number(level) }
}))
const byId = new Map(skills.map((s) => [s.id, s]))
const owners = new Map<string, string>()
for (const s of skills) for (const p of [s.name_en, s.name_bn, ...s.synonyms]) {
  const k = p.normalize('NFC').toLowerCase()
  if (owners.has(k) && owners.get(k) !== s.id) throw new Error(`Synonym "${p}" is used by ${owners.get(k)} and ${s.id}`)
  owners.set(k, s.id)
}
if (skills.length !== 160) throw new Error(`Expected 160 skills, got ${skills.length}`)

// Institutions and programs
const institutions = [
  ['INS-1', 'Dhaka North University', 'university', 'Dhaka', 'Uttara'], ['INS-2', 'Tejgaon Polytechnic Institute', 'polytechnic', 'Dhaka', 'Tejgaon'],
  ['INS-3', 'Port City Science University', 'university', 'Chattogram', 'Agrabad'], ['INS-4', 'Karnaphuli Polytechnic Institute', 'polytechnic', 'Chattogram', 'Nasirabad'],
  ['INS-5', 'Padma Valley University', 'university', 'Rajshahi', 'Kazla'], ['INS-6', 'Barind Polytechnic Institute', 'polytechnic', 'Rajshahi', 'Sapura'],
].map(([id, name, type, city, area]) => ({ id, name, type, city, area, synthetic: true }))
const program = (slug: string, inst: string, city: City, family: Family, total: number): Program => ({
  id: `PRG-${slug.toUpperCase()}`, slug, institution_id: inst, city, family,
  name: family === 'cse' ? 'BSc in CSE' : family === 'bba' ? 'BBA' : 'Diploma in Electrical Technology',
  level: family === 'eet' ? 6 : 7, credits_total: total, credits_min: 140, credits_max: family === 'eet' ? 152 : 160,
})
const programs: Program[] = [
  program('cse', 'INS-1', 'Dhaka', 'cse', 158), program('bba', 'INS-1', 'Dhaka', 'bba', 142), program('eet', 'INS-2', 'Dhaka', 'eet', 150),
  program('cse-ctg', 'INS-3', 'Chattogram', 'cse', 148), program('bba-ctg', 'INS-3', 'Chattogram', 'bba', 144), program('eet-ctg', 'INS-4', 'Chattogram', 'eet', 148),
  program('cse-raj', 'INS-5', 'Rajshahi', 'cse', 150), program('bba-raj', 'INS-5', 'Rajshahi', 'bba', 141), program('eet-raj', 'INS-6', 'Rajshahi', 'eet', 146),
]
const courses: Course[] = programs.flatMap((p) => CURRICULA[p.family].trim().split('\n').map((line) => {
  const [code, title, credits, kind, cos] = line.split('|')
  const id = `${p.id.slice(4)}-${code}`
  return {
    id, program_id: p.id, code, title, credits: Number(credits), kind: kind === 'R' ? 'required' as const : 'elective' as const,
    outcomes: cos.split(';').map((co, i) => {
      const [text, sk, po, lab] = co.split('@')
      for (const s of sk.split(',').filter(Boolean)) if (!byId.has(s)) throw new Error(`Unknown skill ${s} in ${id}`)
      return { co_id: `${id}-CO${i + 1}`, text, skill_ids: sk.split(',').filter(Boolean), po_ids: po.split(','), ...(lab ? { lab: true } : {}) }
    }),
  }
}))

// Employers
const families = new Map<string, Family[]>()
const employers: Employer[] = EMPLOYERS.trim().split('\n').map((l, i) => {
  const [name, sector, city, area, size, verified, fam] = l.split('|')
  const id = `EMP-${pad(i + 1, 2)}`
  families.set(id, fam.split(',') as Family[])
  return { id, name, sector, city: city as City, area, size, verified: verified === '1' }
})

// Job ads
const TITLES: Record<Family, string[]> = {
  cse: ['Junior Software Engineer', 'Associate Software Engineer', 'Web Developer', 'Backend Developer', 'IT Officer', 'Trainee Programmer', 'Application Support Engineer', 'Full Stack Developer'],
  bba: ['Management Trainee Officer', 'Accounts Officer', 'Office Executive', 'Commercial Officer', 'Relationship Officer', 'Business Development Executive', 'Junior Finance Officer', 'Branch Officer'],
  eet: ['Sub-Assistant Engineer (Electrical)', 'Electrical Technician', 'Plant Engineer Assistant', 'Shift Engineer (Electrical)', 'Site Supervisor (Electrical)', 'Utility Technician'],
}
const TITLES_BN: Record<Family, string[]> = {
  cse: ['জুনিয়র সফটওয়্যার ইঞ্জিনিয়ার', 'ওয়েব ডেভেলপার', 'আইটি অফিসার'], bba: ['হিসাব কর্মকর্তা', 'অফিস এক্সিকিউটিভ', 'কমার্শিয়াল অফিসার'], eet: ['উপসহকারী প্রকৌশলী (বৈদ্যুতিক)', 'ইলেকট্রিক্যাল টেকনিশিয়ান', 'শিফট ইঞ্জিনিয়ার'],
}
const CITY_BN: Record<City, string> = { Dhaka: 'ঢাকা', Chattogram: 'চট্টগ্রাম', Rajshahi: 'রাজশাহী' }
const SITES = ['Job site A', 'Job site B', 'Job site C', 'Employer form']
const BN = /[\u0980-\u09FF]/
const phrase = (id: string, lang: JobAd['language']) => {
  const s = byId.get(id)!
  const bn = [s.name_bn, ...s.synonyms.filter((x) => BN.test(x))]
  const en = [s.name_en, ...s.synonyms.filter((x) => !BN.test(x))]
  return lang === 'en' ? pick(en) : lang === 'bn' ? pick(bn) : rnd() < 0.6 ? pick(en) : pick(bn)
}
function writeAd(a: { title: string; emp: Employer; skills: string[]; lang: JobAd['language'] }) {
  const list = shuffle(a.skills).map((id) => phrase(id, a.lang))
  if (a.lang === 'en') return pick([
    `${a.title} needed at our ${a.emp.area} office. Required skills: ${list.join(', ')}. Fresh graduates can apply. Full time, 5 days a week.`,
    `We are hiring a ${a.title} in ${a.emp.city}. 0-2 years of experience. Skills: ${list.join(', ')}. Lunch and transport provided.`,
    `Position: ${a.title}. Location: ${a.emp.area}, ${a.emp.city}. Requirements: ${list.join('; ')}. Apply within 30 days.`,
  ])
  return pick([
    `আমাদের ${CITY_BN[a.emp.city]} অফিসে ${a.title} পদে লোক নিয়োগ দেওয়া হবে। প্রয়োজনীয় দক্ষতা: ${list.join(', ')}। নতুন গ্র্যাজুয়েটরাও আবেদন করতে পারবেন।`,
    `পদ: ${a.title}। কর্মস্থল: ${CITY_BN[a.emp.city]}। দক্ষতা: ${list.join(', ')}। অভিজ্ঞতা ০-২ বছর।`,
  ])
}
interface Slot { family: Family; city: City; age: number; skills: Set<string> }
const PLAN: Record<Family, { split: Record<City, number>; old: number }> = {
  cse: { split: { Dhaka: 43, Chattogram: 18, Rajshahi: 11 }, old: 4 },
  bba: { split: { Dhaka: 28, Chattogram: 19, Rajshahi: 7 }, old: 2 },
  eet: { split: { Dhaka: 18, Chattogram: 12, Rajshahi: 6 }, old: 0 },
}
const slots: Slot[] = []
for (const family of ['cse', 'bba', 'eet'] as Family[]) {
  const { split, old } = PLAN[family]
  const own = shuffle(Object.entries(split).flatMap(([city, n]) => Array.from({ length: n }, (): Slot => ({ family, city: city as City, age: 0, skills: new Set() }))))
  let oldLeft = old
  own.forEach((s, i) => { s.age = s.city === 'Dhaka' && oldLeft > 0 ? (oldLeft--, int(95, 118)) : i % 20 < 13 ? int(0, 44) : int(46, 89) })
  const live = own.filter((s) => s.age < 90)
  for (const [skill, share] of Object.entries(DEMAND[family])) {
    if (!byId.has(skill)) throw new Error(`Unknown demand skill ${skill}`)
    const want = Math.max(1, Math.round(share * live.length))
    const scored = live.map((s) => {
      let w = CITY_TILT[s.city][skill] ?? 1
      if (RISING.includes(skill)) w *= s.age <= 45 ? 1.6 : 0.8
      if (FALLING.includes(skill)) w *= s.age <= 45 ? 0.6 : 1.7
      return { s, key: Math.pow(rnd(), 1 / w) }
    }).sort((a, b) => b.key - a.key)
    scored.slice(0, want).forEach(({ s }) => s.skills.add(skill))
  }
  const names = Object.keys(DEMAND[family])
  for (const s of own) while (s.skills.size < 3) s.skills.add(pick(names.slice(0, 12)))
  slots.push(...own)
}
const ads: JobAd[] = []
const langFor = (i: number): JobAd['language'] => (i % 10 === 3 ? 'bn' : i % 10 === 7 ? 'mixed' : 'en')
const addAd = (ad: Omit<JobAd, 'id' | 'posted_at' | 'seed_age'> & { age: number }) => {
  const { age, ...rest } = ad
  ads.push({ id: `AD-${pad(ads.length + 1)}`, ...rest, posted_at: dateFor(age), seed_age: age })
  return ads[ads.length - 1]
}
shuffle(slots).forEach((s, i) => {
  const lang = langFor(i)
  const pool = employers.filter((e) => e.city === s.city && families.get(e.id)!.includes(s.family))
  const emp = pick(pool)
  const title = lang === 'bn' ? pick(TITLES_BN[s.family]) : pick(TITLES[s.family])
  addAd({ employer_id: emp.id, title, text: writeAd({ title, emp, skills: [...s.skills], lang }), language: lang, sources: [pick(SITES)], skill_ids: [...s.skills].sort(), program_family: s.family, city: s.city, status: 'active', age: s.age })
})
// E2: ads with no measurable skills
const VAGUE: [City, Family, string, string, JobAd['language']][] = [
  ['Dhaka', 'bba', 'Front Desk Officer', 'Front Desk Officer wanted. Must be smart, hardworking and honest. Attractive salary.', 'en'],
  ['Dhaka', 'cse', 'Computer Operator', 'Smart and energetic Computer Operator needed urgently. Come with your certificates.', 'en'],
  ['Dhaka', 'bba', 'Field Officer', 'Field Officer. Smart, hardworking, pleasant personality. Interview on Sunday.', 'en'],
  ['Dhaka', 'bba', 'অফিস সহকারী', 'অফিস সহকারী আবশ্যক। স্মার্ট, পরিশ্রমী ও সৎ হতে হবে। আকর্ষণীয় বেতন।', 'bn'],
  ['Dhaka', 'eet', 'Helper', 'Helper needed for our factory. Hardworking and punctual people only.', 'en'],
  ['Chattogram', 'bba', 'Office Assistant', 'Office Assistant, Agrabad. Sincere and dynamic candidates may apply.', 'en'],
  ['Chattogram', 'cse', 'IT Assistant', 'IT Assistant wanted. Good attitude and willingness to work long hours.', 'en'],
  ['Rajshahi', 'bba', 'Showroom Executive', 'Showroom Executive. Smart, honest and motivated. Walk-in interview.', 'en'],
]
for (const [city, family, title, text, language] of VAGUE) {
  const emp = pick(employers.filter((e) => e.city === city))
  addAd({ employer_id: emp.id, title, text, language, sources: [pick(SITES)], skill_ids: [], program_family: family, city, status: 'no_skills', age: int(2, 60) })
}
// E1: ten repeat postings, two ads appear on three sites
const repeat = (city: City, copies: number, skip: number) => {
  const base = ads.filter((a) => a.city === city && a.status === 'active' && (a.seed_age ?? 0) < 85)[skip]
  const others = SITES.filter((s) => s !== base.sources[0])
  for (let i = 0; i < copies; i++) addAd({ employer_id: base.employer_id, title: base.title, text: base.text, language: base.language, sources: [others[i]], skill_ids: base.skill_ids, program_family: base.program_family, city, status: 'active', age: Math.max(0, base.seed_age! - i - 1) })
}
repeat('Dhaka', 2, 1); repeat('Chattogram', 2, 1); repeat('Dhaka', 1, 5); repeat('Dhaka', 1, 9); repeat('Dhaka', 1, 14); repeat('Chattogram', 1, 6); repeat('Rajshahi', 1, 2); repeat('Rajshahi', 1, 5)
const merged = mergeDuplicates(ads)

// Calibrate: average coverage of the top 30 demanded skills over all nine programs is 48% (demo baseline)
const fixed = new Set(['PRG-CSE', 'PRG-BBA', 'PRG-EET'])
const top = Object.fromEntries((['cse', 'bba', 'eet'] as Family[]).map((f) => [f, demandIndex(merged, { family: f, now: NOW })]))
const own = (p: Program) => courses.filter((c) => c.program_id === p.id)
const total = () => programs.reduce((s, p) => s + topCoverage(top[p.family], own(p)), 0) / programs.length
const flexible = programs.filter((p) => !fixed.has(p.id))
for (let guard = 0; Math.abs(total() - 0.48) > 0.0018 && guard < 400; guard++) {
  const p = flexible[guard % flexible.length]
  const list = own(p)
  const rows = top[p.family].rows.slice(0, 30)
  if (total() > 0.48) {
    const target = pick(rows.filter((r) => coverageLevel(r.skill_id, list) > 0))
    for (const c of list) for (const o of c.outcomes) o.skill_ids = o.skill_ids.filter((s) => s !== target.skill_id)
  } else {
    const open = rows.filter((r) => coverageLevel(r.skill_id, list) === 0)
    if (!open.length) continue
    const skill = pick(open).skill_id
    const host = pick(list.filter((c) => c.kind === 'elective'))
    host.outcomes.push({ co_id: `${host.id}-CO${host.outcomes.length + 1}`, text: `Use ${byId.get(skill)!.name_en} in a guided task`, skill_ids: [skill], po_ids: ['PO5'] })
  }
}
for (const p of programs) if (missingPOs(own(p), POS).length) throw new Error(`${p.id} starts with missing POs: ${missingPOs(own(p), POS)}`)

// Graduates: 300 records, 165 answered
const graduates: Graduate[] = []
for (const batch of [2023, 2024, 2025]) for (const p of programs) {
  const n = 11 + (p.slug === 'cse' ? 1 : 0)
  for (let i = 0; i < n; i++) graduates.push({ id: `GRD-${pad(graduates.length + 1)}`, program_id: p.id, batch, responded: false, employed: false, in_field: false, months_to_job: null, salary_bdt: null, employer_sector: null, job_skill_ids: [] })
}
const famOf = new Map(programs.map((p) => [p.id, p.family]))
const isLowCell = (g: Graduate) => g.batch === 2024 && famOf.get(g.program_id) === 'bba'
shuffle(graduates.filter(isLowCell)).slice(0, 9).forEach((g) => (g.responded = true))
shuffle(graduates.filter((g) => !isLowCell(g))).slice(0, 156).forEach((g) => (g.responded = true))
const SECTORS: Record<Family, string[]> = { cse: ['Software', 'Telecom', 'Banking', 'IT outsourcing'], bba: ['Banking', 'Garments', 'Logistics', 'Retail'], eet: ['Electrical', 'Garments', 'Steel', 'Solar power'] }
const elsewhere = ['Call centre', 'Tutoring', 'Family business', 'Retail', 'Delivery services']
shuffle(graduates.filter((g) => g.responded)).forEach((g, i) => {
  const fam = famOf.get(g.program_id)!
  const profile = skillProfile(own(programs.find((p) => p.id === g.program_id)!))
  const inside = shuffle([...profile]), outside = shuffle(skills.map((s) => s.id).filter((s) => !profile.has(s)))
  if (i >= 140) return // looking for work
  g.employed = true
  g.in_field = i < 90
  g.months_to_job = i < 68 ? int(1, 6) : i < 90 ? int(9, 12) : i < 100 ? 9 : int(10, 17)
  g.job_skill_ids = g.in_field ? [...inside.slice(0, 3), outside[0]] : [inside[0], ...outside.slice(0, 3)]
  g.employer_sector = g.in_field ? pick(SECTORS[fam]) : pick(elsewhere)
  const base = g.in_field ? { cse: 34, bba: 27, eet: 23 }[fam] : 17
  g.salary_bdt = (base * 1000) + int(0, g.in_field ? 24 : 14) * 500
})

// Students
const LEARNT: Record<Family, string[]> = { cse: ['python', 'java', 'html-css', 'javascript', 'data-modelling', 'problem-solving', 'teamwork', 'php-laravel'], bba: ['accounting', 'ms-office', 'presentation', 'market-research', 'taxation', 'teamwork', 'planning'], eet: ['wiring', 'motor-control', 'electrical-safety', 'transformer', 'switchgear', 'teamwork'] }
const INTERESTS: Record<Family, string[]> = { cse: ['Web development', 'Data work', 'Mobile apps', 'Cloud'], bba: ['Banking', 'Marketing', 'Supply chain', 'Accounts'], eet: ['Automation', 'Solar', 'Factory maintenance', 'Power distribution'] }
const students: Student[] = Array.from({ length: 40 }, (_, i) => {
  const n = i + 1
  const p = n === 1 || n === 4 ? programs[0] : n === 2 ? programs[1] : n === 3 ? programs[2] : n === 7 ? programs[3] : n === 9 ? programs[8] : programs[i % 9]
  return {
    id: `STU-${pad(n, 2)}`, label: n === 1 ? 'Rahim (synthetic)' : `Student ${n} (synthetic)`, program_id: p.id, year: p.family === 'eet' ? int(2, 4) : int(3, 4),
    skill_ids: n === 4 ? ['python', 'java', 'html-css', 'javascript', 'teamwork'] : shuffle(LEARNT[p.family]).slice(0, int(3, 5)).sort(),
    interests: shuffle(INTERESTS[p.family]).slice(0, 2), preferred_area: n === 4 || n === 1 ? 'Dhaka' : rnd() < 0.3 ? 'Dhaka' : p.city, consent: n !== 7,
  }
})

mkdirSync('src/data', { recursive: true })
const save = (name: string, rows: unknown[]) => writeFileSync(`src/data/${name}.json`, `[\n${rows.map((r) => JSON.stringify(r)).join(',\n')}\n]\n`)
save('skills', skills); save('institutions', institutions); save('programs', programs); save('courses', courses); save('employers', employers)
save('job_ads', ads.map((a) => ({ ...a, posted_at: '' }))); save('graduates', graduates); save('students', students)

const s = outcomeSummary(graduates)
const count = (f: (a: JobAd) => boolean) => ads.filter(f).length
console.log({
  ads: ads.length, cities: ['Dhaka', 'Chattogram', 'Rajshahi'].map((c) => count((a) => a.city === c)), bangla: count((a) => a.language !== 'en'),
  duplicates: merged.filter((a) => a.status === 'duplicate').length, threeSources: merged.filter((a) => a.sources.length >= 3).length, noSkills: count((a) => a.status === 'no_skills'),
  coverage: total(), graduates: graduates.length, outcomes: s, bba2024: outcomeSummary(graduates.filter(isLowCell)),
  recSkills: Object.fromEntries(Object.entries(top).map(([f, d]) => [f, `${d.totalAds} ads; >=30: ${d.rows.filter((r) => !r.low).map((r) => `${r.skill_id} ${r.index}(${r.ads})`).join(', ')}`])),
  dhakaCse: demandIndex(merged, { family: 'cse', city: 'Dhaka', now: NOW }).totalAds,
})
