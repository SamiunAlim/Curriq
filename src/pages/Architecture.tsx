import { ArrowRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Diagram, type Node } from '@/components/diagram'
import { PageHead, StatusBadge } from '@/components/shared'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, Td, Th } from '@/components/ui/table'

export default function Architecture() {
  const { t } = useTranslation()
  const n = (id: string, x: number, y: number, tone?: Node['tone'], sub = true): Node => ({ id, x, y, w: 200, h: 72, tone, title: t(`arch.n.${id}`), sub: sub ? t(`arch.n.${id}Sub`) : undefined })
  return (
    <div className="page grid gap-8">
      <div><PageHead title={t('arch.title')} lede={t('arch.lede')} synthetic={false} /></div>
      <Card><CardTitle className="text-2xl">{t('arch.system')}</CardTitle><div className="mt-5"><Diagram label={t('arch.system')} width={1000} height={330}
        nodes={[n('ads', 0, 0, undefined, false), n('ui', 0, 128, 'green'), n('db', 0, 256), n('harness', 266, 128, 'green'), n('api', 532, 128), n('model', 798, 128), n('rules', 266, 256, 'amber'), n('human', 266, 0, 'dark')]}
        edges={[['ads', 'ui', 'b', 't'], ['ui', 'db', 'b', 't'], ['ui', 'harness'], ['harness', 'api'], ['api', 'model'], ['rules', 'harness', 't', 'b'], ['harness', 'human', 't', 'b']]} /></div></Card>
      <Card><CardTitle className="text-2xl">{t('arch.agents')}</CardTitle><Table label={t('arch.agents')} className="mt-3"><thead><tr><Th>{t('arch.agent')}</Th><Th>{t('arch.job')}</Th><Th>{t('arch.gets')}</Th><Th>{t('arch.returns')}</Th></tr></thead><tbody>{[0, 1, 2, 3, 4, 5].map((i) => <tr key={i}><Td className="min-w-40 font-semibold">{t(`arch.a.${i}.n`)}</Td><Td className="min-w-48">{t(`arch.a.${i}.job`)}</Td><Td className="min-w-44">{t(`arch.a.${i}.gets`)}</Td><Td className="min-w-44">{t(`arch.a.${i}.returns`)}</Td></tr>)}</tbody></Table></Card>
      <div className="grid gap-5 md:grid-cols-2">
        <Card><CardTitle className="text-2xl">{t('arch.harness')}</CardTitle><ol className="mt-3 grid list-decimal gap-2 pl-5 text-sm">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i}>{t(`arch.h.${i}`)}</li>)}</ol></Card>
        <Card><CardTitle className="text-2xl">{t('arch.loop')}</CardTitle><p className="mt-3 text-sm">{t('arch.loopBody')}</p></Card>
      </div>
      <Card><CardTitle className="text-2xl">{t('arch.flow')}</CardTitle><CardDescription>{t('arch.flowBody')}</CardDescription>
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm"><StatusBadge s="Draft" /><ArrowRight className="size-4" aria-hidden /><StatusBadge s="Reviewed" /><ArrowRight className="size-4" aria-hidden /><StatusBadge s="Approved" />{t('arch.or')}<StatusBadge s="Overridden" />{t('arch.or')}<StatusBadge s="Rejected" /></div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm"><StatusBadge s="Approved" />{t('arch.or')}<StatusBadge s="Overridden" /><ArrowRight className="size-4" aria-hidden /><StatusBadge s="Exported" /></div></Card>
    </div>
  )
}
