import { X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { useFmt } from '@/hooks/useFmt'

type Kind = 'student' | 'admin'
const STEPS: Record<Kind, { path: string; target: string }[]> = {
  student: [{ path: '/app/coach', target: 'profile' }, { path: '/app/coach', target: 'make-plan' }, { path: '/app/demand', target: 'demand' }, { path: '/app/settings', target: 'memory' }],
  admin: [{ path: '/app', target: 'kpis' }, { path: '/app/programs/cse', target: 'analyse' }, { path: '/app/programs/cse/recommendations', target: 'recs' }, { path: '/audit', target: 'log' }],
}
export const tourPath = (k: Kind) => `${STEPS[k][0].path}?tour=${k}&step=1`

export function Tour() {
  const { t } = useTranslation()
  const f = useFmt()
  const nav = useNavigate()
  const [q, setQ] = useSearchParams()
  const [, tick] = useState(0)
  const kind = q.get('tour') as Kind | null
  const step = Math.min(4, Math.max(1, Number(q.get('step')) || 1))
  const steps = kind ? STEPS[kind] : undefined
  const target = steps?.[step - 1].target
  useEffect(() => {
    if (!target) return
    let el: Element | null = null, tries = 0
    const find = () => {
      el = document.querySelector(`[data-tour="${target}"]`)
      if (el) { el.classList.add('tour-target'); el.scrollIntoView({ block: 'center' }); tick((n) => n + 1) } else if (tries++ < 40) timer = window.setTimeout(find, 150)
    }
    let timer = window.setTimeout(find, 100)
    return () => { clearTimeout(timer); el?.classList.remove('tour-target') }
  }, [target, step])
  if (!kind || !steps) return null
  const go = (n: number) => nav(`${steps[n - 1].path}?tour=${kind}&step=${n}`)
  const end = () => { q.delete('tour'); q.delete('step'); setQ(q, { replace: true }) }
  return (
    <div role="dialog" aria-label={t('tour.label')} data-testid="tour" onKeyDown={(e) => e.key === 'Escape' && end()} className="on-dark fixed inset-x-3 bottom-3 z-40 rounded-card bg-brand-dark p-5 text-white shadow-2xl sm:left-auto sm:right-5 sm:w-96">
      <div className="flex items-start justify-between gap-3"><p className="text-sm text-white/80">{t('tour.step', { n: f.n(step), total: f.n(4) })}</p><button type="button" onClick={end} aria-label={t('common.close')} className="-mr-2 -mt-2 grid size-11 place-items-center rounded-full hover:bg-white/10"><X className="size-5" /></button></div>
      <p className="font-display text-2xl">{t(`tour.${kind}.${step - 1}.title`)}</p>
      <p className="mt-1 text-sm text-white/90" aria-live="polite">{t(`tour.${kind}.${step - 1}.body`)}</p>
      <div className="mt-4 flex justify-between gap-2"><Button variant="dark" size="sm" disabled={step === 1} onClick={() => go(step - 1)}>{t('common.back')}</Button><Button variant="cream" size="sm" onClick={() => (step === 4 ? end() : go(step + 1))}>{step === 4 ? t('tour.finish') : t('common.next')}</Button></div>
    </div>
  )
}
