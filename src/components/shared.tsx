import { AlertTriangle, ArrowDownRight, ArrowRight, ArrowUpRight, Eye, HelpCircle, Info, UserRound } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useLocation } from 'react-router-dom'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { can, personaForPath, type Permission, type Persona } from '@/lib/session'
import type { Severity } from '@/lib/rules'
import type { Family, RecStatus } from '@/lib/types'
import { cn } from '@/lib/utils'
import { usePersonaName, useSession } from './session'

export function PageHead({ title, lede, children, synthetic = true }: { title: string; lede?: string; children?: ReactNode; synthetic?: boolean }) {
  const { t } = useTranslation()
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-4xl sm:text-5xl">{title}</h1>
        {lede && <p className="lede">{lede}</p>}
        {synthetic && <p className="mt-3"><Badge tone="low"><Info aria-hidden />{t('common.synthetic')}</Badge></p>}
      </div>
      {children && <div className="flex flex-wrap items-center gap-2">{children}</div>}
    </header>
  )
}
export function SeverityBadge({ s }: { s: Severity }) {
  const { t } = useTranslation()
  const I = s === 'critical' ? AlertTriangle : s === 'important' ? Info : Eye
  return <Badge tone={s}><I aria-hidden />{t(`severity.${s}`)}</Badge>
}
export function LowBadge() { const { t } = useTranslation(); return <Badge tone="low"><HelpCircle aria-hidden />{t('severity.low')}</Badge> }
export function StatusBadge({ s }: { s: RecStatus }) {
  const { t } = useTranslation()
  return <Badge tone={s === 'Approved' || s === 'Exported' ? 'good' : s === 'Rejected' ? 'bad' : s === 'Overridden' ? 'warn' : 'neutral'}>{t(`status.${s}`)}</Badge>
}
export function Trend({ v, label }: { v: 'up' | 'down' | 'flat'; label: string }) {
  const I = v === 'up' ? ArrowUpRight : v === 'down' ? ArrowDownRight : ArrowRight
  return <span className={cn('inline-flex items-center', v === 'up' ? 'text-green' : v === 'down' ? 'text-red-ink' : 'text-muted')}><I className="size-4" aria-hidden /><span className="sr-only">{label}</span></span>
}
export function Empty({ title, body, action }: { title: string; body: string; action?: ReactNode }) {
  return <Card className="grid justify-items-center gap-2 border-dashed py-10 text-center"><p className="font-display text-2xl">{title}</p><p className="max-w-md text-sm text-muted">{body}</p>{action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}</Card>
}
/** Shows who is acting. When the role may not act here, it says so and offers the right one. */
export function RoleNotice({ perm, family, want }: { perm: Permission; family?: Family; want?: Persona }) {
  const { t } = useTranslation()
  const { persona, mode, choose } = useSession()
  const personaName = usePersonaName()
  const { pathname } = useLocation()
  const target = want ?? personaForPath(pathname)
  if (can(persona, perm, { family })) return (
    <p className="mb-5 inline-flex flex-wrap items-center gap-x-2 text-sm text-muted"><UserRound className="size-4" aria-hidden />{t('persona.acting')} <strong className="text-ink">{personaName(persona)}</strong>{mode === 'auto' && <span>({t('persona.auto')})</span>}</p>
  )
  return (
    <Card className="mb-5 flex flex-wrap items-center justify-between gap-3 bg-amber-soft">
      <div><p className="font-semibold">{t('persona.readonly')}</p><p className="text-sm">{t('persona.readonlyBody', { name: personaName(persona) })}</p></div>
      <Button onClick={() => choose(target)}>{t('persona.continue', { name: personaName(target) })}</Button>
    </Card>
  )
}
export function RuleChips({ ids }: { ids: string[] }) {
  return <span className="flex flex-wrap gap-1.5">{ids.map((r) => <Link key={r} to={`/docs#${r}`} className="inline-flex min-h-7 items-center rounded-md border border-green/40 bg-green-soft px-2 text-xs font-semibold text-green underline-offset-2 hover:underline">{r}</Link>)}</span>
}
export function Kpi({ label, value, note, tone }: { label: string; value: string; note?: ReactNode; tone?: 'red' }) {
  return <Card><p className="text-sm font-medium text-muted">{label}</p><p className={cn('mt-1 text-4xl font-semibold tracking-tight', tone === 'red' && 'text-red')}>{value}</p>{note && <div className="mt-1 text-xs text-muted">{note}</div>}</Card>
}
export function Meter({ value, max = 100, label, className }: { value: number; max?: number; label: string; className?: string }) {
  return <div role="meter" aria-label={label} aria-valuenow={Math.round(value)} aria-valuemin={0} aria-valuemax={max} className="h-2.5 w-full overflow-hidden rounded-r bg-[#ECE8DC]"><div className={cn('h-full rounded-r bg-green', className)} style={{ width: `${Math.min(100, (value / max) * 100)}%` }} /></div>
}
