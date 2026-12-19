import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Award, CheckCircle2, ChevronRight } from 'lucide-react'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { Dialog, DialogBody, DialogFooter, DialogHeader, DialogTitle } from '../../../shared/components/ui/Dialog'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import type { AchievedSkill } from './achievedSkills'
import type { KnowledgeEntry } from './knowledgeProfileApi'
import { attemptPath } from './baselineApi'

const resultKey = (entry: KnowledgeEntry) => JSON.stringify([entry.attemptId, entry.skillId, entry.skillVersion, entry.knowledgeLevel])
/** Scores belong to the exact evidence attempt, never to a later result or Baseline. */
function recordedScore(evidence: KnowledgeEntry, results: Map<string, KnowledgeEntry>) {
  const result = evidence.attemptId ? results.get(resultKey(evidence)) : undefined
  const source = result ?? evidence
  return source.correctCount !== null && source.totalCount !== null && source.totalCount > 0 && source.correctCount <= source.totalCount
    ? { correct: source.correctCount, total: source.totalCount } : null
}

export function AchievementSummaryDialog({ skill, entries, incomplete, onClose }: {
  skill?: AchievedSkill; entries: KnowledgeEntry[]; incomplete: boolean; onClose: () => void
}) {
  const { language, t } = useTranslation(), vi = language === 'vi'
  const copy = (en: string, vn: string) => vi ? vn : en
  const results = useMemo(() => {
    const indexed = new Map<string, KnowledgeEntry>()
    for (const entry of entries) if (entry.kind === 'DIAGNOSTIC' && entry.purpose === 'SKILL_ASSESSMENT') {
      const key = resultKey(entry)
      if (!indexed.has(key)) indexed.set(key, entry)
    }
    return indexed
  }, [entries])
  const evidenceRow = (evidence: KnowledgeEntry) => {
    const score = recordedScore(evidence, results)
    return <div key={evidence.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3">
      <div className="min-w-0 space-y-1">
        <Text variant="body-sm" className="font-medium text-foreground">{evidence.sourceKind === 'CERTIFICATE' ? copy('Certificate evidence', 'Minh chứng chứng chỉ') : copy('Module assessment', 'Đánh giá từ module')}</Text>
        <Text variant="caption"><time dateTime={evidence.observedAt}>{new Date(evidence.observedAt).toLocaleDateString(vi ? 'vi-VN' : 'en-GB')}</time>{score && <span className="ml-3 font-medium text-foreground">{score.correct}/{score.total} {copy('correct', 'câu đúng')}</span>}</Text>
      </div>
      {evidence.attemptId && <Link className={buttonVariants({ variant: 'outline', size: 'sm', className: 'gap-1.5' })} to={attemptPath(evidence.attemptId)}>{copy('View result', 'Xem kết quả')}<ChevronRight size={14} aria-hidden="true" /></Link>}
    </div>
  }
  return <Dialog open={Boolean(skill)} onOpenChange={open => { if (!open) onClose() }} size="wide" className="max-w-4xl"
    ariaLabel={copy('Achievement summary', 'Tổng hợp thành tựu')} closeLabel={copy('Close achievement summary', 'Đóng tổng hợp thành tựu')}>
    {skill && <>
      <DialogHeader>
        <DialogTitle className="break-words"><Award size={21} className="shrink-0 text-success" aria-hidden="true" />{skill.skillName}</DialogTitle>
        <div className="flex flex-wrap items-center gap-2"><Badge variant="success">{skill.levels.length} {copy(skill.levels.length === 1 ? 'achieved level' : 'achieved levels', 'mức đã đạt')}</Badge>
          {skill.levels.some(level => level.needsReview) && <Text as="span" variant="caption">{copy('Achievement retained', 'Giữ nguyên thành tựu')}</Text>}
        </div>
      </DialogHeader>
      <DialogBody className="space-y-4">
        {incomplete && <Text role="status" variant="caption">{copy('History is incomplete.', 'Lịch sử chưa đầy đủ.')}</Text>}
        {skill.levels.map(level => <section key={level.key} className="space-y-3 rounded-lg border border-success/20 bg-card p-4" aria-label={t('knowledgeLevel.' + level.knowledgeLevel)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Heading level={3} size="card" className="flex items-center gap-2"><CheckCircle2 size={17} className="shrink-0 text-success" aria-hidden="true" />{t('knowledgeLevel.' + level.knowledgeLevel)}</Heading>
            <div className="flex flex-wrap gap-2"><Badge variant="success">{copy('Achieved', 'Đã đạt')}</Badge>{level.needsReview && <Badge variant="warning">{copy('Needs review', 'Cần xem xét')}</Badge>}</div>
          </div>
          {level.evidence[0] && evidenceRow(level.evidence[0])}
          {level.evidence.length > 1 && <details className="space-y-2">
            <summary className="cursor-pointer rounded-md py-1 text-caption text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring">{copy('Earlier evidence', 'Minh chứng trước đó')} ({level.evidence.length - 1})</summary>
            <div className="space-y-2">{level.evidence.slice(1).map(evidenceRow)}</div>
          </details>}
        </section>)}
      </DialogBody>
      <DialogFooter><Button variant="outline" onClick={onClose}>{copy('Close', 'Đóng')}</Button></DialogFooter>
    </>}
  </Dialog>
}
