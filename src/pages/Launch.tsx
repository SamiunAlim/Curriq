import { Check, Copy } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { PageHead } from '@/components/shared'
import { Signup } from '@/components/signup'
import { useToast } from '@/components/toast'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, Td, Th } from '@/components/ui/table'
import post from '@/data/launch-post.json'
import { useFmt } from '@/hooks/useFmt'

function Post({ lang, title }: { lang: 'en' | 'bn'; title: string }) {
  const { t } = useTranslation()
  const toast = useToast()
  const [ok, setOk] = useState(false)
  const copy = async () => { try { await navigator.clipboard.writeText(post[lang]); setOk(true) } catch (e) { toast.fail(e) } }
  return <Card className="flex flex-col"><div className="flex items-center justify-between gap-3"><h3 className="font-semibold">{title}</h3><Button variant="ghost" size="sm" onClick={copy}>{ok ? <Check aria-hidden /> : <Copy aria-hidden />}{t(ok ? 'launch.copied' : 'launch.copy')}</Button></div><div lang={lang} className="mt-2 whitespace-pre-line text-sm">{post[lang]}</div></Card>
}
export const PRICES = [1500, 1500, 55000]
export default function Launch() {
  const { t } = useTranslation()
  const f = useFmt()
  return (
    <div className="page">
      <PageHead title={t('launch.title')} synthetic={false}><Button asChild variant="cta"><Link to="/demo-admin">{t('land.tryHead')}</Link></Button><Button asChild variant="outline"><Link to="/demo-user">{t('land.tryStudent')}</Link></Button></PageHead>
      <blockquote className="border-l-4 border-brand pl-5 font-display text-2xl leading-snug sm:text-3xl">{t('launch.message')}</blockquote>
      <section className="mt-10"><h2 className="text-3xl">{t('launch.postTitle')}</h2><div className="mt-4 grid gap-4 md:grid-cols-2"><Post lang="en" title="English" /><Post lang="bn" title="বাংলা" /></div></section>
      <section className="mt-10"><Card><CardTitle className="text-2xl">{t('launch.channels')}</CardTitle><CardDescription>{t('launch.targetsNote')}</CardDescription><Table label={t('launch.channels')} className="mt-3"><thead><tr><Th>{t('launch.channel')}</Th><Th>{t('launch.what')}</Th><Th>{t('launch.target')}</Th></tr></thead><tbody>{[0, 1, 2, 3, 4].map((i) => <tr key={i}><Td className="min-w-40 font-semibold">{t(`launch.channelList.${i}.name`)}</Td><Td className="min-w-52">{t(`launch.channelList.${i}.what`)}</Td><Td>{t(`launch.channelList.${i}.target`)}</Td></tr>)}</tbody></Table></Card></section>
      <section className="mt-10"><h2 className="text-3xl">{t('launch.firstTitle')}</h2><ol className="mt-4 grid gap-x-8 md:grid-cols-2">{[0, 1, 2, 3, 4, 5].map((i) => <li key={i} className="grid grid-cols-[2.5rem_1fr] border-t border-line py-4"><span className="font-display text-2xl text-brand">{f.n(i + 1)}</span><div><h3 className="font-semibold">{t(`launch.first.${i}.title`)}</h3><p className="text-sm text-muted">{t(`launch.first.${i}.body`)}</p></div></li>)}</ol></section>
      <section className="mb-10 mt-10"><h2 className="flex flex-wrap items-center gap-3 text-3xl">{t('launch.pricing')}<Badge tone="warn" className="font-sans">{t('common.projection')}</Badge></h2><p className="mt-1 text-sm text-muted">{t('launch.pricingNote')}</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">{PRICES.map((p, i) => <Card key={i} className={i === 0 ? 'border-2 border-brand' : undefined}><h3 className="font-semibold">{t(`launch.price.${i}.name`)}</h3><p className="mt-2 text-4xl font-semibold tracking-tight">{f.usd(p)}</p><p className="text-sm text-muted">{t(`launch.price.${i}.unit`)}</p><p className="mt-3 text-sm">{t(`launch.price.${i}.items`)}</p></Card>)}</div></section>
      <Signup />
    </div>
  )
}
