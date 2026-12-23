/** Lifecycle tones shared by authored content (modules, certificates, questions). */
export type StatusTone = 'draft' | 'pending' | 'returned' | 'published' | 'archived'

const defaultLabels: Record<StatusTone, [en: string, vi: string]> = {
  draft: ['Draft', 'Bản nháp'],
  pending: ['Pending review', 'Chờ duyệt'],
  returned: ['Changes requested', 'Cần chỉnh sửa'],
  published: ['Published', 'Đã phát hành'],
  archived: ['Archived', 'Đã lưu trữ'],
}

export function statusLabel(tone: StatusTone, vi: boolean) {
  return defaultLabels[tone][vi ? 1 : 0]
}

/** Names in-between module steps that would otherwise read as "Pending review" or "Archived". */
export function moduleStatusLabel(state: string | null | undefined, vi: boolean) {
  switch (state) {
    case 'PUBLISH_PENDING': return vi ? 'Chờ phát hành' : 'Awaiting publication'
    case 'ARCHIVE_REQUESTED': return vi ? 'Chờ duyệt lưu trữ' : 'Archive requested'
    case 'ARCHIVE_PENDING': return vi ? 'Đang lưu trữ' : 'Archiving'
    default: return statusLabel(statusTone(state), vi)
  }
}

/** Maps workflow states used across the authoring APIs onto one shared tone. */
export function statusTone(state: string | null | undefined): StatusTone {
  switch (state) {
    case 'RELEASED': case 'ACTIVE': case 'APPROVED': case 'PUBLISHED':
      return 'published'
    case 'SUBMITTED': case 'NEEDS_EXPERT_REVIEW': case 'PUBLISH_PENDING': case 'PUBLISHING':
    case 'ARCHIVE_REQUESTED': case 'ARCHIVE_PENDING':
      return 'pending'
    case 'RETURNED': case 'REJECTED': case 'PUBLISH_FAILED':
      return 'returned'
    case 'ARCHIVED': case 'RETIRED': case 'SUPERSEDED':
      return 'archived'
    default:
      return 'draft'
  }
}
