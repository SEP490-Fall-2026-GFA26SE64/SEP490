import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom'
import '../../src/app/styles.css'
import { LanguageProvider } from '../../src/shared/i18n/LanguageContext'
import { WorkspaceSessionContext } from '../../src/shared/auth/workspaceSession'
import { RequirementEmployeePathway } from '../../src/features/employee/pathway/RequirementEmployeePathway'
export function Destination() { return <h1>Assessment navigation reached: {useParams().id}</h1> }
const query = new URLSearchParams(location.search)
const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
createRoot(document.getElementById('root')!).render(<QueryClientProvider client={client}><LanguageProvider><MemoryRouter initialEntries={['/employee/pathway?view=role' + (query.has('archive') ? '&archive=archive-fixture' : '')]}><WorkspaceSessionContext.Provider value={{ identity: { accountId: 'fixture-learner', organizationId: 'fixture-org', organizationName: 'WF05 isolated UI', email: 'fixture@example.test', fullName: 'Fixture learner', roles: ['EMPLOYEE'] }, onSignOut: async () => {} }}><main className="min-h-screen bg-background p-4 text-foreground"><Routes><Route path="/employee/baseline-assessment/:id" element={<Destination />} /><Route path="/employee/modules/:id" element={<h1>Reader navigation reached</h1>} /><Route path="*" element={<RequirementEmployeePathway scope="fixture-org:fixture-learner" />} /></Routes></main></WorkspaceSessionContext.Provider></MemoryRouter></LanguageProvider></QueryClientProvider>)
