import { useLiveQuery } from 'dexie-react-hooks'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db, ensureReady } from '@/lib/db'
import { DEFAULT_THRESHOLDS, type Skill, type Thresholds } from '@/lib/types'

/** Loads the demo data. It must run outside a live query, because live queries may only read. */
export function useReady() {
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  useEffect(() => { let on = true; ensureReady().then(() => on && setState('ready'), () => on && setState('error')); return () => { on = false } }, [])
  return state
}
export function useSkills() {
  const { i18n } = useTranslation()
  const list = useLiveQuery(() => db.skills.toArray(), [])
  return useMemo(() => {
    const map = new Map<string, Skill>((list ?? []).map((s) => [s.id, s]))
    return { list, map, name: (id: string) => { const s = map.get(id); return s ? (i18n.language === 'bn' ? s.name_bn : s.name_en) : id } }
  }, [list, i18n.language])
}
export function useThresholds(): Thresholds {
  const row = useLiveQuery(() => db.meta.get('thresholds'), [])
  return useMemo(() => ({ ...DEFAULT_THRESHOLDS, ...(row?.value as Partial<Thresholds> | undefined) }), [row])
}
