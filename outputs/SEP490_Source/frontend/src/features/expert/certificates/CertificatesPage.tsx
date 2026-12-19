import type { ReactNode } from 'react'
import { Award } from 'lucide-react'
import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../shared/components/ui/Tabs'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { CertificatesTab } from './CertificatesTab'
import { CertificateManagementWorkspace } from './CertificateManagementWorkspace'

export function CertificatesPage({ manager = false }: { manager?: boolean }) {
  const { language } = useTranslation(), vi = language === 'vi'
  const [params, setParams] = useSearchParams(), tab = params.get('tab') === 'review' ? 'review' : 'manage'
  const pageHeader = (actions?: ReactNode) => <PageHeader
      title={
        manager
          ? (vi ? 'Phê duyệt chứng chỉ' : 'Certificate Approvals')
          : (vi ? 'Chứng chỉ & Minh chứng' : 'Certificates & Evidence')
      }
      description={
        manager
          ? (vi
              ? 'Xem xét và phê duyệt minh chứng chứng chỉ bên ngoài cho nhân viên trong phòng ban.'
              : 'Review and approve external certificate submissions from employees in your organization.')
          : (vi
              ? 'Quản lý danh mục chứng chỉ được công nhận và xét duyệt minh chứng năng lực của học viên.'
              : 'Manage recognized certificates and review submitted learner competency evidence.')
      }
      icon={<Award size={20} aria-hidden="true" />}
      actions={actions}
    />
  return <WorkspaceLayout><div className="space-y-6 pb-12">
    {manager && pageHeader()}
    {manager ? <CertificateManagementWorkspace manager /> : <Tabs value={tab} onValueChange={value => setParams({ tab: value })} className="space-y-5">
      <CertificateManagementWorkspace renderHeader={pageHeader} navigation={<TabsList className="h-auto flex-wrap gap-1 border border-border p-1"><TabsTrigger value="manage">{vi ? 'Danh mục chứng chỉ' : 'Certificate catalog'}</TabsTrigger><TabsTrigger value="review">{vi ? 'Duyệt minh chứng' : 'Evidence review'}</TabsTrigger></TabsList>} evidenceReview={tab === 'review' ? <TabsContent value="review"><CertificatesTab mode="review" /></TabsContent> : undefined} />
    </Tabs>}
  </div></WorkspaceLayout>
}
