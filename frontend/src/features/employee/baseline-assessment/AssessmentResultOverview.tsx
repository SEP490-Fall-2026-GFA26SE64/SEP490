import { Badge } from '../../../shared/components/ui/Badge'
import { Progress } from '../../../shared/components/ui/Progress'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import type { AssessmentGroup, BaselineResult } from './baselineApi'

export function AssessmentResultOverview({ result }: { result: BaselineResult }) {
  const { t, language } = useTranslation()
  const copy = (en: string, vi: string) => language === 'vi' ? vi : en
  const scored = result.groups.map(group => ({ group, score: result.results.find(row => row.groupId === group.id) }))
  const passed = scored.filter(({ score }) => score?.passed && !score.vetoTriggered).length
  const failed = scored.filter(({ score }) => score && (!score.passed || score.vetoTriggered)).length
  const unavailable = scored.length - passed - failed
  const main = scored.find(({ group }) => group.role === 'MAIN')
  const prerequisites = scored.filter(({ group }) => group.role === 'PREREQUISITE')
  const targets = scored.filter(({ group }) => group.role === 'TARGET')
  const passedPrerequisites = prerequisites.filter(({ score }) => score?.passed && !score.vetoTriggered).length
  const elapsed = Math.max(0, Math.floor((Date.parse(result.finishedAt) - Date.parse(result.startedAt)) / 1000))
  const duration = `${Math.floor(elapsed / 60)} ${copy('min', 'phút')} ${elapsed % 60} ${copy('sec', 'giây')}`
  const answered = result.items.filter(item => item.selectedOptionId !== null).length
  const correct = unavailable ? null : scored.reduce((total, { score }) => total + (score?.correctCount ?? 0), 0)
  const incorrect = correct === null ? null : Math.max(0, answered - correct)
  const passedArc = scored.length ? passed / scored.length * 100 : 0
  const failedArc = scored.length ? failed / scored.length * 100 : 0
  const status = (group: AssessmentGroup) => {
    const score = scored.find(row => row.group.id === group.id)?.score
    return !score ? copy('Unavailable', 'Chưa có dữ liệu') : score.passed && !score.vetoTriggered ? copy('Passed', 'Đạt') : copy('Not passed', 'Chưa đạt')
  }
  const renderGroup = ({ group, score }: typeof scored[number]) => {
    const isPassed = Boolean(score?.passed && !score.vetoTriggered)
    const isMain = group.role === 'MAIN'
    return <article key={group.id} className={`min-w-0 p-4 sm:p-5 ${isMain ? 'rounded-lg border border-primary/20 border-l-2 border-l-primary/60 bg-secondary/15' : 'border-b border-border bg-card last:border-b-0'}`}>
      <div className="grid items-center gap-3 md:grid-cols-2 md:gap-6">
        <div className="min-w-0 space-y-1.5">
          <div className="flex flex-wrap items-center gap-2">
            <Heading level={4} size={isMain ? 'subsection' : 'card'} className="min-w-0 break-words">{group.skillName}</Heading>
            {isMain && <Badge variant="secondary">{copy('Main skill', 'Kỹ năng chính')}</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Text variant="caption">{copy('Required level', 'Mức yêu cầu')}: <span className="font-semibold text-foreground">{t('knowledgeLevel.' + group.requirement.knowledgeLevel)}</span></Text>
            {group.role === 'PREREQUISITE' && <Badge variant="outline" className="whitespace-normal text-muted-foreground">
              {group.requirement.skillId === main?.group.requirement.skillId ? copy('Lower level · same skill', 'Mức thấp hơn · cùng kỹ năng') : copy('Prerequisite', 'Tiên quyết')}
            </Badge>}
          </div>
        </div>
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Text variant="body-sm" tone="foreground" className="tabular-nums"><span className="text-[length:var(--text-card)] font-semibold">{score?.correctCount ?? '—'} / {score?.totalCount ?? group.totalCount}</span> {copy('correct', 'câu đúng')}</Text>
            <Badge variant={!score ? 'outline' : isPassed ? 'success' : 'destructive'}>{status(group)}</Badge>
          </div>
          {score ? <Progress value={score.correctCount} max={score.totalCount} variant={isPassed ? 'success' : 'destructive'} role="meter" aria-label={`${group.skillName} · ${t('knowledgeLevel.' + group.requirement.knowledgeLevel)} · ${copy('Correct answers', 'Câu trả lời đúng')}`} aria-valuemin={0} aria-valuemax={score.totalCount} aria-valuenow={score.correctCount} className="[&>div>div]:motion-reduce:transition-none" /> : <div aria-hidden="true" className="h-2 rounded-full bg-muted" />}
          <Text variant="caption" className="tabular-nums">{copy('Required', 'Cần đạt')}: {group.requiredCorrectCount} / {group.totalCount}</Text>
        </div>
      </div>
      {group.mandatoryRequired && (!score || !score.mandatorySatisfied) && <Text variant="caption" tone={score ? 'destructive' : 'muted'} className="mt-3">{score ? copy('Mandatory questions not satisfied.', 'Chưa đạt điều kiện câu điểm liệt.') : copy('Mandatory question result unavailable.', 'Chưa có kết quả câu bắt buộc.')}</Text>}
      {score?.vetoTriggered && <Text variant="caption" tone="destructive" className="mt-2">{copy('All prerequisite answers incorrect · relearn and retake.', 'Sai toàn bộ câu tiên quyết · cần học lại và làm lại bài.')}</Text>}
    </article>
  }
  const ordered = (groups: typeof scored) => [...groups].sort((a, b) => Number(Boolean(a.score?.passed && !a.score.vetoTriggered)) - Number(Boolean(b.score?.passed && !b.score.vetoTriggered)))

  return <>
    <div className="flex flex-col-reverse gap-5 min-[480px]:flex-row min-[480px]:items-center min-[480px]:justify-between">
      <div className="min-w-0 space-y-3">
        <div className="space-y-1">
          <Text variant="eyebrow">{copy('Assessment result', 'Kết quả đánh giá')}</Text>
          <Heading level={2} size="section" className="break-words">{result.target.selectionId ? `${result.roleName} · ${result.levelName}` : main?.group.skillName}</Heading>
          {main && <Text variant="body-sm" className="break-words" tone="foreground">{main.group.skillName} <span className="text-muted-foreground">· {t('knowledgeLevel.' + main.group.requirement.knowledgeLevel)}</span></Text>}
        </div>
        <div className="flex flex-wrap gap-2"><Badge variant="outline">{result.purpose === 'BASELINE' ? copy('Baseline', 'Đánh giá đầu vào') : copy('Skill Assessment', 'Đánh giá kỹ năng')}</Badge>{unavailable === 0 && scored.length > 0 && <Badge variant="outline" className={failed ? 'border-destructive/20 bg-destructive/5 text-destructive' : 'border-success/20 bg-success/5 text-success'}>{failed ? copy(`${failed} groups not passed`, `${failed} nhóm chưa đạt`) : copy('All groups passed', 'Tất cả nhóm đều đạt')}</Badge>}</div>
        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-body-sm">
          <div><dt className="text-muted-foreground">{copy('Questions', 'Số câu hỏi')}</dt><dd className="mt-1 font-semibold tabular-nums text-foreground">{result.items.length}</dd></div>
          <div><dt className="text-muted-foreground">{copy('Duration', 'Thời gian làm bài')}</dt><dd className="mt-1 font-semibold tabular-nums text-foreground">{duration}</dd></div>
        </dl>
      </div>
      <div role="img" aria-label={copy(`${passed} of ${scored.length} knowledge groups passed; ${failed} not passed; ${unavailable} unavailable`, `${passed} trên ${scored.length} nhóm kiến thức đạt; ${failed} chưa đạt; ${unavailable} chưa có dữ liệu`)} className="relative flex size-32 shrink-0 items-center justify-center self-center">
        <svg viewBox="0 0 128 128" aria-hidden="true" className="absolute inset-0 size-full -rotate-90">
          <circle cx="64" cy="64" r="54" fill="none" stroke="currentColor" strokeWidth="10" className="text-muted" />
          {passed > 0 && <circle cx="64" cy="64" r="54" pathLength="100" fill="none" stroke="currentColor" strokeWidth="10" strokeDasharray={`${passedArc} ${100 - passedArc}`} className="text-success" />}
          {failed > 0 && <circle cx="64" cy="64" r="54" pathLength="100" fill="none" stroke="currentColor" strokeWidth="10" strokeDasharray={`${failedArc} ${100 - failedArc}`} strokeDashoffset={-passedArc} className="text-destructive" />}
        </svg>
        <div aria-hidden="true" className="space-y-0.5 text-center"><span className="block text-[length:var(--text-section)] font-semibold leading-tight tabular-nums text-foreground">{passed} / {scored.length}</span><Text variant="caption">{copy('Groups passed', 'Nhóm đạt')}</Text></div>
      </div>
    </div>

    <dl className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border min-[480px]:grid-cols-3">
      {main && <div className="space-y-2 bg-card p-4"><dt className="text-caption text-muted-foreground">{copy('Main skill', 'Kỹ năng chính')}</dt><dd><Badge variant={!main.score ? 'outline' : main.score.passed && !main.score.vetoTriggered ? 'success' : 'destructive'}>{status(main.group)}</Badge></dd></div>}
      {prerequisites.length > 0 && <div className="space-y-1 bg-card p-4"><dt className="text-caption text-muted-foreground">{copy('Prerequisite groups passed', 'Nhóm tiên quyết đạt')}</dt><dd className="text-[length:var(--text-section)] font-semibold tabular-nums">{passedPrerequisites} <span className="text-[length:var(--text-card)] font-medium text-muted-foreground">/ {prerequisites.length}</span></dd></div>}
      {!main && <div className="space-y-1 bg-card p-4"><dt className="text-caption text-muted-foreground">{copy('Groups assessed', 'Nhóm được đánh giá')}</dt><dd className="text-[length:var(--text-section)] font-semibold tabular-nums">{scored.length}</dd></div>}
      <div className="space-y-1 bg-card p-4"><dt className="text-caption text-muted-foreground">{copy('Groups not passed', 'Nhóm chưa đạt')}</dt><dd className={`text-[length:var(--text-section)] font-semibold tabular-nums ${failed ? 'text-destructive' : 'text-foreground'}`}>{failed}</dd></div>
      {unavailable > 0 && <div className="space-y-1 bg-card p-4"><dt className="text-caption text-muted-foreground">{copy('Unavailable results', 'Kết quả chưa có')}</dt><dd className="text-[length:var(--text-section)] font-semibold tabular-nums">{unavailable}</dd></div>}
    </dl>

    <div className="space-y-5">
      {main && <section className="space-y-3"><Heading level={3} size="subsection">{copy('Main skill', 'Kỹ năng chính')}</Heading>{renderGroup(main)}</section>}
      {prerequisites.length > 0 && <section className="overflow-hidden rounded-lg border border-border">
        <div className="space-y-2 border-b border-border bg-muted/25 p-4 sm:px-5">
          <div className="flex flex-wrap items-center justify-between gap-2"><Heading level={3} size="subsection">{copy('Prerequisite', 'Tiên quyết')}</Heading><Badge variant="outline" className="bg-card">{passedPrerequisites} / {prerequisites.length} {copy('passed', 'đạt')}</Badge></div>
          {main && <Text variant="body-sm">{copy('Required for', 'Yêu cầu cho')}: <span className="font-semibold text-foreground">{main.group.skillName} · {t('knowledgeLevel.' + main.group.requirement.knowledgeLevel)}</span></Text>}
        </div>
        <div>{ordered(prerequisites).map(renderGroup)}</div>
      </section>}
      {targets.length > 0 && <section className="space-y-3"><Heading level={3} size="subsection">{copy('Target skills', 'Kỹ năng mục tiêu')}</Heading><div className="overflow-hidden rounded-lg border border-border">{ordered(targets).map(renderGroup)}</div></section>}
    </div>

    <section className="space-y-3 border-t border-border pt-5">
      <Heading level={3} size="subsection">{copy('Answers', 'Câu trả lời')}</Heading>
      <dl className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-3">
        {[{label: copy('Correct', 'Đúng'), value: correct}, {label: copy('Incorrect', 'Sai'), value: incorrect}, {label: copy('Unanswered', 'Chưa trả lời'), value: result.items.length - answered}].map(({label, value}) => <div key={label} className="flex items-center justify-between gap-3 rounded-lg bg-muted/25 p-3"><dt className="text-body-sm text-muted-foreground">{label}</dt><dd className="text-[length:var(--text-subsection)] font-semibold tabular-nums">{value ?? '—'}</dd></div>)}
      </dl>
    </section>
  </>
}
