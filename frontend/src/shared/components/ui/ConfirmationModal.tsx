import { AlertCircle, AlertTriangle, HelpCircle } from 'lucide-react'
import * as React from 'react'
import { Button } from './Button'
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './Dialog'

export interface ConfirmationModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  description?: React.ReactNode
  children?: React.ReactNode
  confirmText?: string
  cancelText?: string
  variant?: 'primary' | 'destructive' | 'warning'
  isLoading?: boolean
  icon?: React.ReactNode
  onConfirm: () => void | Promise<void>
  onCancel?: () => void
}

export function ConfirmationModal({
  open,
  onOpenChange,
  title,
  description,
  children,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  variant = 'primary',
  isLoading = false,
  icon,
  onConfirm,
  onCancel,
}: ConfirmationModalProps) {
  const handleCancel = () => {
    if (onCancel) onCancel()
    onOpenChange(false)
  }

  const handleConfirm = async () => {
    await onConfirm()
    onOpenChange(false)
  }

  const defaultIcon = () => {
    if (icon) return icon
    switch (variant) {
      case 'destructive':
        return (
          <div className="h-10 w-10 rounded-full bg-destructive/10 border border-destructive/20 flex items-center justify-center shrink-0">
            <AlertCircle className="h-5 w-5 text-destructive" />
          </div>
        )
      case 'warning':
        return (
          <div className="h-10 w-10 rounded-full bg-warning/15 border border-warning/30 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-warning" />
          </div>
        )
      default:
        return (
          <div className="h-10 w-10 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
            <HelpCircle className="h-5 w-5 text-primary" />
          </div>
        )
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <div className="flex items-start gap-3.5 pr-8">
        {defaultIcon()}
        <div className="flex-1 min-w-0">
          <DialogHeader className="mb-1 pr-0">
            <DialogTitle className="text-base">{title}</DialogTitle>
          </DialogHeader>
          {description && (
            <DialogDescription className="text-xs text-muted-foreground leading-relaxed">
              {description}
            </DialogDescription>
          )}
        </div>
      </div>

      {children && <div className="mt-4">{children}</div>}

      <DialogFooter className="mt-5 flex gap-2 sm:gap-2.5">
        <Button
          variant="outline"
          size="default"
          onClick={handleCancel}
          disabled={isLoading}
        >
          {cancelText}
        </Button>
        <Button
          variant={variant === 'warning' ? 'primary' : variant}
          size="default"
          onClick={handleConfirm}
          isLoading={isLoading}
        >
          {confirmText}
        </Button>
      </DialogFooter>
    </Dialog>
  )
}
