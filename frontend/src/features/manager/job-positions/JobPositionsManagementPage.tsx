import { useResettableState } from '../../../shared/hooks/useResettableState'
import * as React from 'react'
import { useTranslation } from "../../../shared/i18n/LanguageContext";
import {
  AlertTriangle,
  BookOpen,
  Building2,
  CheckCircle2,
  Edit3,
  Eye,
  FolderTree,
  Plus,
  Power,
  Search,
  User,
  UserCheck,
} from 'lucide-react'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../../../shared/components/ui/Card'
import { Input } from '../../../shared/components/ui/Input'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { Pagination } from '../../../shared/components/ui/Pagination'
import { StatCard } from '../../../shared/components/ui/StatCard'
import {
  Dialog,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../shared/components/ui/Dialog'
import {
  QuickConfigImportModal,
  type ImportPreset,
} from '../../../shared/components/import/QuickConfigImportModal'
import { useToast } from "../../../shared/hooks/useToast";
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { getActiveCompany, resolveWorkspaceOrgId } from '../../../shared/stores/companyStore'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { getMembers, getReferences } from '../../subscription/subscriptionApi'
import { fetchDepartments, createDepartmentApi, linkJobPositionToDepartment } from '../../../shared/api/departmentApi'
import { loadDepartments, saveDepartments, updateDepartment } from '../../../shared/stores/departmentStore'
import {
  createJobPosition,
  updateJobPosition,
  fetchJobPositions,
} from '../../../shared/api/jobPositionApi'
import { workspaceFetch } from '../../../shared/api/workspaceFetch'
import { PageLoader } from '../../../shared/components/ui/PageLoader'


interface MappedJobPositionRole {
  id: string
  code: string
  title: string
  version: string
  status: string
}

export interface AssignedExpert {
  id: string
  name: string
  email: string
  title: string
}

export interface JobPositionRecord {
  interests?: Record<string, number | null>
  id: string
  code: string // Job position code, e.g. 15-1252.00
  name: string
  description: string
  status: 'active' | 'inactive'
  assignedExperts: AssignedExpert[]
  microSkillCount: number
  moduleCount: number
  createdAt: string
}

const JOB_POSITION_PRESETS: ImportPreset[] = []

const PAGE_SIZE = 8
const INTEREST_FIELDS = ['interestRealistic', 'interestInvestigative', 'interestArtistic', 'interestSocial', 'interestEnterprising', 'interestConventional'] as const
const INTEREST_LABELS = ['R · Realistic', 'I · Investigative', 'A · Artistic', 'S · Social', 'E · Enterprising', 'C · Conventional']
const JOB_POSITIONS_STORAGE_PREFIX = 'adaptlearn_jobPositions_v2_'
const JOB_POSITIONS_STORAGE_PREFIX_SNAKE = 'adaptlearn_job_positions_v2_'

const getStoredJobPositions = (organizationId: string): JobPositionRecord[] | null => {
  try {
    const raw =
      localStorage.getItem(`${JOB_POSITIONS_STORAGE_PREFIX}${organizationId}`) ||
      localStorage.getItem(`${JOB_POSITIONS_STORAGE_PREFIX_SNAKE}${organizationId}`)
    if (raw) return JSON.parse(raw)
  } catch {}
  return null
}

const setStoredJobPositions = (organizationId: string, data: JobPositionRecord[]) => {
  try {
    const serialized = JSON.stringify(data)
    const effectiveOrg = organizationId || 'e0000000-0000-0000-0000-000000000001'
    localStorage.setItem(`${JOB_POSITIONS_STORAGE_PREFIX}${effectiveOrg}`, serialized)
    localStorage.setItem(`${JOB_POSITIONS_STORAGE_PREFIX_SNAKE}${effectiveOrg}`, serialized)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('adaptlearn_job_positions_updated', {
          detail: { organizationId: effectiveOrg },
        })
      )
    }
  } catch {}
}

export function JobPositionsManagementPage() {
  const { toast } = useToast()
  const { t, language } = useTranslation()
  const session = React.useContext(WorkspaceSessionContext)
  const activeCompany = getActiveCompany()
  const orgId = resolveWorkspaceOrgId(session?.identity?.organizationId || activeCompany?.id)
  const [savingJob, setSavingJob] = React.useState(false)

  const isAdministrator = Boolean(
    session?.identity?.roles?.includes('ORGANIZATION_ADMINISTRATOR') ||
    session?.identity?.roles?.includes('PLATFORM_ADMINISTRATOR')
  )
  const isLdManager = !isAdministrator && Boolean(
    session?.identity?.roles?.includes('LD_MANAGER') ||
    (typeof window !== 'undefined' && (window.location.pathname.includes('/manager/') || window.location.pathname.includes('/ld-manager/')))
  )

  const [managerDepartment, setManagerDepartment] = React.useState<{
    id: string
    code?: string
    name: string
    jobPositionCodes: string[]
  } | null>(() => {
    try {
      const localDepts = loadDepartments(orgId)
      const activeEmail = session?.identity?.email
      if (activeEmail) {
        const assignmentRaw =
          typeof window !== 'undefined'
            ? localStorage.getItem(`alg_employee_assignment_${activeEmail.toLowerCase().trim()}`)
            : null
        if (assignmentRaw) {
          const assignment = JSON.parse(assignmentRaw)
          const matched = localDepts.find(
            (d) =>
              (assignment.departmentId &&
                (d.id === assignment.departmentId || d.code === assignment.departmentId)) ||
              (assignment.departmentName &&
                d.name?.trim().toLowerCase() === assignment.departmentName.trim().toLowerCase())
          )
          if (matched) {
            return {
              id: matched.id,
              code: matched.code,
              name: matched.name,
              jobPositionCodes: matched.linkedJobPositions || [],
            }
          }
        }
      }
    } catch {}
    return null
  })

  React.useEffect(() => {
    let isMounted = true
    const loadManagerDept = async () => {
      try {
        const [members, depts, refs] = await Promise.all([
          getMembers(orgId).catch(() => []),
          fetchDepartments(orgId).catch(() => []),
          getReferences(orgId).catch(() => []),
        ])
        const currentMember = (members || []).find(
          (m) =>
            (session?.identity?.accountId && m.accountId === session?.identity?.accountId) ||
            (session?.identity?.email && m.email?.toLowerCase() === session?.identity?.email?.toLowerCase())
        )
        const localDepts = loadDepartments(orgId)

        // Merge departments from Neo4j, Postgres references, and localStorage
        const deptMap = new Map<string, any>()
        for (const ld of localDepts) {
          const key = (ld.name || ld.code || ld.id).toLowerCase().trim()
          deptMap.set(key, { ...ld, jobPositionCodes: ld.linkedJobPositions || [] })
        }
        for (const ref of refs || []) {
          if (ref.departmentId || ref.departmentName) {
            const key = (ref.departmentName || ref.departmentId).toLowerCase().trim()
            if (!deptMap.has(key)) {
              deptMap.set(key, {
                id: ref.departmentId,
                code: ref.departmentName,
                name: ref.departmentName,
                jobPositionCodes: [],
                linkedJobPositions: [],
              })
            }
          }
        }
        for (const d of depts || []) {
          const key = (d.name || d.code || d.id).toLowerCase().trim()
          const existing = deptMap.get(key)
          const serverCodes = d.jobPositionCodes || (d as any).linkedJobPositions || []
          deptMap.set(key, {
            ...existing,
            ...d,
            jobPositionCodes: serverCodes,
            linkedJobPositions: serverCodes,
          })
        }
        const effectiveDepts = Array.from(deptMap.values())

        let matched: any = null

        let localAssignmentObj: any = null
        if (session?.identity?.email) {
          try {
            const raw = localStorage.getItem(`alg_employee_assignment_${session.identity.email.toLowerCase().trim()}`)
            if (raw) localAssignmentObj = JSON.parse(raw)
          } catch {}
        }

        const targetDeptId = localAssignmentObj?.departmentId || currentMember?.departmentId
        const targetDeptName = localAssignmentObj?.departmentName || currentMember?.departmentName

        if (targetDeptId || targetDeptName) {
          matched = effectiveDepts.find((d) => {
            if (targetDeptId) {
              if (d.id === targetDeptId || d.code === targetDeptId) return true
              if ((d as any).uuid === targetDeptId || (d as any).uuidCode === targetDeptId) return true
            }
            if (targetDeptName && d.name) {
              if (d.name.trim().toLowerCase() === targetDeptName.trim().toLowerCase()) return true
            }
            return false
          })

          if (!matched && targetDeptName) {
            matched = {
              id: targetDeptId || `dept-${targetDeptName.toLowerCase().replace(/\s+/g, '-')}`,
              code: targetDeptName || 'DPT',
              name: targetDeptName,
              jobPositionCodes: [],
              linkedJobPositions: [],
            }
            if (!localAssignmentObj) {
              createDepartmentApi(orgId, {
                id: matched.id,
                code: matched.code,
                name: matched.name,
                status: 'ACTIVE',
              }).catch(() => {})
            }
          }
        }

        if (matched && isMounted) {
          const serverCodes = (matched as any).jobPositionCodes ?? (matched as any).linkedJobPositions
          let effectiveCodes: string[] = []
          if (Array.isArray(serverCodes) && (matched as any).createdAt !== undefined) {
            effectiveCodes = serverCodes
          } else {
            const localDeptMatch = localDepts.find(
              (ld) =>
                ld.id === matched.id ||
                ld.code === matched.code ||
                ld.name?.toLowerCase() === matched.name?.toLowerCase()
            )
            effectiveCodes = (serverCodes && serverCodes.length > 0) ? serverCodes : (localDeptMatch?.linkedJobPositions || [])
          }
          setManagerDepartment({
            id: matched.id,
            code: matched.code,
            name: matched.name,
            jobPositionCodes: effectiveCodes,
          })
        } else if (!matched && isMounted) {
          setManagerDepartment(null)
        }
      } catch {
        // Leave current or null
      }
    }
    loadManagerDept()
    window.addEventListener('departments_updated', loadManagerDept)
    window.addEventListener('adaptlearn_job_positions_updated', loadManagerDept)
    return () => {
      isMounted = false
      window.removeEventListener('departments_updated', loadManagerDept)
      window.removeEventListener('adaptlearn_job_positions_updated', loadManagerDept)
    }
  }, [orgId, session?.identity?.accountId, session?.identity?.email, isLdManager, session?.identity?.fullName])

  const [jobPositions, setJobPositions] = React.useState<JobPositionRecord[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<'ALL' | 'active' | 'inactive'>('ALL')
  
  // Synchronized state and persistent storage updater
  const setAndSaveJobPositions = React.useCallback(
    (updater: JobPositionRecord[] | ((prev: JobPositionRecord[]) => JobPositionRecord[])) => {
      setJobPositions((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        const seen = new Set<string>()
        const deduplicated = next.filter((item) => {
          const key = (item.code || item.id || '').toUpperCase().trim()
          if (!key || seen.has(key)) return false
          seen.add(key)
          return true
        })
        setStoredJobPositions(orgId, deduplicated)
        return deduplicated
      })
    },
    [orgId]
  )

  const [rolesByPosition, setRolesByPosition] = React.useState<Record<string, MappedJobPositionRole[]>>({})

  // Live database fetching from Neo4j merged with local state
  const fetchLiveJobPositions = React.useCallback(async () => {
    try {
      const [data, members, rolesRes] = await Promise.all([
        fetchJobPositions(orgId).catch(() => []),
        getMembers(orgId).catch(() => []),
        workspaceFetch(`/api/v1/organizations/${orgId}/roles`, {
          headers: { 'X-User-Role': 'LD_MANAGER' },
        }).catch(() => null),
      ])

      if (rolesRes && rolesRes.ok) {
        const rawRoles = await rolesRes.json().catch(() => [])
        if (Array.isArray(rawRoles) && Array.isArray(data)) {
          const map: Record<string, MappedJobPositionRole[]> = {}
          for (const pos of data) {
            const pCode = String(pos.code || '').trim().toLowerCase()
            const pBase = pCode.replace(/\.00$/, '')
            const pId = String(pos.id || '').trim().toLowerCase()
            const pName = String(pos.name || '').trim().toLowerCase()
            const matched: MappedJobPositionRole[] = []
            for (const r of rawRoles) {
              const rStatus = String(r.status || 'DRAFT').toUpperCase()
              if (rStatus === 'SUPERSEDED') continue
              const rFam = String(r.familyCode || '').trim().toLowerCase()
              const rJpCode = String(r.jobPositionCode || '').trim().toLowerCase()
              const rFamBase = rFam.replace(/\.00$/, '')
              const rJpBase = rJpCode.replace(/\.00$/, '')
              const isMatch =
                (pCode && (rFam === pCode || rJpCode === pCode || rFamBase === pBase || rJpBase === pBase)) ||
                (pId && (rFam === pId || rJpCode === pId)) ||
                (pName && (rFam === pName || rJpCode === pName))
              if (isMatch) {
                matched.push({
                  id: String(r.id || r.code || ''),
                  code: String(r.code || '').split('#')[0],
                  title: String(r.name || r.code || ''),
                  version: String(r.version || '1.0'),
                  status: rStatus,
                })
              }
            }
            if (pos.code) map[String(pos.code).toUpperCase().trim()] = matched
            if (pos.id) map[String(pos.id).toUpperCase().trim()] = matched
          }
          setRolesByPosition(map)
        }
      }

      if (Array.isArray(data)) {
        if (data.length === 0) {
          const currentStored = getStoredJobPositions(orgId) || []
          setJobPositions(currentStored)
          return
        }

        const currentStored = getStoredJobPositions(orgId) || []
        const storedByCode = new Map(currentStored.map((o) => [o.code, o]))

        // Dynamic expert lookup from live organization members
        const expertsByPositionCode = new Map<string, AssignedExpert[]>()
        for (const member of members || []) {
          const isExpert = (member.roles || []).some((r: string) =>
            r.toUpperCase().includes('EXPERT')
          )
          const posRef = member.jobPositionReferenceId || member.jobPositionName
          if (posRef) {
            const list = expertsByPositionCode.get(posRef) || []
            list.push({
              id: member.membershipId || member.accountId || member.email,
              name: member.fullName || member.email,
              email: member.email,
              title: isExpert ? 'Subject Matter Expert' : 'Domain Specialist',
            })
            expertsByPositionCode.set(posRef, list)
          }
        }

        const mapped: JobPositionRecord[] = data.map((item: any) => {
          const code = item.code || item.id || ''
          const localMatch = storedByCode.get(code)
          const dynamicExperts =
            expertsByPositionCode.get(code) ||
            (item.name ? expertsByPositionCode.get(item.name) : []) ||
            []

          const effectiveExperts =
            localMatch && localMatch.assignedExperts && localMatch.assignedExperts.length > 0
              ? localMatch.assignedExperts
              : dynamicExperts

          return {
            id: item.id || item.code || '',
            code,
            name: item.name || item.title || '',
            interests: Object.fromEntries(INTEREST_FIELDS.map(key => [key, item[key] ?? null])),
            description: item.description || localMatch?.description || '',
            status: localMatch?.status || (String(item.status || 'ACTIVE').toLowerCase() === 'inactive' ? 'inactive' : 'active'),
            assignedExperts: effectiveExperts,
            microSkillCount: item.microSkillCount || (item.roles ? item.roles.reduce((acc: number, r: any) => acc + (r.skillCount || 0), 0) : 0),
            moduleCount: item.roleCount || item.moduleCount || (item.roles ? item.roles.length * 3 : 0),
            createdAt: item.createdAt || localMatch?.createdAt || new Date().toISOString().split('T')[0],
          }
        })

        // Also keep any custom jobPositions created by the user that are not in the backend
        const backendCodes = new Set(mapped.map((m) => m.code))
        const customCreated = currentStored.filter((s) => !backendCodes.has(s.code))
        const merged = [...customCreated, ...mapped]

        setJobPositions(merged)
        setStoredJobPositions(orgId, merged)
        return
      }
    } catch (e) {
      console.warn('Failed to fetch live jobPositions:', e)
    } finally {
      setIsLoading(false)
    }
  }, [orgId])

  React.useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Synchronize the pending state of the external data request when its scope changes.
    fetchLiveJobPositions()
  }, [fetchLiveJobPositions])

  // Synchronize state when active company scope changes
  React.useEffect(() => {
    const handleSync = () => {
      fetchLiveJobPositions()
    }
    window.addEventListener('active_company_changed', handleSync)
    return () => {
      window.removeEventListener('active_company_changed', handleSync)
    }
  }, [fetchLiveJobPositions])

  // Import Modal
  const [isImportModalOpen, setIsImportModalOpen] = React.useState(false)

  // Create / Edit Job Position Modal
  const [isJobPositionModalOpen, setIsJobPositionModalOpen] = React.useState(false)
  const [editingJobPosition, setEditingJobPosition] = React.useState<JobPositionRecord | null>(null)
  const [occName, setOccName] = React.useState('')
  const [occCode, setOccCode] = React.useState('')
  const [occDescription, setOccDescription] = React.useState('')
  const [occInterests, setOccInterests] = React.useState<Record<string, string>>({})
  // View Details Modal (Includes RIASEC profile view)
  const [viewingDetailsJobPosition, setViewingDetailsJobPosition] = React.useState<JobPositionRecord | null>(null)

  // Deactivate Confirmation Modal
  const [jobPositionToDeactivate, setJobPositionToDeactivate] = React.useState<JobPositionRecord | null>(null)

  // Department-scoped list for L&D Managers; full catalog for administrators or unassigned L&D managers
  const scopedJobPositions = React.useMemo(() => {
    if (!isLdManager) {
      return jobPositions
    }
    if (!managerDepartment) {
      return []
    }
    const allowedCodes = new Set(
      (managerDepartment.jobPositionCodes || []).map((c) => c.toLowerCase().trim())
    )
    if (allowedCodes.size === 0) {
      return []
    }
    return jobPositions.filter((o) => {
      const code = (o.code || '').toLowerCase().trim()
      const id = (o.id || '').toLowerCase().trim()
      const baseCode = code.replace(/\.00$/, '')
      const allowedBaseMatches = Array.from(allowedCodes).some((c) => c.replace(/\.00$/, '') === baseCode)
      return allowedCodes.has(code) || allowedCodes.has(id) || allowedBaseMatches
    })
  }, [jobPositions, isLdManager, managerDepartment])

  // Filtered List
  const filteredJobPositions = React.useMemo(() => {
    return scopedJobPositions
      .filter((o) => {
        const matchesSearch =
          o.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          o.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
          o.description.toLowerCase().includes(searchQuery.toLowerCase())
        const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter
        return matchesSearch && matchesStatus
      })
      .sort((a, b) => {
        const timeA = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const timeB = b.createdAt ? new Date(b.createdAt).getTime() : 0
        if (timeA !== timeB) return timeB - timeA
        return (b.id || '').localeCompare(a.id || '')
      })
  }, [scopedJobPositions, searchQuery, statusFilter])

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredJobPositions.length / PAGE_SIZE))
  const [currentPage, setCurrentPage] = useResettableState(1, [searchQuery, statusFilter])
  const paginatedJobPositions = React.useMemo(() => {
    const startIndex = (currentPage - 1) * PAGE_SIZE
    return filteredJobPositions.slice(startIndex, startIndex + PAGE_SIZE)
  }, [filteredJobPositions, currentPage])


  // Open Create Modal
  const handleOpenCreate = () => {
    setEditingJobPosition(null)
    setOccName('')

    // Generate unique code that doesn't collide with ANY existing job position
    const existingCodes = new Set(
      jobPositions.map((p) => p.code.toLowerCase().trim())
    )
    const candidateCodes = ['SEC-ENG', 'AI-ENG', 'CLOUD-ENG', 'ARCH-ENG', 'DATA-ENG', 'QA-ENG']
    let defaultCode = candidateCodes.find((c) => !existingCodes.has(c.toLowerCase()))
    if (!defaultCode) {
      let suffix = 2
      while (
        existingCodes.has(`sec-eng-${suffix}`) ||
        existingCodes.has(`sec-eng-0${suffix}`) ||
        existingCodes.has(`sec-eng-${String(suffix).padStart(2, '0')}`)
      ) {
        suffix++
      }
      defaultCode = `SEC-ENG-${String(suffix).padStart(2, '0')}`
    }
    setOccCode(defaultCode)
    setOccDescription('')
    setOccInterests({})
    setIsJobPositionModalOpen(true)
  }

  // Open Edit Modal
  const handleOpenEdit = (occ: JobPositionRecord) => {
    setEditingJobPosition(occ)
    setOccName(occ.name)
    setOccCode(occ.code)
    setOccDescription(occ.description)
    setOccInterests(Object.fromEntries(INTEREST_FIELDS.map(key => [key, occ.interests?.[key] == null ? '' : String(occ.interests[key])])))
    setIsJobPositionModalOpen(true)
  }

  const linkJobPositionCodesToManagerDepartment = React.useCallback(
    async (codes: string[]) => {
      if (!managerDepartment || codes.length === 0) return

      const normalizedNewCodes = codes.map((c) => c.trim()).filter(Boolean)
      if (normalizedNewCodes.length === 0) return

      const nextStateCodes = Array.from(
        new Set([
          ...(managerDepartment.jobPositionCodes || []),
          ...normalizedNewCodes,
          ...normalizedNewCodes.map((c) => c.toLowerCase()),
          ...normalizedNewCodes.map((c) => c.replace(/\.00$/, '')),
          ...normalizedNewCodes.map((c) => c.replace(/\.00$/, '').toLowerCase()),
        ])
      )
      setManagerDepartment((prev) => (prev ? { ...prev, jobPositionCodes: nextStateCodes } : prev))

      try {
        const serverDepts = await fetchDepartments(orgId).catch(() => [])
        let serverDept = (serverDepts || []).find(
          (d) =>
            d.id === managerDepartment.id ||
            d.code === managerDepartment.id ||
            (managerDepartment.code && d.code === managerDepartment.code) ||
            d.name.trim().toLowerCase() === managerDepartment.name.trim().toLowerCase()
        )

        if (!serverDept) {
          const deptCode = managerDepartment.code || managerDepartment.name.toUpperCase().slice(0, 8)
          serverDept = await createDepartmentApi(orgId, {
            id: managerDepartment.id,
            code: deptCode,
            name: managerDepartment.name,
            status: 'ACTIVE',
          })
        }

        const deptTargets = Array.from(
          new Set([serverDept.id, serverDept.code, managerDepartment.id, managerDepartment.code].filter(Boolean) as string[])
        )

        for (const jpCode of normalizedNewCodes) {
          let linked = false
          let lastError: unknown = null
          for (const target of deptTargets) {
            try {
              await linkJobPositionToDepartment(orgId, target, jpCode)
              linked = true
              break
            } catch (err) {
              lastError = err
            }
          }
          if (!linked && lastError) {
            throw lastError
          }
        }

        const localDepts = loadDepartments(orgId)
        const targetLocalDept = localDepts.find(
          (d) =>
            d.id === serverDept?.id ||
            d.id === managerDepartment.id ||
            d.code === serverDept?.code ||
            (managerDepartment.code && d.code === managerDepartment.code) ||
            d.name.trim().toLowerCase() === managerDepartment.name.trim().toLowerCase()
        )

        if (targetLocalDept) {
          const nextLinked = Array.from(
            new Set([
              ...(targetLocalDept.linkedJobPositions || []),
              ...(serverDept.jobPositionCodes || []),
              ...normalizedNewCodes,
            ])
          )
          updateDepartment(targetLocalDept.id, { linkedJobPositions: nextLinked }, orgId)
        } else {
          const createdDeptRecord = {
            id: serverDept.id || managerDepartment.id,
            code: serverDept.code || managerDepartment.code || managerDepartment.name.toUpperCase().slice(0, 8),
            name: serverDept.name || managerDepartment.name,
            description: '',
            status: 'active' as const,
            linkedJobPositions: Array.from(
              new Set([...(serverDept.jobPositionCodes || []), ...normalizedNewCodes])
            ),
            organizationId: orgId,
            createdAt: new Date().toISOString(),
          }
          saveDepartments([createdDeptRecord, ...localDepts], orgId)
        }

        window.dispatchEvent(new Event('departments_updated'))
      } catch (err) {
        console.warn('Failed to link job position(s) to manager department:', err)
        toast({
          title: t('riasecUi.error'),
          description:
            err instanceof Error
              ? `Job position saved, but linking to ${managerDepartment.name} failed: ${err.message}`
              : `Job position saved, but linking to ${managerDepartment.name} failed.`,
          variant: 'destructive',
        })
      }
    },
    [managerDepartment, orgId, t, toast]
  )

  const handleSaveJobPosition = async (e: React.FormEvent) => {
    e.preventDefault()
    if (savingJob) return
    setSavingJob(true)
    try {
      const codeUpper = occCode.trim().toUpperCase()
      if (!occName.trim() || !codeUpper) return
      if (jobPositions.some(p => p.code.toUpperCase() === codeUpper && p.id !== editingJobPosition?.id)) throw new Error('A job position with this code already exists.')
      const filled = INTEREST_FIELDS.filter(key => (occInterests[key] ?? '').trim() !== '')
      if (filled.length !== 0 && filled.length !== 6) throw new Error('Enter all six RIASEC scores or leave all six blank.')
      if (filled.some(key => !/^\d+$/.test(occInterests[key]) || Number(occInterests[key]) > 40)) throw new Error('RIASEC scores must be integers from 0 to 40.')
      const payload = { code: codeUpper, name: occName.trim(), description: occDescription.trim(), ...Object.fromEntries(INTEREST_FIELDS.map(key => [key, filled.length ? Number(occInterests[key]) : null])), ...(editingJobPosition ? {} : { status: 'ACTIVE' }) }
      const accepted = editingJobPosition ? await updateJobPosition(orgId, editingJobPosition.id, payload) : await createJobPosition(orgId, payload)
      const existing = jobPositions.find(p => p.id === accepted.id)
      const newOcc: JobPositionRecord = {
        id: accepted.id, code: accepted.code, name: accepted.name,
        interests: Object.fromEntries(INTEREST_FIELDS.map(key => [key, accepted[key] ?? null])),
        description: occDescription.trim(), status: accepted.status?.toUpperCase() === 'INACTIVE' ? 'inactive' : 'active',
        assignedExperts: existing?.assignedExperts ?? [], microSkillCount: accepted.microSkillCount,
        moduleCount: existing?.moduleCount ?? 0, createdAt: existing?.createdAt ?? new Date().toISOString(),
      }
      setAndSaveJobPositions(prev => editingJobPosition?.id
        ? prev.map(record => record.id === accepted.id ? { ...record, ...newOcc } : record)
        : [newOcc, ...prev.filter(record => record.id !== accepted.id)])
      setIsJobPositionModalOpen(false)
      setEditingJobPosition(null)
      if (!editingJobPosition?.id) {
        // Automatically assign created job position to the manager's department
        await linkJobPositionCodesToManagerDepartment([newOcc.code])
      }
      window.dispatchEvent(new Event('adaptlearn_job_positions_updated'))
      toast({ title: t('riasecUi.saved'), description: accepted.name, variant: 'success' })
    } catch (err: unknown) {
      toast({ title: t('riasecUi.error'), description: err instanceof Error ? err.message : t('riasecUi.error'), variant: 'destructive' })
    } finally { setSavingJob(false) }
  }

  // Check whether a job position has any active / published target roles assigned to it
  const getActiveTargetRolesForJobPosition = React.useCallback(
    async (occ: JobPositionRecord): Promise<string[]> => {
      const normalizeOccCode = (c?: string) =>
        (c || '').trim().toLowerCase().replace(/\.00$/, '')
      const targetOccCode = normalizeOccCode(occ.code)
      if (!targetOccCode) return []

      let metaMap: Record<
        string,
        {
          jobPositionCode?: string
          jobPositionTitle?: string
          status?: string
        }
      > = {}
      try {
        const rawMeta = localStorage.getItem('adaptlearn_target_role_meta_' + orgId)
        if (rawMeta) {
          metaMap = JSON.parse(rawMeta)
        }
      } catch {}

      const currentActiveComp = getActiveCompany()
      const compId = currentActiveComp?.id
      const isSameOrg =
        compId &&
        (compId === orgId ||
          (orgId === 'e0000000-0000-0000-0000-000000000001' && compId === 'comp-technova'))
      const storeRoles = isSameOrg ? currentActiveComp?.targetRoles || [] : []

      let backendRoles: Record<string, unknown>[] = []
      try {
        const res = await workspaceFetch(`/api/v1/organizations/${orgId}/roles`, {
          headers: {
            'X-User-Role': 'LD_MANAGER',
          },
        })
        if (res.ok) {
          const data = await res.json()
          if (Array.isArray(data)) {
            backendRoles = data as Record<string, unknown>[]
          }
        }
      } catch {}

      const activeRoleTitles: string[] = []
      const seenLineageCodes = new Set<string>()

      for (const r of backendRoles) {
        const rawStatus = String(r.status || '').toLowerCase().trim()
        if (rawStatus === 'superseded') continue

        const rCode = String(r.code || '').trim().toUpperCase()
        const rId = String(r.id || '').trim()
        const rVersion = String(r.version || '1.0').trim()
        const rTitle = String(r.name || r.title || rCode).trim()

        const meta = metaMap[rCode] || metaMap[rId]
        const storeRole = storeRoles.find(
          (tr) =>
            tr.id === rId ||
            (tr.code?.toUpperCase() === rCode && String(tr.version || '1.0') === rVersion),
        )

        const rawFamilyCode =
          typeof r.familyCode === 'string' &&
          r.familyCode &&
          r.familyCode !== 'SOFTWARE_ENGINEERING'
            ? r.familyCode.trim()
            : undefined

        const explicitJobPositionCode =
          typeof r.jobPositionCode === 'string' && r.jobPositionCode
            ? r.jobPositionCode
            : meta?.jobPositionCode || storeRole?.jobPositionCode || rawFamilyCode

        if (!explicitJobPositionCode) {
          // A role without explicit job position assignment is not assigned to this job position
          continue
        }

        const effectiveOccCode = normalizeOccCode(explicitJobPositionCode)

        if (effectiveOccCode === targetOccCode) {
          seenLineageCodes.add(`${rCode}::${rVersion}`)
          const isPublishedOrActive =
            rawStatus === 'published' ||
            rawStatus === 'active' ||
            meta?.status === 'published' ||
            storeRole?.status === 'published'
          if (isPublishedOrActive) {
            activeRoleTitles.push(`${rTitle} (${rCode})`)
          }
        }
      }

      for (const sr of storeRoles) {
        const srCode = String(sr.code || '').trim().toUpperCase()
        const srVersion = String(sr.version || '1.0').trim()
        if (seenLineageCodes.has(`${srCode}::${srVersion}`)) continue
        if (
          backendRoles.some(
            (br) => String(br.code || '').trim().toUpperCase() === srCode,
          )
        ) {
          continue
        }

        const meta = metaMap[srCode] || metaMap[sr.id]
        const explicitJobPositionCode =
          sr.jobPositionCode || meta?.jobPositionCode || sr.familyCode
        if (!explicitJobPositionCode) {
          continue
        }

        const effectiveOccCode = normalizeOccCode(explicitJobPositionCode)

        if (effectiveOccCode === targetOccCode) {
          const isPublishedOrActive =
            sr.status === 'published' ||
            meta?.status === 'published'
          if (isPublishedOrActive) {
            activeRoleTitles.push(`${sr.title} (${srCode})`)
          }
        }
      }

      return activeRoleTitles
    },
    [orgId],
  )

  const handleRequestDeactivate = async (occ: JobPositionRecord) => {
    const activeRoles = await getActiveTargetRolesForJobPosition(occ)
    if (activeRoles.length > 0) {
      toast({
        title: 'Cannot Deactivate Job Position',
        description: `${occ.name} (${occ.code}) still has active target role(s) assigned to it: ${activeRoles.slice(0, 3).join(', ')}${activeRoles.length > 3 ? ` (+${activeRoles.length - 3} more)` : ''}. Please unpublish all associated target roles before deactivating.`,
        variant: 'destructive',
      })
      return
    }
    setJobPositionToDeactivate(occ)
  }

  // Toggle Job Position Active Status
  const handleToggleStatus = async (occ: JobPositionRecord) => {
    const nextStatus = occ.status === 'active' ? 'inactive' : 'active'
    if (nextStatus === 'inactive') {
      const activeRoles = await getActiveTargetRolesForJobPosition(occ)
      if (activeRoles.length > 0) {
        toast({
          title: 'Cannot Deactivate Job Position',
          description: `${occ.name} (${occ.code}) still has active target role(s) assigned to it: ${activeRoles.slice(0, 3).join(', ')}${activeRoles.length > 3 ? ` (+${activeRoles.length - 3} more)` : ''}. Please unpublish all associated target roles before deactivating.`,
          variant: 'destructive',
        })
        return
      }
    }
    const orgId = resolveWorkspaceOrgId(session?.identity?.organizationId || activeCompany?.id)
    try {
      await updateJobPosition(orgId, occ.id, {
        code: occ.code,
        name: occ.name,
        status: nextStatus === 'active' ? 'ACTIVE' : 'INACTIVE',
      }).catch((err) => {
        console.warn('Backend updateJobPosition warning:', err)
      })
      setAndSaveJobPositions((prev) =>
        prev.map((o) =>
          o.id === occ.id || (o.code && occ.code && o.code.toUpperCase() === occ.code.toUpperCase())
            ? { ...o, status: nextStatus }
            : o
        )
      )
      toast({
        title: nextStatus === 'active' ? 'Job Position Activated' : 'Job Position Deactivated',
        description: `${occ.name} status updated to ${nextStatus}.`,
        variant: 'info',
      })
    } catch (err: unknown) {
      toast({
        title: 'Status Update Failed',
        description: err instanceof Error ? err.message : 'Failed to update job position status.',
        variant: 'destructive',
      })
    }
  }

  // Import handler
  const handleImportJobPositions = async (importedData: unknown, _source: 'preset' | 'custom') => {
    const rawList: unknown[] = Array.isArray(importedData)
      ? importedData
      : (typeof importedData === 'object' && importedData !== null && 'jobPositions' in importedData && Array.isArray((importedData as Record<string, unknown>).jobPositions))
      ? ((importedData as Record<string, unknown>).jobPositions as unknown[])
      : [importedData]

    const validJobPositions: JobPositionRecord[] = []
    for (const rawItem of rawList) {
      if (typeof rawItem !== 'object' || rawItem === null) continue
      const item = rawItem as Record<string, unknown>
      if (!item.name) continue
      validJobPositions.push({
        id: String(item.id || `occ-imp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`),
        code: String(item.code || `15-${(1250 + jobPositions.length + validJobPositions.length + 1).toString().padStart(4, '0')}.00`),
        name: String(item.name).trim(),
        description: String(item.description || 'Imported curricular jobPosition domain.'),
        status: item.status === 'inactive' ? 'inactive' : 'active',
        assignedExperts: Array.isArray(item.assignedExperts) ? (item.assignedExperts as JobPositionRecord['assignedExperts']) : [],
        microSkillCount: Number(item.microSkillCount) || 0,
        moduleCount: Number(item.moduleCount) || 0,
        createdAt: String(item.createdAt || new Date().toISOString().split('T')[0]),
      })
    }

    if (validJobPositions.length === 0) {
      toast({
        title: 'Import Failed',
        description: 'No valid jobPosition records found in the imported file.',
        variant: 'destructive',
      })
      return
    }

    setAndSaveJobPositions((prev) => [...validJobPositions, ...prev])

    if (managerDepartment && validJobPositions.length > 0) {
      await linkJobPositionCodesToManagerDepartment(validJobPositions.map((p) => p.code))
    }

    toast({
      title: 'JobPositions Imported',
      description: `Successfully imported ${validJobPositions.length} jobPosition(s) into catalog.`,
      variant: 'success',
    })
    setIsImportModalOpen(false)
  }

  // Aggregate Metrics (scoped to manager's department if LD_MANAGER)
  const totalJobPositions = scopedJobPositions.length
  const activeCount = scopedJobPositions.filter((o) => o.status === 'active').length
  const inactiveCount = scopedJobPositions.filter((o) => o.status === 'inactive').length

  return (
    <WorkspaceLayout>
      <div className="space-y-6 pb-16">
        {/* Actions Bar (Styled identical to Target Roles / Discipline page) */}
        <PageHeader
          icon={<FolderTree size={26} aria-hidden="true" />}
          title="Job Positions"
          description={
            isLdManager && managerDepartment
              ? `Govern job position classifications and skill footprints for ${managerDepartment.name}.`
              : 'Govern job position classifications, skill footprints, and competency scopes across departments.'
          }
          actions={
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                size="sm"
                leftIcon={<Plus className="h-4 w-4" />}
                onClick={handleOpenCreate}
                className="font-semibold shadow-2xs"
              >
                Create
              </Button>
            </div>
          }
        />

        {/* Aggregate KPI StatCards (Variant gradient identical to Target Roles) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            variant="gradient"
            icon={<FolderTree className="h-4 w-4 text-primary" />}
            title="Job Positions"
            value={isLoading ? '—' : `${totalJobPositions} Job Positions`}
            valueClassName="text-primary"
            description="Industry classifications"
          />

          <StatCard
            variant="gradient"
            icon={<UserCheck className="h-4 w-4 text-success" />}
            title="Active Positions"
            value={isLoading ? '—' : `${activeCount} Active`}
            valueClassName="text-success"
            description="Governed in organization"
          />

          <StatCard
            variant="gradient"
            icon={<AlertTriangle className="h-4 w-4 text-muted-foreground" />}
            title="Inactive Positions"
            value={isLoading ? '—' : `${inactiveCount} Inactive`}
            valueClassName="text-muted-foreground"
            description="Suspended classifications"
          />
        </div>

        {/* JOB_POSITIONS CATALOG TABLE CARD */}
        <Card className="border border-border shadow-xs overflow-hidden">
          <CardHeader>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <FolderTree className="h-4 w-4 text-primary" />
                  Job Positions Directory
                </CardTitle>
                <CardDescription>
                  {isLdManager && managerDepartment
                    ? `Browse and govern job position classifications and skill footprints for ${managerDepartment.name}.`
                    : 'Browse and govern job position classifications, skill footprints, and competency scopes across departments.'}
                </CardDescription>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="flex items-center gap-2.5 flex-wrap py-0.5">
                <div className="relative w-56">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search job positions..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-2xs transition-colors"
                  />
                </div>

                <div className="flex items-center gap-1.5 bg-background border border-border rounded-lg px-2.5 py-1.5 shadow-2xs">
                  <span className="text-[11px] text-muted-foreground font-medium">Status:</span>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'active' | 'inactive')}
                    aria-label="Filter by Status"
                    className="text-xs bg-transparent text-foreground border-0 focus:outline-none cursor-pointer font-medium"
                  >
                    <option value="ALL">All ({totalJobPositions})</option>
                    <option value="active">Active ({activeCount})</option>
                    <option value="inactive">Inactive ({inactiveCount})</option>
                  </select>
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {isLoading ? (
              <PageLoader className="border-0 shadow-none" label="Loading job positions…" />
            ) : scopedJobPositions.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground space-y-3">
                <FolderTree className="h-10 w-10 mx-auto text-muted-foreground/40" />
                <p className="text-base font-semibold text-foreground">No job positions found</p>
                <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                  {isLdManager && managerDepartment
                    ? `No job positions are currently associated with ${managerDepartment.name}.`
                    : 'Create job positions to start structuring competency requirements.'}
                </p>
                <div className="pt-2">
                  <Button variant="primary" size="sm" onClick={handleOpenCreate} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Create Job Position
                  </Button>
                </div>
              </div>
            ) : filteredJobPositions.length === 0 ? (
              <div className="p-12 text-center text-muted-foreground space-y-2">
                <FolderTree className="h-8 w-8 mx-auto text-muted-foreground/40" />
                <p className="text-sm font-medium">No job positions match your search criteria</p>
                <p className="text-xs text-muted-foreground/80">Try adjusting your keyword filter or status dropdown.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-muted-foreground uppercase text-[11px] font-semibold">
                      <th className="py-2.5 px-3">CODE</th>
                      <th className="py-2.5 px-3">JOB POSITION &amp; SCOPE</th>
                      <th className="py-2.5 px-3 text-center">ROLES</th>
                      <th className="py-2.5 px-3 text-center">MICRO-SKILLS</th>
                      <th className="py-2.5 px-3 text-center">MODULES</th>
                      <th className="py-2.5 px-3">STATUS</th>
                      <th className="py-2.5 px-3 text-right">ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {paginatedJobPositions.map((occ) => {
                      const mappedRoles =
                        rolesByPosition[(occ.code || '').toUpperCase().trim()] ||
                        rolesByPosition[(occ.id || '').toUpperCase().trim()] ||
                        []
                      return (
                      <tr key={occ.id} className="hover:bg-muted/20 transition-colors">
                        <td className="py-3 px-3 font-mono font-bold text-foreground whitespace-nowrap">
                          {occ.code}
                        </td>
                        <td className="py-3 px-3 max-w-xs">
                          <div className="font-semibold text-foreground text-sm leading-snug">{occ.name}</div>
                          <div className="text-muted-foreground text-xs line-clamp-1 max-w-md mt-0.5" title={occ.description}>
                            {occ.description}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center font-medium">
                          <span className="font-semibold text-foreground">{mappedRoles.length}</span> {mappedRoles.length === 1 ? 'role' : 'roles'}
                        </td>
                        <td className="py-3 px-3 text-center font-medium">
                          <span className="font-semibold text-foreground">{occ.microSkillCount}</span> skills
                        </td>
                        <td className="py-3 px-3 text-center font-medium">
                          <span className="font-semibold text-foreground">{occ.moduleCount}</span> modules
                        </td>
                        <td className="py-3 px-3">
                          {occ.status === 'active' ? (
                            <Badge variant="success">ACTIVE</Badge>
                          ) : (
                            <Badge variant="outline" className="text-muted-foreground">INACTIVE</Badge>
                          )}
                        </td>
                        <td className="py-3 px-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Details (Includes RIASEC profile) */}
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => setViewingDetailsJobPosition(occ)}
                              title="View Details & RIASEC"
                              aria-label="View Details & RIASEC"
                            >
                              <Eye className="h-4 w-4 text-primary" />
                            </Button>

                            {/* Edit Job Position */}
                            <Button
                              variant="outline"
                              size="sm"
                              className="h-8 w-8 p-0"
                              onClick={() => handleOpenEdit(occ)}
                              title="Edit Job Position"
                              aria-label="Edit Job Position"
                            >
                              <Edit3 className="h-4 w-4 text-foreground" />
                            </Button>

                            {/* Toggle Active/Inactive */}
                            <Button
                              variant="outline"
                              size="sm"
                              className={`h-8 w-8 p-0 ${
                                occ.status === 'active'
                                  ? 'text-destructive hover:bg-destructive/10'
                                  : 'text-success hover:bg-success/10'
                              }`}
                              onClick={() => {
                                if (occ.status === 'active') {
                                  handleRequestDeactivate(occ)
                                } else {
                                  handleToggleStatus(occ)
                                }
                              }}
                              title={occ.status === 'active' ? 'Deactivate Job Position' : 'Activate Job Position'}
                              aria-label={occ.status === 'active' ? 'Deactivate Job Position' : 'Activate Job Position'}
                            >
                              {occ.status === 'active' ? (
                                <Power className="h-4 w-4 text-destructive" />
                              ) : (
                                <CheckCircle2 className="h-4 w-4 text-success" />
                              )}
                            </Button>
                          </div>
                        </td>
                      </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination if multiple pages */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-border flex justify-end">
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* QUICK CONFIG IMPORT MODAL */}
      <QuickConfigImportModal
        open={isImportModalOpen}
        onOpenChange={setIsImportModalOpen}
        title="Import Job Positions"
        entityName="Job Positions"
        description="Select a curated job position domain catalog or paste a JSON array of custom job positions."
        presets={JOB_POSITION_PRESETS}
        onImport={handleImportJobPositions}
        sampleJsonPlaceholder={`[
  {
    "code": "15-1252.00",
    "name": "Software Developers",
    "description": "Continuous delivery, microservices architecture, and cloud infrastructure.",
    "status": "active"
  }
]`}
      />

      {/* VIEW DETAILS MODAL (WITH RIASEC INTEREST PROFILE) */}
      <Dialog open={!!viewingDetailsJobPosition} onOpenChange={() => setViewingDetailsJobPosition(null)} className="max-w-3xl w-full h-[88vh] max-h-[88vh] flex flex-col p-6 overflow-hidden">
        {viewingDetailsJobPosition && (
          <>
            <DialogHeader className="shrink-0 mb-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <div>
                    <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2 flex-wrap">
                      <span>Job Position Details: {viewingDetailsJobPosition.name}</span>
                      <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border font-semibold">
                        {viewingDetailsJobPosition.code}
                      </span>
                    </DialogTitle>
                  </div>
                </div>

                <Badge variant={viewingDetailsJobPosition.status === 'active' ? 'success' : 'outline'}>
                  {viewingDetailsJobPosition.status.toUpperCase()}
                </Badge>
              </div>
              <DialogDescription className="text-xs text-muted-foreground">
                Standardized occupational specifications, skill footprint, and RIASEC vocational orientation.
              </DialogDescription>
            </DialogHeader>

            <div className="flex-1 overflow-y-auto [scrollbar-gutter:stable] pr-1.5 space-y-4 text-xs min-h-0">
              {/* Unified Job Position Overview Card */}
              <div className="p-4 rounded-xl border border-border bg-card space-y-3.5 shadow-2xs">
                {/* Top Row: Classification */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
                  <div className="space-y-1">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                      Industry Occupational Standard
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-foreground">
                        {viewingDetailsJobPosition.name}
                      </span>
                      <Badge
                        variant="outline"
                        className="font-mono text-xs font-semibold text-primary border-primary/30 bg-primary/5"
                      >
                        {viewingDetailsJobPosition.code}
                      </Badge>
                    </div>
                  </div>

                  {viewingDetailsJobPosition.assignedExperts && viewingDetailsJobPosition.assignedExperts.length > 0 && (
                    <div className="shrink-0 flex items-center gap-2 sm:border-l sm:border-border sm:pl-4">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground shrink-0 border border-border/80">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                          Assigned Experts
                        </div>
                        <div className="text-xs font-semibold text-foreground truncate max-w-[200px]" title={viewingDetailsJobPosition.assignedExperts.map(e => e.name).join(', ')}>
                          {viewingDetailsJobPosition.assignedExperts.map(e => e.name).join(', ')}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Middle Row: Scope & Domain Description */}
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Scope &amp; Domain Description
                  </div>
                  <p className="text-foreground leading-relaxed text-xs">
                    {viewingDetailsJobPosition.description ||
                      'Standardized industry job classification defining knowledge requirements, competency boundaries, and vocational competencies.'}
                  </p>
                </div>

                <div className="space-y-2"><h3 className="text-body-sm font-semibold">RIASEC interests · 0–40</h3><div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{INTEREST_FIELDS.map((key, i) => <div key={key} className="rounded-lg border border-border p-3 text-body-sm">{INTEREST_LABELS[i]}: {viewingDetailsJobPosition.interests?.[key] ?? '—'}</div>)}</div></div>
                {/* Bottom Row: Key Metrics Summary Strip */}
                <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-border/70">
                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      Micro-Skills
                    </div>
                    <div className="text-sm font-bold text-foreground mt-0.5">
                      {viewingDetailsJobPosition.microSkillCount} Skills Covered
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      Learning Modules
                    </div>
                    <div className="text-sm font-bold text-foreground mt-0.5">
                      {viewingDetailsJobPosition.moduleCount} Modules Linked
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                    <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                      Governance Status
                    </div>
                    <div className="text-sm font-bold text-foreground mt-0.5 capitalize">
                      {viewingDetailsJobPosition.status}
                    </div>
                  </div>
                </div>
              </div>

              {/* Mapped Target Roles Card */}
              {(() => {
                const mappedRoles =
                  rolesByPosition[(viewingDetailsJobPosition.code || '').toUpperCase().trim()] ||
                  rolesByPosition[(viewingDetailsJobPosition.id || '').toUpperCase().trim()] ||
                  []
                return (
                  <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                    <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground text-sm">Mapped Target Roles</span>
                        <Badge variant="secondary" className="font-mono text-[10px]">
                          {mappedRoles.length}
                        </Badge>
                      </div>
                      <span className="text-xs text-muted-foreground font-mono">Role Profiles</span>
                    </div>
                    <div className="p-4">
                      {mappedRoles.length === 0 ? (
                        <div className="p-3 rounded-lg border border-dashed border-border text-center text-muted-foreground text-xs">
                          No target roles mapped to this job position yet.
                        </div>
                      ) : (
                        <div className="border border-border rounded-lg overflow-hidden">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                              <tr>
                                <th className="py-2 px-3 font-semibold">Code</th>
                                <th className="py-2 px-3 font-semibold">Role Title</th>
                                <th className="py-2 px-3 text-center font-semibold w-24">Version</th>
                                <th className="py-2 px-3 text-center font-semibold w-28">Status</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-border/60">
                              {mappedRoles.map((role) => (
                                <tr key={role.id} className="hover:bg-muted/20 transition-colors">
                                  <td className="py-2.5 px-3 font-mono font-bold text-primary whitespace-nowrap">
                                    {role.code}
                                  </td>
                                  <td className="py-2.5 px-3 font-medium text-foreground">
                                    {role.title}
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono text-muted-foreground">
                                    v{role.version === '1' ? '1.0' : role.version}
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <Badge
                                      variant={
                                        role.status === 'PUBLISHED' || role.status === 'ACTIVE'
                                          ? 'success'
                                          : role.status === 'REJECTED'
                                            ? 'destructive'
                                            : 'secondary'
                                      }
                                      className="text-[10px] font-semibold"
                                    >
                                      {role.status}
                                    </Badge>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </div>
                )
              })()}
            </div>

            <DialogFooter className="shrink-0 pt-3 border-t border-border mt-3 flex items-center justify-between sm:justify-between w-full">
              <Button
                variant={viewingDetailsJobPosition.status === 'active' ? 'destructive' : 'outline'}
                size="sm"
                leftIcon={
                  viewingDetailsJobPosition.status === 'active' ? (
                    <Power className="h-3.5 w-3.5" />
                  ) : (
                    <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                  )
                }
                onClick={() => {
                  const occ = viewingDetailsJobPosition
                  setViewingDetailsJobPosition(null)
                  if (occ.status === 'active') {
                    handleRequestDeactivate(occ)
                  } else {
                    handleToggleStatus(occ)
                  }
                }}
              >
                {viewingDetailsJobPosition.status === 'active' ? 'Deactivate Job Position' : 'Activate Job Position'}
              </Button>

              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setViewingDetailsJobPosition(null)}>
                  Close
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const occ = viewingDetailsJobPosition
                    setViewingDetailsJobPosition(null)
                    handleOpenEdit(occ)
                  }}
                >
                  Edit Job Position
                </Button>
              </div>
            </DialogFooter>
          </>
        )}
      </Dialog>

      {/* CREATE / EDIT JOB_POSITION MODAL (WITH RIASEC EDITING) */}
      <Dialog open={isJobPositionModalOpen} onOpenChange={open => { if (!savingJob) setIsJobPositionModalOpen(open) }} className="max-w-2xl h-[90dvh] max-h-[90dvh] flex flex-col p-6 overflow-hidden">
        <DialogHeader className="shrink-0 mb-3">
          <div className="flex items-center justify-between pr-4">
            <DialogTitle className="text-base font-bold flex items-center gap-2">
              <FolderTree className="h-5 w-5 text-primary shrink-0" />
              <span>{editingJobPosition ? (occName || editingJobPosition.name) : 'Create New Job Position'}</span>
            </DialogTitle>
            {editingJobPosition ? (
              <Badge variant={editingJobPosition.status === 'active' ? 'success' : 'outline'} className="font-bold text-xs">
                {editingJobPosition.status.toUpperCase()}
              </Badge>
            ) : (
              <Badge variant="outline" className="bg-primary/10 text-primary border-primary/25 font-bold text-xs">
                NEW JOB POSITION
              </Badge>
            )}
          </div>
          <DialogDescription className="text-xs text-muted-foreground">
            {editingJobPosition
              ? 'Update job position details and preparation requirements.'
              : 'Define an industry job position to organize job roles, competencies, and skill pathways.'}
          </DialogDescription>
        </DialogHeader>

          <form onSubmit={e => void handleSaveJobPosition(e)} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div tabIndex={0} aria-label={language === 'vi' ? 'Thông tin vị trí' : 'Job position details'} className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-1.5">
          <fieldset disabled={savingJob} className="min-w-0 space-y-3.5 py-1 text-xs">
            {managerDepartment && (
              <div className="p-2.5 rounded-lg border border-primary/20 bg-secondary/30 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 text-primary shrink-0" />
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                      Assigned Department
                    </span>
                    <span className="text-xs font-semibold text-foreground">
                      {managerDepartment.name}
                    </span>
                  </div>
                </div>
                <Badge variant="outline" className="text-primary border-primary/30 text-[10px] font-bold">
                  AUTO-LINKED
                </Badge>
              </div>
            )}

            {/* Card 1: Taxonomy & Identification */}
            <div className="p-3.5 rounded-lg border border-border bg-card space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Industry Classification &amp; Identity
              </span>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="text-[11px] font-semibold text-foreground block mb-1">
                    Standard Position Code <span className="text-destructive">*</span>
                  </label>
                  <Input
                    placeholder="e.g. SEC-ENG"
                    value={occCode}
                    onChange={(e) => setOccCode(e.target.value)}
                    required
                    className="font-mono text-xs shadow-2xs"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-[11px] font-semibold text-foreground block mb-1">
                    Job Position Title <span className="text-destructive">*</span>
                  </label>
                  <Input
                    placeholder="e.g. Software Developers"
                    value={occName}
                    onChange={(e) => setOccName(e.target.value)}
                    required
                    className="text-xs shadow-2xs"
                  />
                </div>
              </div>
            </div>

            {/* Card 2: Job Position Scope & Summary */}
            <div className="p-3.5 rounded-lg border border-border bg-card space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                Job Position Scope &amp; Summary
              </span>
              <textarea
                className="w-full text-xs rounded-md border border-border bg-background p-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary min-h-[75px] shadow-2xs leading-relaxed"
                placeholder="Provide a comprehensive summary of this job position and typical workplace duties..."
                value={occDescription}
                onChange={(e) => setOccDescription(e.target.value)}
              />
              <span className="text-[10px] text-muted-foreground block">
                Provides foundational context for skill requirements and personalized learning recommendations.
              </span>
            </div>

            <div className="space-y-3 rounded-lg border border-border bg-card p-4">
              <h3 className="text-body font-semibold">{language === 'vi' ? 'Sở thích RIASEC' : 'RIASEC interests'} · 0–40</h3>
              <p className="text-body-sm text-muted-foreground">{language === 'vi' ? 'Nhập đủ sáu điểm nguyên hoặc để trống cả sáu. Hồ sơ thiếu điểm không được dùng cho gợi ý AI. Điểm mô tả sở thích nghề nghiệp, không phải năng lực.' : 'Enter all six integer scores, or leave all blank. Incomplete profiles are excluded from AI suggestions. Scores describe occupational interests, not competence.'}</p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{INTEREST_FIELDS.map((key, i) => <label key={key} className="space-y-1 text-body-sm">{INTEREST_LABELS[i]}<Input type="number" min={0} max={40} step={1} value={occInterests[key] ?? ''} onChange={e => setOccInterests(prev => ({ ...prev, [key]: e.target.value }))} /></label>)}</div>
            </div>
          </fieldset>
          </div>

          <DialogFooter className="shrink-0 pt-3 border-t border-border mt-3">
            <Button
              variant="outline"
              size="sm"
              type="button"
              onClick={() => setIsJobPositionModalOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" isLoading={savingJob} disabled={savingJob}>
              {editingJobPosition ? 'Save Changes' : 'Create Job Position'}
            </Button>
          </DialogFooter>
        </form>
      </Dialog>

      {/* DEACTIVATE CONFIRMATION MODAL */}
      <Dialog open={!!jobPositionToDeactivate} onOpenChange={() => setJobPositionToDeactivate(null)}>
        <DialogHeader>
          <DialogTitle className="text-base font-bold text-destructive flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-destructive" />
            Deactivate Job Position?
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Are you sure you want to suspend <strong className="text-foreground">{jobPositionToDeactivate?.name}</strong>?
          </DialogDescription>
        </DialogHeader>

        {jobPositionToDeactivate && (
          <div className="space-y-3 py-2 text-xs">
            <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-1">
              <div className="font-semibold text-foreground">
                {jobPositionToDeactivate.name}
              </div>
              <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                <span>{jobPositionToDeactivate.microSkillCount} Skills</span>
                <span>•</span>
                <span>{jobPositionToDeactivate.moduleCount} Modules</span>
              </div>
            </div>

            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/25 text-xs flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
              <div className="text-[11.5px] leading-relaxed text-foreground">
                <strong className="text-destructive font-semibold">Operational Impact:</strong> Deactivating this job position will suspend new module and pathway associations. Historical learning data will be preserved.
              </div>
            </div>
          </div>
        )}

        <DialogFooter className="pt-2">
          <Button variant="outline" size="sm" onClick={() => setJobPositionToDeactivate(null)}>
            Keep Active
          </Button>
          <Button
            variant="destructive"
            size="sm"
            onClick={() => {
              if (jobPositionToDeactivate) {
                handleToggleStatus(jobPositionToDeactivate)
                setJobPositionToDeactivate(null)
              }
            }}
            leftIcon={<Power className="h-3.5 w-3.5" />}
          >
            Deactivate Job Position
          </Button>
        </DialogFooter>
      </Dialog>

    </WorkspaceLayout>
  )
}
