import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PageHead } from '@/components/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import check from '@/data/deploy-check.json'
import features from '@/data/features.json'
import { useFmt } from '@/hooks/useFmt'

export default function Features() {
  const { t } = useTranslation()
  const f = useFmt()
  return (
    <div className="page">
      <PageHead title={t('feat.title')} lede={t('feat.lede')} synthetic={false} />
      {check.checked_at && <p className="mb-5 text-sm">{t('feat.verified', { date: f.date(check.checked_at) })} <Link className="font-semibold text-brand underline underline-offset-4" to="/audit">{t('nav.audit')}</Link></p>}
      <ol className="grid gap-4">{features.map((x, i) => (
        <li key={x.id}><Card className="grid gap-4 md:grid-cols-[1fr_auto]" data-testid={x.id}>
          <div><p className="flex flex-wrap items-center gap-2"><span className="font-semibold text-muted">{x.id}</span><Badge tone={x.built ? 'good' : 'bad'}>{t(x.built ? 'feat.built' : 'feat.notBuilt')}</Badge></p>
            <h2 className="mt-1 text-2xl">{t(`feat.items.${i}.name`)}</h2>
            <dl className="mt-2 grid gap-1 text-sm"><div><dt className="inline font-semibold">{t('feat.do')}: </dt><dd className="inline">{t(`feat.items.${i}.do`)}</dd></div><div><dt className="inline font-semibold">{t('feat.see')}: </dt><dd className="inline text-muted">{t(`feat.items.${i}.see`)}</dd></div></dl></div>
          <div className="flex flex-wrap items-center gap-2 md:flex-col md:items-end md:justify-center">{[x.path, x.also].map((p) => p && <Button key={p} asChild variant="outline"><Link to={p}><span className="font-mono text-xs">{p}</span><ArrowRight aria-hidden /></Link></Button>)}</div>
        </Card></li>))}</ol>
    </div>
  )
}
