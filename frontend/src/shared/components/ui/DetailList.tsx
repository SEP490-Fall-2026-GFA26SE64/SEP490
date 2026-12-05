import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface DetailItem { label: string; value: ReactNode; full?: boolean }

const isEmpty = (value: ReactNode) => value == null || value === '' || value === '—'

/**
 * Read-only label/value list. Labels use the eyebrow style (small, uppercase, muted) and values use body text in the
 * foreground colour, so a label such as "Request" can never be mistaken for its value such as "Publish revision".
 */
export function DetailList({ items, columns = 2, className }: { items: DetailItem[]; columns?: 1 | 2 | 3; className?: string }) {
  return <dl className={cn('grid gap-x-6 gap-y-4', columns === 3 ? 'grid-cols-2 sm:grid-cols-3' : columns === 2 ? 'grid-cols-1 min-[420px]:grid-cols-2' : 'grid-cols-1', className)}>
    {items.map(item => <div key={item.label} className={cn('min-w-0', item.full && 'col-span-full')}>
      <dt className="text-[length:var(--text-eyebrow)] font-bold uppercase leading-4 tracking-wide text-muted-foreground">{item.label}</dt>
      <dd className={cn('mt-1 break-words text-[length:var(--text-body-sm)] [overflow-wrap:anywhere]', isEmpty(item.value) ? 'text-muted-foreground' : 'font-semibold text-foreground')}>{isEmpty(item.value) ? '—' : item.value}</dd>
    </div>)}
  </dl>
}
