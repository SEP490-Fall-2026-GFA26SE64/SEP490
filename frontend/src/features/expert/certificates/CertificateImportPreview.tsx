import type { ReactNode } from 'react'
import type { CertificateImportRow } from '../../../shared/api/certificateAuthoringApi'
import { ImportPreviewPicker } from '../../../shared/components/import/ImportPreviewPicker'
import { Dialog, DialogBody } from '../../../shared/components/ui/Dialog'
import { cn } from '../../../shared/lib/utils'
import { CertificateFacts } from './CertificateFacts'
import { CertificateScope } from './CertificateScope'

type Copy = (en: string, vi: string) => string

/** One imported certificate at a time. A changed certificate is compared with the existing one, and the reviewer picks a version here. */
export function CertificateImportPreview({ rows, rowNumber, onSelect, onClose, choice, onChoose, busy, readOnly = false, action, copy }: { rows: CertificateImportRow[]; rowNumber: number | null; onSelect: (row: number) => void; onClose: () => void; choice: (row: CertificateImportRow) => string; onChoose: (row: CertificateImportRow, value: string) => void; busy: boolean; /** On Confirm: show only what will be submitted, with nothing to change. */ readOnly?: boolean; action: (row: CertificateImportRow) => ReactNode; copy: Copy }) {
  const viewable = rows.filter(row => row.input), current = viewable.find(row => row.row === rowNumber)
  const previous = current && !readOnly && !current.alreadyExists ? current.openDraft?.input ?? current.existing : null
  const changes = previous && current?.input ? ([['name', copy('Certificate name', 'Tên chứng chỉ')], ['description', copy('Description', 'Mô tả')], ['referenceUrl', copy('Reference URL', 'Liên kết tham chiếu')]] as const).filter(([key]) => String(previous[key] ?? '').trim() !== String(current.input![key] ?? '').trim()).map(([, label]) => label) : []
  return <Dialog open={!!current} onOpenChange={open => { if (!open) onClose() }} size="wide" className="min-h-[22rem] max-w-3xl rounded-3xl p-4 sm:p-5" ariaLabel={copy('Review certificate', 'Xem chứng chỉ đang import')} closeLabel={readOnly ? copy('Back to confirmation', 'Quay lại xác nhận') : copy('Back to import review', 'Quay lại kiểm tra file')}>
    {current?.input && <>
      <header className={cn('flex shrink-0 items-center pb-3 pr-10', viewable.length > 1 && 'sm:pl-10')}><ImportPreviewPicker items={viewable.map(row => ({ id: String(row.row), label: row.input!.name }))} value={String(current.row)} onSelect={id => onSelect(Number(id))} unit={copy('Certificate', 'Chứng chỉ')} labels={{ previous: copy('Previous certificate', 'Chứng chỉ trước'), next: copy('Next certificate', 'Chứng chỉ tiếp theo'), select: copy('Select certificate', 'Chọn chứng chỉ') }} /></header>
      <DialogBody key={current.row} tabIndex={undefined} className="space-y-4 px-1 py-2">
        <CertificateScope skillName={current.skillName} knowledgeLevel={current.input.knowledgeLevel} />
        {previous ? <>
          <div className="space-y-1"><p className="text-body-sm font-semibold text-foreground">{copy('Same Skill and level, different content. Choose one version.', 'Cùng kỹ năng và mức kiến thức nhưng khác nội dung. Chọn một phiên bản.')}</p><p className="text-body-sm font-medium text-primary">{copy('Changed fields: ', 'Các trường thay đổi: ')}{changes.join(', ')}</p><p className="text-body-sm text-muted-foreground">{current.openDraft ? copy('Replacing this pending certificate creates a new revision for L&D to review.', 'Thay bản đang chờ duyệt sẽ tạo phiên bản nội dung mới để L&D xem lại.') : copy('Existing pathways keep the original certificate. The replacement applies to new pathways after approval and publication.', 'Lộ trình đã tạo giữ chứng chỉ gốc. Bản thay thế áp dụng cho lộ trình mới sau khi được duyệt và phát hành.')}</p></div>
          <div className="grid gap-3 md:grid-cols-2">{(['keep', 'import'] as const).map(value => <section key={value} className={cn('flex min-w-0 flex-col gap-4 rounded-2xl p-4', choice(current) === value ? 'bg-secondary ring-2 ring-primary' : 'bg-muted/60')}>
            <label className="flex cursor-pointer items-start gap-2 text-body-sm font-semibold text-foreground"><input type="radio" className="mt-1 accent-primary" name={`row-${current.row}`} checked={choice(current) === value} disabled={busy} onChange={() => onChoose(current, value)} />{value === 'keep' ? copy('Keep existing', 'Giữ bản hiện có') : copy('Use imported and submit for review', 'Dùng bản trong file và gửi duyệt')}</label>
            <CertificateFacts input={value === 'keep' ? { ...previous, description: previous.description ?? '' } : current.input!} skillName={current.skillName} version={value === 'keep' ? String(current.openDraft?.revision ?? current.existing?.version ?? '') : undefined} versionLabel={current.openDraft ? copy('Content revision', 'Phiên bản nội dung') : copy('Published version', 'Phiên bản đã phát hành')} hideName={previous.name.trim() === current.input!.name.trim()} hideSkill />
          </section>)}</div>
        </> : <><div className="rounded-2xl bg-muted/60 p-4 sm:p-5"><CertificateFacts input={current.input} skillName={current.skillName} hideName hideSkill /></div>{!readOnly && action(current)}</>}
      </DialogBody>
    </>}
  </Dialog>
}
