import { Slot } from '@radix-ui/react-slot'
import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes, Ref } from 'react'
import { cn } from '@/lib/utils'

export const buttonVariants = cva(
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-full px-5 py-2 text-sm font-semibold transition-colors disabled:opacity-55 [&_svg]:size-4 [&_svg]:shrink-0',
  { variants: { variant: { default: 'bg-green text-white hover:bg-[#00543E]', cta: 'bg-red text-white hover:bg-[#B01931]', outline: 'border border-[#8FA39A] bg-white text-ink hover:border-green hover:bg-green-soft', ghost: 'text-green hover:bg-green-soft', dark: 'bg-white/10 text-white hover:bg-white/20' }, size: { default: '', sm: 'px-4 text-[13px]', lg: 'min-h-12 px-7 text-base', icon: 'w-11 px-0' } }, defaultVariants: { variant: 'default', size: 'default' } },
)
export function Button({ className, variant, size, asChild, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof buttonVariants> & { asChild?: boolean; ref?: Ref<HTMLButtonElement> }) {
  const C = asChild ? Slot : 'button'
  return <C type={asChild ? undefined : 'button'} className={cn(buttonVariants({ variant, size }), className)} {...p} />
}
