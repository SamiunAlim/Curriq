// Output contracts for every agent. Shared by the browser harness and by /api/ai.
import '../zod-config.js'
import * as z from 'zod'

const envelope = {
  confidence: z.number(),
  explanation: z.string(),
  rule_ids: z.array(z.string()),
  record_ids: z.array(z.string()),
}
export const ParserOutput = z.object({
  skills: z.array(z.object({ skill_id: z.string(), evidence_text: z.string(), confidence: z.number() })),
  unknown: z.array(z.string()),
  program_family: z.enum(['cse', 'bba', 'eet']),
  seniority: z.enum(['entry', 'mid', 'senior']),
  measurable: z.boolean(),
  ...envelope,
})
export const MapperOutput = z.object({
  mappings: z.array(z.object({ skill_id: z.string(), course_ids: z.array(z.string()), coverage_level: z.number() })),
  candidates: z.array(z.string()),
  ...envelope,
})
export const AnalystOutput = z.object({
  items: z.array(z.object({
    skill_id: z.string(), gap_score: z.number(), proposal: z.string(), evidence: z.array(z.string()), credit_impact: z.number(),
    po_check: z.boolean(), explanation: z.string(),
  })),
  ...envelope,
})
export const CoachOutput = z.object({
  gaps: z.array(z.string()),
  steps: z.array(z.object({ week_from: z.number(), week_to: z.number(), title: z.string(), detail: z.string(), skill_ids: z.array(z.string()), link_ids: z.array(z.string()) })),
  ...envelope,
})
export const OutcomeOutput = z.object({ summary: z.string(), low_response: z.boolean(), ...envelope })

export const SCHEMAS = { parser: ParserOutput, mapper: MapperOutput, analyst: AnalystOutput, coach: CoachOutput, outcome: OutcomeOutput } as const
export type AgentName = keyof typeof SCHEMAS
export type Output<A extends AgentName> = z.infer<(typeof SCHEMAS)[A]>
