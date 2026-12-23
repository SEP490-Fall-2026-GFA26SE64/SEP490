import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { MemoryRouter } from 'react-router-dom'
import '../../src/app/styles.css'
import { CertificateImportDialog } from '../../src/features/expert/certificates/CertificateImportDialog'
import { CertificateManagementWorkspace } from '../../src/features/expert/certificates/CertificateManagementWorkspace'
import { ModuleManagementWorkspace } from '../../src/features/expert/modules/ModuleManagementWorkspace'
import { LearningImportPanel } from '../../src/features/expert/modules/LearningImportPanel'
import { WorkspaceSessionContext } from '../../src/shared/auth/workspaceSession'
import { importReviewDialogClass } from '../../src/shared/components/import/importReviewDialog'
import { QuestionBankWorkspace } from '../../src/shared/components/question-bank/QuestionBankWorkspace'
import { Dialog, DialogHeader, DialogTitle } from '../../src/shared/components/ui/Dialog'
import { LanguageProvider } from '../../src/shared/i18n/LanguageContext'

// Production components with isolated HTTP responses; the module panel uses the same dialog classes as ModuleManagementWorkspace.
const kind = new URLSearchParams(location.search).get('kind')
const screen = kind === 'certificate' ? <CertificateImportDialog onClose={() => {}} onSubmitted={() => {}} />
  : kind === 'module' ? <Dialog open onOpenChange={() => {}} size="wide" className={`module-management-dialog max-w-3xl ${importReviewDialogClass}`} ariaLabel="Import modules"><DialogHeader className="border-b border-border pb-4"><DialogTitle>Import modules and lessons</DialogTitle></DialogHeader><LearningImportPanel embedded showHeading={false} onClose={() => {}} onImported={() => {}} /></Dialog>
  : kind === 'modules' ? <ModuleManagementWorkspace /> : kind === 'certificates' ? <CertificateManagementWorkspace manager={new URLSearchParams(location.search).has('manager')} />
  : kind === 'question' ? <QuestionBankWorkspace /> : null
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><LanguageProvider><MemoryRouter><WorkspaceSessionContext.Provider value={{ identity: { accountId: 'expert', organizationId: 'org', organizationName: 'Fixture', email: 'fixture@example.test', fullName: 'Fixture expert', roles: ['DOMAIN_EXPERT'] }, onSignOut: async () => {} }}>{screen}</WorkspaceSessionContext.Provider></MemoryRouter></LanguageProvider></QueryClientProvider>)
