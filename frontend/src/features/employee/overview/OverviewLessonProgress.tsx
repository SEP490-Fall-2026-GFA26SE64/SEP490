import { Button } from '../../../shared/components/ui/Button'
import { Progress } from '../../../shared/components/ui/Progress'
import { Text } from '../../../shared/components/typography/Text'
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import type { useOverviewLessonProgress } from './useOverviewLessonProgress'

export function OverviewLessonProgress({ progress }: { progress: ReturnType<typeof useOverviewLessonProgress> }) {
  const { language } = useTranslation(), vi = language === 'vi'
  const data = !progress.isError ? progress.data : undefined
  const percent = data && data.completed < data.total ? Math.min(99, data.percent) : data?.percent ?? 0
  return <div className="w-full space-y-2 rounded-lg border border-border bg-muted/30 p-3">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Text as="span" variant="body-sm" className="font-semibold text-foreground">{vi ? 'Tiến độ bài học' : 'Lesson progress'}</Text>
      {data && data.total > 0 && <Text as="span" variant="caption">{data.completed}/{data.total} {vi ? 'bài hoàn thành' : 'lessons completed'} · {percent}%</Text>}
    </div>
    {progress.isPending ? <PageLoader size="sm" label={vi ? 'Đang tải tiến độ bài học…' : 'Loading lesson progress…'} />
      : data && data.total > 0 ? <>
        <Progress value={percent} variant="primary"
          role="progressbar" aria-label={vi ? 'Tiến độ bài học trong module' : 'Module lesson progress'} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}
          aria-valuetext={data.completed + '/' + data.total} />
        <Text variant="caption">{percent === 100 ? (vi ? 'Đã hoàn thành các bài học. Tiếp tục với Skill Assessment để ghi nhận thành tựu.' : 'Lessons completed. Continue with the Skill Assessment to earn achievement.')
          : data.completed === 0 ? (vi ? 'Hoàn thành bài đầu tiên để bắt đầu ghi nhận tiến độ.' : 'Complete your first lesson to start building progress.')
          : (vi ? 'Tiếp tục bài học còn lại. Thành tựu được ghi nhận riêng sau Skill Assessment.' : 'Continue the remaining lessons. Achievement is recorded separately after the Skill Assessment.')}</Text>
      </> : data ? <Text variant="caption">{vi ? 'Module chưa có bài học để tính tiến độ.' : 'This module has no lessons to measure yet.'}</Text>
        : <div className="flex flex-wrap items-center justify-between gap-2" role="status"><Text variant="caption">{vi ? 'Chưa xác định được tiến độ của phiên bản module này.' : 'Lesson progress for this module revision is unavailable.'}</Text>
          <Button variant="outline" size="sm" disabled={progress.isFetching} onClick={() => void progress.refetch()}>{vi ? 'Tải lại' : 'Retry'}</Button></div>}
  </div>
}
