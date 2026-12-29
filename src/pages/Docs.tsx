import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PageHead } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import policies from '@/data/policies.json'
import rules from '@/data/rules.json'

const GUIDES = [['dept_head', 4, '/app/programs'], ['career', 3, '/app/outcomes'], ['student', 3, '/app/coach'], ['employer', 3, '/app/employers/new'], ['admin', 3, '/admin'], ['auditor', 3, '/audit']] as const
const TOC = [['guides', 'docs.guides'], ['rules', 'docs.rules'], ['policies', 'docs.policies'], ['decisions', 'docs.log'], ['faq', 'docs.faq'], ['limits', 'sec.limits']] as const
export default function Docs() {
  const { t, i18n } = useTranslation()
  const bn = i18n.language === 'bn'
  const H = ({ id, k }: { id: string; k: string }) => <h2 id={id} className="scroll-mt-20 text-3xl">{t(k)}</h2>
  return (
    <div className="page">
      <PageHead title={t('docs.title')} lede={t('docs.lede')} synthetic={false} />
      <div className="grid gap-8 lg:grid-cols-[12rem_minmax(0,1fr)]">
        <nav aria-label={t('docs.on')} className="lg:sticky lg:top-20 lg:self-start"><p className="text-sm font-semibold text-muted">{t('docs.on')}</p><ul className="mt-1 flex flex-wrap gap-x-4 lg:block">{TOC.map(([id, k]) => <li key={id}><Link to={`/docs#${id}`} className="inline-flex min-h-11 items-center font-medium text-green underline-offset-4 hover:underline">{t(k)}</Link></li>)}</ul></nav>
        <div className="grid min-w-0 gap-12">
          <section><H id="guides" k="docs.guides" /><div className="mt-4 grid gap-x-10 md:grid-cols-2">{GUIDES.map(([r, n, to]) => <div key={r} className="border-t border-line py-4"><h3 className="font-semibold">{t(`role.${r}`)}</h3><ol className="mt-1 grid list-decimal gap-1 pl-5 text-sm">{Array.from({ length: n }, (_, i) => <li key={i}>{t(`docs.g.${r}.${i}`)}</li>)}</ol><Link to={to} className="mt-1 inline-flex min-h-11 items-center text-sm font-semibold text-green underline underline-offset-4">{t('docs.open')} <span className="ml-1 font-mono text-xs">{to}</span></Link></div>)}</div></section>
          <section><H id="rules" k="docs.rules" /><dl className="mt-4">{rules.map((r) => <div key={r.id} id={r.id} className="scroll-mt-20 grid gap-2 border-t border-line py-4 target:bg-amber-soft sm:grid-cols-[3.5rem_1fr]"><dt><Badge tone="watch" className="text-sm">{r.id}</Badge></dt><dd>{bn ? r.text_bn : r.text_en}<span className="mt-1 block text-xs text-muted">{t('docs.source')}: {r.source}</span></dd></div>)}</dl></section>
          <section><H id="policies" k="docs.policies" /><div className="mt-4">{policies.map((p) => <div key={p.id} className="border-t border-line py-4"><h3 className="font-semibold">{bn ? p.title_bn : p.title_en}</h3><p className="mt-1 text-sm">{bn ? p.text_bn : p.text_en}</p></div>)}</div></section>
          <section><H id="decisions" k="docs.log" /><p className="lede">{t('docs.logBody')}</p><dl className="mt-4">{Array.from({ length: 12 }, (_, i) => <div key={i} className="grid gap-1 border-t border-line py-4 md:grid-cols-[16rem_1fr] md:gap-6"><dt className="font-semibold">{t(`docs.d.${i}.t`)}</dt><dd className="text-sm">{t(`docs.d.${i}.b`)}</dd></div>)}</dl></section>
          <section><H id="faq" k="docs.faq" /><div className="mt-4">{Array.from({ length: 5 }, (_, i) => <details key={i} className="border-t border-line"><summary className="min-h-11 py-3 font-semibold">{t(`docs.q.${i}.q`)}</summary><p className="pb-4 text-sm">{t(`docs.q.${i}.a`)}</p></details>)}</div></section>
          <section><H id="limits" k="sec.limits" /><ul className="mt-4 grid list-disc gap-2 pl-5 text-sm">{Array.from({ length: 7 }, (_, i) => <li key={i}>{t(`limits.${i}`)}</li>)}</ul></section>
        </div>
      </div>
    </div>
  )
}
