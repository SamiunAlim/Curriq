import * as D from '@radix-ui/react-dialog'
import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'
export function Dialog({ open, onOpenChange, title, description, children, side }: { open: boolean; onOpenChange: (o: boolean) => void; title: string; description?: string; children: ReactNode; side?: boolean }) {
  const { t } = useTranslation()
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="fixed inset-0 z-50 bg-ink/50" />
        <D.Content {...(description ? {} : { 'aria-describedby': undefined })} className={cn('fixed z-50 overflow-y-auto bg-white p-5 shadow-xl', side ? 'inset-y-0 right-0 w-[min(24rem,92vw)]' : 'left-1/2 top-1/2 max-h-[90vh] w-[min(34rem,94vw)] -translate-x-1/2 -translate-y-1/2 rounded-card')}>
          <div className="flex items-start justify-between gap-3">
            <D.Title className="font-display text-2xl">{title}</D.Title>
            <D.Close aria-label={t('common.close')} className="-mr-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-paper"><X className="size-5" /></D.Close>
          </div>
          {description && <D.Description className="mt-1 text-sm text-muted">{description}</D.Description>}
          <div className="mt-4">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  )
}
