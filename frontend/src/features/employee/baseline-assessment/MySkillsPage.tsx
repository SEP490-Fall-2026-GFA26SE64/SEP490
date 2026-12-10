import { useContext, useEffect, useMemo, useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { Award, CheckCircle2, ChevronRight, Search } from 'lucide-react'
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { Card } from '../../../shared/components/ui/Card'
import { Heading } from '../../../shared/components/typography/Heading'
import { Text } from '../../../shared/components/typography/Text'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { Badge } from '../../../shared/components/ui/Badge'
import { Input } from '../../../shared/components/ui/Input'
import { Combobox } from '../../../shared/components/ui/Combobox'
import { readKnowledgeProfile } from './knowledgeProfileApi'
import { achievedSkills } from './achievedSkills'
import { AchievementSummaryDialog } from './AchievementSummaryDialog'
import { PageLoader } from '../../../shared/components/ui/PageLoader'

export function MySkillsPage() {
  return <WorkspaceLayout><MySkillsSummary /></WorkspaceLayout>
}

export function MySkillsSummary() {
  const identity = useContext(WorkspaceSessionContext)?.identity
  return <OwnedMySkills key={JSON.stringify([identity?.organizationId, identity?.accountId, identity?.roles])} />
}

function OwnedMySkills() {
  const identity = useContext(WorkspaceSessionContext)?.identity
  const { language, t } = useTranslation(), vi = language === 'vi'
  const copy = (en: string, vn: string) => vi ? vn : en
  const allowed = Boolean(identity?.organizationId && identity.accountId && identity.roles?.includes('EMPLOYEE'))
  const [search, setSearch] = useState(''), [level, setLevel] = useState(''), [selected, setSelected] = useState<string | null>(null)
  const profile = useInfiniteQuery({ queryKey: ['my-achieved-skills', identity?.organizationId, identity?.accountId],
    initialPageParam: 0, queryFn: ({ pageParam, signal }) => readKnowledgeProfile(pageParam, signal),
    getNextPageParam: last => last.hasMore && last.page < 250 ? last.page + 1 : undefined,
    enabled: allowed, retry: false, gcTime: 0, refetchOnWindowFocus: true })
  const { hasNextPage, isFetching, isError, fetchNextPage } = profile
  const loadedPageCount = profile.data?.pages.length ?? 0
  useEffect(() => {
    if (allowed && hasNextPage && !isFetching && !isError) void fetchNextPage()
  }, [allowed, hasNextPage, isFetching, isError, fetchNextPage, loadedPageCount])
  const denied = !allowed || Boolean(profile.error && 'status' in profile.error && [401, 403].includes(Number(profile.error.status)))
  const entries = useMemo(() => denied ? [] : profile.data?.pages.flatMap(page => page.items) ?? [], [profile.data, denied])
  const skills = useMemo(() => achievedSkills(entries), [entries])
  const incomplete = !profile.data || Boolean(profile.data.pages.at(-1)?.hasMore) || profile.isError
  const limited = profile.data?.pages.at(-1)?.page === 250 && profile.data.pages.at(-1)?.hasMore
  const visible = skills.filter(skill => `${skill.skillName} ${skill.skillId}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()) && (!level || skill.levels.some(l => l.knowledgeLevel === level)))
  const detail = denied ? undefined : skills.find(skill => skill.key === selected)
  const retry = () => { if (profile.isFetchNextPageError) void profile.fetchNextPage(); else void profile.refetch() }
  return <div className="space-y-5">
    <PageHeader title={t('nav.mySkills')} description={copy('Your officially achieved skills, knowledge levels and assessment evidence.', 'Các kỹ năng, mức kiến thức đã đạt chính thức và minh chứng đánh giá của bạn.')} icon={<Award size={24} aria-hidden="true" />} actions={<Link className={buttonVariants({ variant: 'outline', size: 'sm' })} to="/employee/upskilling?tab=skills">{copy('Explore skills', 'Khám phá kỹ năng')}</Link>} />
    {denied ? <p role="alert" className="text-body-sm text-destructive">{copy('Sign in as an Employee to view your achieved skills.', 'Đăng nhập với vai trò Employee để xem kỹ năng đã đạt của bạn.')}</p> : <>
      <Card className="grid gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,240px)]">
        <div className="min-w-0 space-y-1.5"><label htmlFor="my-skills-search" className="text-body-sm font-medium">{copy('Search skills', 'Tìm kỹ năng')}</label><div className="relative"><Search size={16} aria-hidden="true" className="absolute left-3 top-3 text-muted-foreground" /><Input id="my-skills-search" type="search" className="pl-9" maxLength={200} value={search} onChange={e => setSearch(e.target.value)} placeholder={copy('Search by skill name', 'Tìm theo tên kỹ năng')} /></div></div>
        <div className="min-w-0 space-y-1.5"><label htmlFor="my-skills-level" className="text-body-sm font-medium">{copy('Achieved level', 'Mức đã đạt')}</label><Combobox id="my-skills-level" aria-label={copy('Achieved level', 'Mức đã đạt')} clearable={false} value={level || 'ALL'} onChange={value => setLevel(value === 'ALL' ? '' : value)} options={[{ value: 'ALL', label: copy('All achieved levels', 'Tất cả mức đã đạt') }, ...['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'].map(value => ({ value, label: t('knowledgeLevel.' + value) }))]} /></div>
      </Card>
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-caption text-muted-foreground" role="status">{incomplete ? copy(`${skills.length} achievement records loaded. The summary is not complete yet.`, `Đã tải ${skills.length} bản ghi thành tựu. Danh sách chưa đầy đủ.`) : copy(`${visible.length} achievement records with achieved levels`, `${visible.length} bản ghi có mức kỹ năng đã đạt`)}</p><Button size="sm" variant="ghost" disabled={profile.isFetching} onClick={() => void profile.refetch()}>{copy('Refresh', 'Tải lại')}</Button></div>
      {profile.isFetching && <PageLoader size="sm" label={copy('Loading achievement records…', 'Đang tải minh chứng đạt kỹ năng…')} />}
      {profile.isError && <div role="alert" className="space-y-2 rounded-lg border border-border bg-card p-4"><p className="text-body-sm">{copy('Achievement records could not be fully loaded. Any records shown are incomplete; this does not mean other levels were not achieved.', 'Chưa tải được đầy đủ minh chứng. Các mục đang hiển thị chưa đầy đủ; không thể kết luận các mức khác chưa đạt.')}</p><Button variant="outline" size="sm" disabled={profile.isFetching} onClick={retry}>{copy('Retry', 'Thử lại')}</Button></div>}
      {limited && <p role="alert" className="text-body-sm text-muted-foreground">{copy('The history limit was reached. Search and filters cover loaded records only.', 'Đã chạm giới hạn tải lịch sử. Tìm kiếm và bộ lọc chỉ áp dụng cho các bản ghi đã tải.')}</p>}
      {visible.length > 0 && <ul aria-label={copy('Achieved skills', 'Kỹ năng đã đạt')} className="space-y-3">
        {visible.map(skill => <li key={skill.key}>
          <Button variant="outline" className="group h-auto w-full whitespace-normal border-success/25 border-l-4 border-l-success bg-card p-4 text-left shadow-sm transition-colors hover:border-primary/40 hover:bg-secondary/30 sm:px-5 [&>span]:min-w-0 [&>span]:w-full [&>span]:flex-col [&>span]:items-stretch [&>span]:gap-4 [&>span]:whitespace-normal sm:[&>span]:flex-row sm:[&>span]:items-center sm:[&>span]:justify-between"
            aria-haspopup="dialog" aria-label={copy('View achieved results', 'Xem kết quả đã đạt') + ': ' + skill.skillName + ' · ' + skill.levels.length + ' ' + copy('achieved levels', 'mức đã đạt') + (skill.levels.some(node => node.needsReview) ? ' · ' + copy('Needs review', 'Cần xem xét') : '')}
            onClick={() => setSelected(skill.key)}>
            <span className="flex min-w-0 items-center gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-success/10 text-success"><Award size={21} aria-hidden="true" /></span>
              <span className="min-w-0 space-y-1"><Text as="span" variant="body" className="block break-words font-semibold text-foreground">{skill.skillName}</Text>
                <Text as="span" variant="caption" className="block">{skill.levels.length} {copy(skill.levels.length === 1 ? 'achieved level' : 'achieved levels', 'mức đã đạt')}</Text>
              </span>
            </span>
            <span className="flex min-w-0 flex-wrap items-center gap-2 sm:justify-end">
              {skill.levels.map(node => <span key={node.key} className="flex flex-wrap items-center gap-1.5">
                <Badge variant="outline" className="gap-1.5 border-success/25 bg-success/10 text-foreground"><CheckCircle2 size={14} className="text-success" aria-hidden="true" />{t('knowledgeLevel.' + node.knowledgeLevel)}</Badge>
                {node.needsReview && <Badge variant="warning">{copy('Needs review', 'Cần xem xét')}</Badge>}
              </span>)}
              <ChevronRight size={18} className="shrink-0 text-muted-foreground group-hover:text-primary" aria-hidden="true" />
            </span>
          </Button>
        </li>)}
      </ul>}
      {!visible.length && !incomplete && <Card className="space-y-3 p-6 text-center"><Heading level={2} size="card">{skills.length ? copy('No matching achieved skills', 'Không có kỹ năng đã đạt phù hợp') : copy('No achieved skills yet', 'Chưa có kỹ năng đạt chính thức')}</Heading><p className="text-body-sm text-muted-foreground">{skills.length ? copy('Try another search or achieved level.', 'Thử từ khóa hoặc mức đã đạt khác.') : copy('Your official achievements will appear here when they are recorded.', 'Kỹ năng đã đạt sẽ xuất hiện tại đây khi được ghi nhận chính thức.')}</p>{skills.length ? <Button variant="outline" size="sm" onClick={() => { setSearch(''); setLevel('') }}>{copy('Reset filters', 'Xóa bộ lọc')}</Button> : <Link className={buttonVariants({ variant: 'primary', size: 'sm' })} to="/employee/upskilling?tab=skills">{copy('Explore skills', 'Khám phá kỹ năng')}</Link>}</Card>}
    </>}
    <AchievementSummaryDialog skill={detail} entries={entries} incomplete={incomplete} onClose={() => setSelected(null)} />
  </div>
}
