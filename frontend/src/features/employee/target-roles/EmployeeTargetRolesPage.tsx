import { GraduationCap, Target } from 'lucide-react'
import { Navigate, useLocation, useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../shared/components/ui/Tabs'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { CurrentRolePanel } from './CurrentRolePanel'
import { UpskillSkillsPanel } from './UpskillSkillsPanel'

/** Retain old bookmarks while using one Upskilling surface. */
export function EmployeeTargetRolesPage() {
  const [params] = useSearchParams()
  const { hash } = useLocation()
  const query = new URLSearchParams(params)
  query.set('tab', 'roles')
  return <Navigate to={{ pathname: '/employee/upskilling', search: query.toString(), hash }} replace />
}

export function EmployeeUpskillingPage() {
  const [params, setParams] = useSearchParams()
  const { language, t } = useTranslation()
  const vi = language === 'vi'
  const tab = params.get('tab') === 'skills' ? 'skills' : 'roles'
  const changeTab = (value: string) => {
    const query = new URLSearchParams(params)
    query.set('tab', value)
    setParams(query)
  }
  return <WorkspaceLayout>
    <div className={`employee-upskilling-page${tab === 'skills' ? ' explorer-mode' : ''}`}>
    <PageHeader
      title={t('nav.upskilling')}
      description={
        vi
          ? 'Khám phá vai trò mục tiêu phù hợp, theo dõi kỹ năng đang phát triển và bắt đầu lộ trình học tập cá nhân.'
          : 'Explore target job roles, review active skills, and start your personalized upskilling journey.'
      }
      icon={<Target size={20} aria-hidden="true" />}
      className="mb-5"
    />
    <Tabs value={tab} onValueChange={changeTab} className={tab === 'skills' ? "employee-upskilling-tabs min-w-0" : "min-w-0 space-y-5 pb-8"}>
      <div className="employee-upskilling-switch flex justify-end">
        <TabsList role="tablist" aria-label={t('nav.upskilling')} className="w-auto gap-1">
          {(['roles', 'skills'] as const).map(value => <TabsTrigger key={value} value={value}
            id={`upskilling-${value}-tab`} role="tab" aria-selected={tab === value}
            aria-controls={`upskilling-${value}-panel`} tabIndex={tab === value ? 0 : -1}
            className="gap-2 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            onKeyDown={event => {
              if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return
              event.preventDefault()
              const next = event.key === 'Home' ? 'roles' : event.key === 'End' ? 'skills' : value === 'roles' ? 'skills' : 'roles'
              changeTab(next)
              document.getElementById(`upskilling-${next}-tab`)?.focus()
            }}>
            {value === 'roles' ? <Target size={15} aria-hidden="true" /> : <GraduationCap size={15} aria-hidden="true" />}
            {t(`upskillingUi.${value}`)}
          </TabsTrigger>)}
        </TabsList>
      </div>
      {/* Keep exact pending selection/start commands alive when switching to Skills. */}
      <div hidden={tab !== 'roles'} id="upskilling-roles-panel" role="tabpanel" aria-labelledby="upskilling-roles-tab" className="min-w-0">
        <CurrentRolePanel />
      </div>
      <TabsContent value="skills" id="upskilling-skills-panel" role="tabpanel" aria-labelledby="upskilling-skills-tab" className="upskilling-skills-panel min-w-0">
        <UpskillSkillsPanel />
      </TabsContent>
    </Tabs>
    </div>
  </WorkspaceLayout>
}

export const LearnerTargetRolesPage = EmployeeTargetRolesPage
