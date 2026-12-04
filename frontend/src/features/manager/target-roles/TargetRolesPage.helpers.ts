import {
type ComboboxOption
} from '../../../shared/components/ui/Combobox'
import {
getEligibleExpertsForJobPosition,
type TargetRoleModel
} from '../data/ldManagerMockData'

export const getExpertOptionsForJobPosition = (
  jobPositionCode?: string,
  organizationId?: string,
  departmentScope?: { id?: string; code?: string; name?: string } | null,
): ComboboxOption[] => {
  const eligible = getEligibleExpertsForJobPosition(
    jobPositionCode,
    organizationId,
    departmentScope,
  )

  return eligible.map((exp) => ({
    value: exp.id,
    label: exp.name,
    description: exp.title,
  }))
}

export type ManagerRoleStatus =
  | 'published'
  | 'submitted'
  | 'staged'
  | 'sent'
  | 'draft'
  | 'feedback'
  | 'rejected'
  | 'unpublished'

export const getManagerEffectiveStatus = (
  role: TargetRoleModel,
): ManagerRoleStatus => {
  if (role.status === 'published' || (role.status as string) === 'ACTIVE' || (role.status as string) === 'PUBLISHED') return 'published'
  if (role.status === 'unpublished' || (role.status as string) === 'UNPUBLISHED') return 'unpublished'
  if (role.status === 'submitted' || (role.status as string) === 'SUBMITTED') return 'submitted'
  if (role.status === 'staged' || (role.status as string) === 'STAGED') return 'staged'
  if (role.status === 'sent' || (role.status as string) === 'SENT') return 'sent'

  if (role.status === 'rejected') {
    return role.rejectionReason?.startsWith('[LD_MANAGER]:')
      ? 'rejected'
      : 'feedback'
  }

  return 'draft'
}

export interface ManagerDepartmentScope {
  id?: string
  code?: string
  name?: string
  jobPositionCodes?: string[]
}

export const filterRolesForManagerDepartment = (
  roles: TargetRoleModel[],
  managerDepartment: ManagerDepartmentScope | null | undefined,
): TargetRoleModel[] => {
  if (!managerDepartment) return []

  const allowedJobPositionCodes = new Set(
    (managerDepartment.jobPositionCodes || []).map((c) => c.toLowerCase().trim()),
  )
  const deptName = (managerDepartment.name || '').toLowerCase().trim()
  const deptId = (managerDepartment.id || '').toLowerCase().trim()
  const deptCode = (managerDepartment.code || '').toLowerCase().trim()

  return roles.filter((r) => {
    const roleDept = (r.department || '').toLowerCase().trim()
    const roleDeptId = (r.departmentId || '').toLowerCase().trim()
    const roleFamilyCode = (r.familyCode || '').toLowerCase().trim()
    const occCode = (r.jobPositionCode || '').toLowerCase().trim()
    const baseOccCode = occCode.replace(/\.00$/, '')

    if (
      roleDept &&
      deptName &&
      roleDept !== deptName &&
      !deptName.includes(roleDept) &&
      !roleDept.includes(deptName)
    ) {
      return false
    }
    if (roleDeptId && deptId && roleDeptId !== deptId) {
      return false
    }

    const matchesDept = Boolean(
      (deptName && roleDept && (roleDept === deptName || roleDept.includes(deptName) || deptName.includes(roleDept))) ||
      (deptCode && roleDept && (roleDept === deptCode || roleDept.startsWith(deptCode))) ||
      (deptId && (roleDeptId ? (roleDeptId === deptId || roleDeptId.includes(deptId)) : (roleDept === deptId))),
    )

    const matchesJobPosition =
      allowedJobPositionCodes.size > 0 &&
      (allowedJobPositionCodes.has(occCode) ||
        (roleFamilyCode && allowedJobPositionCodes.has(roleFamilyCode)) ||
        (baseOccCode && Array.from(allowedJobPositionCodes).some((c) => c.replace(/\.00$/, '') === baseOccCode)))

    return matchesJobPosition || matchesDept
  })
}

