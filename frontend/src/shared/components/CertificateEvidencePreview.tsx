import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useQuery } from '@tanstack/react-query'
import { Check, Copy, Download, ExternalLink, FileText, ImageIcon, Link2, Maximize2, RotateCw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { certificateFilePath, readCertificateFile, type CertificateSubmission } from '../api/certificates'
import { useTranslation } from '../i18n/LanguageContext'
import { cn } from '../lib/utils'
import { InitialPathwayFeedback } from './InitialPathwayFeedback'
import { Text } from './typography/Text'
import { Badge } from './ui/Badge'
import { Button, buttonVariants } from './ui/Button'
import { LoadingCard } from './ui/LoadingCard'

type Evidence = Pick<CertificateSubmission, 'id' | 'evidenceKind' | 'link' | 'filename' | 'mediaType' | 'byteSize'>

export function formatEvidenceSize(bytes: number | null, locale: string) {
  if (bytes === null) return null
  if (bytes < 1024) return `${bytes.toLocaleString(locale)} B`
  if (bytes < 1048576) return `${(bytes / 1024).toLocaleString(locale, { maximumFractionDigits: 1 })} KB`
  return `${(bytes / 1048576).toLocaleString(locale, { maximumFractionDigits: 2 })} MB`
}

function linkHost(link: string) {
  try { return new URL(link).host } catch { return link }
}

/** Manages an object URL for a Blob/File and revokes it cleanly on change or unmount. */
function useBlobUrl(blob: Blob | null | undefined) {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!blob) { setUrl(null); return }
    const objectUrl = URL.createObjectURL(blob)
    setUrl(objectUrl)
    return () => { URL.revokeObjectURL(objectUrl) }
  }, [blob])
  return url
}

/** Inline viewer for submitted certificate evidence: PDF/image render in place with zoom, rotate, fullscreen & download. */
export function CertificateEvidencePreview({
  evidence,
  expert,
  scope,
  className,
  height = 'h-[60vh]',
}: {
  evidence: Evidence
  expert: boolean
  scope: string
  className?: string
  height?: string
}) {
  const { t, language } = useTranslation(), vi = language === 'vi'
  const [copied, setCopied] = useState(false)
  const isFile = !evidence.link
  const file = useQuery({
    queryKey: ['certificates', scope, 'evidenceFile', expert ? 'expert' : 'employee', evidence.id],
    queryFn: ({ signal }) => readCertificateFile(evidence.id, expert, signal),
    enabled: isFile,
    retry: false,
    gcTime: 0,
    staleTime: Infinity,
  })

  if (evidence.link) {
    const copyLink = () => {
      void navigator.clipboard?.writeText(evidence.link!).then(() => {
        setCopied(true)
        window.setTimeout(() => setCopied(false), 2000)
      })
    }
    return <div className={cn('space-y-3 rounded-lg border border-primary/20 bg-secondary/40 p-4', className)}>
      <div className="flex flex-wrap items-center gap-2">
        <Link2 className="size-4 shrink-0 text-primary" />
        <Text variant="body-sm" className="font-semibold text-foreground">{linkHost(evidence.link)}</Text>
        <Badge variant="warning">{vi ? 'Liên kết bên ngoài' : 'External link'}</Badge>
      </div>
      <Text variant="caption" className="block break-all text-foreground/80">{evidence.link}</Text>
      <Text variant="caption" className="block">{vi ? 'Trang bên ngoài thường chặn nhúng trực tiếp; bạn có thể mở hoặc sao chép liên kết để kiểm tra.' : 'External sites usually block embedding; open or copy the link to verify.'}</Text>
      <div className="flex flex-wrap items-center gap-2">
        <a className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'gap-1.5')} href={evidence.link} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={14} />{vi ? 'Mở liên kết' : 'Open link'}
        </a>
        <Button type="button" variant="outline" size="sm" leftIcon={copied ? <Check size={14} className="text-success" /> : <Copy size={14} />} onClick={copyLink}>
          {copied ? (vi ? 'Đã sao chép' : 'Copied') : (vi ? 'Sao chép liên kết' : 'Copy link')}
        </Button>
      </div>
    </div>
  }

  const isPdf = evidence.evidenceKind === 'PDF' || evidence.mediaType === 'application/pdf'
  const size = formatEvidenceSize(evidence.byteSize, language)
  const label = evidence.filename ?? (vi ? 'Tệp minh chứng' : 'Evidence file')
  const typeLabel = isPdf ? 'PDF' : evidence.mediaType === 'image/png' ? 'PNG' : 'JPEG'

  return <EvidenceViewerFrame
    blob={file.data}
    isPending={file.isPending}
    error={file.error ? <div className="w-full max-w-md p-4"><InitialPathwayFeedback error={file.error} busy={file.isFetching} onRetry={() => void file.refetch()} /></div> : null}
    loadingLabel={t('initialPathway.loading')}
    isPdf={isPdf}
    label={label}
    meta={`${typeLabel}${size ? ' · ' + size : ''}`}
    downloadFallbackHref={certificateFilePath(evidence.id, expert)}
    className={className}
    height={height}
  />
}

/** Inline viewer for a locally chosen File before submission (no upload required). */
export function LocalFileEvidencePreview({
  file,
  className,
  height = 'h-[44vh]',
}: {
  file: File
  className?: string
  height?: string
}) {
  const { language } = useTranslation()
  const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name)
  const typeLabel = isPdf ? 'PDF' : /\.png$/i.test(file.name) ? 'PNG' : 'JPEG'
  const size = formatEvidenceSize(file.size, language)

  return <EvidenceViewerFrame
    blob={file}
    isPending={false}
    error={null}
    loadingLabel=""
    isPdf={isPdf}
    label={file.name}
    meta={`${typeLabel}${size ? ' · ' + size : ''}`}
    className={className}
    height={height}
  />
}

function EvidenceViewerFrame({
  blob,
  isPending,
  error,
  loadingLabel,
  isPdf,
  label,
  meta,
  downloadFallbackHref,
  className,
  height,
}: {
  blob: Blob | null | undefined
  isPending: boolean
  error: React.ReactNode
  loadingLabel: string
  isPdf: boolean
  label: string
  meta: string
  downloadFallbackHref?: string
  className?: string
  height: string
}) {
  const { language } = useTranslation(), vi = language === 'vi'
  const url = useBlobUrl(blob)
  const [zoom, setZoom] = useState(100)
  const [rotation, setRotation] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => { setZoom(100); setRotation(0); setFullscreen(false) }, [blob])
  useEffect(() => {
    if (!fullscreen) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        setFullscreen(false)
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [fullscreen])

  const zoomIn = () => setZoom(v => Math.min(250, v + 25))
  const zoomOut = () => setZoom(v => Math.max(50, v - 25))
  const resetView = () => { setZoom(100); setRotation(0) }
  const rotate = () => setRotation(v => (v + 90) % 360)
  const downloadHref = url ?? downloadFallbackHref

  const toolbar = (isOverlay: boolean) => (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-primary/15 bg-secondary/60 px-3 py-2">
      <div className="flex min-w-0 items-center gap-2">
        {isPdf ? <FileText className="size-4 shrink-0 text-primary" /> : <ImageIcon className="size-4 shrink-0 text-primary" />}
        <span className="truncate text-body-sm font-semibold text-foreground" title={label}>{label}</span>
        <span className="shrink-0 text-caption text-muted-foreground">{meta}</span>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        {url && !isPdf && <>
          <Button type="button" variant="ghost" size="icon" className="size-7" disabled={zoom <= 50} onClick={zoomOut} title={vi ? 'Thu nhỏ' : 'Zoom out'} aria-label={vi ? 'Thu nhỏ' : 'Zoom out'}><ZoomOut size={14} /></Button>
          <button type="button" onClick={resetView} title={vi ? 'Đặt lại tỷ lệ 100%' : 'Reset zoom & rotation'} className="rounded px-1.5 py-0.5 text-caption font-semibold tabular-nums text-foreground hover:bg-muted cursor-pointer">{zoom}%</button>
          <Button type="button" variant="ghost" size="icon" className="size-7" disabled={zoom >= 250} onClick={zoomIn} title={vi ? 'Phóng to' : 'Zoom in'} aria-label={vi ? 'Phóng to' : 'Zoom in'}><ZoomIn size={14} /></Button>
          <Button type="button" variant="ghost" size="icon" className="size-7" onClick={rotate} title={vi ? 'Xoay 90°' : 'Rotate 90°'} aria-label={vi ? 'Xoay 90°' : 'Rotate 90°'}><RotateCw size={14} /></Button>
          <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-border" />
        </>}
        {url && !isOverlay && <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-caption" onClick={() => setFullscreen(true)} title={vi ? 'Xem toàn màn hình' : 'Fullscreen'}>
          <Maximize2 size={13} />{vi ? 'Phóng to' : 'Expand'}
        </Button>}
        {downloadHref && <a className={cn(buttonVariants({ variant: 'ghost', size: 'sm' }), 'h-7 gap-1 px-2 text-caption')} href={downloadHref} download={label}>
          <Download size={13} />{vi ? 'Tải xuống' : 'Download'}
        </a>}
        {isOverlay && <Button type="button" variant="outline" size="sm" className="h-7 gap-1 px-2 text-caption" onClick={() => setFullscreen(false)}>
          <X size={14} />{vi ? 'Đóng' : 'Close'}
        </Button>}
      </div>
    </div>
  )

  const viewport = (viewportHeight: string) => (
    <div className={cn('relative flex items-center justify-center overflow-auto bg-muted/70', viewportHeight)}>
      {isPending && <LoadingCard label={loadingLabel} />}
      {error}
      {url && (isPdf
        ? <iframe src={`${url}#toolbar=0&navpanes=0&view=FitH`} title={label} className="size-full border-0 bg-card" />
        : <div className="flex min-h-full min-w-full items-center justify-center p-3">
          <img
            src={url}
            alt={label}
            onDoubleClick={() => setZoom(v => v === 100 ? 150 : 100)}
            style={{ transform: `scale(${zoom / 100}) rotate(${rotation}deg)` }}
            className="max-h-full max-w-full origin-center rounded-md object-contain shadow-sm transition-transform duration-150 cursor-zoom-in"
            title={vi ? 'Nhấn đúp để phóng to/thu nhỏ' : 'Double-click to zoom'}
          />
        </div>)}
    </div>
  )

  return <>
    <div className={cn('overflow-hidden rounded-lg border border-border bg-card', className)} data-testid="certificate-evidence-preview">
      {toolbar(false)}
      {viewport(height)}
    </div>
    {fullscreen && url && createPortal(
      <div role="dialog" aria-modal="true" aria-label={label} className="fixed inset-0 z-[70] flex flex-col bg-overlay/80 p-3 sm:p-6 backdrop-blur-xs">
        <div className="mx-auto flex size-full max-w-7xl flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl">
          {toolbar(true)}
          {viewport('flex-1 min-h-0')}
        </div>
      </div>,
      document.body
    )}
  </>
}
