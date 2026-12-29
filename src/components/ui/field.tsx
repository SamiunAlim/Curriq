import * as LabelPrimitive from '@radix-ui/react-label'
import { useId, type InputHTMLAttributes, type ReactNode, type Ref, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const base = 'w-full min-h-11 rounded-xl border border-[#8FA39A] bg-white px-3 py-2 text-base text-ink aria-[invalid=true]:border-red sm:text-sm'
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement> & { ref?: Ref<HTMLInputElement> }) => <input className={cn(base, className)} {...p} />
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement> & { ref?: Ref<HTMLTextAreaElement> }) => <textarea className={cn(base, 'min-h-28', className)} {...p} />
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { ref?: Ref<HTMLSelectElement> }) => <select className={cn(base, 'pr-8', className)} {...p} />
export const Label = ({ className, ...p }: LabelPrimitive.LabelProps) => <LabelPrimitive.Root className={cn('text-sm font-semibold', className)} {...p} />

/** Label, control and message wired together for screen readers. */
export function Field({ label, error, hint, className, children }: { label: string; error?: string; hint?: string; className?: string; children: (a: { id: string; 'aria-invalid': boolean; 'aria-describedby': string | undefined }) => ReactNode }) {
  const id = useId()
  const msg = error ?? hint
  return (
    <div className={cn('grid content-start gap-1.5', className)}>
      <Label htmlFor={id}>{label}</Label>
      {children({ id, 'aria-invalid': !!error, 'aria-describedby': msg ? `${id}-m` : undefined })}
      {msg && <p id={`${id}-m`} role={error ? 'alert' : undefined} className={cn('text-sm', error ? 'font-medium text-red-ink' : 'text-muted')}>{msg}</p>}
    </div>
  )
}
