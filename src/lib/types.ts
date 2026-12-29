import type * as z from 'zod'
import type { InstitutionSchema, ProgramSchema, OutcomeSchema, CourseSchema, EmployerSchema, JobAdSchema, SkillSchema, StudentSchema, GraduateSchema, CourseLinkSchema } from './schema'

export const CITIES = ['Dhaka', 'Chattogram', 'Rajshahi'] as const
export const FAMILIES = ['cse', 'bba', 'eet'] as const
export const GROUPS = ['software', 'data', 'business', 'finance', 'electrical', 'communication', 'marketing', 'readiness'] as const
export const POS = Array.from({ length: 12 }, (_, i) => `PO${i + 1}`)

export type City = (typeof CITIES)[number]
export type Family = (typeof FAMILIES)[number]
export type Group = (typeof GROUPS)[number]

export type Institution = z.infer<typeof InstitutionSchema>
export type Program = z.infer<typeof ProgramSchema>
export type CourseOutcome = z.infer<typeof OutcomeSchema>
export type Course = z.infer<typeof CourseSchema>
export type Employer = z.infer<typeof EmployerSchema>
export type JobAd = z.infer<typeof JobAdSchema>
export type Skill = z.infer<typeof SkillSchema>
export type Student = z.infer<typeof StudentSchema>
export type Graduate = z.infer<typeof GraduateSchema>
export type CourseLink = z.infer<typeof CourseLinkSchema>

export type RecStatus = 'Draft' | 'Reviewed' | 'Approved' | 'Overridden' | 'Rejected' | 'Exported'
export interface BlockedOption { option: 'new_course' | 'replace'; rule: 'R5' | 'R6'; detail: Record<string, string | number> }
export interface Change { kind: 'move_to_required' | 'replace_outcome' | 'new_course' | 'add_outcome'; course_id?: string; course_code?: string; course_title?: string; from_code?: string; replaced_co?: string; replaced_text?: string; credits: number }
export interface HistoryEntry { at: string; actor: string; from: RecStatus; to: RecStatus; reason?: string }
export interface Recommendation {
  id: string; program_id: string; order: number; skill_id: string; gap_score: number; demand: number; coverage: number; supporting_ads: number
  proposal: string; change: Change; evidence: string[]; rule_ids: string[]; credit_impact: number
  po_check: { ok: boolean; missing: string[] }; blocked_options: BlockedOption[]
  status: RecStatus; confidence: number; explanation: string; fallback_used: boolean; created_at: string
  decided_by?: string; decided_at?: string; reason?: string; edited_proposal?: string; history: HistoryEntry[]
}
export interface Rule { id: string; text_en: string; text_bn: string; source: string; version: string }
export interface Thresholds { critical: number; important: number; lowData: number; lowResponse: number; aiConfidence: number }
export const DEFAULT_THRESHOLDS: Thresholds = { critical: 15, important: 8, lowData: 30, lowResponse: 30, aiConfidence: 0.7 }

export interface AiDecision {
  id: string; agent: string; input_summary: string; output: unknown; confidence: number; rule_ids: string[]; record_ids: string[]
  fallback_used: boolean; fallback_reason?: string; latency_ms: number; approved_by: string | null; needs_human: boolean; created_at: string
}
export interface AuditRow { id?: number; actor: string; role: string; action: string; entity: string; before: string; after: string; created_at: string }
export interface AiTest { id: string; agent: 'parser' | 'mapper' | 'gap' | 'coach'; title: string; input: Record<string, unknown>; expected: Record<string, unknown>; last_result?: string; passed?: boolean; mode?: string }
export interface SkillCandidate { id: string; phrase: string; source: string; status: 'open' | 'accepted' | 'mapped' | 'dismissed'; mapped_to?: string; created_at: string }
export interface DemoUser { id: string; name: string; role: Role; scope: string }
export type Role = 'student' | 'career' | 'dept_head' | 'employer' | 'admin' | 'auditor'
