// Zod schemas of the stored records. The pages that need them load them on demand.
import './zod-config.js'
import * as z from 'zod'
import { CITIES, FAMILIES, GROUPS } from './types'


export const CitySchema = z.enum(CITIES)
export const FamilySchema = z.enum(FAMILIES)

export const InstitutionSchema = z.object({ id: z.string(), name: z.string(), type: z.enum(['university', 'polytechnic']), city: CitySchema, area: z.string(), synthetic: z.literal(true) })
export const ProgramSchema = z.object({
  id: z.string(), slug: z.string(), institution_id: z.string(), name: z.string(), family: FamilySchema, city: CitySchema,
  level: z.number(), credits_total: z.number(), credits_min: z.number(), credits_max: z.number(),
})
export const OutcomeSchema = z.object({ co_id: z.string(), text: z.string(), skill_ids: z.array(z.string()), po_ids: z.array(z.string()), lab: z.boolean().optional() })
export const CourseSchema = z.object({ id: z.string(), program_id: z.string(), code: z.string(), title: z.string(), credits: z.number(), kind: z.enum(['required', 'elective']), outcomes: z.array(OutcomeSchema) })
export const EmployerSchema = z.object({ id: z.string(), name: z.string(), sector: z.string(), city: CitySchema, area: z.string(), size: z.string(), verified: z.boolean() })
export const JobAdSchema = z.object({
  id: z.string(), employer_id: z.string(), title: z.string(), text: z.string(), language: z.enum(['en', 'bn', 'mixed']),
  posted_at: z.string(), seed_age: z.number().optional(), sources: z.array(z.string()), skill_ids: z.array(z.string()),
  program_family: FamilySchema, city: CitySchema, status: z.enum(['active', 'duplicate', 'no_skills', 'pending']), merged_into: z.string().optional(),
})
export const SkillSchema = z.object({ id: z.string(), name_en: z.string(), name_bn: z.string(), group: z.enum(GROUPS), synonyms: z.array(z.string()), bnqf_level: z.number() })
export const StudentSchema = z.object({
  id: z.string(), label: z.string(), program_id: z.string(), year: z.number(), skill_ids: z.array(z.string()), interests: z.array(z.string()),
  preferred_area: CitySchema, consent: z.boolean(),
})
export const GraduateSchema = z.object({
  id: z.string(), program_id: z.string(), batch: z.number(), responded: z.boolean(), employed: z.boolean(), in_field: z.boolean(),
  months_to_job: z.number().nullable(), salary_bdt: z.number().nullable(), employer_sector: z.string().nullable(), job_skill_ids: z.array(z.string()),
})
export const CourseLinkSchema = z.object({ id: z.string(), title: z.string(), provider: z.string(), url: z.string().url(), skill_ids: z.array(z.string()), group: z.enum(GROUPS).optional(), language: z.string() })
