import type { RuleStep } from '../../../shared/api/requirementPathway'

export const requirementResolved = (step: RuleStep) => ['FULFILLED', 'ASSESSED_SATISFIED', 'BYPASSED'].includes(step.state)

export function certificateReviewLabel(step: RuleStep, language: string): string | null {
  const status = step.certificateProgress?.status
  if (!status) return null
  const labels = {
    PENDING: ['Awaiting Expert review', 'Chờ Expert duyệt'],
    APPROVED: ['Certificate approved', 'Chứng chỉ đã được duyệt'],
    REJECTED: ['Certificate rejected', 'Chứng chỉ bị từ chối'],
  }
  return labels[status][language === 'vi' ? 1 : 0]
}

export const approvedCertificateText = (language: string) => language === 'vi'
  ? 'Chứng chỉ đã được Expert duyệt. Tiếp tục với Skill Assessment để xác định kiến thức còn thiếu; duyệt chứng chỉ chưa đồng nghĩa đã đạt yêu cầu.'
  : 'The Expert approved your certificate. Continue with Skill Assessment to identify remaining gaps; certificate approval alone does not meet the requirement.'

export const retainedEvidenceText = (language: string) => language === 'vi'
  ? 'Yêu cầu này đã đạt nhờ evidence được giữ từ trước. Tiên quyết còn thiếu chỉ chặn lượt học/đánh giá mới, không thu hồi kết quả đã đạt. Lịch sử nộp chứng chỉ ở đây thuộc riêng lộ trình này.'
  : 'This requirement is met by retained evidence. Missing prerequisites restrict new learning or assessments without revoking that achievement. Certificate submission history here belongs to this pathway.'
