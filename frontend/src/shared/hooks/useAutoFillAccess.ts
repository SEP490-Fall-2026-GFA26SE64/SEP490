import { useContext } from 'react'
import { WorkspaceSessionContext } from '../auth/workspaceSession'

/** Employee helper visibility is independent of the current attempt and network requests. */
export function useAutoFillAccess() {
  const identity = useContext(WorkspaceSessionContext)?.identity
  return Boolean(identity?.organizationId && identity.accountId && identity.roles?.includes('EMPLOYEE'))
}
