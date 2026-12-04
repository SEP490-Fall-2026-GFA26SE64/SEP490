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

/** Maps workflow states used across the authoring APIs onto one shared tone. */
export function statusTone(state: string | null | undefined): StatusTone {
  switch (state) {
    case 'RELEASED': case 'ACTIVE': case 'APPROVED': case 'PUBLISHED':
      return 'published'
    case 'SUBMITTED': case 'NEEDS_EXPERT_REVIEW': case 'PUBLISH_PENDING': case 'PUBLISHING':
      return 'pending'
    case 'RETURNED': case 'REJECTED': case 'PUBLISH_FAILED':
      return 'returned'
    case 'ARCHIVED': case 'ARCHIVE_PENDING': case 'ARCHIVE_REQUESTED': case 'RETIRED': case 'SUPERSEDED':
      return 'archived'
    default:
      return 'draft'
  }
}
