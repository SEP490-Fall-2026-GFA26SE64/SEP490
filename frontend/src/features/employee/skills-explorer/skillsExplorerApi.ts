import { fetchCompetencies, type CompetencyDto } from '../../../shared/api/competencyApi'
import { fetchJobPositions, type JobPositionDto } from '../../../shared/api/jobPositionApi'
import { fetchPrerequisites, type PrerequisiteEdgeDto } from '../../../shared/api/prerequisiteApi'
import { workspaceFetch } from '../../../shared/api/workspaceFetch'
import { requireOrganizationId } from '../../../shared/api/organizationScope'
import { readExplorerRoles, RoleFlowError, type CurrentRole } from '../target-roles/currentRoleFlowApi'

export interface ExplorerRoleMembership {
  id: string
  code: string
  levelCompetencies: Record<string, string[]>
  competencyIds: string[]
}
export interface ExplorerCatalog {
  jobs: JobPositionDto[]
  roles: CurrentRole[]
  competencies: CompetencyDto[]
  prerequisites: PrerequisiteEdgeDto[]
  memberships: ExplorerRoleMembership[]
}
const object = (value: unknown): Record<string, unknown> => {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new RoleFlowError('INVALID_RESPONSE')
  return value as Record<string, unknown>
}
const text = (value: unknown): string => {
  if (typeof value !== 'string' || !value.trim()) throw new RoleFlowError('INVALID_RESPONSE')
  return value
}
const strings = (value: unknown): string[] => {
  if (!Array.isArray(value) || value.length > 10000) throw new RoleFlowError('INVALID_RESPONSE')
  return value.map(text)
}
async function readMemberships(organizationId: string, signal?: AbortSignal): Promise<ExplorerRoleMembership[]> {
  const response = await workspaceFetch('/api/v1/organizations/' + encodeURIComponent(organizationId) + '/target-roles', { signal })
  if (!response.ok) throw new RoleFlowError('CATALOG_UNAVAILABLE', response.status)
  const value: unknown = await response.json()
  if (!Array.isArray(value) || value.length > 10000) throw new RoleFlowError('INVALID_RESPONSE')
  return value.map(value => {
    const item = object(value), levels = object(item.levelCompetencies ?? {})
    return { id: text(item.id), code: text(item.code), competencyIds: strings(item.competencyIds ?? []),
      levelCompetencies: Object.fromEntries(Object.entries(levels).map(([level, ids]) => [level, strings(ids)])) }
  })
}
/** Reuse Employee-readable tenant catalog routes; the Admin knowledge-graph endpoint is intentionally not used. */
export async function readExplorerCatalog(organizationId: string, signal?: AbortSignal): Promise<ExplorerCatalog> {
  const organization = requireOrganizationId(organizationId)
  const [jobs, roles, competencies, prerequisites, memberships] = await Promise.all([
    fetchJobPositions(organization), readExplorerRoles(signal), fetchCompetencies(organization),
    fetchPrerequisites(organization), readMemberships(organization, signal),
  ])
  return { jobs: jobs.filter(job => job.status === 'ACTIVE'), roles,
    competencies: competencies.filter(comp => !comp.status || ['ACTIVE', 'PUBLISHED'].includes(comp.status)),
    prerequisites: prerequisites.filter(edge => edge.status === 'ACTIVE'), memberships }
}
