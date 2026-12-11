import { useContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import type { RuleModuleOption } from '../../../shared/api/requirementPathway'
import { moduleRequest, type LearningView } from '../../../shared/api/moduleAuthoringApi'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { assignedModuleProgress } from '../modules/useAssignedLearningPathways'

/** Read-only lesson progress for the exact module revision selected by the pathway. */
export function useOverviewLessonProgress(option?: RuleModuleOption) {
  const identity = useContext(WorkspaceSessionContext)?.identity
  return useQuery({
    queryKey: ['overview-module-lessons', identity?.organizationId, identity?.accountId, option?.moduleId, option?.moduleRevision, option?.contentVersion],
    enabled: Boolean(option && identity?.organizationId && identity.accountId && identity.roles?.includes('EMPLOYEE')),
    queryFn: async ({ signal }) => {
      if (!option) throw new Error('No module selected')
      const view = await moduleRequest<LearningView>('/learning/' + encodeURIComponent(option.moduleId) + '/view', 'GET', undefined, signal)
      if (view.revision?.number !== option.moduleRevision || view.revision.payload.contentVersion !== option.contentVersion
        || !Array.isArray(view.revision.payload.content.lessons) || !Array.isArray(view.progress)) throw new Error('Exact lesson progress is unavailable')
      return assignedModuleProgress(view)
    },
    retry: false, staleTime: 15_000, gcTime: 60_000, refetchOnWindowFocus: true,
    refetchInterval: query => query.state.error || option?.completedAt ? false : 30_000,
  })
}
