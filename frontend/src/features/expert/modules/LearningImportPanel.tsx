import { ImportReviewPreview } from './ImportReviewPreview'
import { ImportedModulesPreview } from '../../../shared/components/learning/ImportedModulesPreview'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Download, FileArchive } from 'lucide-react'
import * as Popover from '@radix-ui/react-popover'
import { cn } from '../../../shared/lib/utils'
import { moduleRequest, uploadLearningFile, type ImportPreview, type ModuleDocument } from '../../../shared/api/moduleAuthoringApi'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { FileDropzone } from '../../../shared/components/ui/FileDropzone'
import { Card } from '../../../shared/components/ui/Card'
import { Heading } from '../../../shared/components/typography/Heading'
import { DialogBody, DialogFooter } from '../../../shared/components/ui/Dialog'
import { LinearStepper } from '../../../shared/components/ui/LinearStepper'
import { LessonVideo } from '../../../shared/components/learning/LessonVideo'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { useToast } from '../../../shared/hooks/useToast'
import { moduleAuthoringMessage } from '../../../shared/api/moduleAuthoringMessages'

export function LearningImportPanel({ onImported, showHeading = true, onBusyChange, embedded = false, onClose }: { onImported: () => void; showHeading?: boolean; onBusyChange?: (busy: boolean) => void; embedded?: boolean; onClose?: () => void }) {
 const { language } = useTranslation(); const vi = language === 'vi'; const copy = (en: string, vn: string) => vi ? vn : en
 const localizeMessage = (raw: string) => moduleAuthoringMessage(raw, vi)
 const { toast } = useToast()
 const [importedModules, setImportedModules] = useState<ModuleDocument[] | null>(null)
 const [reviewModuleId, setReviewModuleId] = useState<string | null>(null)
 const [preview, setPreview] = useState<ImportPreview | null>(null)
 const [templateMenuOpen, setTemplateMenuOpen] = useState(false)
 const [busy, setBusy] = useState(false), [step, setStep] = useState(0)
 const [fileInfo, setFileInfo] = useState<{ name: string; size: number } | null>(null)
 const [error, setError] = useState(''), [notice, setNotice] = useState('')
 const [played, setPlayed] = useState<Record<string, number>>({})
 const lock = useRef(false), errorRef = useRef<HTMLParagraphElement>(null)
 useEffect(() => { onBusyChange?.(busy); return () => onBusyChange?.(false) }, [busy, onBusyChange])
 useEffect(() => { if (error) errorRef.current?.focus() }, [error])
 const run = async (work: () => Promise<void>) => {
  if (lock.current) return
  lock.current = true; setBusy(true); setError(''); setNotice('')
  try { await work() } catch (e) {
    const msg = e instanceof Error ? e.message : 'Import failed'
    setError(msg)
    toast({
      title: copy('Import Failed', 'Nhập dữ liệu thất bại'),
      description: localizeMessage(msg),
      variant: 'destructive',
      duration: 4000,
    })
  } finally { lock.current = false; setBusy(false) }
 }
 const commit = (submitAfterImport = false) => void run(async () => {
  if (!preview || preview.errors.length || preview.committed) return
  const imported = await moduleRequest<ModuleDocument[]>(`/imports/${preview.id}/commit`, 'POST', { confirmOwnedDuplicates: false })
  setPreview({ ...preview, committed: true })
  const documents = [...imported]
  const submissionErrors: string[] = []
  if (submitAfterImport) {
    for (let index = 0; index < imported.length; index++) {
      const doc = imported[index]
      try {
        documents[index] = await moduleRequest<ModuleDocument>(`/modules/${encodeURIComponent(doc.id)}/actions`, 'POST', { expectedVersion: doc.lockVersion, action: 'submit', feedback: null })
      } catch (e) {
        submissionErrors.push(e instanceof Error ? e.message : copy('Submission could not be confirmed.', 'Chưa xác nhận được kết quả gửi duyệt.'))
      }
    }
  }
  const message = submissionErrors.length
    ? copy(`Import completed. ${imported.length - submissionErrors.length}/${imported.length} submissions confirmed. Check the module list before retrying submission; do not import this batch again.`, `Đã import. Xác nhận gửi duyệt ${imported.length - submissionErrors.length}/${imported.length} module. Kiểm tra danh sách trước khi gửi duyệt lại; không import lại gói này.`) + ` ${submissionErrors[0]}`
    : submitAfterImport
    ? copy('Imported and submitted for review.', 'Đã import và gửi duyệt module.')
    : copy('Imported. Submit the drafts for review.', 'Đã import. Các bản nháp cần được gửi duyệt.')
  setImportedModules(documents); setPreview(null); setStep(0); setNotice(message); setFileInfo(null)
  toast({
    title: submissionErrors.length
      ? copy('Import Completed with Warnings', 'Nhập module có cảnh báo')
      : copy('Import Successful', 'Nhập module thành công'),
    description: message,
    variant: submissionErrors.length ? 'warning' : 'success',
    duration: submissionErrors.length ? 10000 : 3000,
  })
  onImported()
 })
 if (importedModules !== null) return <ImportedModulesPreview modules={importedModules} notice={notice} onClose={onClose} />
 const duplicateRows = preview?.modules.filter(row => row.status === 'DUPLICATE') ?? []
 const newRows = preview?.modules.filter(row => row.status !== 'DUPLICATE') ?? []
 const internalDuplicateErrors = preview?.errors.filter(e => e.reason.includes('Duplicate module in this file') || e.reason.includes('Trùng module trong cùng file')) ?? []
 const invalidErrors = preview?.errors.filter(e => !e.reason.includes('Duplicate module in this file') && !e.reason.includes('Trùng module trong cùng file')) ?? []
 const canContinueImport = Boolean(preview && !preview.errors.length && !preview.committed && newRows.length > 0)
 const Wrapper = embedded ? 'div' : Card
 return <Wrapper className={cn('flex min-h-0 flex-1 flex-col', !embedded && 'max-h-[85dvh] p-4')}>
  {showHeading && <Heading level={2} size="card" className="mb-3">{copy('Import modules and lessons', 'Import module và bài học')}</Heading>}
  <div className="shrink-0 pb-3"><LinearStepper ariaLabel={copy('Import progress', 'Tiến trình nhập')} currentStep={step} steps={[copy('Upload', 'Tải tệp'), copy('Review', 'Kiểm tra'), copy('Confirm', 'Xác nhận')]} /></div>
  <DialogBody key={step} data-import-review={step > 0 || undefined} data-import-confirm={step === 2 || undefined} tabIndex={step > 0 ? undefined : 0} className={cn('px-0.5', step > 0 ? 'space-y-3 py-1' : 'space-y-4 py-2')}>
   {busy && <p role="status" className="text-xs text-muted-foreground">{step === 0 ? copy('Uploading and validating…', 'Đang tải và kiểm tra…') : step === 2 ? copy('Importing batch…', 'Đang import…') : copy('Updating validation…', 'Đang cập nhật kiểm tra…')}</p>}
   {error && <p ref={errorRef} tabIndex={-1} role="alert" className="rounded-lg bg-destructive/5 p-3 text-sm text-destructive">{localizeMessage(error)}</p>}
   {notice && <p role="status" className="rounded-lg bg-success/5 p-3 text-sm text-success">{notice}</p>}
   {step === 0 && <section aria-label={copy('Upload modules', 'Tải tệp module')} className="space-y-4">
    <p className="text-xs leading-relaxed text-muted-foreground">{copy('Download the ZIP template with English and Vietnamese instructions. Fill module.xlsx using one Skill code per module, put Word readings in lesson/ and MP4 videos in video/, then upload the ZIP. The file paths link each lesson automatically. Each import creates new drafts.', 'Tải mẫu ZIP có hướng dẫn tiếng Việt và tiếng Anh. Điền module.xlsx bằng một mã Skill cho mỗi module, đặt bài đọc Word trong lesson/ và video MP4 trong video/, rồi tải ZIP lên. Đường dẫn tệp tự ghép nội dung vào từng bài học. Mỗi lần import tạo bản nháp mới.')}</p>
    <div className="inline-flex items-center rounded-md border border-border shadow-2xs bg-secondary">
      <a
        className={cn(buttonVariants({ variant: 'secondary', size: 'sm' }), 'h-8 rounded-r-none border-r border-border gap-2 font-medium text-primary hover:bg-secondary-hover')}
        href="/api/v1/module-management/imports/template"
        download="module-template.zip"
      >
        <Download className="size-4 shrink-0" aria-hidden="true" />
        <span>{copy('Download ZIP template and bilingual instructions', 'Tải mẫu ZIP và hướng dẫn')}</span>
      </a>
      <Popover.Root open={templateMenuOpen} onOpenChange={setTemplateMenuOpen}>
        <Popover.Trigger asChild>
          <button
            type="button"
            className="flex h-8 items-center justify-center rounded-r-md px-2 text-primary hover:bg-secondary-hover cursor-pointer focus:outline-none focus:ring-1 focus:ring-primary"
            title={copy('Choose template language', 'Chọn ngôn ngữ mẫu')}
            aria-label={copy('Choose template language', 'Chọn ngôn ngữ mẫu')}
          >
            <ChevronDown className="size-3.5" aria-hidden="true" />
          </button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content
            align="end"
            sideOffset={4}
            className="z-50 w-64 rounded-lg border border-border bg-card p-1.5 shadow-md focus:outline-none"
          >
            <div className="flex flex-col gap-1">
              <a
                href="/api/v1/module-management/imports/template"
                download="module-template.zip"
                onClick={() => setTemplateMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <span className="text-sm">🇻🇳</span>
                <div className="text-left">
                  <div className="font-semibold">{copy('Vietnamese template', 'Mẫu Tiếng Việt')}</div>
                  <div className="text-[10px] text-muted-foreground">{copy('module.xlsx + instructions', 'module.xlsx + hướng dẫn tiếng Việt')}</div>
                </div>
              </a>
              <a
                href="/api/v1/module-management/imports/template?lang=en"
                download="module-template-en.zip"
                onClick={() => setTemplateMenuOpen(false)}
                className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <span className="text-sm">🇬🇧</span>
                <div className="text-left">
                  <div className="font-semibold">{copy('English template', 'Mẫu Tiếng Anh')}</div>
                  <div className="text-[10px] text-muted-foreground">{copy('module.xlsx + English instructions', 'module.xlsx + hướng dẫn tiếng Anh')}</div>
                </div>
              </a>
            </div>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
    <div className="space-y-2"><p className="text-xs text-muted-foreground">{copy('ZIP (.zip) containing module.xlsx, lesson/ and video/', 'ZIP (.zip) chứa module.xlsx, lesson/ và video/')}</p><FileDropzone busy={busy} accept=".zip" label={copy('Module import file', 'File import module')} copy={copy} onFile={file => { if (!file.name.toLowerCase().endsWith('.zip')) { setPreview(null); setFileInfo({ name: file.name, size: file.size }); setNotice(''); setReviewModuleId(null); const err = copy('Use the new ZIP template. RAR and standalone Excel are not supported.', 'Dùng mẫu ZIP mới. Không hỗ trợ RAR hoặc Excel đơn lẻ.'); setError(err); toast({ title: copy('Invalid File Format', 'Định dạng tệp không hợp lệ'), description: err, variant: 'destructive', duration: 4000 }); return } setFileInfo({ name: file.name, size: file.size }); setPlayed({}); setReviewModuleId(null); void run(async () => { setPreview(null); const result = await uploadLearningFile<ImportPreview>('/imports', file); setPreview(result); setStep(1) }) }} /></div>
   </section>}
   {preview && step === 2 && <section aria-label={copy('Confirm import', 'Xác nhận import')} className="space-y-1"><Heading level={3} size="card">{copy('Ready to import this batch?', 'Sẵn sàng import gói này?')}</Heading><p className="text-sm">{newRows.length} {copy('new modules will be imported', 'module mới sẽ được nhập')} · {newRows.reduce((total, row) => total + row.lessons.length, 0)} {copy('lessons', 'bài học')}{duplicateRows.length > 0 ? ` (${duplicateRows.length} ${copy('existing skipped', 'trùng được bỏ qua')})` : ''}</p><p className="text-xs leading-relaxed text-muted-foreground">{copy('Create new draft modules with system-generated IDs and all validated lessons. Existing modules are not updated.', 'Tạo module nháp mới với mã do hệ thống sinh và toàn bộ bài học đã kiểm tra. Module hiện có không bị cập nhật.')}</p></section>}
   {fileInfo && <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs"><p className="flex min-w-0 flex-1 basis-48 items-center gap-2 font-medium text-foreground"><FileArchive className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="min-w-0 break-words">{fileInfo.name}</span></p><p className="text-muted-foreground">{new Intl.NumberFormat(vi ? 'vi-VN' : 'en-GB', { maximumFractionDigits: 1 }).format(fileInfo.size / 1024)} KB · {busy ? copy('Processing', 'Đang xử lý') : preview ? copy('Server preview received', 'Đã nhận kết quả kiểm tra') : copy('Selected file', 'Tệp đã chọn')}</p></div>}
   {preview && step > 0 && <>
    <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">{([[copy('New (will import)', 'Mới (sẽ nhập)'), newRows.length, 'text-success'], [copy('Existing (skipped)', 'Trùng hệ thống (bỏ qua)'), duplicateRows.length, 'text-warning'], [copy('In-file duplicates', 'Trùng trong file'), internalDuplicateErrors.length, 'text-destructive'], [copy('Invalid', 'Không hợp lệ'), invalidErrors.length, 'text-destructive']] as const).map(([label, count, tone]) => <div key={label} className="flex items-center justify-between gap-2 rounded-md border border-border bg-card px-2.5 py-1.5"><p className="text-muted-foreground">{label}</p><p className={cn('text-sm font-semibold', tone)}>{count}</p></div>)}</div>
    {step === 1 && <>
     {preview.errors.length > 0 ? <section aria-label={copy('Import validation errors', 'Lỗi kiểm tra import')} className="space-y-2 rounded-lg border border-destructive/20 bg-destructive/5 p-3"><p className="text-sm font-semibold text-destructive">{copy('Import blocked. Resolve every error:', 'Chưa thể import. Cần sửa tất cả lỗi:')}</p><p className="text-xs text-muted-foreground">{copy('All modules are imported together. Correct the reported rows, then upload again or refresh validation.', 'Toàn bộ module được import cùng nhau. Sửa các dòng được báo lỗi, sau đó tải lại hoặc kiểm tra lại.')}</p><ul tabIndex={0} className="max-h-40 space-y-2 overflow-y-auto text-xs">{preview.errors.map((problem, index) => <li key={index} className="break-words"><span className="font-semibold">{problem.moduleId || copy('Batch', 'Gói import')} · {copy('row', 'dòng')} {problem.row}</span><p className="mt-0.5">{localizeMessage(problem.reason)}</p></li>)}</ul></section> : newRows.length === 0 ? <p role="alert" className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">{copy('No new modules to import. Every module in this file already exists on the system.', 'Không có module mới nào để nhập. Tất cả module trong file đã tồn tại trên hệ thống.')}</p> : <p role="status" className="text-xs text-success">{copy('Validation passed. Existing duplicates will be skipped automatically.', 'Kiểm tra hợp lệ. Các module trùng hệ thống sẽ được tự động bỏ qua.')}</p>}
    </>}
     <ul aria-label={copy('Modules in import', 'Module trong gói import')} className="divide-y divide-border rounded-lg border border-border">{preview.modules.map(row => <li key={row.moduleId} className={cn('space-y-1 px-3 text-xs', step === 2 ? 'py-2' : 'py-3')}><div className="flex items-center justify-between gap-2"><p className="min-w-0 break-words text-sm font-medium">{row.module.title}{step === 2 && <span className="whitespace-nowrap text-xs font-normal text-muted-foreground"> · {row.lessons.length} {row.lessons.length === 1 ? copy('lesson', 'bài học') : copy('lessons', 'bài học')}</span>}</p><div className="flex shrink-0 flex-wrap items-center justify-end gap-2"><span className={cn('rounded-full px-2 py-0.5 text-[11px] font-semibold', row.status === 'DUPLICATE' ? 'bg-warning/15 text-warning' : 'bg-success/15 text-success')}>{row.status === 'DUPLICATE' ? copy('Duplicate · Skipped', 'Trùng hệ thống · Bỏ qua') : copy('New', 'Mới')}</span>{step === 1 && <Button size="sm" variant="outline" className="h-7 px-2" disabled={busy} onClick={() => setReviewModuleId(row.moduleId)}>{copy('View as learner', 'Xem như học viên')}</Button>}</div></div>{row.status === 'DUPLICATE' && <p className="break-all text-muted-foreground">{copy('Matches existing module', 'Trùng với module')}: {row.duplicateOf ?? '—'}</p>}</li>)}</ul>
    {step === 1 && <>
     {preview.modules.flatMap(row => row.lessons.filter(lesson => lesson.type === 'VIDEO' && lesson.videoSource !== 'UPLOAD').map(lesson => { const key = `${row.moduleId}:${lesson.id}`; return <div key={key} className="space-y-2 rounded-lg border border-border p-3"><p className="break-words text-xs font-medium">{row.moduleId} · {lesson.title}</p><LessonVideo lesson={lesson} onSample={sample => { if (sample.playing && sample.duration > 0) setPlayed(old => old[key] === sample.duration ? old : { ...old, [key]: sample.duration }) }} /><Button size="sm" variant="outline" disabled={busy || !played[key]} onClick={() => void run(async () => { await moduleRequest('/videos/verify', 'POST', { provider: lesson.videoSource, url: lesson.videoUrl, played: true, durationSeconds: played[key] }); setPreview(await moduleRequest<ImportPreview>(`/imports/${preview.id}`)) })}>{copy('Verify video and refresh validation', 'Kiểm tra video và cập nhật kết quả')}</Button></div> }))}
    </>}
   </>}
  </DialogBody>
  <ImportReviewPreview modules={preview?.modules ?? []} moduleId={step === 1 ? reviewModuleId : null} onSelect={setReviewModuleId} onClose={() => setReviewModuleId(null)} copy={copy} />
  <DialogFooter className="mt-3 flex-wrap sm:justify-between"><div className="flex flex-wrap gap-2">{onClose && <Button size="sm" variant="outline" disabled={busy} onClick={onClose}>{copy('Close', 'Đóng')}</Button>}{step > 0 && <Button size="sm" variant="outline" disabled={busy} onClick={() => setStep(step - 1)}>{copy('Back', 'Quay lại')}</Button>}{preview && step === 1 && <Button size="sm" variant="outline" disabled={busy} onClick={() => { setPreview(null); setFileInfo(null); setStep(0) }}>{copy('Cancel batch', 'Hủy gói')}</Button>}</div><div className="flex flex-wrap gap-2">{step === 0 && preview && <Button size="sm" disabled={busy} onClick={() => setStep(1)}>{copy('Review results', 'Xem kết quả')}</Button>}{step === 1 && preview && <><Button size="sm" variant="outline" disabled={busy || preview.committed} onClick={() => void run(async () => setPreview(await moduleRequest<ImportPreview>(`/imports/${preview.id}`)))}>{copy('Validate again', 'Kiểm tra lại')}</Button><Button size="sm" disabled={busy || !canContinueImport} onClick={() => setStep(2)}>{copy('Continue import', 'Tiếp tục import')}</Button></>}{step === 2 && preview && <><Button size="sm" variant="outline" disabled={busy || !canContinueImport} onClick={() => commit(false)}>{copy('Save draft', 'Lưu bản nháp')}</Button><Button size="sm" disabled={busy || !canContinueImport} onClick={() => commit(true)}>{copy('Submit for review', 'Gửi duyệt')}</Button></>}</div></DialogFooter>
 </Wrapper>
}
