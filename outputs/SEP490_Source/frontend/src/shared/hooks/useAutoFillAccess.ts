import { useContext, useEffect, useState } from 'react'
import { WorkspaceSessionContext } from '../auth/workspaceSession'
import { workspaceFetch } from '../api/workspaceFetch'
export function useAutoFillAccess(attemptId?: string, purpose: 'ASSESSMENT' | 'RIASEC' = 'ASSESSMENT') {
  const identity = useContext(WorkspaceSessionContext)?.identity
  const scope = `${identity?.organizationId}:${identity?.accountId}:${attemptId ?? ''}:${purpose}`
  const [allowed, setAllowed] = useState('')
  useEffect(() => {
    const controller = new AbortController()
    const params = new URLSearchParams({ purpose })
    if (attemptId) params.set('attemptId', attemptId)
    const query = '?' + params.toString()
    void workspaceFetch(`/api/v1/employee/baseline-attempts/auto-fill-access${query}`, { signal: controller.signal }).then(async response => {
      if (response.ok && await response.json() === true && !controller.signal.aborted) setAllowed(scope)
    }).catch(() => {})
    return () => controller.abort()
  }, [attemptId, scope, purpose])
  return allowed === scope
}
