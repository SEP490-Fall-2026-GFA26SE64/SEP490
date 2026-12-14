import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatEvidenceSize(bytes: number | null, locale: string) {
  if (bytes === null) return null
  if (bytes < 1024) return `${bytes.toLocaleString(locale)} B`
  if (bytes < 1048576) return `${(bytes / 1024).toLocaleString(locale, { maximumFractionDigits: 1 })} KB`
  return `${(bytes / 1048576).toLocaleString(locale, { maximumFractionDigits: 2 })} MB`
}
