import type { ReactNode } from 'react'
import { LayoutGrid } from 'lucide-react'
import { Combobox } from './Combobox'
import { Heading } from '../typography/Heading'
import { Text } from '../typography/Text'
import { cn } from '../../lib/utils'
import { ALL_SECTIONS } from './useDashboardSection'
import './dashboardSections.css'

export function SectionPicker({ options, value, onChange, allLabel, label, className }: {
  options: { value: string; label: string }[]; value: string; onChange: (value: string) => void
  allLabel: string; label: string; className?: string
}) {
  return <div className={cn('dash-section-picker', className)}>
    <span className="dash-section-picker-label"><LayoutGrid size={14} aria-hidden="true" />{label}</span>
    <Combobox role="combobox" size="sm" clearable={false} aria-label={label} value={value} onChange={onChange} className="w-full sm:w-60"
      searchPlaceholder={label} options={[{ value: ALL_SECTIONS, label: allLabel }, ...options]} />
  </div>
}

/** A titled group of dashboard panels; hidden when another section is selected. */
export function DashboardSection({ id, active, icon, title, description, children }: {
  id: string; active: string; icon?: ReactNode; title: string; description?: string; children: ReactNode
}) {
  if (active !== ALL_SECTIONS && active !== id) return null
  return <section data-testid={`section-${id}`} aria-labelledby={`dash-section-${id}`} className="dash-section">
    <header className="dash-section-head">
      {icon && <span className="dash-section-icon" aria-hidden="true">{icon}</span>}
      <div className="min-w-0">
        <Heading level={2} size="subsection" id={`dash-section-${id}`}>{title}</Heading>
        {description && <Text variant="caption" tone="muted">{description}</Text>}
      </div>
    </header>
    {children}
  </section>
}
