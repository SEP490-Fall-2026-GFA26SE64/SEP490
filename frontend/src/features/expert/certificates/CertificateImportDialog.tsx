import { useRef, useState } from 'react'
import { Award, ChevronDown, Download, FileSpreadsheet, Upload } from 'lucide-react'
import * as Popover from '@radix-ui/react-popover'
import { certificatePreview, submitCertificateImport, type CertificateImportRow } from '../../../shared/api/certificateAuthoringApi'
import { PathwayError } from '../../../shared/api/initialPathway'
import { cn } from '../../../shared/lib/utils'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { Badge } from '../../../shared/components/ui/Badge'
import { Dialog, DialogBody, DialogHeader, DialogTitle, DialogFooter } from '../../../shared/components/ui/Dialog'
import { FileDropzone } from '../../../shared/components/ui/FileDropzone'
import { LinearStepper } from '../../../shared/components/ui/LinearStepper'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { useToast } from '../../../shared/hooks/useToast'
import { importReviewDialogClass } from '../../../shared/components/import/importReviewDialog'
import { CertificateImportPreview } from './CertificateImportPreview'

export function CertificateImportDialog({ onClose, onSubmitted }: { onClose: () => void; onSubmitted: () => void }) {
 const { language, t } = useTranslation(), vi = language === 'vi', copy = (en: string, vn: string) => vi ? vn : en, { toast } = useToast()
 const [step, setStep] = useState(0), [file, setFile] = useState<File | null>(null), [rows, setRows] = useState<CertificateImportRow[]>([])
 const [choices, setChoices] = useState<Record<number, string>>({})
 const [templateMenuOpen, setTemplateMenuOpen] = useState(false), [viewedRow, setViewedRow] = useState<number | null>(null)
 const [busy, setBusy] = useState(false), [error, setError] = useState(''), [uncertain, setUncertain] = useState(false)
 const mutation = useRef(false), key = useRef<string | null>(null)
 const sameScope = (a: CertificateImportRow, b: CertificateImportRow) => Boolean(a.input && b.input && a.input.skillId === b.input.skillId && a.input.knowledgeLevel === b.input.knowledgeLevel)
 const sameContent = (a: CertificateImportRow, b: CertificateImportRow) => sameScope(a, b) && ['name', 'description', 'referenceUrl'].every(k => String(a.input?.[k as 'name'] ?? '').trim() === String(b.input?.[k as 'name'] ?? '').trim())
 const repeat = (r: CertificateImportRow) => rows.some(other => other.row < r.row && !other.error && sameContent(other, r))
 const scopeClash = (r: CertificateImportRow) => rows.some(other => other.row !== r.row && !other.error && sameScope(other, r) && !sameContent(other, r))
 const choice = (r: CertificateImportRow) => r.alreadyExists ? 'keep' : repeat(r) ? 'skip' : choices[r.row] ?? (r.error || r.existing || r.openDraft || scopeClash(r) ? '' : 'import')
 function choose(r: CertificateImportRow, value: string) { setChoices(previous => { const next = { ...previous, [r.row]: value }; if (!r.error) for (const other of rows) if (other.row !== r.row && !other.error && sameScope(other, r)) next[other.row] = value === 'keep' ? 'keep' : 'skip'; return next }) }
 const selected = rows.filter(r => choice(r) === 'import' && !r.error && r.input)
 const isConflict = (r: CertificateImportRow) => !r.alreadyExists && !repeat(r) && !r.error && Boolean(r.openDraft || r.existing || scopeClash(r))
 const invalidRows = rows.filter(r => r.error), conflictRows = rows.filter(isConflict)
 const pending = rows.filter(r => !choice(r)).length
 const alreadyPresent = rows.filter(r => r.alreadyExists || repeat(r)).length
 const listed = [...rows.filter(r => r.error || isConflict(r)), ...rows.filter(r => !r.error && !isConflict(r))]
 const canToggle = (r: CertificateImportRow) => Boolean(!r.error && r.input && !r.alreadyExists && !repeat(r) && !r.openDraft && !r.existing)
 const toggle = (r: CertificateImportRow, className?: string) => <Button size="sm" variant="outline" className={className} disabled={busy} onClick={() => choose(r, choice(r) === 'import' ? 'skip' : 'import')}>{choice(r) === 'import' ? copy('Exclude', 'Loại ra') : copy('Include', 'Thêm vào')}</Button>
 function rowBadge(r: CertificateImportRow): ['success' | 'warning' | 'destructive' | 'outline', string] {
  if (r.error) return choice(r) ? ['outline', copy('Row skipped', 'Đã bỏ qua dòng')] : ['destructive', copy('Invalid row', 'Dòng lỗi')]
  if (r.alreadyExists || repeat(r)) return ['warning', copy('Duplicate · Skipped', 'Trùng · Bỏ qua')]
  if (isConflict(r)) return !choice(r) ? ['destructive', copy('Conflict', 'Xung đột')] : choice(r) === 'import' ? ['success', copy('Use imported', 'Dùng bản trong file')] : ['outline', choice(r) === 'keep' ? copy('Keep existing', 'Giữ bản hiện có') : copy('Excluded', 'Đã loại ra')]
  return choice(r) === 'import' ? ['success', copy('New', 'Mới')] : ['outline', copy('Excluded', 'Đã loại ra')]
 }
 const localError = (message: string) => { const parts = message.split(' / '); return parts.length === 2 ? parts[vi ? 1 : 0] : message }
 function failure(e: unknown) {
  if (e instanceof PathwayError && ['CERTIFICATE_CONFLICT_RELOAD', 'CERTIFICATE_OPEN_DRAFT_EXISTS', 'CERTIFICATE_DRAFT_CHANGED'].includes(e.code)) return copy('The certificate changed. Go back and check the file again to compare the current versions.', 'Chứng chỉ đã thay đổi. Quay lại kiểm tra file để so sánh các phiên bản hiện tại.')
  if (e instanceof PathwayError && ['CERTIFICATE_TEMPLATE_REQUIRED', 'CERTIFICATE_HEADERS_CHANGED'].includes(e.code)) return copy('Download the current template again and keep its sheet and column headers unchanged.', 'Tải lại file mẫu hiện tại và giữ nguyên tên sheet, tên cột.')
  return copy('Unable to complete this action. Check the file or try again.', 'Chưa thể hoàn tất thao tác. Kiểm tra lại file hoặc thử lại.')
 }
 async function preview(targetFile = file) {
  if (!targetFile || mutation.current) return
  if (targetFile.size > 5242880 || !targetFile.name.toLowerCase().endsWith('.xlsx')) {
   setError(copy('Please select a valid .xlsx file up to 5 MB.', 'Vui lòng chọn tệp .xlsx hợp lệ tối đa 5 MB.'))
   return
  }
  mutation.current = true; setBusy(true); setError('')
  try { setRows(await certificatePreview(targetFile)); setChoices({}); key.current = null; setStep(1) } catch (e) { setError(failure(e)) } finally { mutation.current = false; setBusy(false) }
 }
 async function submit() { if (mutation.current || !selected.length) return; mutation.current = true; setBusy(true); setError(''); key.current ??= crypto.randomUUID()
  try { const ids = await submitCertificateImport(selected, key.current); toast({ variant: 'success', description: copy(`${ids.length} certificates submitted to L&D.`, `Đã gửi ${ids.length} chứng chỉ cho L&D duyệt.`) }); onSubmitted(); onClose() }
  catch (e) { const ambiguous = e instanceof PathwayError && e.ambiguous; setUncertain(ambiguous); if (!ambiguous) key.current = null; setError(failure(e)) }
  finally { mutation.current = false; setBusy(false) }
 }

 return <Dialog open onOpenChange={open => { if (!open && !busy && !uncertain) onClose() }} size="wide" className={`module-management-dialog max-w-3xl ${importReviewDialogClass}`} ariaLabel={copy('Import certificates', 'Nhập chứng chỉ')}>
  <DialogHeader className="border-b border-border pb-4 mb-3"><DialogTitle className="text-lg font-semibold"><span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-primary/20 bg-secondary text-primary"><Award className="size-5" /></span>{copy('Import certificates', 'Nhập chứng chỉ')}</DialogTitle></DialogHeader>
  <div className="mb-3 shrink-0">
   <LinearStepper ariaLabel={copy('Import progress', 'Tiến trình nhập')} currentStep={step} steps={[copy('Upload', 'Tải tệp'), copy('Review', 'Kiểm tra'), copy('Confirm', 'Xác nhận')]} />
  </div>
  <DialogBody key={step} data-import-review={step > 0 || undefined} data-import-confirm={step === 2 || undefined} tabIndex={step > 0 ? undefined : 0} className={cn('px-1', step > 0 ? 'space-y-3 py-1' : 'space-y-4 py-2')}>
   {step === 0 && <section aria-label={copy('Certificate import file', 'File nhập chứng chỉ')} className="space-y-4">
    <div>
     <p className="text-sm text-foreground">{copy('Use the downloaded template: pick Skill Codes from the Skills sheet and the Skill Name fills itself. Only the Certificates sheet is imported.', 'Dùng file mẫu tải về: chọn Mã Skill từ sheet Skills, Tên Skill sẽ tự hiện. Hệ thống chỉ nhập sheet Certificates.')}</p>
     <p className="mt-1 text-xs text-muted-foreground">{copy('Excel (.xlsx) · Up to 500 rows / 5 MB. Do not add your own formulas.', 'Excel (.xlsx) · Tối đa 500 dòng / 5 MB. Không tự thêm công thức.')}</p>
    </div>
    <FileDropzone
     busy={busy}
     accept=".xlsx"
     label={copy('Certificate Excel file', 'File Excel chứng chỉ')}
     copy={copy}
     onFile={picked => {
      setFile(picked)
      setError('')
      void preview(picked)
     }}
    />
    {file && <div role="status" className="flex items-start gap-3 rounded-lg border border-border bg-card px-4 py-3">
     <FileSpreadsheet className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
     <div className="min-w-0">
      <p className="break-words text-sm font-medium text-foreground">{file.name}</p>
      <p className="text-xs text-muted-foreground">{(file.size / 1024).toLocaleString(vi ? 'vi-VN' : 'en-GB', { maximumFractionDigits: 1 })} KB</p>
     </div>
    </div>}
    <div className="flex flex-wrap items-center gap-2">
     <span className="mr-auto text-sm text-muted-foreground">{copy('Need the right format?', 'Cần định dạng mẫu?')}</span>
     <div className="inline-flex items-center rounded-md border border-border bg-secondary shadow-2xs">
      <a
       className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'h-8 rounded-r-none border-r border-border gap-2 font-medium text-primary hover:bg-secondary-hover')}
       href={vi ? '/api/v1/expert/certificate-definitions/template' : '/api/v1/expert/certificate-definitions/template?lang=en'}
       download="Certificate_Import_Template.xlsx"
      >
       <Download className="size-3.5 shrink-0" aria-hidden="true" />
       <span>{copy('Excel template', 'Mẫu Excel')}</span>
      </a>
      <Popover.Root open={templateMenuOpen} onOpenChange={setTemplateMenuOpen}>
       <Popover.Trigger asChild>
        <button
         type="button"
         disabled={busy}
         className="flex h-8 items-center justify-center rounded-r-md px-2 text-primary hover:bg-secondary-hover cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50"
         title={copy('Choose template language', 'Chọn ngôn ngữ mẫu')}
         aria-label={copy('Choose template language', 'Chọn ngôn ngữ mẫu')}
        >
         <ChevronDown className="size-3.5" aria-hidden="true" />
        </button>
       </Popover.Trigger>
       <Popover.Portal>
        <Popover.Content align="end" sideOffset={4} className="z-50 w-64 rounded-lg border border-border bg-card p-1.5 shadow-md focus:outline-none">
         <div className="flex flex-col gap-1">
          <a
           href="/api/v1/expert/certificate-definitions/template"
           download="Certificate_Import_Template.xlsx"
           onClick={() => setTemplateMenuOpen(false)}
           className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
          >
           <span className="text-sm">🇻🇳</span>
           <div className="text-left">
            <div className="font-semibold">{copy('Vietnamese template', 'Mẫu Tiếng Việt')}</div>
            <div className="text-[10px] text-muted-foreground">{copy('Certificates + Vietnamese guide', 'Certificates + hướng dẫn tiếng Việt')}</div>
           </div>
          </a>
          <a
           href="/api/v1/expert/certificate-definitions/template?lang=en"
           download="Certificate_Import_Template_EN.xlsx"
           onClick={() => setTemplateMenuOpen(false)}
           className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-muted cursor-pointer"
          >
           <span className="text-sm">🇬🇧</span>
           <div className="text-left">
            <div className="font-semibold">{copy('English template', 'Mẫu Tiếng Anh')}</div>
            <div className="text-[10px] text-muted-foreground">{copy('Certificates + English guide', 'Certificates + hướng dẫn tiếng Anh')}</div>
           </div>
          </a>
         </div>
        </Popover.Content>
       </Popover.Portal>
      </Popover.Root>
     </div>
    </div>
   </section>}
   {step === 2 && <div className="space-y-1"><h3 className="text-base font-semibold text-foreground">{copy(`${selected.length} certificates to submit`, `${selected.length} chứng chỉ sẽ gửi duyệt`)}</h3><p className="text-xs leading-relaxed text-muted-foreground">{copy('Submission creates drafts and sends them to L&D; it does not publish them.', 'Khi xác nhận, hệ thống tạo bản nháp và gửi L&D duyệt; chưa phát hành chứng chỉ.')}</p></div>}
   {step > 0 && <>
    {file && <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs"><p className="flex min-w-0 flex-1 basis-48 items-center gap-2 font-medium text-foreground"><FileSpreadsheet className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="min-w-0 break-words">{file.name}</span></p><p className="text-muted-foreground">{(file.size / 1024).toLocaleString(vi ? 'vi-VN' : 'en-GB', { maximumFractionDigits: 1 })} KB · {copy('Server preview received', 'Đã nhận kết quả kiểm tra')}</p></div>}
    <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">{([[copy('Will be submitted', 'Sẽ gửi duyệt'), selected.length, 'text-success'], [copy('Existing (skipped)', 'Đã có (bỏ qua)'), alreadyPresent, 'text-warning'], [copy('Conflicts', 'Xung đột'), conflictRows.length, 'text-destructive'], [copy('Invalid', 'Không hợp lệ'), invalidRows.length, 'text-destructive']] as const).map(([label, count, tone]) => <div key={label} className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-1.5"><p className="text-muted-foreground">{label}</p><p className={cn('text-sm font-semibold', tone)}>{count}</p></div>)}</div>
   </>}
   {step === 1 && <>
    <p role="status" aria-live="polite" className={cn('text-xs', pending ? 'font-medium text-destructive' : 'text-success')}>{pending ? copy(`Rows that still need a choice: ${pending}. Compare each conflict, and skip invalid rows or correct the file.`, `Còn ${pending} dòng cần xử lý. So sánh từng xung đột, bỏ qua dòng lỗi hoặc sửa file.`) : invalidRows.length || conflictRows.length ? copy('Every issue has been handled. You can continue.', 'Đã xử lý mọi vấn đề. Bạn có thể tiếp tục.') : copy('Check passed. Existing duplicates will be skipped automatically.', 'Kiểm tra hợp lệ. Chứng chỉ trùng sẽ được tự động bỏ qua.')}</p>
    <ul aria-label={copy('Certificates in import', 'Chứng chỉ trong file import')} className="divide-y divide-border rounded-lg border border-border">{listed.map(r => {
     const [variant, label] = rowBadge(r), conflict = isConflict(r), changed = conflict && Boolean(r.openDraft || r.existing)
     return <li key={r.row} className="flex flex-wrap items-center gap-2 p-3 text-xs">
      <div className="min-w-0 basis-full space-y-1 sm:flex-1 sm:basis-0"><p className="break-words text-sm font-medium">{r.input?.name || `${copy('Row', 'Dòng')} ${r.row}`}</p>
       {r.error ? <p role="alert" className="break-words text-destructive">{r.input?.name && `${copy('Row', 'Dòng')} ${r.row} · `}{localError(r.error)}</p> : conflict && <p className="text-muted-foreground">{copy('Row', 'Dòng')} {r.row} · {changed ? copy('Same Skill and level, different content', 'Cùng kỹ năng và mức, khác nội dung') : copy('Another row uses the same Skill and level', 'Dòng khác dùng cùng kỹ năng và mức')}</p>}</div>
      <div className="flex flex-wrap items-center gap-2 sm:shrink-0"><Badge variant={variant}>{label}</Badge>
       {r.error && <Button size="sm" variant="outline" className="h-7 px-2" disabled={busy} onClick={() => choose(r, choice(r) === 'skip' ? '' : 'skip')}>{choice(r) === 'skip' ? copy('Undo skip', 'Hoàn tác') : copy('Skip invalid row', 'Bỏ qua dòng lỗi')}</Button>}
       {canToggle(r) && toggle(r, 'h-7 px-2')}
       {r.input && <Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setViewedRow(r.row)}>{changed ? copy('Compare and choose', 'So sánh và chọn') : copy('View certificate', 'Xem chứng chỉ')}</Button>}</div>
     </li>
    })}</ul>
   </>}
   {step === 2 && <ul aria-label={copy('Certificates to submit', 'Chứng chỉ sẽ gửi duyệt')} className="divide-y divide-border rounded-lg border border-border">{selected.map(r => <li key={r.row} className="flex flex-wrap items-center gap-2 px-3 py-2 text-xs">
     <div className="min-w-0 basis-full space-y-0.5 sm:flex-1 sm:basis-0"><p className="break-words text-sm font-medium text-foreground">{r.input!.name}</p><p className="break-words text-muted-foreground">{r.skillName} · {t('knowledgeLevel.' + r.input!.knowledgeLevel)}</p></div>
     <div className="flex flex-wrap items-center gap-2 sm:shrink-0"><Badge variant="success">{r.openDraft || r.existing ? copy('Replacement', 'Bản thay thế') : copy('New', 'Mới')}</Badge><Button size="sm" variant="outline" className="h-7 px-2" onClick={() => setViewedRow(r.row)}>{copy('View certificate', 'Xem chứng chỉ')}</Button></div>
    </li>)}</ul>}
   {error && <p role="alert" className="rounded-lg border border-destructive/30 p-3 text-destructive">{error}</p>}{uncertain && <p role="status" className="text-sm text-foreground">{copy('The result is uncertain. Retry this same submission to avoid duplicates.', 'Chưa xác định được kết quả. Gửi lại đúng yêu cầu này để tránh tạo trùng.')}</p>}
  </DialogBody>
  <DialogFooter className="mt-3 pt-3"><Button variant="outline" disabled={busy || uncertain} onClick={onClose}>{copy('Cancel', 'Hủy')}</Button>{step > 0 && <Button variant="outline" disabled={busy || uncertain} onClick={() => { setStep(s => s - 1); setError('') }}>{copy('Back', 'Quay lại')}</Button>}
   {step === 0 ? <Button disabled={!file || file.size > 5242880 || !file.name.toLowerCase().endsWith('.xlsx')} isLoading={busy} onClick={() => void preview()}><Upload size={16} />{copy('Check file', 'Kiểm tra file')}</Button> : step === 1 ? <Button disabled={busy || rows.some(r => !choice(r))} onClick={() => { if (!selected.length) onClose(); else setStep(2) }}>{selected.length ? copy(`Review ${selected.length} certificates`, `Xem lại ${selected.length} chứng chỉ`) : copy('Finish — nothing new to import', 'Hoàn tất — không có nội dung mới')}</Button> : <Button isLoading={busy} disabled={!selected.length} onClick={() => void submit()}>{uncertain ? copy('Retry same submission', 'Gửi lại yêu cầu') : copy(`Submit for review (${selected.length})`, `Gửi duyệt (${selected.length})`)}</Button>}
  </DialogFooter>
  <CertificateImportPreview rows={step === 2 ? selected : listed} readOnly={step === 2} rowNumber={step > 0 ? viewedRow : null} onSelect={setViewedRow} onClose={() => setViewedRow(null)} choice={choice} onChoose={choose} busy={busy} copy={copy} action={r => r.error ? <p role="alert" className="text-body-sm text-destructive">{localError(r.error)}</p> : <div className="flex flex-wrap items-center justify-between gap-3"><p role="status" className="text-body-sm text-muted-foreground">{!canToggle(r) ? copy('Identical content already exists, so this certificate is skipped.', 'Nội dung giống hệt đã có nên chứng chỉ này được bỏ qua.') : choice(r) === 'import' ? copy('This certificate will be submitted for review.', 'Chứng chỉ này sẽ được gửi duyệt.') : choice(r) ? copy('Excluded. This certificate will not be submitted.', 'Đã loại ra. Chứng chỉ này sẽ không được gửi duyệt.') : copy('Another row in this file uses the same Skill and level. Include one of them.', 'Dòng khác trong file dùng cùng kỹ năng và mức kiến thức. Chọn thêm một trong các dòng này.')}</p>{canToggle(r) && toggle(r)}</div>} />
 </Dialog>
}
