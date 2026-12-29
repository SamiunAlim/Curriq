import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
export default function NotFound() {
  const { t } = useTranslation()
  return <div className="page grid min-h-[50vh] content-center justify-items-start gap-3"><h1 className="text-4xl sm:text-5xl">{t('notFound.title')}</h1><p className="text-muted">{t('notFound.body')}</p><Button asChild><Link to="/">{t('notFound.home')}</Link></Button></div>
}
