import { useContext } from 'react'
import { Sparkles } from 'lucide-react'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { RiasecExperience } from './RiasecExperience'

export function RiasecPage() {
  const identity = useContext(WorkspaceSessionContext)?.identity
  const { language } = useTranslation()
  const scope = identity?.organizationId + ':' + identity?.accountId
  const enabled = Boolean(identity?.organizationId && identity?.accountId && identity.roles?.includes('EMPLOYEE'))
  return <WorkspaceLayout>
    <div className="min-w-0 space-y-6">
      <PageHeader title="RIASEC" icon={<Sparkles size={20} aria-hidden="true" />}
        description={language === 'vi' ? 'Khám phá sở thích và các vị trí làm việc phù hợp với bạn.' : 'Explore your interests and discover matching job positions.'} />
      <RiasecExperience key={scope} scope={scope} active={true} enabled={enabled} />
    </div>
  </WorkspaceLayout>
}
