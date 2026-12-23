import { BookOpen } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import type { CatalogModule, CatalogChoice, ModuleContent } from '../../../shared/api/moduleAuthoringApi'
import { Dialog, DialogBody, DialogHeader, DialogTitle, DialogFooter } from '../../../shared/components/ui/Dialog'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../../../shared/components/ui/Accordion'
import { StatusBadge } from '../../../shared/components/ui/StatusBadge'
import type { StatusTone } from '../../../shared/components/ui/StatusBadge.helpers'
import { Button } from '../../../shared/components/ui/Button'
import { CopyableId } from '../../../shared/components/ui/CopyableId'
import { DetailList } from '../../../shared/components/ui/DetailList'
import { Heading } from '../../../shared/components/typography/Heading'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { LearningContentPreview } from "../../../shared/components/learning/LearningContentPreview"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../../shared/components/ui/Tabs"
import { LearningLessonList } from '../../../shared/components/learning/LearningLessonList'
import { ModuleMarkdown } from '../../../shared/components/ui/ModuleMarkdown'
import { ModuleLessonReview } from './ModuleLessonReview'
import './moduleManagement.css'

export function CatalogModuleDetails({ module, hasHistory, onClose, actions, staff = [], onOpenAuthoring, embedded = false, content, review, authoringLabel, information, history, previewLabel, status, lessonsFirst = false }: { /** Reviewers land on the lessons instead of the record. */ lessonsFirst?: boolean; status?: { tone: StatusTone; label: string }; module: CatalogModule | null; hasHistory: boolean; onClose: () => void; actions?: ReactNode; staff?: CatalogChoice[]; onOpenAuthoring?: () => void; embedded?: boolean; content?: ModuleContent; review?: { by: string | null; at: string | null }; authoringLabel?: string; information?: ReactNode; history?: ReactNode; previewLabel?: string }) {
 const { language } = useTranslation(); const vi = language === 'vi'
 const [tab, setTab] = useState(lessonsFirst ? "learner" : "information")
 const copy = (en: string, vn: string) => vi ? vn : en
 const values: Record<string, string> = { DRAFT: copy('Draft', 'Bản nháp'), ACTIVE: copy('Active', 'Đang hoạt động'), ARCHIVED: copy('Archived', 'Đã lưu trữ'), APPROVED: copy('Approved', 'Đã duyệt'), NEEDS_EXPERT_REVIEW: copy('Not approved', 'Chưa được duyệt'), REJECTED: copy('Changes requested', 'Cần chỉnh sửa'), LESSON_AND_PRACTICE: copy('Lesson and practice', 'Bài học và thực hành'), RESOURCE_GUIDED_PRACTICE: copy('Resource-guided practice', 'Thực hành theo tài liệu'), FOUNDATION: copy('Foundation', 'Nền tảng'), INTERMEDIATE: copy('Intermediate', 'Trung cấp'), ADVANCED: copy('Advanced', 'Nâng cao') }
 const value = (v: string | number | null | undefined) => v == null || v === '' ? '—' : typeof v === 'number' ? new Intl.NumberFormat(vi ? 'vi-VN' : 'en-GB').format(v) : values[v] ?? v
 const person = (id: string | null) => !id ? '—' : staff.find(p => p.id === id)?.name ?? copy('Person unavailable', 'Chưa có thông tin người dùng')
 const fields = (items: [string, string | number | null | undefined][], cols: 1 | 2 | 3 = 2) => <DetailList columns={cols} items={items.map(([label, data]) => ({ label, value: data == null || data === '' ? null : value(data) }))} />
 const body = module && <div className="space-y-5 px-0.5 py-2 text-foreground">
   <section aria-label={copy('Overview', 'Tổng quan')} className="space-y-4 rounded-xl border border-primary/20 bg-secondary/40 p-4 sm:p-5 [&_dd]:text-[length:var(--text-card)] [&_dd]:font-semibold"><Heading level={3} size="subsection" className="text-primary-hover">{copy('Overview', 'Tổng quan')}</Heading>{fields([[copy('Module type', 'Loại module'), module.moduleType], [copy('Duration (minutes)', 'Thời lượng (phút)'), module.duration], [copy('Knowledge level', 'Mức kiến thức'), module.knowledgeLevel], [copy('Catalog version', 'Phiên bản danh mục'), module.metadata.version], [copy('Content version', 'Phiên bản nội dung'), module.contentVersion]], 3)}</section>
   <section aria-label={copy('Skill alignment', 'Liên kết kỹ năng')} className="space-y-3 border-t border-border pt-4"><Heading level={3} size="card">{copy('Skill alignment', 'Liên kết kỹ năng')}</Heading>{!module.teachings.length ? <p className="text-xs text-muted-foreground">{copy('No skills have been mapped yet.', 'Chưa có kỹ năng được liên kết.')}</p> : module.teachings.map((teaching, index) => <div key={`${teaching.skillId}:${index}`} className="rounded-lg border border-border bg-muted/20 p-3"><p className="text-sm font-semibold">{teaching.skillName?.trim() || copy('Skill name unavailable', 'Chưa có tên kỹ năng')}</p><CopyableId code={teaching.skillId} entity={copy('skill ID', 'mã kỹ năng')} vi={vi} /></div>)}{fields([[copy('Skill version', 'Phiên bản kỹ năng'), module.skillVersion]])}</section>
   <section aria-label={copy('Learning content', 'Nội dung học')} className="space-y-2 border-t border-border pt-4"><Heading level={3} size="card">{copy('Learning content', 'Nội dung học')}</Heading>{content ? <>{content.lessons ? <><p className="text-xs text-muted-foreground">{content.lessons.length} {copy('lessons in this revision', 'bài học trong phiên bản này')}</p><LearningLessonList lessons={content.lessons} headingLevel={4} /></> : content.markdown ? <ModuleMarkdown markdown={content.markdown} /> : <p className="text-xs text-muted-foreground">{copy('Lesson data is unavailable for this revision.', 'Chưa có dữ liệu bài học của phiên bản này.')}</p>}</> : <p className="text-xs leading-relaxed text-muted-foreground">{copy('Lesson details are not included in this catalog record. Workspace lessons are available for modules created or imported in this platform.', 'Bản danh mục này không chứa dữ liệu bài học. Có thể xem bài học của module được tạo hoặc nhập vào nền tảng.')}</p>}{onOpenAuthoring && <Button variant="outline" size="sm" onClick={onOpenAuthoring}>{authoringLabel ?? copy('View workspace lessons & history', 'Xem bài học và lịch sử soạn thảo')}</Button>}</section>
   <section aria-label={copy('Review information', 'Thông tin duyệt')} className="space-y-3 border-t border-border pt-4"><Heading level={3} size="card">{copy('Review information', 'Thông tin duyệt')}</Heading>{fields([[copy('Reviewed by', 'Người duyệt'), person(review ? review.by : module.metadata.reviewedBy)], [copy('Reviewed at', 'Thời điểm duyệt'), (review ? review.at : module.metadata.reviewedAt) && Number.isFinite(Date.parse((review ? review.at : module.metadata.reviewedAt)!)) ? new Date((review ? review.at : module.metadata.reviewedAt)!).toLocaleString(vi ? 'vi-VN' : 'en-GB') : null]])}{!hasHistory && <p className="text-xs text-muted-foreground">{copy('No edit history has been recorded for this module.', 'Module này chưa có lịch sử chỉnh sửa được ghi nhận.')}</p>}</section>
   <Accordion><AccordionItem value="technical"><AccordionTrigger>{copy('Technical metadata', 'Thông tin kỹ thuật')}</AccordionTrigger><AccordionContent><div className="space-y-4 pt-2">{fields([[copy('Content location', 'Địa chỉ nội dung'), module.contentUri], [copy('Content format', 'Định dạng nội dung'), module.contentType]])}{module.teachings.map((teaching, index) => <section key={index} className="space-y-2"><p className="text-xs font-semibold">{copy('Skill relationship', 'Quan hệ kỹ năng')} · {teaching.skillId}</p>{fields([[copy('Relationship ID', 'Mã quan hệ'), teaching.metadata.id], [copy('Relationship catalog version', 'Phiên bản danh mục quan hệ'), teaching.metadata.version], [copy('Lifecycle', 'Vòng đời'), teaching.metadata.status], [copy('Review', 'Duyệt'), teaching.metadata.reviewStatus], [copy('Reviewer ID', 'Mã người duyệt'), teaching.metadata.reviewedBy], [copy('Reviewed at', 'Thời điểm duyệt'), teaching.metadata.reviewedAt]])}</section>)}</div></AccordionContent></AccordionItem></Accordion>
  </div>

 const previewLessons = content?.lessons ?? (content?.markdown ? [{
   id: content.id, title: module?.title ?? content.title, type: "TEXT" as const,
   body: content.markdown, bodyFormat: "MARKDOWN" as const,
   durationSeconds: (module?.duration ?? 0) * 60, durationSource: "MANUAL" as const,
   videoSource: null, assetId: null, videoUrl: null,
 }] : null)
 const presentation = <Tabs value={tab} onValueChange={setTab} className="min-w-0">
   <TabsList aria-label={copy("Module detail sections", "Nội dung chi tiết module")} className="mb-3 h-auto flex-wrap">
     {lessonsFirst && <TabsTrigger value="learner">{copy("Lessons", "Bài học")}{previewLessons ? ` (${previewLessons.length})` : ""}</TabsTrigger>}
     <TabsTrigger value="information">{copy("Module information", "Thông tin module")}</TabsTrigger>
     {!lessonsFirst && <TabsTrigger value="learner">{copy("View as learner", "Xem như học viên")}</TabsTrigger>}
     <TabsTrigger value="history">{copy("Version history", "Lịch sử phiên bản")}</TabsTrigger>
   </TabsList>
   <TabsContent value="information" className="space-y-4">{information}{body}</TabsContent>
   <TabsContent value="learner">{previewLessons && content ? lessonsFirst ? <ModuleLessonReview lessons={previewLessons} label={previewLabel ?? ""} moduleTitle={module?.title ?? ""} /> : <LearningContentPreview
     key={`${module?.metadata.id}:${content.id}:${content.contentVersion}`}
     lessons={previewLessons}
     label={previewLabel ?? `${copy("Content version", "Phiên bản nội dung")} ${content.contentVersion} · ${value(module?.metadata.status)}`}
   /> : <p role="status" className="rounded-lg border border-border bg-muted/20 p-4 text-body-sm text-muted-foreground">
     {copy("Lesson data is unavailable for this revision.", "Chưa có dữ liệu bài học của phiên bản này.")}
   </p>}</TabsContent>
   <TabsContent value="history">{history ?? <p className="text-body-sm text-muted-foreground">{copy("No revision history is included in this record.", "Bản ghi này không có dữ liệu lịch sử phiên bản.")}</p>}</TabsContent>
 </Tabs>
 if (embedded) return presentation
 return <Dialog open={module !== null} onOpenChange={open => { if (!open) onClose() }} size="wide" className="module-management-dialog" ariaLabel={copy('Catalog module details', 'Chi tiết module trong danh mục')}>
  <DialogHeader className="border-b border-border pb-4"><DialogTitle className="text-lg font-semibold"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-secondary text-primary"><BookOpen className="size-5" /></span>{module?.title?.trim() || copy('Untitled module', 'Module chưa có tên')}</DialogTitle>{module && <><CopyableId code={module.metadata.id} entity={copy('module ID', 'mã module')} vi={vi} /><div className="flex flex-wrap items-center gap-2 pt-2 text-xs"><span className="text-muted-foreground">{copy('Status', 'Trạng thái')}</span><StatusBadge vi={vi} tone={status?.tone ?? (module.metadata.status === 'ACTIVE' && module.metadata.reviewStatus === 'APPROVED' ? 'published' : module.metadata.reviewStatus === 'REJECTED' ? 'returned' : module.metadata.status === 'DRAFT' ? 'draft' : module.metadata.status === 'ARCHIVED' ? 'archived' : 'pending')}>{status?.label}</StatusBadge></div></>}</DialogHeader>
  <DialogBody>{presentation}</DialogBody>
  <DialogFooter>{actions}<Button variant="outline" size="sm" onClick={onClose}>{copy('Close', 'Đóng')}</Button></DialogFooter>
 </Dialog>
}
