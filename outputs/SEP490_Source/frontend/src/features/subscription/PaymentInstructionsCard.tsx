import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { Building2, Check, Copy, Hourglass, Landmark, ScanLine, Smartphone, TriangleAlert } from 'lucide-react'
import { Card, CardContent } from '../../shared/components/ui/Card'
import { Progress } from '../../shared/components/ui/Progress'
import { cn } from '../../shared/lib/utils'
import { useCopy } from './SubscriptionFeedback.helpers'
import type { Order, PaymentInstructions } from './subscriptionApi'

/** Static NAPAS BIN directory for display only; unknown BINs fall back to a neutral label. */
const BANKS: Record<string, string> = {
  '970400': 'Saigonbank', '970403': 'Sacombank', '970405': 'Agribank', '970406': 'DongA Bank', '970407': 'Techcombank',
  '970409': 'Bac A Bank', '970412': 'PVcomBank', '970414': 'OceanBank', '970415': 'VietinBank', '970416': 'ACB',
  '970418': 'BIDV', '970419': 'NCB', '970421': 'VRB', '970422': 'MB Bank', '970423': 'TPBank', '970424': 'Shinhan Bank',
  '970425': 'ABBANK', '970426': 'MSB', '970427': 'VietABank', '970428': 'Nam A Bank', '970429': 'SCB', '970430': 'PG Bank',
  '970431': 'Eximbank', '970432': 'VPBank', '970433': 'VietBank', '970436': 'Vietcombank', '970437': 'HDBank',
  '970438': 'BaoViet Bank', '970440': 'SeABank', '970441': 'VIB', '970443': 'SHB', '970448': 'OCB', '970449': 'LPBank',
  '970452': 'KienlongBank', '970454': 'Viet Capital Bank',
}
const bankName = (bin: string) => BANKS[bin] ?? `Bank (BIN ${bin})`

const money = (value: number) => `${value.toLocaleString('vi-VN')} VND`
function remaining(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(total / 60), seconds = total % 60
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
}

function CopyField({ label, value, display, emphasis, note }:
  { label: string; value: string; display?: string; emphasis?: boolean; note?: string }) {
  const c = useCopy()
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)
  useEffect(() => () => window.clearTimeout(timer.current), [])
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(() => setCopied(false), 1800)
    } catch { setCopied(false) }
  }
  return <div className={cn('group flex items-center justify-between gap-3 rounded-xl border px-4 py-3 transition-colors',
    emphasis ? 'border-primary/30 bg-secondary/60' : 'border-border bg-card hover:bg-muted/40')}>
    <div className="min-w-0">
      <dt className="text-caption text-muted-foreground">{label}</dt>
      <dd className={cn('break-all font-semibold', emphasis ? 'text-[length:var(--text-subsection)] text-primary' : 'text-body')}>{display ?? value}</dd>
      {note && <p className="mt-1 flex items-center gap-1.5 text-caption text-muted-foreground"><TriangleAlert size={13} className="text-warning" aria-hidden="true" />{note}</p>}
    </div>
    <button type="button" onClick={() => void copy()} aria-label={`${c('Copy', 'Sao chép')} ${label}`}
      className={cn('relative flex size-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
        copied ? 'border-success/40 bg-success/10 text-success' : 'border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-primary')}>
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={copied ? 'done' : 'copy'} initial={{ scale: 0.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.4, opacity: 0 }} transition={{ duration: 0.15 }}>
          {copied ? <Check size={17} aria-hidden="true" /> : <Copy size={17} aria-hidden="true" />}
        </motion.span>
      </AnimatePresence>
      <span className="sr-only" role="status">{copied ? c('Copied', 'Đã sao chép') : ''}</span>
    </button>
  </div>
}

export function PaymentInstructionsCard({ order, instructions, now }: { order: Order; instructions: PaymentInstructions; now: number }) {
  const c = useCopy()
  const reduced = useReducedMotion()
  const created = Date.parse(order.createdAt), expires = Date.parse(order.expiresAt)
  const left = expires - now
  const share = expires > created ? (left / (expires - created)) * 100 : 0
  const urgent = left < 5 * 60_000
  const amount = order.terms.priceVnd
  const fade = (delay: number) => reduced ? {} : { initial: { opacity: 0, y: 12 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4, delay, ease: [0.22, 1, 0.36, 1] as const } }
  const steps = [
    [Smartphone, c('Open your banking app', 'Mở ứng dụng ngân hàng')],
    [ScanLine, c('Scan the QR code, or enter the details manually', 'Quét mã QR hoặc nhập thông tin thủ công')],
    [Check, c('Confirm the transfer. This page updates automatically', 'Xác nhận chuyển khoản. Trang sẽ tự cập nhật')],
  ] as const
  return <Card className="relative overflow-hidden" aria-labelledby="pay-by-transfer">
    <div className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-primary/0 via-primary to-primary/0" aria-hidden="true" />
    <CardContent className="@container space-y-6 p-5 sm:p-6">
      <motion.div {...fade(0)} className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-primary"><Landmark size={20} aria-hidden="true" /></span>
          <div>
            <h2 id="pay-by-transfer" className="text-[length:var(--text-card)] font-semibold">{c('Pay by bank transfer', 'Thanh toán bằng chuyển khoản')}</h2>
            <p className="text-caption text-muted-foreground">{c('VietQR · supported by all major Vietnamese banks', 'VietQR · hỗ trợ bởi các ngân hàng lớn tại Việt Nam')}</p>
          </div>
        </div>
        <span role="status" className="inline-flex items-center gap-2 rounded-full border border-warning/40 bg-warning/10 px-3 py-1 text-caption font-medium">
          <span className="relative flex size-2.5" aria-hidden="true">
            {!reduced && <span className="absolute inline-flex size-full animate-ping rounded-full bg-warning opacity-75" />}
            <span className="relative inline-flex size-2.5 rounded-full bg-warning" />
          </span>
          {c('Waiting for your transfer', 'Đang chờ chuyển khoản')}
        </span>
      </motion.div>

      <div className="grid items-start gap-6 @2xl:grid-cols-[auto_minmax(0,1fr)]">
        <motion.div {...(reduced ? {} : { initial: { opacity: 0, scale: 0.94 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const } })}
          className="mx-auto flex flex-col items-center gap-3">
          <div className="relative rounded-2xl border border-border bg-card p-4 shadow-sm">
            {(['left-0 top-0 border-l-[3px] border-t-[3px] rounded-tl-2xl', 'right-0 top-0 border-r-[3px] border-t-[3px] rounded-tr-2xl',
              'bottom-0 left-0 border-b-[3px] border-l-[3px] rounded-bl-2xl', 'bottom-0 right-0 border-b-[3px] border-r-[3px] rounded-br-2xl'] as const)
              .map(corner => <span key={corner} className={cn('absolute size-7 border-primary', corner)} aria-hidden="true" />)}
            <div className="relative overflow-hidden rounded-lg">
              <QRCodeSVG value={instructions.qrCode} size={208} level="M" marginSize={0} bgColor="transparent" fgColor="currentColor"
                className="block text-foreground" role="img" aria-label={c('VietQR payment code', 'Mã QR thanh toán VietQR')} />
              {!reduced && <motion.span aria-hidden="true" className="absolute inset-x-0 h-12 bg-gradient-to-b from-primary/0 via-primary/20 to-primary/0"
                initial={{ top: '-25%' }} animate={{ top: '100%' }} transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut', repeatType: 'reverse' }} />}
            </div>
          </div>
          <p className="flex items-center gap-1.5 text-caption text-muted-foreground"><ScanLine size={14} aria-hidden="true" />{c('Scan with your banking app', 'Quét bằng ứng dụng ngân hàng')}</p>
        </motion.div>

        <motion.dl {...fade(0.1)} className="space-y-2.5">
          <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 px-4 py-3">
            <Building2 size={18} className="shrink-0 text-muted-foreground" aria-hidden="true" />
            <div className="min-w-0"><dt className="text-caption text-muted-foreground">{c('Bank', 'Ngân hàng')}</dt>
              <dd className="font-semibold">{bankName(instructions.bankBin)}</dd></div>
          </div>
          <CopyField label={c('Account name', 'Chủ tài khoản')} value={instructions.accountName} />
          <CopyField label={c('Account number', 'Số tài khoản')} value={instructions.accountNumber} />
          <CopyField label={c('Amount', 'Số tiền')} value={String(amount)} display={money(amount)} emphasis />
          <CopyField label={c('Transfer content', 'Nội dung chuyển khoản')} value={instructions.transferDescription} emphasis
            note={c('Enter exactly as shown so we can match your payment.', 'Nhập chính xác để hệ thống đối soát thanh toán.')} />
        </motion.dl>
      </div>

      <motion.div {...fade(0.2)} className="space-y-2">
        <div className="flex items-center justify-between text-body-sm">
          <span className="flex items-center gap-2 text-muted-foreground"><Hourglass size={15} aria-hidden="true" />{c('Time remaining', 'Thời gian còn lại')}</span>
          <span className={cn('font-semibold tabular-nums', urgent ? 'text-destructive' : 'text-foreground')}>{remaining(left)}</span>
        </div>
        <Progress value={share} variant={urgent ? 'destructive' : 'primary'} aria-hidden="true" />
      </motion.div>

      <motion.ol {...fade(0.3)} className="grid gap-3 border-t border-border pt-5 @xl:grid-cols-3">
        {steps.map(([Icon, text], index) => <li key={text} className="flex items-start gap-3">
          <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-secondary text-primary"><Icon size={15} aria-hidden="true" /></span>
          <p className="text-body-sm"><span className="font-semibold">{index + 1}. </span>{text}</p>
        </li>)}
      </motion.ol>
    </CardContent>
  </Card>
}
