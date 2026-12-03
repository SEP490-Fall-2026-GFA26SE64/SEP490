import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import '../../src/app/styles.css'
import { CompletePathwayButton } from '../../src/features/employee/pathway/CompletePathwayButton'
import { WorkspaceSessionContext } from '../../src/shared/auth/workspaceSession'
import { Card, CardContent } from '../../src/shared/components/ui/Card'
import { LanguageProvider } from '../../src/shared/i18n/LanguageContext'

// Isolated browser component fixture. The spec supplies API responses; no business records are written.
const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={client}><LanguageProvider>
  <WorkspaceSessionContext.Provider value={{ identity: { accountId: 'fixture-employee', organizationId: 'fixture-org', fullName: 'Fixture employee', email: 'fixture@example.test', organizationName: 'UI fixture' }, onSignOut: async () => {} }}>
    <main className="mx-auto max-w-3xl p-4"><Card><CardContent className="p-4"><CompletePathwayButton requestId="fixture-pathway" disabled={false} /></CardContent></Card></main>
  </WorkspaceSessionContext.Provider>
</LanguageProvider></QueryClientProvider>)
