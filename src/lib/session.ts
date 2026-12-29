import type { Family, Role } from './types'

export type Permission =
  | 'demand.read' | 'program.analyse' | 'rec.decide' | 'rec.export' | 'ad.write' | 'employer.verify'
  | 'coach.own' | 'coach.institution' | 'outcomes.read' | 'rules.write' | 'users.write' | 'candidate.decide' | 'demo.reset' | 'audit.read' | 'tests.run' | 'memory.own'

export const MATRIX: Record<Role, Permission[]> = {
  student: ['demand.read', 'coach.own', 'memory.own'],
  career: ['demand.read', 'ad.write', 'coach.institution', 'outcomes.read', 'memory.own'],
  dept_head: ['demand.read', 'program.analyse', 'rec.decide', 'rec.export', 'outcomes.read', 'audit.read', 'memory.own'],
  employer: ['demand.read', 'ad.write', 'memory.own'],
  admin: ['demand.read', 'rules.write', 'users.write', 'candidate.decide', 'employer.verify', 'demo.reset', 'audit.read', 'tests.run', 'outcomes.read', 'memory.own'],
  auditor: ['demand.read', 'outcomes.read', 'audit.read', 'tests.run'],
}
export const ALL_PERMISSIONS = [...new Set(Object.values(MATRIX).flat())]

export interface Persona { role: Role; name: string; scope: string }
/** auto = no persona chosen yet: each page opens with the persona it is meant for. */
export interface Session { mode: 'auto' | 'chosen'; persona: Persona }

const HEAD_NAME: Record<Family, string> = { cse: 'Dept Head, CSE (synthetic)', bba: 'Dept Head, BBA (synthetic)', eet: 'Dept Head, Electrical (synthetic)' }
export const PERSONAS = {
  student: { role: 'student', name: 'Rahim (synthetic)', scope: 'STU-01' },
  career: { role: 'career', name: 'Career Officer (synthetic)', scope: 'INS-1' },
  dept_head: { role: 'dept_head', name: HEAD_NAME.cse, scope: 'cse' },
  employer: { role: 'employer', name: 'Employer HR, Meghdoot Softworks (synthetic)', scope: 'EMP-01' },
  admin: { role: 'admin', name: 'Platform Admin (synthetic)', scope: 'all' },
  auditor: { role: 'auditor', name: 'Auditor (synthetic)', scope: 'all' },
} satisfies Record<Role, Persona>
export const deptHead = (family: Family): Persona => ({ role: 'dept_head', name: HEAD_NAME[family], scope: family })

/** The persona a page is written for, used while nobody has chosen one. */
export function personaForPath(path: string): Persona {
  if (path.startsWith('/app/coach') || path.startsWith('/app/settings')) return PERSONAS.student
  if (path.startsWith('/app/employers') || path.startsWith('/app/outcomes')) return PERSONAS.career
  if (path.startsWith('/admin')) return PERSONAS.admin
  if (path.startsWith('/audit')) return PERSONAS.auditor
  const program = path.match(/^\/app\/programs\/(cse|bba|eet)/)
  return program ? deptHead(program[1] as Family) : PERSONAS.dept_head
}

export function can(p: Persona, perm: Permission, scope?: { family?: Family }): boolean {
  if (!MATRIX[p.role].includes(perm)) return false
  if (p.role === 'dept_head' && scope?.family && (perm === 'rec.decide' || perm === 'rec.export' || perm === 'program.analyse')) return p.scope === scope.family
  return true
}
export class AccessError extends Error {
  constructor(p: Persona, perm: Permission) { super(`${p.name} may not do "${perm}"`); this.name = 'AccessError' }
}
export function assertCan(p: Persona, perm: Permission, scope?: { family?: Family }) {
  if (!can(p, perm, scope)) throw new AccessError(p, perm)
}
