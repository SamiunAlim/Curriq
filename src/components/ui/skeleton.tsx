import { cn } from '@/lib/utils'
export const Skeleton = ({ className }: { className?: string }) => <div className={cn('animate-pulse rounded-xl bg-[#E6E1D3]', className)} />
export const PageSkeleton = () => <div className="page grid gap-4" role="status" aria-busy="true"><span className="sr-only">Loading</span><Skeleton className="h-10 w-2/3" /><Skeleton className="h-5 w-1/2" /><div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div><Skeleton className="h-72" /></div>
