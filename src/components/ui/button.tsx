import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0',
  { variants: { variant: { default: 'bg-brand text-white hover:bg-brand-dark', cta: 'bg-linear-to-br from-chart-1 to-brand-dark text-white hover:brightness-125', cream: 'bg-cream text-brand-dark hover:bg-white', outline: 'border border-field bg-white text-ink hover:border-brand hover:bg-cream', ghost: 'text-brand hover:bg-cream', dark: 'bg-white/10 text-white hover:bg-white/20' }, size: { default: '', sm: 'px-4 text-[13px]', lg: 'min-h-12 px-7 text-base', icon: 'w-11 px-0' } }, defaultVariants: { variant: 'default', size: 'default' } },
)
export function Button({ className, variant, size, asChild, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { asChild?: boolean; ref?: Ref<HTMLButtonElement> }) {
  const C = asChild ? Slot : 'button'
  return <C type={asChild ? undefined : 'button'} className={cn(buttonVariants({ variant, size }), className)} {...p} />
}
