import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useSession } from '@/components/session'
import { tourPath } from '@/components/tour'
import { PageSkeleton } from '@/components/ui/skeleton'
import { PERSONAS } from '@/lib/session'
/** /demo-user and /demo-admin: pick the persona, then open the app with the tour. */
export default function Demo({ kind }: { kind: 'student' | 'admin' }) {
  const { choose } = useSession()
  const nav = useNavigate()
  useEffect(() => { choose(kind === 'student' ? PERSONAS.student : PERSONAS.dept_head); nav(tourPath(kind), { replace: true }) }, [choose, kind, nav])
  return <PageSkeleton />
}
