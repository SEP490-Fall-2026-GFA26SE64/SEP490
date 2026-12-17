import type { DepartmentDto } from '../../../shared/api/departmentApi'
import type { JobPositionDto } from '../../../shared/api/jobPositionApi'
import { resolveWorkspaceOrgId } from '../../../shared/stores/companyStore'
import { loadDepartments } from '../../../shared/stores/departmentStore'
import { resolveJobPositionForRole, type JobPosition, type TargetRoleModel } from '../data/ldManagerMockData'

export interface RoleClassificationMeta {
  id?: string
  code?: string
  jobPositionCode?: string
  jobPositionTitle?: string
  department?: string
  departmentId?: string
}

export interface ResolvedRoleClassification {
  jobPositionCode: string
  jobPositionTitle: string
  department?: string
  departmentId?: string
  occ: JobPosition
}

function getClassificationMetaKeys(orgId: string): string[] {
  const resolved = resolveWorkspaceOrgId(orgId)
  if (resolved === 'e0000000-0000-0000-0000-000000000001') {
    return Array.from(
      new Set([
        'adaptlearn_target_role_meta_' + orgId,
        'adaptlearn_target_role_meta_e0000000-0000-0000-0000-000000000001',
        'adaptlearn_target_role_meta_comp-technova',
        'adaptlearn_target_role_meta_workspace-development',
        'adaptlearn_target_role_meta_',
      ]),
    )
  }
  return Array.from(
    new Set([
      'adaptlearn_target_role_meta_' + orgId,
      'adaptlearn_target_role_meta_' + resolved,
    ]),
  )
}

export function getTargetRoleClassificationMetaMap(orgId: string): Record<string, RoleClassificationMeta> {
  const map: Record<string, RoleClassificationMeta> = {}
  if (typeof localStorage === 'undefined') return map
  try {
    for (const key of getClassificationMetaKeys(orgId)) {
      const raw = localStorage.getItem(key)
      if (!raw) continue
      const parsed = JSON.parse(raw) as Record<string, RoleClassificationMeta>
      for (const [idOrCode, val] of Object.entries(parsed || {})) {
        if (!val) continue
        const upperKey = idOrCode.toUpperCase()
        map[upperKey] = { ...(map[upperKey] || {}), ...val }
        if (val.code) {
          const upperCode = val.code.toUpperCase()
          map[upperCode] = { ...(map[upperCode] || {}), ...val }
        }
      }
    }
  } catch {
    // Ignore malformed localStorage cache
  }
  return map
}

export function resolveRoleClassification(params: {
  raw: Record<string, unknown>
  orgId: string
  liveDepts: DepartmentDto[]
  liveJobPositions: JobPositionDto[]
  meta?: RoleClassificationMeta
  storeRole?: Pick<TargetRoleModel, 'jobPositionCode' | 'jobPositionTitle' | 'department' | 'departmentId'>
}): ResolvedRoleClassification {
  const { raw: r, orgId, liveDepts, liveJobPositions, meta, storeRole } = params
  const rCode = String(r.code || '').toUpperCase()

  const rawFamilyCode =
    typeof r.familyCode === 'string' && r.familyCode && r.familyCode !== 'SOFTWARE_ENGINEERING'
      ? r.familyCode.trim()
      : undefined

  const explicitJobPositionCode =
    (typeof r.jobPositionCode === 'string' && r.jobPositionCode
      ? r.jobPositionCode
      : rawFamilyCode) ||
    meta?.jobPositionCode ||
    storeRole?.jobPositionCode

  const occ = resolveJobPositionForRole(
    {
      code: String(r.code || ''),
      title: String(r.name || ''),
      familyCode: String(r.familyCode || ''),
      jobPositionCode: explicitJobPositionCode,
    },
    orgId,
  )

  const posCode = explicitJobPositionCode || String(r.familyCode || '').trim() || occ.code
  const matchedJp = (liveJobPositions || []).find((jp) => {
    const jpCode = jp.code.toLowerCase().trim()
    const target = posCode.toLowerCase().trim()
    return jpCode === target || jpCode === occ.code.toLowerCase().trim() || jpCode === rCode.toLowerCase()
  })

  const matchedServerDept = (liveDepts || []).find((d) => {
    const posCodes = (d.jobPositionCodes || []).map((c) => c.toLowerCase().trim())
    const targetPos = posCode.toLowerCase().trim()
    const basePos = targetPos.replace(/\.00$/, '')
    const occBase = occ.code.toLowerCase().trim().replace(/\.00$/, '')
    const rCodeLower = rCode.toLowerCase()
    return (
      (targetPos && posCodes.some((c) => c === targetPos || c.replace(/\.00$/, '') === basePos)) ||
      (occ.code && posCodes.some((c) => c === occ.code.toLowerCase().trim() || c.replace(/\.00$/, '') === occBase)) ||
      posCodes.some((c) => c === rCodeLower) ||
      (d.code && (targetPos === d.code.toLowerCase() || rCodeLower === d.code.toLowerCase())) ||
      (d.id && String(r.departmentId || '') === d.id) ||
      (d.name && String(r.department || '').toLowerCase() === d.name.toLowerCase())
    )
  })

  const localDepts = loadDepartments(orgId)
  const matchedDept = matchedServerDept
    ? { id: matchedServerDept.id, name: matchedServerDept.name }
    : localDepts.find((d) =>
        (d.linkedJobPositions || []).some(
          (p) => p.replace(/\.00$/, '').toLowerCase().trim() === occ.code.replace(/\.00$/, '').toLowerCase().trim(),
        ),
      )

  const department =
    (typeof r.department === 'string' && r.department
      ? r.department
      : matchedDept?.name || undefined) ||
    meta?.department ||
    storeRole?.department

  const departmentId =
    (typeof r.departmentId === 'string' && r.departmentId
      ? r.departmentId
      : matchedDept?.id || undefined) ||
    meta?.departmentId ||
    storeRole?.departmentId

  const jobPositionCode = explicitJobPositionCode || meta?.jobPositionCode || occ.code
  const jobPositionTitle =
    matchedJp?.name || meta?.jobPositionTitle || storeRole?.jobPositionTitle || occ.name

  return {
    jobPositionCode,
    jobPositionTitle,
    department,
    departmentId,
    occ,
  }
}
