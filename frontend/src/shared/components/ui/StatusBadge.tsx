import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { statusLabel, type StatusTone } from './StatusBadge.helpers'

const toneClass: Record<StatusTone, string> = {
  draft: 'border-border bg-muted text-muted-foreground',
  pending: 'border-warning/50 bg-warning/10 text-foreground',
  returned: 'border-destructive/30 bg-destructive/10 text-destructive',
  published: 'border-success/30 bg-success/10 text-success',
  archived: 'border-border bg-card text-muted-foreground',
}

export function StatusBadge({ tone, vi = false, children, className, title }: { tone: StatusTone; vi?: boolean; children?: ReactNode; className?: string; title?: string }) {
  return <span data-tone={tone} title={title} className={cn('inline-flex max-w-full items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[length:var(--text-caption)] font-semibold leading-5', toneClass[tone], className)}>
    <span className="min-w-0">{children ?? statusLabel(tone, vi)}</span>
  </span>
}
