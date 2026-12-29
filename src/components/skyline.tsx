import { m } from 'framer-motion'
import { useTranslation } from 'react-i18next'

const DEFAULT = [30, 44, 58, 36, 72, 50, 84, 40, 64, 34, 48, 28]
const TONE = ['#0E2A20', '#006A4E', '#1D5C48', '#0B4D3A', '#2B7A61']
const W = 74, GAP = 14, X0 = 78, BASE = 392
/** The hero. A river city whose buildings are the most requested skills, drawn to scale. */
export function Skyline({ heights, className }: { heights?: number[]; className?: string }) {
  const { t } = useTranslation()
  const h = DEFAULT.map((d, i) => heights?.[i] ?? d)
  return (
    <svg viewBox="0 0 1200 480" preserveAspectRatio="xMidYMax slice" role="img" aria-label={t('land.heroAlt')} className={className}>
      <rect width="1200" height="480" fill="#F7E3BF" /><rect y="150" width="1200" height="250" fill="#F9D9A6" opacity=".7" /><rect y="250" width="1200" height="150" fill="#F6C98A" opacity=".55" />
      <circle cx="838" cy="244" r="94" fill="#D21F3C" />
      <g fill="#C8D5B9"><path d="M0 330h60v-46h44v30h52v-70h38v50h66v-34h54v60h70v-84h30v-22h8v22h28v78h82v-52h60v36h76v-66h44v52h82v-30h52v46h70v-82h36v66h64v-40h56v52h88V400H0Z" opacity=".75" /></g>
      {h.map((v, i) => {
        const height = 46 + (v / 100) * 300, x = X0 + i * (W + GAP), top = BASE - height, tone = TONE[i % TONE.length]
        const rows = Math.max(1, Math.floor((height - 34) / 24))
        return (
          <m.g key={i} initial={{ y: 60 }} animate={{ y: 0 }} transition={{ duration: .7, delay: .05 * i, ease: [.2, .7, .2, 1] }}>
            <rect x={x} y={top} width={W} height={height + 8} rx="3" fill={tone} />
            {i % 4 === 0 && <path d={`M${x + 8} ${top}q${W / 2 - 8} -34 ${W - 16} 0Z`} fill={tone} />}
            {i % 4 === 2 && <><rect x={x + W / 2 - 2} y={top - 26} width="4" height="26" fill={tone} /><circle cx={x + W / 2} cy={top - 27} r="4" fill="#D21F3C" /></>}
            {i % 4 === 3 && <rect x={x + 14} y={top - 14} width="22" height="14" rx="2" fill={tone} />}
            {Array.from({ length: rows * 4 }, (_, k) => { const r = Math.floor(k / 4), c = k % 4; return <rect key={k} x={x + 11 + c * 14} y={top + 16 + r * 24} width="8" height="12" rx="1" fill={(k * 7 + i * 5) % 11 < 4 ? '#F9D48B' : '#FFFFFF'} opacity={(k * 7 + i * 5) % 11 < 4 ? 1 : .16} /> })}
          </m.g>
        )
      })}
      <rect y="392" width="1200" height="14" fill="#7B8F5B" /><rect y="404" width="1200" height="76" fill="#2E7F77" />
      <g stroke="#A9D3C8" strokeWidth="2.5" strokeLinecap="round" opacity=".55"><path d="M40 428h90M210 446h60M330 424h120M540 456h80M700 430h70M860 452h110M1040 428h100M120 466h70M960 470h60" /></g>
      {[[250, 440, 1], [690, 452, 1.15], [1010, 436, .85]].map(([x, y, s], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${s})`}>
          <path d="M-62 -8Q0 26 62 -8Q40 14 0 14T-62 -8Z" fill="#3A2416" /><path d="M-22 0q20 -26 42 0Z" fill="#B4713A" /><path d="M40 -6v-24" stroke="#3A2416" strokeWidth="4" strokeLinecap="round" /><circle cx="40" cy="-35" r="5" fill="#3A2416" /><path d="M46 -26L68 12" stroke="#3A2416" strokeWidth="3" strokeLinecap="round" />
        </g>))}
    </svg>
  )
}
