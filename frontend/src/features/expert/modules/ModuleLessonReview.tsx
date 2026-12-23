import { ChevronLeft, ChevronRight, Maximize2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import type { LearningLesson } from '../../../shared/api/moduleAuthoringApi'
import { LessonBody } from '../../../shared/components/learning/LessonBody'
import { LessonVideo } from '../../../shared/components/learning/LessonVideo'
import { Heading } from '../../../shared/components/typography/Heading'
import { Button } from '../../../shared/components/ui/Button'
import { Dialog, DialogBody, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { Select } from '../../../shared/components/ui/Select'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { lessonBodyWithoutTitle } from '../../../shared/lib/lessonBodyWithoutTitle'
import { lessonShortNames } from '../../../shared/lib/lessonShortNames'
import { cn } from '../../../shared/lib/utils'
import '../../../shared/styles/learningReader.css'
import './importReviewPreview.css'

/** One lesson as a reviewer reads it; the lesson title is shown once even when the body repeats it. */
export function LessonArticle({ lesson, mobile = false, className }: { lesson: LearningLesson; mobile?: boolean; className?: string }) {
  const vi = useTranslation().language === 'vi', title = lesson.title || (vi ? 'Chưa có tiêu đề' : 'Untitled')
  return <article aria-label={title} data-preview-viewport={mobile ? 'mobile' : 'desktop'} className={cn('learning-document-page min-w-0 space-y-4 px-1 py-4 md:px-6', className)}>
    <div className="pb-1"><Heading level={2} size="section" className="[overflow-wrap:anywhere]">{title}</Heading></div>
    {lesson.type !== 'TEXT' ? <LessonVideo lesson={lesson} appearance="lesson" /> : lesson.body?.trim() ? <div className="learner-reading-body"><LessonBody presentation="document" body={lessonBodyWithoutTitle(lesson.body, lesson.bodyFormat ?? 'HTML', lesson.title)} format={lesson.bodyFormat ?? 'HTML'} /></div> : <p role="status" className="text-muted-foreground">{vi ? 'Bài đọc chưa có nội dung.' : 'This reading lesson has no content yet.'}</p>}
  </article>
}

/** Lessons of a submitted revision for L&D review: one bar whatever the number of lessons, a side list in full screen. Read-only: never begins learning or writes progress. */
export function ModuleLessonReview({ lessons, label, moduleTitle }: { lessons: LearningLesson[]; label: string; moduleTitle: string }) {
  const { language } = useTranslation(), vi = language === 'vi', copy = (en: string, vn: string) => vi ? vn : en
  const [selected, setSelected] = useState<string | null>(null), [expanded, setExpanded] = useState(false)
  const top = useRef<HTMLDivElement>(null)
  const current = lessons.find(lesson => lesson.id === selected) ?? lessons[0], index = lessons.indexOf(current)
  if (!current) return <p role="status" className="rounded-lg border border-border bg-muted/20 p-4 text-body-sm text-muted-foreground">{copy('This module has no lessons yet.', 'Module chưa có bài học.')}</p>
  const names = lessonShortNames(lessons.map(lesson => lesson.title || copy('Untitled', 'Chưa có tiêu đề')), moduleTitle)
  const meta = (lesson: LearningLesson) => [lesson.type === 'TEXT' ? copy('Reading', 'Bài đọc') : 'Video', lesson.durationSeconds > 0 && `${Math.ceil(lesson.durationSeconds / 60)} ${copy('min', 'phút')}`].filter(Boolean).join(' · ')
  const open = (id: string) => {
    setSelected(id)
    // Start the new lesson at its beginning when the reader had scrolled past the top.
    const bar = top.current?.firstElementChild
    if (top.current && bar && bar.getBoundingClientRect().top - top.current.getBoundingClientRect().top > 1) top.current.scrollIntoView({ block: 'start' })
  }
  const step = (offset: number, name: string, icon: ReactNode) => <Button size="sm" variant="ghost" className="size-9 shrink-0 p-0" aria-label={name} title={name} disabled={!lessons[index + offset]} onClick={() => open(lessons[index + offset].id)}>{icon}</Button>
  const bar = lessons.length > 1 ? <div className="sticky -top-1 z-10 -mt-1 bg-card py-1"><div className="flex items-center gap-1 rounded-xl bg-muted p-1.5">
    {step(-1, copy('Previous lesson', 'Bài trước'), <ChevronLeft className="size-4" aria-hidden="true" />)}
    <Select size="md" className="min-w-0 flex-1" triggerClassName="text-sm font-semibold" wrapOptions placement="bottom" aria-label={copy('Select lesson', 'Chọn bài học')} value={current.id} onChange={open} options={lessons.map((lesson, position) => ({ value: lesson.id, label: `${position + 1}. ${names[position]}`, description: meta(lesson) }))} />
    {step(1, copy('Next lesson', 'Bài tiếp theo'), <ChevronRight className="size-4" aria-hidden="true" />)}
    <p role="status" className="shrink-0 px-2 text-caption tabular-nums text-muted-foreground"><span className="hidden sm:inline">{meta(current)} · </span><span className="font-semibold text-foreground">{index + 1} / {lessons.length}</span></p>
  </div></div> : <p className="text-caption text-muted-foreground">{meta(current)}</p>
  const article = <div key={current.id} className="learner-reader import-review-reader min-w-0"><LessonArticle lesson={current} className="md:px-2" /></div>
  return <>
    <span className="sr-only">{label} · {copy('Preview — no learning progress is saved', 'Xem thử — không ghi tiến độ học')}</span>
    {!expanded && <>
      <div className="mb-2 hidden justify-end lg:-mt-12 lg:flex"><Button size="sm" variant="outline" className="mr-1 border-primary/40 bg-card font-semibold text-secondary-foreground hover:bg-secondary" leftIcon={<Maximize2 className="size-4" aria-hidden="true" />} onClick={() => setExpanded(true)}>{copy('Full screen', 'Toàn màn hình')}</Button></div>
      <div ref={top} className="min-h-80 space-y-1">
        {bar}
        {article}
        {/* Stacked layouts scroll as one page, so the bar is out of reach at the end of a lesson. */}
        {index < lessons.length - 1 && <div className="flex justify-end border-t border-border pt-3 lg:hidden"><Button size="sm" variant="outline" rightIcon={<ChevronRight className="size-4" aria-hidden="true" />} onClick={() => { open(lessons[index + 1].id); top.current?.scrollIntoView({ block: 'start' }) }}>{copy('Continue to next lesson', 'Đọc bài tiếp theo')}</Button></div>}
      </div>
    </>}
    <Dialog open={expanded} onOpenChange={setExpanded} size="wide" className={cn('h-[94dvh] max-h-[94dvh]', lessons.length > 1 ? 'max-w-7xl' : 'max-w-5xl')} ariaLabel={copy('Lessons, full screen', 'Bài học, toàn màn hình')}>
      <DialogHeader><DialogTitle>{moduleTitle || copy('Lessons', 'Bài học')}</DialogTitle></DialogHeader>
      <div className="flex min-h-0 flex-1 gap-4">
        {lessons.length > 1 && <nav aria-label={copy('Lessons to review', 'Bài học cần duyệt')} className="w-64 shrink-0 space-y-1 overflow-y-auto rounded-xl bg-muted/70 p-1.5">
          {lessons.map((lesson, position) => <button key={lesson.id} type="button" aria-current={lesson.id === current.id ? 'step' : undefined} onClick={() => setSelected(lesson.id)} className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-body-sm text-foreground transition-colors hover:bg-card/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring motion-reduce:transition-none aria-[current=step]:bg-card aria-[current=step]:font-semibold">
            <span className={cn('grid size-6 shrink-0 place-items-center rounded-full text-xs tabular-nums', lesson.id === current.id ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground')}>{position + 1}</span>
            <span className="min-w-0"><span className="block [overflow-wrap:anywhere]">{names[position]}</span><span className="block text-caption font-normal text-muted-foreground">{meta(lesson)}</span></span>
          </button>)}
        </nav>}
        <DialogBody key={current.id} className="min-w-0">{article}</DialogBody>
      </div>
    </Dialog>
  </>
}
