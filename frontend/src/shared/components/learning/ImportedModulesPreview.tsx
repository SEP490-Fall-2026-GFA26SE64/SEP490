import { PanelLeftClose, PanelLeftOpen } from 'lucide-react'
import { useId, useState } from 'react'
import type { ModuleDocument } from '../../api/moduleAuthoringApi'
import { useTranslation } from '../../i18n/LanguageContext'
import { cn } from '../../lib/utils'
import { lessonBodyWithoutTitle } from '../../lib/lessonBodyWithoutTitle'
import { Button } from '../ui/Button'
import { StatusBadge } from '../ui/StatusBadge'
import { moduleStatusLabel, statusTone } from '../ui/StatusBadge.helpers'
import { DialogBody, DialogFooter } from '../ui/Dialog'
import { Heading } from '../typography/Heading'
import { LearningContentPreview } from './LearningContentPreview'

export function ImportedModulesPreview({ modules, notice, onClose }: { modules: ModuleDocument[]; notice?: string; onClose?: () => void }) {
  const { language } = useTranslation(), vi = language === 'vi'
  const [selected, setSelected] = useState(modules[0]?.id ?? '')
  const [collapsed, setCollapsed] = useState(true), listId = useId()
  const toggleLabel = collapsed ? (vi ? 'Mở rộng danh sách module' : 'Expand module list') : (vi ? 'Thu gọn danh sách module' : 'Collapse module list')
  const current = modules.find(doc => doc.id === selected) ?? modules[0]
  const revision = current?.revisions.at(-1)
  const count = modules.reduce((sum, doc) => sum + (doc.revisions.at(-1)?.payload.content.lessons?.length ?? 0), 0)
  const stateLabel = (state: string | undefined) => moduleStatusLabel(state, vi)
  return <>
    <DialogBody data-import-result tabIndex={undefined} className="space-y-4" aria-label={vi ? 'Module vừa nhập' : 'Imported modules'}>
      <Heading level={3} size="section">{vi ? `Import thành công · ${modules.length} module` : `Import completed · ${modules.length} modules`}</Heading>
      <p role="status" className="text-body-sm text-muted-foreground">{notice || (vi ? 'Đã import. Kiểm tra trạng thái từng module trong danh sách.' : 'Imported. Check each module status in the directory.')}</p>
      {!current ? <p role="status">{vi ? 'Chưa tải được nội dung vừa nhập. Hãy mở lại module từ danh sách.' : 'Imported content is unavailable. Open the modules from the directory.'}</p> : <div className={cn('grid min-w-0 gap-3', collapsed ? 'lg:grid-cols-[4rem_minmax(0,1fr)]' : 'lg:grid-cols-[16rem_minmax(0,1fr)]')}>
        <aside className="min-w-0 self-start rounded-lg border border-border bg-background p-2 lg:sticky lg:top-0">
          <label className="block lg:hidden"><span className="mb-2 block text-body-sm font-semibold">{vi ? 'Module vừa nhập' : 'Imported modules'}</span><select aria-label={vi ? 'Chọn module vừa nhập' : 'Select imported module'} className="h-10 w-full min-w-0 rounded border border-border bg-card px-2" value={current.id} onChange={event => setSelected(event.target.value)}>{modules.map((doc, index) => <option key={doc.id} value={doc.id}>{index + 1}. {doc.revisions.at(-1)?.payload.title}</option>)}</select></label>
          <div className={cn('mb-1 hidden items-center lg:flex', collapsed ? 'justify-center' : 'justify-between pl-3')}>
            {!collapsed && <span className="text-body-sm font-semibold text-foreground">{vi ? 'Danh sách module' : 'Modules'}</span>}
            <Button type="button" size="sm" variant="ghost" className="size-9 shrink-0 p-0" aria-label={toggleLabel} title={toggleLabel} aria-expanded={!collapsed} aria-controls={listId} onClick={() => setCollapsed(!collapsed)}>{collapsed ? <PanelLeftOpen className="size-4" aria-hidden="true" /> : <PanelLeftClose className="size-4" aria-hidden="true" />}</Button>
          </div>
          <nav id={listId} className="hidden max-h-[calc(94dvh-22rem)] space-y-1 overflow-y-auto lg:block" aria-label={vi ? 'Module vừa nhập' : 'Imported modules'}>{modules.map((doc, index) => <Button key={doc.id} variant={doc.id === current.id ? 'secondary' : 'ghost'} className={cn('w-full', collapsed ? 'h-10 px-0 tabular-nums' : 'h-auto min-h-12 justify-start whitespace-normal p-3 text-left [&>span]:min-w-0 [&>span]:whitespace-normal')} aria-label={collapsed ? `${index + 1}. ${doc.revisions.at(-1)?.payload.title}` : undefined} title={collapsed ? doc.revisions.at(-1)?.payload.title : undefined} aria-current={doc.id === current.id ? 'step' : undefined} onClick={() => setSelected(doc.id)}>{collapsed ? index + 1 : <span className="block [overflow-wrap:anywhere]"><span className="block">{index + 1}. {doc.revisions.at(-1)?.payload.title}</span><StatusBadge tone={statusTone(doc.revisions.at(-1)?.state)} className="mt-1">{stateLabel(doc.revisions.at(-1)?.state)}</StatusBadge></span>}</Button>)}</nav>
        </aside>
        <div className="min-w-0 space-y-3"><Heading level={4} size="card">{vi ? 'Xem như học viên' : 'View as learner'}</Heading>{revision && <LearningContentPreview key={`${current.id}:${revision.number}`} lessons={(revision.payload.content.lessons ?? []).map(lesson => lesson.body ? { ...lesson, body: lessonBodyWithoutTitle(lesson.body, lesson.bodyFormat ?? 'HTML', lesson.title) } : lesson)} label={`${revision.payload.title} · ${stateLabel(revision.state)} ${revision.number}`} />}</div>
      </div>}
    </DialogBody>
    <DialogFooter><p className="mr-auto text-caption text-muted-foreground">{modules.length} {vi ? 'module' : 'modules'} · {count} {vi ? 'bài học' : 'lessons'}</p>{onClose && <Button onClick={onClose}>{vi ? 'Về danh sách module' : 'Back to modules'}</Button>}</DialogFooter>
  </>
}
