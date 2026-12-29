import { useId } from 'react'
export interface Node { id: string; x: number; y: number; w?: number; h?: number; title: string; sub?: string; tone?: 'brand' | 'dark' | 'gold' }
type Side = 'l' | 'r' | 't' | 'b'
export type Edge = [from: string, to: string, fromSide?: Side, toSide?: Side]
const TONE = { brand: 'border-brand bg-cream', dark: 'border-brand-dark bg-brand-dark text-white', gold: 'border-gold bg-gold-soft' }
/** Boxes and arrows. It scrolls sideways on a phone and its text stays selectable. */
export function Diagram({ label, width, height, nodes, edges }: { label: string; width: number; height: number; nodes: Node[]; edges: Edge[] }) {
  const id = useId()
  const at = (nodeId: string, side: Side) => { const n = nodes.find((x) => x.id === nodeId)!, w = n.w ?? 170, h = n.h ?? 64; return side === 'l' ? [n.x, n.y + h / 2] : side === 'r' ? [n.x + w, n.y + h / 2] : side === 't' ? [n.x + w / 2, n.y] : [n.x + w / 2, n.y + h] }
  return (
    <div role="region" aria-label={label} tabIndex={0} className="relative overflow-x-auto pb-2">
      <div className="relative mx-auto" style={{ width, height }}>
        <svg width={width} height={height} className="absolute inset-0" aria-hidden="true"><defs><marker id={id} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 8 4 0 8Z" fill="var(--color-muted)" /></marker></defs>
          {edges.map(([a, b, s = 'r', e = 'l']) => {
            const [x1, y1] = at(a, s), [x2, y2] = at(b, e), side = s === 'l' || s === 'r', mx = (x1 + x2) / 2, my = (y1 + y2) / 2
            const d = x1 === x2 || y1 === y2 ? `M${x1} ${y1}L${x2} ${y2}` : side && (e === 'l' || e === 'r') ? `M${x1} ${y1}H${mx}V${y2}H${x2}` : side ? `M${x1} ${y1}H${x2}V${y2}` : e === 'l' || e === 'r' ? `M${x1} ${y1}V${y2}H${x2}` : `M${x1} ${y1}V${my}H${x2}V${y2}`
            return <path key={a + b + s} d={d} fill="none" stroke="var(--color-muted)" strokeWidth="1.5" markerEnd={`url(#${id})`} />
          })}</svg>
        {nodes.map((n) => <div key={n.id} style={{ left: n.x, top: n.y, width: n.w ?? 170, height: n.h ?? 64 }} className={`absolute grid content-center rounded-xl border px-3 text-center text-sm leading-tight ${n.tone ? TONE[n.tone] : 'border-field bg-white'}`}><strong className="font-semibold">{n.title}</strong>{n.sub && <span className="mt-0.5 text-xs opacity-80">{n.sub}</span>}</div>)}
      </div>
    </div>
  )
}
