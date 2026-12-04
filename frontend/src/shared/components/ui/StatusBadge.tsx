import type { ReactNode } from 'react'
import { cn } from '../../lib/utils'
import { statusLabel, type StatusTone } from './StatusBadge.helpers'

const toneClass: Record<StatusTone, { badge: string; dot: string }> = {
  draft: { badge: 'border-border bg-muted text-muted-foreground', dot: 'bg-muted-foreground' },
  pending: { badge: 'border-warning/50 bg-warning/10 text-foreground', dot: 'bg-warning' },
  returned: { badge: 'border-destructive/30 bg-destructive/10 text-destructive', dot: 'bg-destructive' },
  published: { badge: 'border-success/30 bg-success/10 text-success', dot: 'bg-success' },
  archived: { badge: 'border-border bg-card text-muted-foreground', dot: 'border border-muted-foreground bg-transparent' },
}

export function StatusBadge({ tone, vi = false, children, className, title }: { tone: StatusTone; vi?: boolean; children?: ReactNode; className?: string; title?: string }) {
  return <span data-tone={tone} title={title} className={cn('inline-flex max-w-full items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[length:var(--text-caption)] font-semibold leading-5', toneClass[tone].badge, className)}>
    <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', toneClass[tone].dot)} />
    <span className="min-w-0">{children ?? statusLabel(tone, vi)}</span>
  </span>
}
