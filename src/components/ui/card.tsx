import type { HTMLAttributes } from 'react'
import { cn } from '@/lib/utils'
export const Card = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div className={cn('rounded-card border border-line bg-white p-5', className)} {...p} />
export const CardTitle = ({ className, ...p }: HTMLAttributes<HTMLHeadingElement>) => <h2 className={cn('text-xl', className)} {...p} />
export const CardDescription = ({ className, ...p }: HTMLAttributes<HTMLParagraphElement>) => <p className={cn('mt-1 text-sm text-muted', className)} {...p} />
