import { BookOpen, ChevronLeft, ChevronRight, Maximize2, Minimize2, Smartphone, Video } from 'lucide-react'
import { useState } from 'react'
import type { ImportPreview } from '../../../shared/api/moduleAuthoringApi'
import { LessonBody } from '../../../shared/components/learning/LessonBody'
import { LessonVideo } from '../../../shared/components/learning/LessonVideo'
import { Heading } from '../../../shared/components/typography/Heading'
import { Button } from '../../../shared/components/ui/Button'
import { Dialog } from '../../../shared/components/ui/Dialog'
import { Select } from '../../../shared/components/ui/Select'
import { cn } from '../../../shared/lib/utils'
import '../../../shared/styles/learningReader.css'
import './importReviewPreview.css'

type PreviewModule = ImportPreview['modules'][number]
type Copy = (en: string, vi: string) => string

function ModuleReader({ module, mobile, expanded, copy }: { module: PreviewModule; mobile: boolean; expanded: boolean; copy: Copy }) {
  const [selected, setSelected] = useState<string | null>(null)
  const { lessons } = module, current = lessons.find(lesson => lesson.id === selected) ?? lessons[0]
  if (!current) return <p role="status" className="p-4 text-body-sm text-muted-foreground">{copy('No lessons to preview.', 'Chưa có bài học để xem thử.')}</p>
  const name = (title: string) => title || copy('Untitled', 'Chưa có tiêu đề')
  return <div className="flex min-h-0 flex-1 flex-col gap-2 md:flex-row">
    <nav aria-label={copy('Preview lessons', 'Danh sách bài xem thử')} className="max-h-40 shrink-0 space-y-1 overflow-y-auto rounded-2xl bg-muted/70 p-2 md:max-h-none md:w-60">
      {lessons.map((lesson, index) => <button key={lesson.id} type="button" aria-current={lesson.id === current.id ? 'step' : undefined} onClick={() => setSelected(lesson.id)} className="flex w-full cursor-pointer items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-body-sm text-foreground transition-colors hover:bg-card/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none aria-[current=step]:bg-card aria-[current=step]:font-medium">
        <span className={cn('grid size-6 shrink-0 place-items-center rounded-full text-xs tabular-nums', lesson.id === current.id ? 'bg-secondary text-secondary-foreground' : 'bg-card text-muted-foreground')}>{index + 1}</span>
        <span className="min-w-0"><span className="block [overflow-wrap:anywhere]">{name(lesson.title)}</span><span className="mt-0.5 flex items-center gap-1 text-caption font-normal text-muted-foreground">{lesson.type === 'TEXT' ? <BookOpen className="size-3.5" aria-hidden="true" /> : <Video className="size-3.5" aria-hidden="true" />}{lesson.type === 'TEXT' ? copy('Reading', 'Bài đọc') : 'Video'}{lesson.durationSeconds > 0 && ` · ${Math.ceil(lesson.durationSeconds / 60)} ${copy('min', 'phút')}`}</span></span>
      </button>)}
    </nav>
    <div key={current.id} tabIndex={0} role="region" aria-label={copy('Lesson content', 'Nội dung bài học')} data-contents={(expanded && !mobile) || undefined} className="learner-reader import-review-reader min-h-0 min-w-0 flex-1 overflow-y-auto focus-visible:outline-none rounded-2xl focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
      <article aria-label={name(current.title)} data-preview-viewport={mobile ? 'mobile' : 'desktop'} className={cn('learning-document-page min-w-0 space-y-4 px-1 py-4 md:px-6', mobile && 'mx-auto min-h-full max-w-[390px] rounded-2xl bg-muted/40 px-4 md:px-4')}>
        <div className="pb-1"><Heading level={2} size="section" className="[overflow-wrap:anywhere]">{name(current.title)}</Heading></div>
        {current.type !== 'TEXT' ? <LessonVideo lesson={current} appearance="lesson" /> : current.body?.trim() ? <div className="learner-reading-body"><LessonBody presentation="document" body={current.body} format={current.bodyFormat ?? 'HTML'} /></div> : <p role="status" className="text-muted-foreground">{copy('This reading lesson has no content yet.', 'Bài đọc chưa có nội dung.')}</p>}
      </article>
    </div>
  </div>
}

/** Read-only learner view of an unconfirmed import: one module picker, one lesson list. Never begins learning or writes progress. */
export function ImportReviewPreview({ modules, moduleId, onSelect, onClose, copy }: { modules: PreviewModule[]; moduleId: string | null; onSelect: (id: string) => void; onClose: () => void; copy: Copy }) {
  const [mobile, setMobile] = useState(false), [expanded, setExpanded] = useState(false)
  const index = modules.findIndex(row => row.moduleId === moduleId), current = modules[index]
  const many = modules.length > 1
  const screenLabel = expanded ? copy('Exit full screen', 'Thu nhỏ') : copy('Full screen', 'Toàn màn hình'), mobileLabel = copy('Phone width', 'Xem cỡ điện thoại')
  const icon = 'size-9 shrink-0 rounded-full p-0'
  const step = (offset: number, label: string, glyph: React.ReactNode) => <Button size="sm" variant="ghost" className={cn(icon, 'bg-card text-primary shadow-sm hover:bg-secondary-hover disabled:text-muted-foreground disabled:shadow-none')} aria-label={label} title={label} disabled={!modules[index + offset]} onClick={() => onSelect(modules[index + offset].moduleId)}>{glyph}</Button>
  return <Dialog open={!!current} onOpenChange={open => { if (!open) onClose() }} size="wide" className={cn('rounded-3xl p-4 sm:p-5', expanded ? 'h-[94dvh] max-h-[94dvh] max-w-[96vw]' : 'h-[calc(100dvh-2rem)] max-w-5xl sm:h-[min(42rem,calc(100dvh-3rem))]')} ariaLabel={copy('Review module preview', 'Xem thử module đang import')} closeLabel={copy('Back to import review', 'Quay lại kiểm tra file')}>
    {current && <>
      <span className="sr-only">{copy('View as learner · Import review · Not yet confirmed · No progress saved', 'Xem như học viên · Kiểm tra file · Chưa xác nhận import · Không lưu tiến độ')}</span>
      <header className="flex shrink-0 items-center gap-1 pb-3 pr-10">
        {many ? <div className="mx-auto flex w-full min-w-0 max-w-xl items-center gap-1 rounded-2xl bg-secondary p-2">{step(-1, copy('Previous module', 'Module trước'), <ChevronLeft className="size-4" aria-hidden="true" />)}
          <div className="min-w-0 flex-1 text-center">
            <Select size="md" triggerClassName="justify-center border-transparent bg-transparent px-1 text-sm font-bold sm:text-lg shadow-none hover:bg-card/70" wrapOptions aria-label={copy('Select module', 'Chọn module')} value={current.moduleId} onChange={onSelect} options={modules.map(row => ({ value: row.moduleId, label: row.module.title }))} />
            <p role="status" className="text-caption font-semibold tabular-nums text-secondary-foreground">Module {index + 1} / {modules.length}</p>
          </div>
          {step(1, copy('Next module', 'Module tiếp theo'), <ChevronRight className="size-4" aria-hidden="true" />)}</div> : <Heading level={2} size="card" className="min-w-0 flex-1 [overflow-wrap:anywhere]">{current.module.title}</Heading>}
        <Button size="sm" variant={mobile ? 'secondary' : 'ghost'} className={cn(icon, 'hidden md:inline-flex')} aria-label={mobileLabel} title={mobileLabel} aria-pressed={mobile} onClick={() => setMobile(!mobile)}><Smartphone className="size-4" aria-hidden="true" /></Button>
        <Button size="sm" variant="ghost" className={cn(icon, 'hidden md:inline-flex')} aria-label={screenLabel} title={screenLabel} onClick={() => setExpanded(!expanded)}>{expanded ? <Minimize2 className="size-4" aria-hidden="true" /> : <Maximize2 className="size-4" aria-hidden="true" />}</Button>
      </header>
      <ModuleReader key={current.moduleId} module={current} mobile={mobile} expanded={expanded} copy={copy} />
    </>}
  </Dialog>
}
