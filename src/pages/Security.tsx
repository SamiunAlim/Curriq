import { Check, Minus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { PageHead } from '@/components/shared'
import { Card, CardDescription, CardTitle } from '@/components/ui/card'
import { Table, Td, Th } from '@/components/ui/table'
import { ALL_PERMISSIONS, MATRIX } from '@/lib/session'
import type { Role } from '@/lib/types'

export default function Security() {
  const { t } = useTranslation()
  const roles = Object.keys(MATRIX) as Role[]
  return (
    <div className="page grid gap-8">
      <div><PageHead title={t('sec.title')} lede={t('sec.lede')} synthetic={false} /></div>
      <Card><CardTitle className="text-2xl">{t('sec.matrix')}</CardTitle><CardDescription>{t('sec.matrixBody')}</CardDescription>
        <Table label={t('sec.matrix')} className="mt-3"><thead><tr><Th>{t('sec.permission')}</Th>{roles.map((r) => <Th key={r} className="text-center">{t(`role.${r}`)}</Th>)}</tr></thead>
          <tbody>{ALL_PERMISSIONS.map((p) => <tr key={p}><th scope="row" className="min-w-56 border-b border-line/70 px-3 py-2.5 text-left font-medium">{t(`perm.${p}`)}</th>{roles.map((r) => { const ok = MATRIX[r].includes(p); return <Td key={r} className="text-center">{ok ? <Check className="mx-auto size-5 text-green" aria-hidden /> : <Minus className="mx-auto size-4 text-[#8A8371]" aria-hidden />}<span className="sr-only">{t(ok ? 'sec.allowed' : 'sec.notAllowed')}</span></Td> })}</tr>)}</tbody></Table></Card>
      <section><h2 className="text-3xl">{t('sec.controls')}</h2><dl className="mt-4 grid gap-x-10 md:grid-cols-2">{[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="border-t border-line py-4"><dt className="font-semibold">{t(`sec.c.${i}.t`)}</dt><dd className="mt-1 text-sm">{t(`sec.c.${i}.b`)}</dd></div>)}</dl></section>
      <div className="grid gap-5 md:grid-cols-2">
        <Card><CardTitle className="text-2xl">{t('sec.law')}</CardTitle><p className="mt-2 text-sm">{t('sec.lawBody')}</p></Card>
        <Card><CardTitle className="text-2xl">{t('sec.limits')}</CardTitle><ul className="mt-2 grid list-disc gap-2 pl-5 text-sm">{[0, 1, 2, 3, 4, 5, 6].map((i) => <li key={i}>{t(`limits.${i}`)}</li>)}</ul></Card>
      </div>
    </div>
  )
}
