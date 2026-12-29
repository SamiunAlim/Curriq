import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { AlreadyDecidedError, ReasonRequiredError } from '@/lib/repo'
import { AccessError } from '@/lib/session'
import { cn } from '@/lib/utils'
interface T { id: number; text: string; bad: boolean }
const C = createContext<{ show: (text: string, bad?: boolean) => void; fail: (e: unknown) => void }>({ show: () => {}, fail: () => {} })
export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [items, set] = useState<T[]>([])
  const n = useRef(0)
  const show = useCallback((text: string, bad = false) => { const id = ++n.current; set((x) => [...x.slice(-2), { id, text, bad }]); setTimeout(() => set((x) => x.filter((i) => i.id !== id)), 6000) }, [])
  const fail = useCallback((e: unknown) => show(e instanceof AlreadyDecidedError ? t('toast.already', { name: e.by || '–' }) : e instanceof AccessError ? t('persona.denied') : e instanceof ReasonRequiredError ? t('insight.reasonError') : t('toast.failed'), true), [show, t])
  return <C.Provider value={{ show, fail }}>{children}<div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-4 z-[60] grid justify-items-center gap-2">{items.map((i) => <div key={i.id} className={cn('max-w-md rounded-xl px-4 py-3 text-sm font-medium text-white shadow-lg', i.bad ? 'bg-red-ink' : 'bg-brand-dark')}>{i.text}</div>)}</div></C.Provider>
}
export const useToast = () => useContext(C)
