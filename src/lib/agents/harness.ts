// Every agent call goes through here: retrieve, call, validate, retry once, fall back, log.
import type { z } from 'zod'
import i18n from '../../i18n'
import { audit, db, getThresholds, nowIso } from '../db'
import type { AiDecision } from '../types'
import type { Persona } from '../session'
import { SCHEMAS, type AgentName, type Output } from './schemas'

export const TIMEOUT_MS = 8000
const RULE_IDS = new Set(['R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8', 'R9'])
const NO_KEY_TTL = 10 * 60_000
let noKeyUntil = 0

export interface AgentCall<A extends AgentName> {
  agent: A
  input: Record<string, unknown>
  summary: string
  actor: Persona | { name: string; role: string }
  /** Record IDs the answer may cite. Anything else is rejected. */
  known: Set<string>
  /** Agent-specific checks. Return a reason to reject the output. */
  check?: (o: Output<A>) => string | null
  fallback: () => Output<A>
}
export interface AgentResult<A extends AgentName> { output: Output<A>; fallback: boolean; reason?: string; latency: number; decisionId: string; needsHuman: boolean }

export function validateOutput<A extends AgentName>(agent: A, raw: unknown, known: Set<string>, check?: (o: Output<A>) => string | null): { ok: true; output: Output<A> } | { ok: false; reason: string } {
  const parsed = (SCHEMAS[agent] as unknown as z.ZodType<Output<A>>).safeParse(raw)
  if (!parsed.success) return { ok: false, reason: 'schema' }
  const o = parsed.data
  if (!(o.confidence >= 0 && o.confidence <= 1)) return { ok: false, reason: 'confidence' }
  if (!o.rule_ids.length || o.rule_ids.some((r) => !RULE_IDS.has(r))) return { ok: false, reason: 'unknown rule' }
  if (o.record_ids.some((r) => !known.has(r))) return { ok: false, reason: 'unknown record' }
  if (o.explanation.trim().split(/\s+/).length > 40) return { ok: false, reason: 'explanation too long' }
  const bad = check?.(o)
  return bad ? { ok: false, reason: bad } : { ok: true, output: o }
}

async function callApi(agent: AgentName, input: unknown, lang: string, ms: number): Promise<{ ok: true; output: unknown } | { ok: false; reason: string; final: boolean }> {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), ms)
  try {
    const res = await fetch('/api/ai', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ agent, lang, input }), signal: ctl.signal })
    const body = (await res.json()) as { ok?: boolean; output?: unknown; reason?: string }
    if (body.ok) return { ok: true, output: body.output }
    const reason = body.reason ?? `http ${res.status}`
    return { ok: false, reason, final: reason === 'no_key' || reason === 'rate_limited' || reason === 'timeout' }
  } catch (e) {
    return ctl.signal.aborted ? { ok: false, reason: 'timeout', final: true } : { ok: false, reason: e instanceof SyntaxError ? 'bad response' : 'offline', final: false }
  } finally { clearTimeout(timer) }
}

export async function runAgent<A extends AgentName>(c: AgentCall<A>): Promise<AgentResult<A>> {
  const started = performance.now()
  const left = () => TIMEOUT_MS - (performance.now() - started)
  let output: Output<A> | null = null
  let reason = 'no_key'
  if (Date.now() >= noKeyUntil) {
    for (let attempt = 0; attempt < 2 && !output && left() > 500; attempt++) {
      const r = await callApi(c.agent, c.input, i18n.language, left())
      if (!r.ok) {
        reason = r.reason
        if (reason === 'no_key') noKeyUntil = Date.now() + NO_KEY_TTL
        if (r.final) break
        continue
      }
      const v = validateOutput(c.agent, r.output, c.known, c.check)
      if (v.ok) output = v.output
      else reason = v.reason
    }
  }
  const fallback = !output
  const final = output ?? c.fallback()
  const latency = Math.round(performance.now() - started)
  const { aiConfidence } = await getThresholds()
  // Test cases are checked by the test set itself, so they do not fill the review queue.
  const needsHuman = final.confidence < aiConfidence && c.actor.role !== 'system'
  const row: AiDecision = {
    id: `DEC-${crypto.randomUUID().slice(0, 8)}`, agent: c.agent, input_summary: c.summary.slice(0, 200), output: final, confidence: final.confidence, rule_ids: final.rule_ids,
    record_ids: final.record_ids, fallback_used: fallback, ...(fallback ? { fallback_reason: reason } : {}), latency_ms: latency, approved_by: null, needs_human: needsHuman, created_at: nowIso(),
  }
  await db.ai_decisions.add(row)
  await audit(c.actor, `ai.${c.agent}`, row.id, c.summary.slice(0, 120), fallback ? `Rule-based fallback (${reason})` : `Live AI, confidence ${final.confidence}`)
  return { output: final, fallback, ...(fallback ? { reason } : {}), latency, decisionId: row.id, needsHuman }
}
