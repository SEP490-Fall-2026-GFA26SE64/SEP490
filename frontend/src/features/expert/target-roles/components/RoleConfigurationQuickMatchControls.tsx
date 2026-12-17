import * as React from 'react'
import { createPortal } from 'react-dom'
import { Info, Search, SlidersHorizontal, Trash2 } from 'lucide-react'
import { Button } from '../../../../shared/components/ui/Button'
import { Combobox, type ComboboxOption } from '../../../../shared/components/ui/Combobox'
import { Dialog, DialogBody, DialogFooter, DialogHeader, DialogTitle } from '../../../../shared/components/ui/Dialog'
import { Input } from '../../../../shared/components/ui/Input'
import { Text } from '../../../../shared/components/typography/Text'
import { useTranslation } from '../../../../shared/i18n/LanguageContext'
import { RequiredKnowledgePicker } from '../../../manager/target-roles/components/RequiredKnowledgePicker'
import { validRequiredKnowledge } from '../../../manager/target-roles/roleRequirements'

export interface MatchFilters {
  query: string
  department: string
  job: string
  availability: string
}

interface FilterProps {
  initial: MatchFilters
  defaults: MatchFilters
  departmentOptions: ComboboxOption[]
  jobOptions: (department: string) => ComboboxOption[]
  parent?: { value: string; options: ComboboxOption[] }
  onClose: () => void
  onApply: (filters: MatchFilters, parentId?: string) => void
}

export function QuickMatchFilters({ initial, defaults, departmentOptions, jobOptions, parent, onClose, onApply }: FilterProps) {
  const vi = useTranslation().language === 'vi'
  const [draft, setDraft] = React.useState(initial)
  const [parentId, setParentId] = React.useState(parent?.value)
  const title = vi ? 'Tìm và lọc danh mục' : 'Search and filter'
  const availability = [
    { value: 'all', label: vi ? 'Tất cả' : 'All items' },
    { value: 'available', label: vi ? 'Có thể thêm' : 'Available to add' },
    { value: 'added', label: vi ? 'Đã thêm' : 'Added' },
  ]

  return (
    <Dialog open onOpenChange={onClose} ariaLabel={title} closeLabel={vi ? 'Đóng bộ lọc' : 'Close filters'} className="role-config-child role-config-child-filter">
      <DialogHeader className="mb-4">
        <DialogTitle><SlidersHorizontal size={19} />{title}</DialogTitle>
        <Text variant="body-sm" tone="muted">{vi ? 'Tìm trong danh mục và chọn điều kiện phù hợp.' : 'Search the catalog and choose matching criteria.'}</Text>
      </DialogHeader>
      <DialogBody className="space-y-5 p-1">
        <div className="space-y-1.5">
        <label htmlFor="role-match-filter-query" className="block text-sm font-medium">{vi ? 'Từ khóa' : 'Keyword'}</label>
        <Input id="role-match-filter-query" type="search" value={draft.query} onChange={event => setDraft({ ...draft, query: event.target.value })}
          aria-label={vi ? 'Tên hoặc mã' : 'Name or code'} placeholder={vi ? 'Tìm theo tên hoặc mã…' : 'Search by name or code…'} leftIcon={<Search size={16} />}
          onKeyDown={event => { if (event.key === 'Enter') onApply(draft, parentId) }} />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <FilterField label={vi ? 'Phòng ban' : 'Department'} value={draft.department} options={departmentOptions}
            onChange={department => setDraft({ ...draft, department, job: 'all' })} />
          <FilterField label={vi ? 'Chức danh công việc' : 'Job Position'} value={draft.job} options={jobOptions(draft.department)}
            onChange={job => setDraft({ ...draft, job })} />
        </div>
        {parent && <FilterField label="Competency" value={parentId} options={parent.options} onChange={setParentId} />}
        <FilterField label={vi ? 'Trạng thái cấu hình' : 'Configuration status'} value={draft.availability} options={availability}
          onChange={value => setDraft({ ...draft, availability: value })} />
      </DialogBody>
      <DialogFooter className="mt-5 gap-2 sm:justify-between">
        <Button variant="ghost" onClick={() => setDraft(defaults)}>{vi ? 'Xóa lọc' : 'Reset filters'}</Button>
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button variant="outline" onClick={onClose}>{vi ? 'Hủy' : 'Cancel'}</Button>
          <Button onClick={() => onApply(draft, parentId)}>{vi ? 'Áp dụng' : 'Apply filters'}</Button>
        </div>
      </DialogFooter>
    </Dialog>
  )
}

function FilterField({ label, ...props }: { label: string; value?: string; options: ComboboxOption[]; onChange: (value: string) => void }) {
  const id = React.useId()
  const vi = useTranslation().language === 'vi'
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <Combobox {...props} id={id} portalDropdown wrapOptions clearable={false} aria-label={label}
        searchPlaceholder={vi ? 'Tìm trong danh sách…' : 'Search options…'} emptyMessage={vi ? 'Không có kết quả phù hợp.' : 'No matching options.'} />
    </div>
  )
}

interface KnowledgeProps {
  role: string
  levels: string[]
  competency?: string
  skill: string
  initial?: string[]
  editing?: boolean
  disabled: boolean
  onClose: () => void
  onApply: (knowledge: string[]) => void
}

export function QuickMatchKnowledge({ role, levels, competency, skill, initial = [], editing, disabled, onClose, onApply }: KnowledgeProps) {
  const { language, t } = useTranslation()
  const vi = language === 'vi'
  const [knowledge, setKnowledge] = React.useState(initial)
  const title = t('roleKnowledge.requiredLevels')
  const context = [
    { kind: 'role', label: vi ? 'Vị trí' : 'Role', value: role },
    { kind: 'level', label: vi ? 'Cấp bậc' : 'Career level', value: levels.join(', ') },
    ...(competency ? [{ kind: 'competency', label: vi ? 'Năng lực' : 'Competency', value: competency }] : []),
    { kind: 'skill', label: vi ? 'Kỹ năng' : 'Skill', value: skill },
  ]
  return (
    <Dialog open onOpenChange={onClose} ariaLabel={title} closeLabel={vi ? 'Đóng chọn knowledge' : 'Close knowledge selection'} className="role-config-child role-config-child-knowledge">
      <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
      <DialogBody className="space-y-4 p-2">
        <dl className="role-knowledge-context" aria-label={vi ? 'Ngữ cảnh của Skill' : 'Skill context'}>
          {context.map(({ kind, label, value }) => (
            <div key={kind} className="role-knowledge-context-row">
              <dt>{label}</dt>
              <dd><span className="role-match-chip" data-kind={kind}>{value}</span></dd>
            </div>
          ))}
        </dl>
        <RequiredKnowledgePicker value={knowledge} onChange={setKnowledge} className="role-knowledge-picker" />
      </DialogBody>
      <DialogFooter>
        <Button size="sm" variant="ghost" onClick={onClose}>{vi ? 'Hủy' : 'Cancel'}</Button>
        <Button size="sm" disabled={disabled || !validRequiredKnowledge(knowledge)} onClick={() => onApply(knowledge)}>
          {editing ? (vi ? 'Áp dụng' : 'Apply') : (vi ? 'Thêm Skill' : 'Add Skill')}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}

export interface MatchDetails {
  kind: 'competency' | 'skill'
  name: string
  code: string
  description?: string
  metadata?: string
  members?: string[]
}

export function MatchDetailContent({ details }: { details: MatchDetails }) {
  return (
    <div className="role-match-detail-copy space-y-2 text-sm">
      <span className="role-match-chip" data-kind={details.kind}>{details.code}</span>
      <p className="font-semibold">{details.name}</p>
      {details.metadata && <p className="text-muted-foreground">{details.metadata}</p>}
      {details.description && <p>{details.description}</p>}
      {!!details.members?.length && <p className="text-muted-foreground">{details.members.join(' · ')}</p>}
    </div>
  )
}


interface PreviewActions {
  show: (anchor: DOMRect, details: MatchDetails) => void
  leave: () => void
  close: () => void
}

const MatchPreviewContext = React.createContext<PreviewActions | null>(null)

export function QuickMatchPreviews({ suspended, children }: { suspended: boolean; children: React.ReactNode }) {
  const [entry, setEntry] = React.useState<{ anchor: DOMRect; details: MatchDetails }>()
  const [open, setOpen] = React.useState(false)
  const preview = React.useRef<HTMLDivElement>(null)
  const timer = React.useRef<number | undefined>(undefined)
  const clear = React.useCallback(() => window.clearTimeout(timer.current), [])
  const close = React.useCallback(() => { clear(); setOpen(false) }, [clear])
  const actions = React.useMemo<PreviewActions>(() => ({
    show: (anchor, details) => {
      clear()
      // Reuse the visible panel when moving directly between rows.
      if (open) setEntry({ anchor, details })
      else timer.current = window.setTimeout(() => {
        setEntry({ anchor, details })
        setOpen(true)
      }, 135)
    },
    leave: () => {
      clear()
      timer.current = window.setTimeout(close, 150)
    },
    close,
  }), [clear, close, open])

  React.useLayoutEffect(() => {
    const panel = preview.current
    if (!entry || suspended || !panel) return
    const { anchor } = entry
    const gap = 12, inset = 12
    const right = document.documentElement.clientWidth - inset
    const bottom = window.innerHeight - inset
    const width = panel.offsetWidth, height = panel.offsetHeight
    const fitsLeft = anchor.left - gap - width >= inset
    const fitsRight = anchor.right + gap + width <= right
    const left = fitsLeft ? anchor.left - gap - width : fitsRight ? anchor.right + gap : anchor.left
    const top = fitsLeft || fitsRight
      ? anchor.top
      : anchor.bottom + gap + height <= bottom ? anchor.bottom + gap : anchor.top - height - gap
    panel.style.translate = `${Math.max(inset, Math.min(left, right - width))}px ${Math.max(inset, Math.min(top, bottom - height))}px`
  }, [entry, suspended])

  React.useEffect(() => {
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && preview.current?.contains(event.target)) return
      close()
    }
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === 'Escape' || event.key === 'Tab') close() }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('pointerdown', onScroll)
    window.addEventListener('resize', close)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      clear()
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('pointerdown', onScroll)
      window.removeEventListener('resize', close)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [clear, close])

  return (
    <MatchPreviewContext.Provider value={actions}>
      {children}
      {entry && !suspended && createPortal(
        <div ref={preview} aria-hidden="true" data-open={open} data-kind={entry.details.kind} className="role-match-preview"
          onPointerEnter={clear} onPointerLeave={actions.leave}>
          <div className="role-match-preview-content" key={`${entry.details.code}:${entry.details.metadata ?? ''}`}>
            <MatchDetailContent details={entry.details} />
          </div>
        </div>,
        document.body,
      )}
    </MatchPreviewContext.Provider>
  )
}

export function QuickMatchRowName({ details, onOpen }: { details: MatchDetails; onOpen: () => void }) {
  const vi = useTranslation().language === 'vi'
  const preview = React.useContext(MatchPreviewContext)
  return (
    <button type="button" className="role-match-name" aria-label={`${details.name} · ${details.code} · ${vi ? 'Chi tiết' : 'Details'}`}
      onPointerEnter={event => {
        if (event.pointerType === 'mouse') preview?.show(event.currentTarget.getBoundingClientRect(), details)
      }}
      onPointerLeave={() => preview?.leave()}
      onClick={() => { preview?.close(); onOpen() }}>
      <Info size={14} className="shrink-0 text-muted-foreground" />
      <span className="min-w-0 truncate font-medium">{details.name}</span>
      <span className="role-match-chip role-match-code truncate" data-kind={details.kind}>{details.code}</span>
    </button>
  )
}

interface DetailsProps {
  details: MatchDetails
  assigned?: string[]
  editable: boolean
  onRemove: (level: string) => void
  onClose: () => void
}

export function QuickMatchDetails({ details, assigned, editable, onRemove, onClose }: DetailsProps) {
  const vi = useTranslation().language === 'vi'
  const [closing, setClosing] = React.useState(false)
  const requestClose = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) onClose()
    else setClosing(true)
  }
  React.useEffect(() => {
    if (!closing) return
    const timer = window.setTimeout(onClose, 170)
    return () => window.clearTimeout(timer)
  }, [closing, onClose])

  return (
    <Dialog open onOpenChange={requestClose} ariaLabel={details.name} closeLabel={vi ? 'Đóng chi tiết' : 'Close details'}
      containerClassName={closing ? 'role-match-detail-layer is-closing' : 'role-match-detail-layer'}
      className={`role-config-child role-config-child-${details.kind}`}>
      <DialogHeader><DialogTitle>{vi ? 'Chi tiết' : 'Details'} · {details.kind === 'competency' ? 'Competency' : 'Skill'}</DialogTitle></DialogHeader>
      <DialogBody className="space-y-3 p-2">
        <MatchDetailContent details={details} />
        {assigned?.map(level => (
          <div key={level} className="flex items-center justify-between gap-2 border-t border-border pt-2">
            <span className="role-match-chip" data-kind="level">{level}</span>
            <Button size="sm" variant="ghost" disabled={!editable || closing}
              aria-label={`${vi ? 'Gỡ' : 'Remove'} ${details.name} · ${level}`}
              onClick={() => { onRemove(level); requestClose() }} leftIcon={<Trash2 size={14} />}>
              {vi ? 'Gỡ' : 'Remove'}
            </Button>
          </div>
        ))}
      </DialogBody>
    </Dialog>
  )
}
