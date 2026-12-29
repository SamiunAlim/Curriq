// Coordinator and data access. Every write checks the role first, then logs.
import { audit, db, getThresholds, nowIso, remember, wipeAndReseed } from './db'
import { adFingerprint } from './rules'
import { detectLanguage } from './matcher'
import { assertCan, type Persona } from './session'
import type { City, Family, JobAd, RecStatus, Recommendation, Role, Skill, Thresholds } from './types'

export class AlreadyDecidedError extends Error { constructor(public by: string, public status: RecStatus) { super('already decided'); this.name = 'AlreadyDecidedError' } }
export class ReasonRequiredError extends Error { constructor() { super('A reason of at least 5 characters is required'); this.name = 'ReasonRequiredError' } }

const NEXT: Record<RecStatus, RecStatus[]> = {
  Draft: ['Reviewed', 'Approved', 'Overridden', 'Rejected'], Reviewed: ['Approved', 'Overridden', 'Rejected'],
  Approved: ['Exported'], Overridden: ['Exported'], Rejected: [], Exported: [],
}
export const canMove = (from: RecStatus, to: RecStatus) => NEXT[from].includes(to)

export async function decide(id: string, to: 'Reviewed' | 'Approved' | 'Overridden' | 'Rejected', actor: Persona, o: { reason?: string; edited?: string } = {}): Promise<Recommendation> {
  const rec = await db.recommendations.get(id)
  if (!rec) throw new Error('Unknown recommendation')
  const program = await db.programs.get(rec.program_id)
  assertCan(actor, 'rec.decide', { family: program?.family })
  const reason = o.reason?.trim()
  if ((to === 'Overridden' || to === 'Rejected') && (!reason || reason.length < 5)) throw new ReasonRequiredError()
  const updated = await db.transaction('rw', db.recommendations, async () => {
    // Read again inside the transaction, so of two reviewers only the first decision counts (E9).
    const now = (await db.recommendations.get(id))!
    if (!canMove(now.status, to)) throw new AlreadyDecidedError(now.decided_by ?? '', now.status)
    const at = nowIso()
    const next: Recommendation = {
      ...now, status: to, history: [...now.history, { at, actor: actor.name, from: now.status, to, ...(reason ? { reason } : {}) }],
      ...(to === 'Reviewed' ? {} : { decided_by: actor.name, decided_at: at, ...(reason ? { reason } : {}), ...(o.edited?.trim() ? { edited_proposal: o.edited.trim() } : {}) }),
    }
    await db.recommendations.put(next)
    return { next, before: now.status }
  })
  await audit(actor, `recommendation.${to.toLowerCase()}`, id, updated.before, reason ? `${to}: ${reason}` : to)
  if (to !== 'Reviewed') await remember(actor.name, 'action', `recommendation.${to.toLowerCase()}`, id)
  return updated.next
}

export async function markExported(ids: string[], actor: Persona, family: Family) {
  assertCan(actor, 'rec.export', { family })
  await db.transaction('rw', db.recommendations, async () => {
    for (const r of await db.recommendations.bulkGet(ids)) {
      if (r && canMove(r.status, 'Exported')) await db.recommendations.put({ ...r, status: 'Exported', history: [...r.history, { at: nowIso(), actor: actor.name, from: r.status, to: 'Exported' }] })
    }
  })
  await audit(actor, 'proposal.exported', ids.join(', '), '', 'PDF created')
}

export interface NewAd { employer_id: string; title: string; text: string; city: City; family: Family; skill_ids: string[]; unknown: string[]; decisionId: string }
export async function approveAd(a: NewAd, actor: Persona): Promise<{ kind: 'added' | 'merged' | 'no_skills'; ad: JobAd }> {
  assertCan(actor, 'ad.write')
  const key = adFingerprint(a)
  const twin = await db.job_ads.filter((x) => x.status !== 'duplicate' && adFingerprint(x) === key).first()
  let kind: 'added' | 'merged' | 'no_skills'
  let ad: JobAd
  if (twin) {
    const sources = [...twin.sources, `Employer form ${twin.sources.length + 1}`]
    ad = { ...twin, sources }
    await db.job_ads.put(ad)
    kind = 'merged'
  } else {
    kind = a.skill_ids.length ? 'added' : 'no_skills'
    ad = {
      id: `AD-N${Date.now().toString(36).toUpperCase()}`, employer_id: a.employer_id, title: a.title, text: a.text, language: detectLanguage(a.text), posted_at: nowIso(),
      sources: ['Employer form'], skill_ids: a.skill_ids, program_family: a.family, city: a.city, status: a.skill_ids.length ? 'active' : 'no_skills',
    }
    await db.job_ads.add(ad)
  }
  for (const phrase of a.unknown) {
    const id = `CAN-${phrase.toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu, '-')}`
    if (!(await db.candidates.get(id))) await db.candidates.add({ id, phrase, source: ad.id, status: 'open', created_at: nowIso() })
  }
  await db.ai_decisions.update(a.decisionId, { approved_by: actor.name, needs_human: false })
  await audit(actor, `ad.${kind}`, ad.id, '', `${ad.title}: ${ad.skill_ids.length} skills, ${ad.sources.length} source(s)`)
  await remember(actor.name, 'action', `ad.${kind}`, ad.id)
  return { kind, ad }
}

export async function reviewDecision(id: string, accept: boolean, actor: Persona) {
  assertCan(actor, 'rules.write')
  const d = await db.ai_decisions.get(id)
  if (!d || !d.needs_human) throw new AlreadyDecidedError(d?.approved_by ?? '', 'Reviewed')
  await db.ai_decisions.update(id, { needs_human: false, approved_by: accept ? actor.name : `Rejected by ${actor.name}` })
  await audit(actor, accept ? 'ai.output.accepted' : 'ai.output.rejected', id, 'human queue', accept ? 'accepted' : 'rejected')
}

export async function saveThresholds(next: Thresholds, actor: Persona) {
  assertCan(actor, 'rules.write')
  const before = await getThresholds()
  await db.meta.put({ key: 'thresholds', value: next })
  for (const k of Object.keys(next) as (keyof Thresholds)[]) if (before[k] !== next[k]) await audit(actor, 'rule.threshold.changed', k, String(before[k]), String(next[k]))
}
export async function decideCandidate(id: string, action: { type: 'accept'; group: Skill['group'] } | { type: 'map'; skill_id: string } | { type: 'dismiss' }, actor: Persona) {
  assertCan(actor, 'candidate.decide')
  const c = await db.candidates.get(id)
  if (!c || c.status !== 'open') throw new AlreadyDecidedError('', 'Reviewed')
  if (action.type === 'accept') {
    await db.skills.put({ id: c.id.replace('CAN-', 'new-'), name_en: c.phrase, name_bn: c.phrase, group: action.group, synonyms: [], bnqf_level: 6 })
    await db.candidates.update(id, { status: 'accepted' })
  } else if (action.type === 'map') {
    const s = await db.skills.get(action.skill_id)
    if (!s) throw new Error('Unknown skill')
    await db.skills.put({ ...s, synonyms: [...s.synonyms, c.phrase] })
    await db.candidates.update(id, { status: 'mapped', mapped_to: s.id })
  } else await db.candidates.update(id, { status: 'dismissed' })
  await audit(actor, `skill.candidate.${action.type}`, id, 'open', action.type === 'map' ? action.skill_id : action.type)
}
export async function setEmployerVerified(id: string, verified: boolean, actor: Persona) {
  assertCan(actor, 'employer.verify')
  await db.employers.update(id, { verified })
  await audit(actor, 'employer.verification', id, String(!verified), String(verified))
}
export async function setUserRole(id: string, role: Role, actor: Persona) {
  assertCan(actor, 'users.write')
  const u = await db.users.get(id)
  await db.users.update(id, { role })
  await audit(actor, 'user.role.changed', id, u?.role ?? '', role)
}
export async function resetDemo(actor: Persona) {
  assertCan(actor, 'demo.reset')
  await wipeAndReseed()
  await audit(actor, 'demo.reset', 'all tables', '', 'Seed restored')
}
/** Approve or override an AI answer that has no workflow of its own (coach plan, outcome summary, analysis). */
export async function recordVerdict(decisionId: string, ok: boolean, reason: string, actor: Persona) {
  if (!ok && reason.trim().length < 5) throw new ReasonRequiredError()
  const d = await db.ai_decisions.get(decisionId)
  if (!d) throw new Error('Unknown decision')
  await db.ai_decisions.update(decisionId, { approved_by: ok ? actor.name : `Overridden by ${actor.name}`, needs_human: false })
  await audit(actor, ok ? 'ai.output.approved' : 'ai.output.overridden', decisionId, d.agent, ok ? 'approved' : reason)
  await remember(actor.name, 'action', ok ? 'ai.approved' : 'ai.overridden', decisionId)
}
