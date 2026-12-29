import type { HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
/** Scrolls inside its own box, and can be scrolled with the keyboard. */
export const Table = ({ className, label, ...p }: HTMLAttributes<HTMLTableElement> & { label: string }) => (
  <div className="relative overflow-x-auto" role="region" aria-label={label} tabIndex={0}><table className={cn('w-full border-collapse text-left text-sm', className)} {...p} /></div>
)
export const Th = ({ className, ...p }: ThHTMLAttributes<HTMLTableCellElement>) => <th scope="col" className={cn('border-b border-line px-3 py-2 text-xs font-semibold text-muted', className)} {...p} />
export const Td = ({ className, ...p }: TdHTMLAttributes<HTMLTableCellElement>) => <td className={cn('border-b border-line/70 px-3 py-2.5 align-top', className)} {...p} />
