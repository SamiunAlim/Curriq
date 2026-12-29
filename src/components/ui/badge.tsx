import { cva, type VariantProps } from 'class-variance-authority'
import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
const v = cva('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold [&_svg]:size-3.5', {
  variants: { tone: { critical: 'bg-red text-white', important: 'bg-gold text-ink', watch: 'bg-cream text-brand', low: 'border border-dashed border-dash bg-paper text-ink', neutral: 'bg-sand text-ink', good: 'border border-brand bg-white text-brand', bad: 'bg-red-soft text-red-ink', warn: 'bg-gold-soft text-gold-ink' } }, defaultVariants: { tone: 'neutral' },
})
export const Badge = ({ className, tone, ...p }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof v>) => <span className={cn(v({ tone }), className)} {...p} />
