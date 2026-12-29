import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation } from 'react-router-dom'
import { useFmt } from '@/hooks/useFmt'
import { can, personaForPath, PERSONAS, type Permission, type Persona, type Session } from '@/lib/session'
import type { Family } from '@/lib/types'

const KEY = 'estudios.session'
const load = (): Session => {
  try { const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Session | null; if (s?.mode === 'chosen' && s.persona?.role in PERSONAS) return s } catch { /* unreadable */ }
  return { mode: 'auto', persona: PERSONAS.dept_head }
}
interface Ctx { mode: Session['mode']; persona: Persona; choose: (p: Persona) => void; auto: () => void }
const SessionContext = createContext<Ctx | null>(null)
export function SessionProvider({ children }: { children: ReactNode }) {
  const [s, setS] = useState(load)
  const { pathname } = useLocation()
  const save = useCallback((n: Session) => { setS(n); try { localStorage.setItem(KEY, JSON.stringify(n)) } catch { /* private window */ } }, [])
  const choose = useCallback((persona: Persona) => save({ mode: 'chosen', persona }), [save])
  const auto = useCallback(() => save({ mode: 'auto', persona: PERSONAS.dept_head }), [save])
  const value = useMemo<Ctx>(() => ({ mode: s.mode, persona: s.mode === 'chosen' ? s.persona : personaForPath(pathname), choose, auto }), [s, pathname, choose, auto])
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
export function useSession() { const c = useContext(SessionContext); if (!c) throw new Error('SessionProvider is missing'); return c }
/** The role name as shown on screen. The stored name stays the same in both languages, so logs match. */
export function usePersonaName() {
  const { t, i18n } = useTranslation()
  const f = useFmt()
  return (p: Persona) => {
    if (i18n.language !== 'bn') return p.name
    const who = p.role === 'student' ? (p.scope === 'STU-01' ? null : t('coach.sample', { n: f.n(Number(p.scope.slice(4))) })) : p.role === 'dept_head' ? `${t('role.dept_head')}, ${t(`family.${p.scope}`)}` : t(`role.${p.role}`)
    return who ? `${who} (কৃত্রিম)` : t('coach.rahim')
  }
}
export function useCan(perm: Permission, family?: Family) { return can(useSession().persona, perm, { family }) }
