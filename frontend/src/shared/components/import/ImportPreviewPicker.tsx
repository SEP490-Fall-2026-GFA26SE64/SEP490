import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { ReactNode } from 'react'
import { Heading } from '../typography/Heading'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'

/** Title bar of an import preview: names the open item and moves between all items in the file. */
export function ImportPreviewPicker({ items, value, onSelect, unit, labels }: { items: { id: string; label: string }[]; value: string; onSelect: (id: string) => void; unit: string; labels: { previous: string; next: string; select: string } }) {
  const index = items.findIndex(item => item.id === value)
  if (items.length < 2) return <Heading level={2} size="card" className="min-w-0 flex-1 [overflow-wrap:anywhere]">{items[index]?.label}</Heading>
  const step = (offset: number, label: string, icon: ReactNode) => <Button size="sm" variant="ghost" className="size-9 shrink-0 rounded-full bg-card p-0 text-primary shadow-sm hover:bg-secondary-hover disabled:text-muted-foreground disabled:shadow-none" aria-label={label} title={label} disabled={!items[index + offset]} onClick={() => onSelect(items[index + offset].id)}>{icon}</Button>
  return <div className="mx-auto flex w-full min-w-0 max-w-xl items-center gap-1 rounded-2xl bg-secondary p-2">
    {step(-1, labels.previous, <ChevronLeft className="size-4" aria-hidden="true" />)}
    <div className="min-w-0 flex-1 text-center">
      <Select size="md" triggerClassName="h-auto min-h-9 justify-center border-transparent bg-transparent px-1 text-sm font-bold sm:text-lg shadow-none hover:bg-card/70 [&>span]:min-w-0 [&>span]:whitespace-normal [&>span]:break-words [&>span]:text-center" wrapOptions aria-label={labels.select} value={value} onChange={onSelect} options={items.map(item => ({ value: item.id, label: item.label }))} />
      <p role="status" className="text-caption font-semibold tabular-nums text-secondary-foreground">{unit} {index + 1} / {items.length}</p>
    </div>
    {step(1, labels.next, <ChevronRight className="size-4" aria-hidden="true" />)}
  </div>
}
