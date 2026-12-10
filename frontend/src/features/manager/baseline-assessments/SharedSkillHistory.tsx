import { useState } from 'react'
import { History, Pencil } from 'lucide-react'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { ManagementDialog } from '../../../shared/components/ui/ManagementUi'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { cn } from '../../../shared/lib/utils'
import { fill } from './baselinePolicyPreview'
import { ConfigReview, type ReviewLevelRow, type ReviewTimingItem } from './ConfigReview'
import { SHARED_LEVELS, diffShared, type SharedLevel } from './sharedSkillPreview'
import type { SharedConfiguration, SharedWorkspace } from './sharedSkillAssessmentApi'

type Entry = {
  id: string
  kind: 'draft' | 'version'
  title: string
  at: string
  active: boolean
  version: number | null
  configuration: SharedConfiguration
  base: { name: string; configuration: SharedConfiguration } | null
}

/**
 * Timeline of the shared configuration (draft, active and earlier versions on the loaded page).
 * Displays each entry using the structured ConfigReview layout with cell-level diffs.
 */
export function SharedSkillHistory({
  workspace,
  selectedId,
  onClose,
  onEdit,
}: {
  workspace: SharedWorkspace
  selectedId: string | null
  onClose: () => void
  onEdit?: () => void
}) {
  const { t, language } = useTranslation()
  const tr = (key: string, values: Record<string, string | number> = {}) => fill(t(`skillConfig.${key}`), values)
  const levelName = (level: SharedLevel) => level === 'PREREQUISITE' ? tr('prerequisite') : t('knowledgeLevel.' + level)

  const versions = [...workspace.versions, ...(workspace.active && !workspace.versions.some(item => item.id === workspace.active!.id) ? [workspace.active] : [])].sort((a, b) => b.version - a.version)
  const entries: Entry[] = [
    ...(workspace.draft ? [{
      id: workspace.draft.id,
      kind: 'draft' as const,
      title: tr('history.draft'),
      at: workspace.draft.updatedAt,
      active: false,
      version: null,
      configuration: workspace.draft.configuration,
      base: workspace.active ? { name: `v${workspace.active.version}`, configuration: workspace.active.configuration } : null,
    }] : []),
    ...versions.map((item, index) => {
      const previous = versions[index + 1]?.version === item.version - 1 ? versions[index + 1] : null
      return {
        id: item.id,
        kind: 'version' as const,
        title: `v${item.version}`,
        at: item.createdAt,
        active: item.id === workspace.active?.id,
        version: item.version,
        configuration: item.configuration,
        base: previous ? { name: `v${previous.version}`, configuration: previous.configuration } : null,
      }
    }),
  ]

  const [current, setCurrent] = useState(selectedId)
  const selected = entries.find(entry => entry.id === current) ?? entries[0]

  const changeCountOf = (entry: Entry) => diffShared(entry.base?.configuration ?? null, entry.configuration).filter(r => r.changed).length
  const changed = selected ? changeCountOf(selected) : 0
  const caption = (entry: Entry) => entry.base
    ? `${tr('history.compare', { name: entry.base.name })} · ${changed ? tr('history.changes', { n: changed }) : tr('history.noChanges')}`
    : entry.kind === 'draft' ? tr('history.noActive') : entry.version === 1 ? tr('history.first') : tr('history.earlierElsewhere')
  const tag = (entry: Entry) => entry.kind === 'draft' ? <Badge variant="secondary">{tr('draftSaved')}</Badge> : entry.active ? <Badge variant="success">{tr('active')}</Badge> : <Badge variant="outline">{tr('history.archived')}</Badge>

  const formatSeconds = (value: number) => fill(t('configReview.unitSeconds'), { n: value })
  const formatAttempts = (value: number) => fill(t('configReview.unitAttempts'), { n: value })
  const formatWait = (seconds: number) => seconds === 0 ? t('configReview.unitWaitNone') : fill(t('configReview.unitMinutes'), { n: seconds / 60 })

  const levels: ReviewLevelRow[] = selected ? SHARED_LEVELS.map(level => {
    const afterRule = level === 'PREREQUISITE' ? selected.configuration.prerequisite : selected.configuration.levels[level]
    const beforeRule = selected.base ? (level === 'PREREQUISITE' ? selected.base.configuration.prerequisite : selected.base.configuration.levels[level]) : null
    return {
      key: level,
      label: levelName(level),
      before: beforeRule ? { count: beforeRule.totalCount, correct: beforeRule.requiredCorrectCount, mandatory: beforeRule.mandatoryCount } : null,
      after: { count: afterRule.totalCount, correct: afterRule.requiredCorrectCount, mandatory: afterRule.mandatoryCount },
    }
  }) : []

  const timingItems: ReviewTimingItem[] = selected ? [
    { key: 'seconds', label: tr('fields.seconds'), before: selected.base ? formatSeconds(selected.base.configuration.secondsPerQuestion) : null, after: formatSeconds(selected.configuration.secondsPerQuestion), changed: Boolean(selected.base && selected.base.configuration.secondsPerQuestion !== selected.configuration.secondsPerQuestion) },
    { key: 'attempts', label: tr('fields.attempts'), before: selected.base ? formatAttempts(selected.base.configuration.maxAttempts) : null, after: formatAttempts(selected.configuration.maxAttempts), changed: Boolean(selected.base && selected.base.configuration.maxAttempts !== selected.configuration.maxAttempts) },
    { key: 'wait', label: tr('fields.wait'), before: selected.base ? formatWait(selected.base.configuration.retakeWaitSeconds) : null, after: formatWait(selected.configuration.retakeWaitSeconds), changed: Boolean(selected.base && selected.base.configuration.retakeWaitSeconds !== selected.configuration.retakeWaitSeconds) },
  ] : []

  return <ManagementDialog open size="wide" className="max-w-5xl p-5 sm:p-6" onOpenChange={open => { if (!open) onClose() }} ariaLabel={tr('history.title')}>
    <DialogHeader className="mb-3 space-y-1"><DialogTitle><History className="size-5 text-primary" />{tr('history.title')}</DialogTitle><DialogDescription>{tr('history.description')}</DialogDescription></DialogHeader>
    <DialogBody>{!selected ? <Text variant="body-sm">{tr('history.empty')}</Text> : <div className="grid gap-4 md:grid-cols-[15.5rem_minmax(0,1fr)] md:items-start">
      <section aria-label={tr('history.timeline')} className="overflow-hidden rounded-lg border border-border bg-card">
        <div className="border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
          <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{tr('history.timeline')}</h3>
        </div>
        <div className="max-h-[60vh] overflow-y-auto p-2">
          <ol className="space-y-1.5">{entries.map(entry => {
            const entryChanges = changeCountOf(entry)
            const isSelected = entry.id === selected.id
            return <li key={entry.id}><button type="button" aria-pressed={isSelected} onClick={() => setCurrent(entry.id)}
              className={cn('flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
                isSelected ? 'border-primary bg-secondary/70' : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/30')}>
              <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', entry.active ? 'bg-success' : entry.kind === 'draft' ? 'bg-warning' : 'bg-muted-foreground')} />
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex flex-wrap items-center gap-1.5">
                  <Text as="span" variant="body-sm" tone="foreground" className="font-semibold">{entry.title}</Text>
                  {tag(entry)}
                </span>
                <Text as="span" variant="caption" className="block truncate">{entry.configuration.name}</Text>
                <Text as="span" variant="caption" className="block"><time dateTime={entry.at}>{new Date(entry.at).toLocaleString(language)}</time></Text>
                {entry.base && <Text as="span" variant="caption" className={cn('block font-medium', entryChanges ? 'text-primary-hover' : 'text-muted-foreground')}>
                  {entryChanges ? tr('history.changes', { n: entryChanges }) : tr('history.noChanges')}
                </Text>}
              </span>
            </button></li>
          })}</ol>
        </div>
      </section>

      <div className="min-w-0">
        <ConfigReview
          key={selected.id}
          label={selected.title}
          title={selected.title}
          titleBadge={tag(selected)}
          summary={caption(selected)}
          baseName={selected.base?.name ?? null}
          nameItem={{
            label: tr('name'),
            before: selected.base ? selected.base.configuration.name : null,
            after: selected.configuration.name,
            changed: Boolean(selected.base && selected.base.configuration.name !== selected.configuration.name),
          }}
          levelsTitle={tr('questionsTitle')}
          levelColumns={{ level: tr('level'), count: tr('count'), correct: tr('correct'), mandatory: tr('mandatory') }}
          levels={levels}
          showMandatory
          timingTitle={tr('timingTitle')}
          timingItems={timingItems}
          changedCount={changed}
          hideNoChangesBanner
        />
      </div>
    </div>}</DialogBody>
    <DialogFooter className="mt-3 pt-3">
      <Button variant="outline" onClick={onClose}>{tr('close')}</Button>
      {onEdit && <Button leftIcon={<Pencil size={14} />} onClick={onEdit}>{t('baselineConfig.configure')}</Button>}
    </DialogFooter>
  </ManagementDialog>
}
