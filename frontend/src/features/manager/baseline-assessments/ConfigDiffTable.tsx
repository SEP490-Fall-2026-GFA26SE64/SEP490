import { ArrowRight } from 'lucide-react'
import { Text } from '../../../shared/components/typography/Text'
import { cn } from '../../../shared/lib/utils'

export interface ConfigDiffRow { key: string; label: string; before: string | null; after: string | null; changed: boolean }

/**
 * Setting-by-setting comparison used by Review steps and history. `baseName` null means there is nothing to
 * compare with (first version), so only the new values are shown. `arrow` reads the row as old → new.
 */
export function ConfigDiffTable({ rows, baseName, afterName, settingLabel, note, arrow = false }: { rows: ConfigDiffRow[]; baseName: string | null; afterName: string; settingLabel: string; note?: string; arrow?: boolean }) {
  return <>
    <div className="overflow-x-auto"><table className="w-full min-w-[28rem] text-left text-body-sm">
      <thead className="bg-muted/40 text-caption uppercase tracking-wide text-muted-foreground"><tr><th scope="col" className="w-2/5 px-4 py-2.5 font-semibold">{settingLabel}</th>{baseName && <th scope="col" className="px-4 py-2.5 font-semibold">{baseName}</th>}{baseName && arrow && <td aria-hidden="true" className="w-8" />}<th scope="col" className="px-4 py-2.5 font-semibold">{afterName}</th></tr></thead>
      <tbody>{rows.map(row => <tr key={row.key} className="border-t border-border" data-changed={row.changed || undefined}>
        <th scope="row" className={cn('px-4 py-2.5', row.changed ? 'font-semibold' : 'font-normal')}>{row.label}</th>
        {baseName && <td className={cn('px-4 py-2.5 tabular-nums text-muted-foreground', row.changed && 'line-through')}>{row.before ?? '—'}</td>}
        {baseName && arrow && <td aria-hidden="true" className="w-8 px-0 text-primary"><ArrowRight className="size-4" /></td>}
        <td className={cn('px-4 py-2.5 tabular-nums', row.changed && 'font-semibold text-primary-hover')}>{row.changed ? <span className="rounded-md bg-secondary px-2 py-0.5">{row.after ?? '—'}</span> : row.after ?? '—'}</td>
      </tr>)}</tbody>
    </table></div>
    {note && <Text variant="caption" className="border-t border-border px-4 py-2.5">{note}</Text>}
  </>
}
