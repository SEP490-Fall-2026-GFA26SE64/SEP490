import { useState } from 'react'
import { Badge } from '../../../shared/components/ui/Badge'
import { Pagination } from '../../../shared/components/ui/Pagination'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { cn } from '../../../shared/lib/utils'
import { ConfigReview, type ReviewLevelRow, type ReviewTimingItem } from './ConfigReview'
import { diffSnapshots, fill, snapshotFromEditor, snapshotFromPolicy, type PolicySnapshot } from './baselinePolicyPreview'
import type { KnowledgeLevel } from './assessmentRulePolicyApi'
import type { PolicyWorkspace } from './scopedAssessmentPolicyApi'

type Entry = {
  id: string
  kind: 'draft' | 'version' | 'abandoned'
  title: string
  at: string
  active: boolean
  snapshot: PolicySnapshot | null
  base: { name: string; snapshot: PolicySnapshot | null } | null
}

const HISTORY_PAGE_SIZE = 20
const KNOWLEDGE_ORDER: KnowledgeLevel[] = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED']

/** Timeline of saved drafts, versions and abandoned drafts, each displayed in structured ConfigReview layout. */
export function BaselinePolicyHistory({ workspace, page, onPage, disabled }: { workspace: PolicyWorkspace; page: number; onPage: (page: number) => void; disabled?: boolean }) {
  const { t, language } = useTranslation()
  const tr = (key: string, values: Record<string, string | number> = {}) => fill(t(`baselineConfig.history.${key}`), values)
  const trCfg = (key: string, values: Record<string, string | number> = {}) => fill(t(`baselineConfig.${key}`), values)
  const versions = [...workspace.versions].sort((a, b) => b.version - a.version)
  const latestBefore = (at: string) => versions.find(version => version.createdAt <= at) ?? null
  const asBase = (version: (typeof versions)[number] | null) => version ? { name: `v${version.version}`, snapshot: snapshotFromPolicy(version.configuration) } : null

  const entries: Entry[] = [
    ...(workspace.draft ? [{
      id: workspace.draft.id,
      kind: 'draft' as const,
      title: tr('draft'),
      at: workspace.draft.updatedAt,
      active: false,
      snapshot: snapshotFromEditor(workspace.draft.editorState) ?? snapshotFromPolicy(workspace.draft.configuration),
      base: asBase(workspace.active ? versions.find(version => version.id === workspace.active!.id) ?? null : versions[0] ?? null),
    }] : []),
    ...versions.map((version, index) => ({
      id: version.id,
      kind: 'version' as const,
      title: `v${version.version}`,
      at: version.createdAt,
      active: version.id === workspace.active?.id,
      snapshot: snapshotFromPolicy(version.configuration),
      base: asBase(versions[index + 1] ?? null),
    })),
    ...workspace.abandonedDrafts.map(item => ({
      id: item.id,
      kind: 'abandoned' as const,
      title: tr('abandoned'),
      at: item.abandonedAt,
      active: false,
      snapshot: snapshotFromEditor(item.editorState) ?? snapshotFromPolicy(item.configuration),
      base: asBase(latestBefore(item.abandonedAt)),
    })),
  ].sort((a, b) => a.kind === 'draft' ? -1 : b.kind === 'draft' ? 1 : b.at.localeCompare(a.at))

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const selected = entries.find(entry => entry.id === selectedId) ?? entries[0]
  const totalPages = Math.ceil(Math.max(workspace.totalVersions, workspace.totalAbandonedDrafts) / HISTORY_PAGE_SIZE)
  if (!selected) return <Text variant="body-sm">{tr('empty')}</Text>

  const changeCountOf = (entry: Entry) => entry.snapshot ? diffSnapshots(entry.base?.snapshot ?? null, entry.snapshot).filter(r => r.changed).length : 0
  const changed = changeCountOf(selected)
  const tag = (entry: Entry) => entry.kind === 'draft' ? <Badge variant="secondary">{t('scopedPolicy.DRAFT')}</Badge> : entry.kind === 'abandoned' ? <Badge variant="outline">{tr('abandoned')}</Badge> : entry.active ? <Badge variant="success">{tr('active')}</Badge> : <Badge variant="outline">{tr('replaced')}</Badge>

  const formatSeconds = (value: number | null) => value === null ? '—' : fill(t('configReview.unitSeconds'), { n: value })
  const formatAttempts = (value: number | null) => value === null ? '—' : fill(t('configReview.unitAttempts'), { n: value })
  const formatWait = (value: number | null) => value === null ? '—' : value === 0 ? t('configReview.unitWaitNone') : fill(t('configReview.unitMinutes'), { n: value })

  const levelKeys = selected.snapshot
    ? KNOWLEDGE_ORDER.filter(level => level in selected.snapshot!.levels || Boolean(selected.base?.snapshot && level in selected.base.snapshot.levels))
    : []

  const levels: ReviewLevelRow[] = selected.snapshot ? levelKeys.map(level => {
    const beforeLevel = selected.base?.snapshot?.levels[level] ?? null
    const afterLevel = selected.snapshot!.levels[level] ?? null
    return {
      key: level,
      label: t('knowledgeLevel.' + level),
      before: beforeLevel ? { count: beforeLevel.count, correct: beforeLevel.correct } : null,
      after: afterLevel ? { count: afterLevel.count, correct: afterLevel.correct } : { count: 0, correct: 0 },
    }
  }) : []

  const timingItems: ReviewTimingItem[] = selected.snapshot ? [
    { key: 'seconds', label: tr('seconds'), before: selected.base?.snapshot ? formatSeconds(selected.base.snapshot.seconds) : null, after: formatSeconds(selected.snapshot.seconds), changed: Boolean(selected.base?.snapshot && selected.base.snapshot.seconds !== selected.snapshot.seconds) },
    { key: 'attempts', label: tr('attempts'), before: selected.base?.snapshot ? formatAttempts(selected.base.snapshot.attempts) : null, after: formatAttempts(selected.snapshot.attempts), changed: Boolean(selected.base?.snapshot && selected.base.snapshot.attempts !== selected.snapshot.attempts) },
    { key: 'wait', label: tr('wait'), before: selected.base?.snapshot ? formatWait(selected.base.snapshot.waitMinutes) : null, after: formatWait(selected.snapshot.waitMinutes), changed: Boolean(selected.base?.snapshot && selected.base.snapshot.waitMinutes !== selected.snapshot.waitMinutes) },
  ] : []

  return <div className="grid gap-4 md:grid-cols-[15.5rem_minmax(0,1fr)] md:items-start">
    <section aria-label={tr('timeline')} className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="border-b border-primary/15 bg-secondary/70 px-3.5 py-2">
        <h3 className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-primary-hover">{tr('timeline')}</h3>
      </div>
      <div className="max-h-[60vh] overflow-y-auto p-2">
        <ol className="space-y-1.5">{entries.map(entry => {
          const entryChanges = changeCountOf(entry)
          const isSelected = entry.id === selected.id
          return <li key={entry.id}>
            <button type="button" aria-pressed={isSelected} disabled={disabled} onClick={() => setSelectedId(entry.id)}
              className={cn('flex w-full items-start gap-2.5 rounded-lg border p-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer',
                isSelected ? 'border-primary bg-secondary/70' : 'border-border bg-card hover:border-primary/40 hover:bg-secondary/30')}>
              <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 rounded-full', entry.active ? 'bg-success' : entry.kind === 'draft' ? 'bg-warning' : entry.kind === 'abandoned' ? 'bg-destructive' : 'bg-muted-foreground')} />
              <span className="min-w-0 flex-1 space-y-0.5">
                <span className="flex flex-wrap items-center gap-1.5">
                  <Text as="span" variant="body-sm" tone="foreground" className="font-semibold">{entry.title}</Text>
                  {tag(entry)}
                </span>
                <Text as="span" variant="caption" className="block">
                  <time dateTime={entry.at}>{new Date(entry.at).toLocaleString(language)}</time>
                </Text>
                {entry.base && <Text as="span" variant="caption" className={cn('block font-medium', entryChanges ? 'text-primary-hover' : 'text-muted-foreground')}>
                  {entryChanges ? tr('changes', { n: entryChanges }) : tr('noChanges')}
                </Text>}
              </span>
            </button>
          </li>
        })}</ol>
      </div>
      {totalPages > 1 && <div className="border-t border-border p-2"><Pagination currentPage={page + 1} totalPages={totalPages} totalItems={Math.max(workspace.totalVersions, workspace.totalAbandonedDrafts)} pageSize={HISTORY_PAGE_SIZE} locale={language} disabled={disabled} onPageChange={value => onPage(value - 1)} /></div>}
    </section>

    <div className="min-w-0">
      {!selected.snapshot
        ? <div className="rounded-lg border border-border bg-card p-4"><Text variant="body-sm">{t('baselineUX.noSnapshot')}</Text></div>
        : <ConfigReview
            key={selected.id}
            label={selected.title}
            title={selected.title}
            titleBadge={tag(selected)}
            summary={selected.base ? `${tr('compare', { name: selected.base.name })} · ${changed ? tr('changes', { n: changed }) : tr('noChanges')}` : tr('firstVersion')}
            baseName={selected.base?.name ?? null}
            levelsTitle={trCfg('questionsTitle')}
            levelColumns={{ level: trCfg('level'), count: trCfg('count'), correct: trCfg('correct') }}
            levels={levels}
            timingTitle={trCfg('timingTitle')}
            timingItems={timingItems}
            changedCount={changed}
            hideNoChangesBanner
          />}
    </div>
  </div>
}
