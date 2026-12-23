import { type ReactNode } from 'react'
import type { CatalogChoice, ModuleDocument } from '../../../shared/api/moduleAuthoringApi'
import { DialogBody } from '../../../shared/components/ui/Dialog'
import { Accordion, AccordionItem, AccordionTrigger, AccordionContent } from '../../../shared/components/ui/Accordion'
import { Archive, PenLine, Send, Upload } from 'lucide-react'
import { DetailList } from '../../../shared/components/ui/DetailList'
import { CatalogModuleDetails } from './CatalogModuleDetails'
import { approvalRequest, releasedComparison } from './moduleApprovalPresentation'

type Copy = (en: string, vi: string) => string
export function ModuleApprovalReview({ doc, staff, person, formatTime, labels, history, copy }: {
  doc: ModuleDocument; staff: CatalogChoice[]; person: (id: string | null | undefined) => string
  formatTime: (date: string | null | undefined) => string; labels: Record<string,string>; history: ReactNode; copy: Copy
}) {
  const request=approvalRequest(doc), revision=request.revision, released=releasedComparison(doc)
  const RequestIcon=request.archive?Archive:Upload
  const submission=[
    {label:copy('Submitted by','Người gửi'),value:person(request.event?.actorId)},
    {label:copy('Requested at','Thời điểm gửi'),value:formatTime(request.event?.occurredAt)},
  ]
  const authoring=[
    {label:copy('Responsible Expert','Expert phụ trách'),value:person(doc.responsibleExpertId ?? doc.createdBy)},
    {label:copy('Last editor','Người sửa cuối'),value:person(revision.editedBy)},
    {label:copy('Last edited at','Thời điểm sửa cuối'),value:formatTime(revision.editedAt)},
  ]
  const group=(icon:ReactNode,title:string,items:typeof submission)=><div className="min-w-0 space-y-3"><h4 className="flex items-center gap-1.5 text-[length:var(--text-body-sm)] font-semibold text-foreground">{icon}{title}</h4><DetailList items={items} /></div>
  return <DialogBody className="space-y-4 py-1">
    <CatalogModuleDetails lessonsFirst module={revision.payload} content={revision.payload.content}
      review={{by:revision.decidedBy,at:revision.decidedAt}} embedded
      hasHistory={doc.history.length>0} onClose={()=>{}} staff={staff}
      previewLabel={`${copy("Reviewing revision", "Phiên bản đang xem")} ${revision.number} · ${labels[revision.state] ?? revision.state}`}
      information={<>
        <section aria-label={copy('Request overview','Tổng quan yêu cầu')} className="overflow-hidden rounded-lg border border-border bg-card">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/60 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-muted-foreground">{copy('Request','Yêu cầu')}</p>
              <p className="mt-0.5 flex items-center gap-2 text-[length:var(--text-card)] font-semibold text-foreground"><RequestIcon aria-hidden="true" className="size-4 shrink-0 text-primary" />{request.archive?copy('Archive module','Lưu trữ module'):copy('Publish revision','Phát hành phiên bản')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-[length:var(--text-caption)]">
              <span className="rounded-full border border-primary/30 bg-card px-2.5 py-0.5 font-semibold text-primary">{copy('Revision','Phiên bản')} {revision.number}</span>
              <span className="rounded-full border border-border bg-card px-2.5 py-0.5 text-muted-foreground">{doc.releasedRevision==null?copy('Never released','Chưa từng phát hành'):copy(`Released: revision ${doc.releasedRevision}`,`Đang phát hành: phiên bản ${doc.releasedRevision}`)}</span>
            </div>
          </div>
          <div className="grid gap-5 p-4 md:grid-cols-2">
            {group(<Send aria-hidden="true" className="size-3.5 text-primary" />,copy('Submission','Thông tin gửi duyệt'),submission)}
            {group(<PenLine aria-hidden="true" className="size-3.5 text-primary" />,copy('Authoring','Thông tin soạn thảo'),authoring)}
          </div>
          {request.event?.detail?.trim() && <div className="border-t border-border px-4 py-3"><p className="text-[length:var(--text-eyebrow)] font-bold uppercase tracking-wide text-muted-foreground">{copy('Request note', 'Ghi chú yêu cầu')}</p><p className="mt-1 whitespace-pre-wrap break-words text-[length:var(--text-body-sm)] text-foreground">{request.event.detail}</p></div>}
        </section>
        {revision.feedback?.trim() && <section aria-label={copy('Recorded revision feedback','Phản hồi đã ghi nhận')} className="space-y-1 rounded-lg bg-muted/30 p-3"><h3 className="text-xs font-semibold">{copy('Recorded revision feedback','Phản hồi đã ghi nhận')}</h3><p className="whitespace-pre-wrap break-words text-sm">{revision.feedback}</p></section>}
        {request.retry&&<p role="status" className="rounded-lg bg-warning/10 p-3 text-xs">{copy('This approved operation is waiting for projection. Retry uses the existing publication workflow.', 'Thao tác đã duyệt đang chờ đồng bộ. Thử lại sử dụng quy trình phát hành hiện tại.')}</p>}
      </>}
      history={<div className="space-y-5">
        <section aria-label={copy('Released revision comparison','Đối chiếu phiên bản đã phát hành')} className="space-y-3"><h3 className="text-base font-semibold">{copy('Compare with released revision','Đối chiếu bản đã phát hành')}</h3>{released&&released.number!==revision.number?<>
          <p className="text-xs text-muted-foreground">{copy(`Released revision ${released.number} → requested revision ${revision.number}. Inspect the recorded snapshots below; no changes are inferred from missing data.`, `Bản đã phát hành ${released.number} → bản yêu cầu ${revision.number}. Đối chiếu các bản ghi bên dưới; không suy diễn khi thiếu dữ liệu.`)}</p>
          <dl className="space-y-2 text-xs">{[
            [copy('Title','Tên module'),released.payload.title,revision.payload.title],
            [copy('Module type','Loại module'),labels[released.payload.moduleType]??released.payload.moduleType,labels[revision.payload.moduleType]??revision.payload.moduleType],
            [copy('Duration (minutes)','Thời lượng (phút)'),String(released.payload.duration),String(revision.payload.duration)],
            [copy('Knowledge level','Mức kiến thức'),labels[released.payload.knowledgeLevel??'']??released.payload.knowledgeLevel??'—',labels[revision.payload.knowledgeLevel??'']??revision.payload.knowledgeLevel??'—'],
          ].map(([label,oldValue,newValue])=><div key={label} className="grid grid-cols-2 gap-2 rounded-lg border border-border p-3"><dt className="col-span-2 font-medium">{label}{oldValue!==newValue&&<span className="ml-2 text-primary">{copy('Changed','Đã đổi')}</span>}</dt><dd className="min-w-0 break-words text-muted-foreground"><span className="block text-[11px]">{copy('Released','Đã phát hành')}</span>{oldValue}</dd><dd className="min-w-0 break-words"><span className="block text-[11px] text-muted-foreground">{copy('Requested','Đang yêu cầu')}</span>{newValue}</dd></div>)}</dl>
          <Accordion><AccordionItem value="released"><AccordionTrigger>{copy('View released content snapshot','Xem nội dung bản đã phát hành')}</AccordionTrigger><AccordionContent><CatalogModuleDetails module={released.payload} content={released.payload.content} review={{by:released.decidedBy,at:released.decidedAt}} embedded hasHistory={true} onClose={()=>{}} staff={staff} /></AccordionContent></AccordionItem></Accordion>
        </>:<p className="text-xs text-muted-foreground">{doc.releasedRevision==null?copy('No released revision exists for comparison.','Chưa có phiên bản đã phát hành để đối chiếu.'):released?.number===revision.number?copy('This request concerns the currently released revision.','Yêu cầu này áp dụng cho chính phiên bản đang phát hành.'):copy('The released revision snapshot is unavailable.','Không có bản ghi nội dung của phiên bản đã phát hành.')}</p>}</section>
        {history}
        <Accordion>{[...doc.revisions].reverse().filter(item=>item.number!==revision.number).map(item=><AccordionItem key={item.number} value={String(item.number)}><AccordionTrigger>{copy('Historical revision','Phiên bản trước')} {item.number} · {labels[item.state]??item.state}</AccordionTrigger><AccordionContent><p className="mb-2 text-xs text-muted-foreground">{copy('Edited by','Người sửa')}: {person(item.editedBy)} · {formatTime(item.editedAt)}</p>{item.feedback&&<p className="mb-3 text-xs">{item.feedback}</p>}<CatalogModuleDetails module={item.payload} content={item.payload.content} review={{by:item.decidedBy,at:item.decidedAt}} embedded hasHistory={true} onClose={()=>{}} staff={staff}/></AccordionContent></AccordionItem>)}</Accordion>
      </div>}
    />
  </DialogBody>
}
