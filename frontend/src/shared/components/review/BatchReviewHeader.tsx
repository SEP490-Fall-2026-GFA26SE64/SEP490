import { CheckCircle2, Undo2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Heading } from '../typography/Heading'
import { Button } from '../ui/Button'

/** Names the item open in a batch review and holds its own decision. Green, so it is not mistaken for the dialog's Approve, which covers every selected item. */
export function BatchReviewHeader({ title, children, returnLabel, onReturn, approveLabel, onApprove, busy = false, approveDisabled = false }: { title: string; children?: ReactNode; returnLabel: string; onReturn: () => void; approveLabel: string; onApprove: () => void; busy?: boolean; approveDisabled?: boolean }) {
  return <div className="flex shrink-0 flex-wrap items-start justify-between gap-2 border-b border-border pb-3">
    <div className="min-w-0 flex-1 basis-64">
      <Heading level={3} size="card" className="[overflow-wrap:anywhere]">{title}</Heading>
      {children}
    </div>
    <div className="flex w-full flex-wrap gap-2 sm:w-auto sm:shrink-0 [&>button]:grow">
      <Button size="sm" variant="outline" className="border-destructive/50 bg-destructive/5 font-semibold text-destructive hover:bg-destructive/10" leftIcon={<Undo2 className="size-4" aria-hidden="true" />} disabled={busy} onClick={onReturn}>{returnLabel}</Button>
      <Button size="sm" className="bg-success font-semibold text-success-foreground hover:bg-success/90" leftIcon={<CheckCircle2 className="size-4" aria-hidden="true" />} disabled={busy || approveDisabled} onClick={onApprove}>{approveLabel}</Button>
    </div>
  </div>
}
