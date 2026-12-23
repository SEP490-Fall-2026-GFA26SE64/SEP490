import { Fragment, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { CheckCheck } from 'lucide-react'
import { Dialog, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/Dialog'
import { Button } from '../ui/Button'
import { cn } from '../../lib/utils'

export interface BatchReviewRow { title: string; meta: ReactNode; aside?: ReactNode }
export interface BatchReviewGroup { key: string; label: string }

export interface BatchReviewLabels {
  list: string
  /** Row buttons that open an item in the preview and close it again. */
  view: string
  hide: string
  selectAll: string
  selectGroup: (group: string) => string
  selectItem: (title: string) => string
  viewed: string
  notViewed: string
  summary: (selected: number, viewed: number) => string
  unviewedHint: (count: number) => string
  nextUnviewed: string
  empty: string
  loading: string
  cancel: string
  /** Confirmation shown when Approve is pressed while some selected items were never opened. */
  confirmTitle: string
  /** allowUnviewed: the unopened items will be approved too. */
  confirmUnviewed: (unviewed: number, selected: number) => string
  confirmAcknowledge: string
  /** Without allowUnviewed: only the opened items can be approved. */
  confirmOnlyViewed: (ready: number, unviewed: number) => string
  backToReview: string
}

export interface BatchReviewDialogProps<T> {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: string
  items: T[]
  getId: (item: T) => string
  renderRow: (item: T) => BatchReviewRow
  renderPreview: (item: T) => ReactNode
  groupBy?: (item: T) => BatchReviewGroup | null
  selectedIds: string[]
  onSelectedChange: (ids: string[]) => void
  viewedIds: ReadonlySet<string>
  onView: (id: string) => void
  filters?: ReactNode
  alert?: ReactNode
  approveLabel: string
  /** When true, L&D may confirm approving selected items they have not opened (the server does not require a view). */
  allowUnviewed?: boolean
  onApprove: (ids: string[]) => void
  busy?: boolean
  loading?: boolean
  labels: BatchReviewLabels
}

function GroupCheckbox({ ids, selected, disabled, label, onChange }: { ids: string[]; selected: string[]; disabled?: boolean; label: string; onChange: (checked: boolean) => void }) {
  const ref = useRef<HTMLInputElement>(null)
  const count = ids.filter(id => selected.includes(id)).length
  useEffect(() => { if (ref.current) ref.current.indeterminate = count > 0 && count < ids.length }, [count, ids.length])
  return <input ref={ref} type="checkbox" className="size-4 shrink-0 accent-primary" aria-label={label} disabled={disabled || !ids.length} checked={ids.length > 0 && count === ids.length} onChange={event => onChange(event.target.checked)} />
}

/**
 * Batch review: a selectable list first; a row's View button opens that item in a wide preview beside the list.
 * Approving with unopened items selected asks for confirmation: with `allowUnviewed` the reviewer acknowledges approving
 * them unopened; otherwise only the opened items are approved (used where the server requires a recorded view).
 */
export function BatchReviewDialog<T>({ open, onOpenChange, title, description, items, getId, renderRow, renderPreview, groupBy, selectedIds, onSelectedChange, viewedIds, onView, filters, alert, approveLabel, allowUnviewed = false, onApprove, busy = false, loading = false, labels }: BatchReviewDialogProps<T>) {
  const [focusedId, setFocusedId] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false), [acknowledged, setAcknowledged] = useState(false)
  const listRef = useRef<HTMLDivElement>(null)
  const ids = items.map(getId)
  const activeId = focusedId && ids.includes(focusedId) ? focusedId : null
  const focused = items.find(item => getId(item) === activeId) ?? null

  const listOnly = !focused

  // Opening an item in the preview pane is what counts as reviewing it.
  useEffect(() => { if (open && activeId) onView(activeId) }, [open, activeId, onView])

  const previewRef = useRef<HTMLElement>(null)
  // Stacked on small screens, a preview opened from the list would otherwise stay below the fold.
  useEffect(() => { if (activeId && window.matchMedia?.('(max-width: 1023px)').matches) previewRef.current?.scrollIntoView({ block: 'start' }) }, [activeId])

  const focus = (id: string, moveDomFocus = false) => {
    setFocusedId(id)
    if (moveDomFocus) listRef.current?.querySelector<HTMLButtonElement>(`[data-review-id="${CSS.escape(id)}"]`)?.focus()
  }
  const onListKey = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return
    const target = event.target as HTMLElement
    if (target.tagName === 'INPUT' || !activeId) return
    event.preventDefault()
    const index = ids.indexOf(activeId)
    const next = ids[Math.min(ids.length - 1, Math.max(0, index + (event.key === 'ArrowDown' ? 1 : -1)))]
    if (next) focus(next, true)
  }
  const toggle = (group: string[], checked: boolean) => onSelectedChange(checked ? Array.from(new Set([...selectedIds, ...group])) : selectedIds.filter(id => !group.includes(id)))

  const selectedVisible = ids.filter(id => selectedIds.includes(id))
  const ready = selectedVisible.filter(id => viewedIds.has(id))
  const unviewed = selectedVisible.filter(id => !viewedIds.has(id))
  const approve = () => {
    if (!unviewed.length) { onApprove(ready); return }
    setAcknowledged(false); setConfirming(true)
  }
  const confirmIds = allowUnviewed ? selectedVisible : ready

  const groups: Array<{ group: BatchReviewGroup | null; items: T[] }> = []
  for (const item of items) {
    const group = groupBy?.(item) ?? null
    const bucket = groups.find(entry => (entry.group?.key ?? null) === (group?.key ?? null))
    if (bucket) bucket.items.push(item)
    else groups.push({ group, items: [item] })
  }

  return <Dialog open={open} onOpenChange={value => { if (!busy) onOpenChange(value) }} size="wide" className={cn('module-management-dialog h-[calc(100dvh-2rem)] p-4 sm:h-[calc(100dvh-3rem)] sm:p-6', listOnly ? 'max-w-4xl' : 'max-w-7xl')} ariaLabel={title}>
    <DialogHeader className="mb-3">
      <DialogTitle><CheckCheck size={18} className="text-primary" aria-hidden="true" />{title}</DialogTitle>
      {description && <DialogDescription>{description}</DialogDescription>}
    </DialogHeader>
    {filters && <div className="mb-3 shrink-0">{filters}</div>}
    {alert && <div className="mb-3 shrink-0">{alert}</div>}
    <div className={cn('flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto lg:grid lg:overflow-hidden', listOnly ? 'lg:grid-cols-1' : 'lg:grid-cols-[minmax(300px,1fr)_minmax(0,2.4fr)]')}>
      <section aria-label={labels.list} className={cn('flex flex-col overflow-hidden rounded-lg border border-border bg-card lg:max-h-none lg:min-h-0', listOnly ? 'min-h-0 flex-1' : 'max-h-[34dvh] shrink-0')}>
        <div className="flex shrink-0 items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 text-[length:var(--text-caption)] font-medium text-muted-foreground">
          <GroupCheckbox ids={ids} selected={selectedIds} disabled={busy || loading} label={labels.selectAll} onChange={checked => toggle(ids, checked)} />
          <span className="flex-1">{labels.selectAll}</span>
          <span>{ids.length}</span>
        </div>
        <div ref={listRef} onKeyDown={onListKey} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
          {loading && !items.length && <p role="status" className="p-4 text-[length:var(--text-body-sm)] text-muted-foreground">{labels.loading}</p>}
          {!loading && !items.length && <p className="p-4 text-[length:var(--text-body-sm)] text-muted-foreground">{labels.empty}</p>}
          {groups.map(({ group, items: groupItems }) => {
            const groupIds = groupItems.map(getId)
            return <Fragment key={group?.key ?? '__all'}>
              {group && <div className="sticky top-0 z-10 flex items-center gap-2 border-b border-border bg-muted px-3 py-1.5 text-[length:var(--text-caption)] font-semibold text-foreground">
                <GroupCheckbox ids={groupIds} selected={selectedIds} disabled={busy} label={labels.selectGroup(group.label)} onChange={checked => toggle(groupIds, checked)} />
                <span className="min-w-0 flex-1 truncate">{group.label}</span>
                <span className="font-normal text-muted-foreground">{groupIds.length}</span>
              </div>}
              <ul className="divide-y divide-border">
                {groupItems.map(item => {
                  const id = getId(item), row = renderRow(item), active = id === activeId, seen = viewedIds.has(id)
                  return <li key={id} data-testid="batch-review-row" className={cn('flex items-center gap-2 px-3 py-2 transition-colors', active ? 'bg-secondary' : 'hover:bg-muted/40')}>
                    <input type="checkbox" className="size-4 shrink-0 accent-primary" aria-label={labels.selectItem(row.title)} disabled={busy} checked={selectedIds.includes(id)} onChange={event => toggle([id], event.target.checked)} />
                    <button type="button" data-review-id={id} aria-current={active ? 'true' : undefined} onClick={() => focus(id)} className="min-w-0 flex-1 rounded text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                      <span className={cn('line-clamp-4 text-[length:var(--text-body-sm)] font-medium [overflow-wrap:anywhere]', active && 'text-primary')}>{row.title}</span>
                      <span className="block truncate text-[length:var(--text-caption)] text-muted-foreground">{row.meta}</span>
                    </button>
                    {row.aside}
                    <Button type="button" size="sm" variant={active ? 'secondary' : 'outline'} className="shrink-0" aria-label={`${active ? labels.hide : labels.view} ${row.title}`} aria-expanded={active} onClick={() => active ? setFocusedId(null) : focus(id)}>{active ? labels.hide : labels.view}</Button>
                    <span className={cn('size-2 shrink-0 rounded-full', seen ? 'bg-success' : 'border border-muted-foreground/50')} title={seen ? labels.viewed : labels.notViewed}><span className="sr-only">{seen ? labels.viewed : labels.notViewed}</span></span>
                  </li>
                })}
              </ul>
            </Fragment>
          })}
        </div>
      </section>
      {focused !== null && <section ref={previewRef} aria-label={renderRow(focused).title} data-testid="batch-review-preview" className="flex min-h-[70dvh] shrink-0 flex-col rounded-lg border border-border bg-card p-3 sm:p-4 lg:min-h-0 lg:shrink lg:overflow-y-auto">
        <Fragment key={getId(focused)}>{renderPreview(focused)}</Fragment>
      </section>}
    </div>
    <DialogFooter className="mt-3 flex-col gap-2 pt-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0 text-[length:var(--text-caption)]" role="status">
        <p className="font-medium text-foreground">{labels.summary(selectedVisible.length, ready.length)}</p>
        {unviewed.length > 0 && <p className="text-muted-foreground">{labels.unviewedHint(unviewed.length)}</p>}
      </div>
      <div className="flex flex-wrap items-center justify-end gap-2">
        {unviewed.length > 0 && <Button variant="ghost" size="sm" disabled={busy} onClick={() => focus(unviewed[0], true)}>{labels.nextUnviewed}</Button>}
        <Button variant="outline" size="sm" disabled={busy} onClick={() => onOpenChange(false)}>{labels.cancel}</Button>
        <Button size="sm" isLoading={busy} disabled={busy || loading || !selectedVisible.length} onClick={approve}>{approveLabel}</Button>
      </div>
    </DialogFooter>
    {confirming && <Dialog open onOpenChange={value => { if (!value && !busy) setConfirming(false) }} ariaLabel={labels.confirmTitle}>
      <DialogHeader><DialogTitle>{labels.confirmTitle}</DialogTitle></DialogHeader>
      <div role="alert" className="space-y-3 rounded-lg border border-warning/50 bg-warning/10 p-3 text-[length:var(--text-body-sm)] text-foreground">
        <p>{allowUnviewed ? labels.confirmUnviewed(unviewed.length, selectedVisible.length) : labels.confirmOnlyViewed(ready.length, unviewed.length)}</p>
        {allowUnviewed && <label className="flex items-start gap-2 font-medium"><input type="checkbox" className="mt-0.5 size-4 shrink-0 accent-primary" checked={acknowledged} disabled={busy} onChange={event => setAcknowledged(event.target.checked)} />{labels.confirmAcknowledge}</label>}
      </div>
      <DialogFooter className="mt-4 flex-wrap gap-2">
        <Button variant="outline" size="sm" disabled={busy} onClick={() => { setConfirming(false); focus(unviewed[0], true) }}>{labels.backToReview}</Button>
        <Button size="sm" isLoading={busy} disabled={busy || !confirmIds.length || (allowUnviewed && !acknowledged)} onClick={() => { setConfirming(false); onApprove(confirmIds) }}>{approveLabel}</Button>
      </DialogFooter>
    </Dialog>}
  </Dialog>
}
