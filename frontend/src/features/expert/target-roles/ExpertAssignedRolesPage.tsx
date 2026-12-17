import { Select } from '../../../shared/components/ui/Select'
import { useResettableState } from '../../../shared/hooks/useResettableState'
import {
  AlertCircle,
  AlertTriangle,
  Briefcase,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  CornerDownRight,
  Diff,
  Edit3,
  Eye,
  FileCheck,
  History,
  Layers,
  Network as NetworkIcon,
  Plus,
  Search,
  Sliders,
  Trash2,
  User,
  X,
  XCircle,
} from 'lucide-react'
import * as React from 'react'
import {
fetchCompetencies,
type CompetencyDto,
} from '../../../shared/api/competencyApi'
import { fetchDepartments,type DepartmentDto } from '../../../shared/api/departmentApi'
import { fetchJobPositions,type JobPositionDto } from '../../../shared/api/jobPositionApi'
import { fetchMicroSkills } from '../../../shared/api/microSkillApi'
import { workspaceFetch as fetch } from '../../../shared/api/workspaceFetch'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import {
Card,
CardContent,
CardDescription,
CardHeader,
CardTitle,
} from '../../../shared/components/ui/Card'
import {
Dialog,
DialogDescription,
DialogFooter,
DialogHeader,
DialogTitle,
} from '../../../shared/components/ui/Dialog'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { Pagination } from '../../../shared/components/ui/Pagination'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { useToast } from "../../../shared/hooks/useToast"
import { PageLoader } from '../../../shared/components/ui/PageLoader'
import { useTranslation } from "../../../shared/i18n/LanguageContext"
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import {
getActiveCompany,
resolveWorkspaceOrgId,
updateActiveCompany,
} from '../../../shared/stores/companyStore'
import {
compareRoleVersions,
ELIGIBLE_EXPERTS,
findEligibleExpert,
formatDate,
getOrganizationExperts,
normalizeExpertId,
resolveJobPositionForRole,
sortTargetRolesWithDraftsBelowPublished,
type EligibleExpert,
type MicroSkillModel,
type TargetRoleModel,
} from '../../manager/data/ldManagerMockData'
import { TargetRoleGraphModal } from '../../manager/target-roles/components/TargetRoleGraphModal'
import { TargetRoleVersionDiff } from '../../manager/target-roles/components/TargetRoleVersionDiff'
import { RolePublicationReadinessView } from '../../manager/target-roles/components/RolePublicationReadinessView'
import { RoleConfigurationDialog } from './components/RoleConfigurationDialog'
import { prepareConfiguration } from './components/roleConfigurationModel'
import { fetchLearningModules, type LearningModuleDto } from '../../../shared/api/learningModuleApi'
import { bankRequest, type BankView, type BankQuestion } from '../../../shared/api/questionBankApi'
import { formatRequiredKnowledge } from '../../manager/target-roles/roleKnowledgePresentation'
import {
  getTargetRoleClassificationMetaMap,
  resolveRoleClassification,
} from '../../manager/target-roles/roleClassification'
import { roleRequirements } from '../../manager/target-roles/roleRequirements'
import { getMembers } from '../../subscription/subscriptionApi'
import { getExpertEffectiveStatus, formatRoleVersion } from './ExpertAssignedRolesPage.helpers'

function resolveLevelDuration(
  role: Pick<TargetRoleModel, 'levelDurations'>,
  levelName: string,
  index: number,
): string {
  const direct = role.levelDurations?.[levelName]
  if (direct && direct.trim()) return direct.trim()
  if (role.levelDurations) {
    const matchedKey = Object.keys(role.levelDurations).find(
      (k) => k.toLowerCase().trim() === levelName.toLowerCase().trim(),
    )
    if (matchedKey && role.levelDurations[matchedKey]?.trim()) {
      return role.levelDurations[matchedKey].trim()
    }
  }
  const lower = levelName.toLowerCase()
  if (lower.includes('senior') || index === 0) return '6 months'
  if (lower.includes('middle') || lower.includes('mid') || index === 1) return '4 months'
  if (lower.includes('junior') || index === 2) return '3 months'
  return '2 months'
}

export function ExpertAssignedRolesPage() {
  const { t, language } = useTranslation()
  const { toast } = useToast()

  // Company state

  const session = React.useContext(WorkspaceSessionContext)
  const activeCompany = getActiveCompany()
  const orgId = resolveWorkspaceOrgId(
    session?.identity?.organizationId || activeCompany?.id,
  )
  const [orgExperts, setOrgExperts] = React.useState<EligibleExpert[]>(() =>
    getOrganizationExperts(orgId),
  )

  React.useEffect(() => {
    let isMounted = true
    const loadOrgMembers = async () => {
      try {
        const members = await getMembers(orgId).catch(() => [])
        const expertMembers = (members || []).filter(
          (m) =>
            m.active &&
            (m.roles.includes('DOMAIN_EXPERT') || m.roles.includes('EXPERT')),
        )
        if (expertMembers.length > 0) {
          const mapped: EligibleExpert[] = expertMembers.map((m) => ({
            id: m.accountId,
            name: m.fullName || m.email,
            title: m.jobPositionName || m.departmentName || 'Domain Expert',
            email: m.email,
          }))
          if (typeof localStorage !== 'undefined') {
            localStorage.setItem(
              'adaptlearn_org_experts_' + orgId,
              JSON.stringify(mapped),
            )
          }
          if (isMounted) {
            setOrgExperts(mapped)
          }
        }
      } catch {}
    }
    loadOrgMembers()
    return () => {
      isMounted = false
    }
  }, [orgId])

  const [realMicroSkills, setRealMicroSkills] = React.useState<
    MicroSkillModel[]
  >([])
  const [realCompetencies, setRealCompetencies] = React.useState<
    CompetencyDto[]
  >([])
  const [jobPositions, setJobPositions] = React.useState<JobPositionDto[]>([])
  const [departments, setDepartments] = React.useState<DepartmentDto[]>([])

  const [isLoadingCatalog, setIsLoadingCatalog] = React.useState(true)
  const [catalogError, setCatalogError] = React.useState(false)
  const fetchSkills = React.useCallback(async () => {
    setIsLoadingCatalog(true)
    setCatalogError(false)
    try {
      const [skillsList, compsList, jpList, deptList] = await Promise.all([
        fetchMicroSkills(orgId), fetchCompetencies(orgId), fetchJobPositions(orgId), fetchDepartments(orgId),
      ])
      setJobPositions(jpList)
      setDepartments(deptList)
      setRealMicroSkills(skillsList
        .filter(skill => (skill.status || '').toUpperCase() !== 'DRAFT' && (skill.description || '').trim() !== '--')
        .map((skill): MicroSkillModel => ({
          id: skill.id, code: skill.code, name: skill.name, description: skill.description || '',
          status: (skill.status as MicroSkillModel['status']) || 'ACTIVE', createdAt: skill.createdAt, updatedAt: skill.updatedAt,
        })))
      setRealCompetencies(compsList.filter(comp => (comp.status || '').toUpperCase() !== 'DRAFT' && (comp.description || '').trim() !== '--'))
    } catch {
      setCatalogError(true)
    } finally {
      setIsLoadingCatalog(false)
    }
  }, [orgId])

  React.useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Synchronize the pending state of the external data request when its scope changes.
    fetchSkills()
  }, [fetchSkills])

  // Strictly 100% real data fetched from Neo4j database via /api/v1/organizations/{orgId}/micro-skills

  const companyMicroSkills = realMicroSkills

  // Active Expert identity

  const [selectedExpertId] = React.useState<string>(() => {
    return localStorage.getItem('expert_active_id') || ELIGIBLE_EXPERTS[0].id
  })

  const [roles, setRoles] = React.useState<TargetRoleModel[]>([])
  const [isLoading, setIsLoading] = React.useState(true)
  const loggedInOrgExpert = orgExperts.find(
    (e) =>
      session?.identity?.email &&
      e.email?.toLowerCase() === session.identity.email.toLowerCase(),
  )
  const currentExpertId =
    session?.identity?.accountId || loggedInOrgExpert?.id || selectedExpertId
  const effectiveExpert = currentExpertId
  const activeExpert =
    orgExperts.find((e) => e.id === currentExpertId) ||
    findEligibleExpert(currentExpertId, orgId) ||
    orgExperts[0] ||
    ELIGIBLE_EXPERTS[0]
  const activeExpertName =
    session?.identity?.fullName ||
    activeExpert?.name ||
    session?.identity?.email ||
    'Domain Expert'
  const fetchAssignedRoles = React.useCallback(async () => {
    try {
      const currentCompany = getActiveCompany()
      const loggedInExpert = orgExperts.find(
        (e) =>
          session?.identity?.email &&
          e.email?.toLowerCase() === session.identity.email.toLowerCase(),
      )
      const effectiveExpert =
        session?.identity?.accountId ||
        loggedInExpert?.id ||
        selectedExpertId ||
        orgExperts[0]?.id ||
        ELIGIBLE_EXPERTS[0].id
      const [res, liveDepts, liveJobPositions] = await Promise.all([
        fetch(
          `/api/v1/organizations/${orgId}/roles?assignedExpertId=${encodeURIComponent(effectiveExpert)}`,
          {
            headers: {
              'X-User-Role': 'DOMAIN_EXPERT',
              'X-User-Id': effectiveExpert,
            },
          },
        ),
        fetchDepartments(orgId).catch(() => [] as DepartmentDto[]),
        fetchJobPositions(orgId).catch(() => [] as JobPositionDto[]),
      ])

      if (res.ok) {
        const data = await res.json()
        const classificationMetaMap = getTargetRoleClassificationMetaMap(orgId)
        const metaMap: Record<string, { isStaffingEnabled?: boolean; assignedExpertId?: string; levelDurations?: Record<string, string>; status?: string }> = (() => {
          try {
            const raw = localStorage.getItem(`target_roles_meta_${orgId}`)
            return raw ? JSON.parse(raw) : {}
          } catch {
            return {}
          }
        })()
        const mapped: TargetRoleModel[] = (
          data as Record<string, unknown>[]
        ).map((r) => {
          const rCode = String(r.code || '').toUpperCase()
          const rId = String(r.id || '')
          const rVer = formatRoleVersion(String(r.version || '1.0'))
          const storeRole = (currentCompany?.targetRoles || []).find(
            (tr) =>
              tr.id === rId ||
              (tr.code?.toUpperCase() === rCode &&
                formatRoleVersion(tr.version) === rVer),
          )
          const meta = metaMap[rId] || metaMap[rCode]
          const classificationMeta =
            classificationMetaMap[rCode] || classificationMetaMap[rId.toUpperCase()]
          const classification = resolveRoleClassification({
            raw: r,
            orgId,
            liveDepts,
            liveJobPositions,
            meta: classificationMeta,
            storeRole,
          })
          const rawBackendStatus = String(r.status || '').toLowerCase()
          const isStaffing = Boolean(
            rawBackendStatus === 'staged' ||
            ((r as Record<string, unknown>).isStaffingEnabled && rawBackendStatus !== 'draft' && rawBackendStatus !== 'published' && rawBackendStatus !== 'active') ||
            (!rawBackendStatus && (meta?.isStaffingEnabled || meta?.status === 'staged'))
          )
          const effectiveLevelComps =
            (r.levelCompetencies as Record<string, string[]>) ||
            storeRole?.levelCompetencies ||
            {}
          const rawCompetencyIds =
            Array.isArray(r.competencyIds) &&
            (r.competencyIds as string[]).length > 0
              ? (r.competencyIds as string[])
              : storeRole?.competencyIds && storeRole.competencyIds.length > 0
                ? storeRole.competencyIds
                : Array.from(new Set(Object.values(effectiveLevelComps).flat()))

          return {
            id: String(r.id || ''),
            stableId: String(r.code || ''),
            code: String(r.code || ''),
            title: String(r.name || ''),
            familyCode: String(r.familyCode || ''),
            track: r.track as TargetRoleModel['track'],
            assignedExpertId: r.assignedExpertId
              ? String(r.assignedExpertId)
              : undefined,
            assignedExpertName:
              orgExperts.find((e) => e.id === r.assignedExpertId)?.name ||
              findEligibleExpert(
                r.assignedExpertId as string | null | undefined,
                orgId,
              )?.name ||
              ELIGIBLE_EXPERTS.find((e) => e.id === r.assignedExpertId)?.name ||
              (r.assignedExpertId === session?.identity?.accountId
                ? session?.identity?.fullName || session?.identity?.email
                : '') ||
              String(r.assignedExpertId || ''),
            jobPositionCode: classification.jobPositionCode,
            jobPositionTitle: classification.jobPositionTitle,
            department: classification.department || 'Software Engineering',
            departmentId: classification.departmentId,
            description: String(r.description || ''),
            responsibilities: Array.isArray(r.responsibilities)
              ? (r.responsibilities as string[])
              : [],
            version: formatRoleVersion(String(r.version || '1.0')),
            status: (String(r.status || '').toLowerCase() === 'active' || String(r.status || '').toLowerCase() === 'published'
              ? 'published'
              : String(r.status || '').toLowerCase() === 'unpublished'
                ? 'unpublished'
                : String(r.status || 'draft').toLowerCase()) as TargetRoleModel['status'],
            isStaffingEnabled: isStaffing,
            rejectionReason: String(r.rejectionReason || ''),
            levelCompetencies: effectiveLevelComps,
            competencyIds: rawCompetencyIds,
            skillTargets: Array.isArray(r.skillTargets)
              ? (r.skillTargets as TargetRoleModel['skillTargets'])
              : [],
            levels:
              Array.isArray(r.levels) && (r.levels as string[]).length > 0
                ? (r.levels as string[])
                : storeRole?.levels || Array.from(new Set([...Object.keys(effectiveLevelComps), ...(Array.isArray(r.skillTargets) ? (r.skillTargets as TargetRoleModel['skillTargets']).flatMap(target => target.level ? [target.level] : []) : [])])),
            levelDurations:
              (r.levelDurations && Object.keys(r.levelDurations as Record<string, string>).length > 0
                ? (r.levelDurations as Record<string, string>)
                : storeRole?.levelDurations) || {},
            activeEnrollments: 0,
            createdAt: r.createdAt
              ? String(r.createdAt)
              : r.updatedAt
                ? String(r.updatedAt)
                : '2026-01-01T00:00:00Z',
            updatedAt: r.updatedAt
              ? String(r.updatedAt)
              : r.createdAt
                ? String(r.createdAt)
                : '2026-01-01T00:00:00Z',
          }
        })

        setRoles((prevRoles) => {
          return mapped.map((m) => {
            const mCode = String(m.code || '').toUpperCase()
            const mId = String(m.id || '')
            const mVer = formatRoleVersion(m.version)
            const prev = prevRoles.find(
              (p) =>
                p.id === mId || (p.code?.toUpperCase() === mCode && formatRoleVersion(p.version) === mVer),
            )
            const storeRole = (currentCompany?.targetRoles || []).find(
              (tr) =>
                tr.id === mId ||
                (tr.code?.toUpperCase() === mCode && formatRoleVersion(tr.version) === mVer),
            )
            const prevLevelComps =
              m.levelCompetencies && Object.keys(m.levelCompetencies).length > 0
                ? m.levelCompetencies
                : prev?.levelCompetencies &&
                    Object.keys(prev.levelCompetencies).length > 0
                  ? prev.levelCompetencies
                  : storeRole?.levelCompetencies || {}

            const prevCompetencyIds =
              m.competencyIds && m.competencyIds.length > 0
                ? m.competencyIds
                : prev?.competencyIds && prev.competencyIds.length > 0
                  ? prev.competencyIds
                  : storeRole?.competencyIds &&
                      storeRole.competencyIds.length > 0
                    ? storeRole.competencyIds
                    : Array.from(new Set(Object.values(prevLevelComps).flat()))

            const effectiveSkills =
              m.skillTargets && m.skillTargets.length > 0
                ? m.skillTargets
                : prev?.skillTargets && prev.skillTargets.length > 0
                  ? prev.skillTargets
                  : storeRole?.skillTargets || []

            const effectiveLevels =
              m.levels && m.levels.length > 0
                ? m.levels
                : prev?.levels && prev.levels.length > 0
                  ? prev.levels
                  : storeRole?.levels || Object.keys(prevLevelComps)

            const effectiveLevelDurations =
              m.levelDurations && Object.keys(m.levelDurations).length > 0
                ? m.levelDurations
                : prev?.levelDurations && Object.keys(prev.levelDurations).length > 0
                  ? prev.levelDurations
                  : storeRole?.levelDurations || {}

            return {
              ...m,
              version: mVer,
              levels: effectiveLevels,
              levelDurations: effectiveLevelDurations,
              skillTargets: effectiveSkills,
              levelCompetencies: prevLevelComps,
              competencyIds: prevCompetencyIds,
            }
          })
        })
      } else {
        const fallbackRoles = currentCompany?.targetRoles || []

        setRoles(fallbackRoles)
      }
    } catch {
      const fallbackRoles = getActiveCompany()?.targetRoles || []

      setRoles(fallbackRoles)
    } finally {
      setIsLoading(false)
    }
  }, [
    orgId,
    orgExperts,
    selectedExpertId,
    session,
  ])

  React.useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Synchronize the pending state of the external data request when its scope changes.
    fetchAssignedRoles()
  }, [fetchAssignedRoles])

  // Synchronize state when active company scope changes

  React.useEffect(() => {
    const handleSync = () => {
      fetchAssignedRoles()
    }

    window.addEventListener('active_company_changed', handleSync)

    return () => {
      window.removeEventListener('active_company_changed', handleSync)
    }
  }, [fetchAssignedRoles])

  // Save roles update helper

  const saveAndSetRoles = React.useCallback(
    (
      updater:
        TargetRoleModel[] | ((prev: TargetRoleModel[]) => TargetRoleModel[]),
    ) => {
      setRoles((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater

        updateActiveCompany((c) => ({
          ...c,
          targetRoles: next,
        }))

        return next
      })
    },
    [],
  )

  // Filters & Search

  const [searchQuery, setSearchQuery] = React.useState('')
  const [statusFilter, setStatusFilter] = React.useState<
    'all' | 'published' | 'unpublished' | 'submitted' | 'sent' | 'draft' | 'staged' | 'feedback' | 'rejected'
  >('all')

  const [expandedLineages, setExpandedLineages] = React.useState<
    Record<string, boolean>
  >({})
  const toggleLineage = (lineageKey: string) => {
    setExpandedLineages((prev) => ({
      ...prev,
      [lineageKey]: !prev[lineageKey],
    }))
  }

  // Sort criteria: defaults to 'latest' so newly created or updated roles go to the top

  const [sortBy, setSortBy] = React.useState<'latest' | 'title'>('latest')

  // Filter roles: STRICT ISOLATION by assignedExpertId, sorted with drafts below published

  const assignedRoles = React.useMemo(() => {
    const curExp = normalizeExpertId(currentExpertId)
    const expertRoles = roles.filter((r) => {
      if (r.assignedExpertId) {
        const rExp = normalizeExpertId(r.assignedExpertId)
        if (rExp === curExp || r.assignedExpertId === currentExpertId)
          return true
        if (
          session?.identity?.email &&
          r.assignedExpertName?.toLowerCase() ===
            session.identity.email.toLowerCase()
        )
          return true
        const matchedExp = orgExperts.find((e) => e.id === r.assignedExpertId)
        if (
          matchedExp &&
          session?.identity?.email &&
          matchedExp.email?.toLowerCase() ===
            session.identity.email.toLowerCase()
        )
          return true
        return false
      }
      return true
    })

    return sortTargetRolesWithDraftsBelowPublished(expertRoles, sortBy)
  }, [roles, currentExpertId, orgExperts, session, sortBy])

  const filteredRoles = React.useMemo(() => {
    const sorted = sortTargetRolesWithDraftsBelowPublished(
      assignedRoles,
      sortBy,
    )
    const q = searchQuery.toLowerCase().trim()

    return sorted.filter((role) => {
      const effStatus = getExpertEffectiveStatus(role)
      const occ = resolveJobPositionForRole(role, orgId)
      const matchesSearch =
        !q ||
        Boolean(role.title && role.title.toLowerCase().includes(q)) ||
        Boolean(role.code && role.code.toLowerCase().includes(q)) ||
        Boolean(role.department && role.department.toLowerCase().includes(q)) ||
        Boolean(role.familyCode && role.familyCode.toLowerCase().includes(q)) ||
        Boolean(role.description && role.description.toLowerCase().includes(q)) ||
        Boolean(role.track && role.track.toLowerCase().includes(q)) ||
        Boolean(
          occ &&
            ((occ.name && occ.name.toLowerCase().includes(q)) ||
              (occ.code && occ.code.toLowerCase().includes(q))),
        ) ||
        (role.skillTargets || []).some(
          (st) =>
            Boolean(st?.skillName && st.skillName.toLowerCase().includes(q)) ||
            Boolean(st?.skillCode && st.skillCode.toLowerCase().includes(q)),
        )

      const matchesStatus = statusFilter === 'all' || effStatus === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [assignedRoles, searchQuery, statusFilter, sortBy])

  // Pagination states

    const pageSize = 10

  // Reset page when filter/search/expert/sort changes

  const [currentPage, setCurrentPage] = useResettableState(1, [searchQuery, statusFilter, selectedExpertId, sortBy])

  // Visible roles considering collapsed/expanded lineages

  const visibleRoles = React.useMemo(() => {
    return filteredRoles.filter((role) => {
      const isPublishedOrUnpublished = role.status === 'published' || role.status === 'unpublished'
      const roleLineageKey =
        (role.stableId && role.stableId.trim()) || role.code.trim() || role.id
      const publishedInLineage = assignedRoles
        .filter((r) => {
          if (r.status !== 'published' && r.status !== 'unpublished') return false

          const rLineageKey =
            (r.stableId && r.stableId.trim()) || r.code.trim() || r.id

          return rLineageKey === roleLineageKey
        })
        .sort((a, b) => compareRoleVersions(b.version, a.version))

      const newestPublished = publishedInLineage[0]
      const isOlderPublished =
        isPublishedOrUnpublished && newestPublished && role.id !== newestPublished.id
      const isLineageExpanded = Boolean(expandedLineages[roleLineageKey])

      return !(isOlderPublished && !isLineageExpanded)
    })
  }, [filteredRoles, assignedRoles, expandedLineages])

  const totalPages = Math.max(1, Math.ceil(visibleRoles.length / pageSize))
  const paginatedRoles = React.useMemo(() => {
    const start = (currentPage - 1) * pageSize

    return visibleRoles.slice(start, start + pageSize)
  }, [visibleRoles, currentPage, pageSize])

  // Aggregate Metrics: Expert views published, submitted, staged, draft, feedback, and rejected roles

  const publishedCount = assignedRoles.filter(
    (r) => getExpertEffectiveStatus(r) === 'published',
  ).length
  const unpublishedCount = assignedRoles.filter(
    (r) => getExpertEffectiveStatus(r) === 'unpublished',
  ).length
  const submittedCount = assignedRoles.filter(
    (r) => getExpertEffectiveStatus(r) === 'submitted',
  ).length
  const stagedCount = assignedRoles.filter(
    (r) => getExpertEffectiveStatus(r) === 'staged',
  ).length
  const draftCount = assignedRoles.filter(
    (r) => getExpertEffectiveStatus(r) === 'draft',
  ).length
  const rejectedCount = assignedRoles.filter(
    (r) => getExpertEffectiveStatus(r) === 'rejected',
  ).length

  // Target Role Details Modal State (Read-only view of role architecture)
  const [authoringRole, setAuthoringRole] = React.useState<TargetRoleModel | null>(null)
  const [viewingDetailsRole, setViewingDetailsRole] =
    React.useState<TargetRoleModel | null>(null)
  const [detailViewMode, setDetailViewMode] = React.useState<
    'specs' | 'readiness' | 'diff'
  >('specs')
  const [selectedDetailLevelTab, setSelectedDetailLevelTab] =
    React.useState<string>('ALL')

  const [validationModules, setValidationModules] = React.useState<LearningModuleDto[]>([])
  const [validationBankQuestions, setValidationBankQuestions] = React.useState<BankQuestion[]>([])
  const [isLoadingValidationContent, setIsLoadingValidationContent] = React.useState(false)

  const validationRoleId = viewingDetailsRole?.id
  const authoringRoleId = authoringRole?.id
  React.useEffect(() => {
    let active = true
    if (validationRoleId || authoringRoleId) {
      Promise.resolve().then(() => {
        if (!active) return null
        setIsLoadingValidationContent(true)
        return Promise.all([
        fetchLearningModules(orgId).catch(() => [] as LearningModuleDto[]),
        bankRequest<BankView>('', undefined).catch(() => null),
        ])
      }).then(result => {
          if (!active || !result) return
          const [mods, bank] = result
          setValidationModules(mods)
          setValidationBankQuestions(bank?.questions || [])
        })
        .finally(() => {
          if (active) setIsLoadingValidationContent(false)
        })
    }
    return () => { active = false }
  }, [validationRoleId, authoringRoleId, orgId])
  const [graphRole, setGraphRole] = React.useState<TargetRoleModel | null>(null)
  const [deletingRole, setDeletingRole] =
    React.useState<TargetRoleModel | null>(null)
  const [isDeleting, setIsDeleting] = React.useState(false)

  // Successor draft handler for Published roles (Domain Expert creates subsequent drafts)

  // Delete Draft or Published Role for Domain Expert
  const handleDeleteRole = async (role: TargetRoleModel) => {
    if (role.status === 'staged' || role.isStaffingEnabled) {
      toast({
        title: 'Delete Blocked',
        description: 'Staged target roles cannot be deleted to preserve workforce staffing integrity.',
        variant: 'destructive',
      })
      setDeletingRole(null)
      return
    }
    setIsDeleting(true)
    try {
      const res = await fetch(
        `/api/v1/organizations/${orgId}/roles/${role.id}`,
        {
          method: 'DELETE',
          headers: {
            'X-User-Role': 'DOMAIN_EXPERT',
            'X-User-Id': effectiveExpert,
          },
        },
      )
      if (!res.ok) {
        throw new Error('Failed to delete role')
      }
      await fetchAssignedRoles()
      saveAndSetRoles((prev) => prev.filter((r) => r.id !== role.id))
      setDeletingRole(null)
      if (viewingDetailsRole?.id === role.id) {
        setViewingDetailsRole(null)
      }
      toast({
        title:
          role.status === 'published'
            ? 'Role Deleted'
            : 'Draft Role Discarded',
        description: `${role.title} (${role.code} v${role.version}) has been permanently deleted.`,
        variant: 'info',
      })
    } catch {
      toast({
        title: 'Delete Failed',
        description: 'Unable to delete role. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsDeleting(false)
    }
  }

  const handleDraftNewVersion = async (role: TargetRoleModel) => {
    // Only 1 active draft revision allowed per target role lineage at a time

    const hasActiveSuccessor = assignedRoles.some(
      (r) =>
        (r.stableId === role.stableId || r.code === role.code) &&
        r.status !== 'published' &&
        r.status !== 'unpublished' &&
        r.id !== role.id,
    )

    if (hasActiveSuccessor) {
      toast({
        title: 'Active Draft Exists',
        description: `An active draft revision already exists for ${role.title}. You can only create one draft at a time. Once published, you can create the next draft.`,
        variant: 'warning',
      })

      return
    }

    const versionParts = (role.version || '1.0').split('.')
    const major = parseInt(versionParts[0] || '1', 10)
    const minor = parseInt(versionParts[1] || '0', 10)
    const nextVersion = `${major}.${minor + 1}`
    const inheritedLevels =
      role.levels && role.levels.length > 0
        ? [...role.levels]
        : ['Senior', 'Middle', 'Junior']
    const inheritedLevelCompetencies = role.levelCompetencies
      ? JSON.parse(JSON.stringify(role.levelCompetencies))
      : {}
    const inheritedCompetencyIds = role.competencyIds
      ? [...role.competencyIds]
      : []
    const inheritedSkillTargets = role.skillTargets
      ? JSON.parse(JSON.stringify(role.skillTargets))
      : []
    const derivedInheritedCompIds =
      inheritedCompetencyIds.length > 0
        ? inheritedCompetencyIds
        : Array.from(new Set(Object.values(inheritedLevelCompetencies).flat() as string[]))

    const successorPayload = {
      code: role.code,
      name: role.title,
      familyCode: role.familyCode,
      track: role.track,
      responsibilities: role.responsibilities || [],
      assignedExpertId: currentExpertId,
      description: role.description,
      version: nextVersion,
      status: 'DRAFT',
      levels: inheritedLevels,
      levelDurations: role.levelDurations || {},
      levelCompetencies: inheritedLevelCompetencies,
      competencyIds: derivedInheritedCompIds,
      skillTargets: inheritedSkillTargets,
    }

    const lineageKey =
      (role.stableId && role.stableId.trim()) || role.code.trim() || role.id

    setExpandedLineages((prev) => ({ ...prev, [lineageKey]: true }))

    try {
      const res = await fetch(`/api/v1/organizations/${orgId}/roles`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': 'DOMAIN_EXPERT',
          'X-User-Id': currentExpertId,
        },
        body: JSON.stringify({ ...successorPayload, skillTargets: roleRequirements(successorPayload.skillTargets) }),
      })

      if (res.ok) {
        const createdRoleData = await res.json().catch(() => null)
        const newRoleId = createdRoleData?.id
          ? String(createdRoleData.id)
          : `${role.code}-v${nextVersion}`
        const newDraftRole: TargetRoleModel & { createdByRole?: string } = {
          ...role,
          id: newRoleId,
          version: nextVersion,
          status: 'draft',
          isStaffingEnabled: false,
          createdByRole: 'DOMAIN_EXPERT',
          levels: inheritedLevels,
          levelCompetencies: inheritedLevelCompetencies,
          competencyIds: inheritedCompetencyIds,
          skillTargets: inheritedSkillTargets,
          updatedAt: new Date().toISOString(),
          createdAt: new Date().toISOString(),
        }

        updateActiveCompany((c) => {
          const existing = c.targetRoles || []
          const filtered = existing.filter(
            (r) =>
              r.id !== newRoleId &&
              !(r.code === role.code && r.version === nextVersion),
          )

          return {
            ...c,
            targetRoles: [newDraftRole, ...filtered],
          }
        })

        // Instantly update local state with inherited competencies so count is never 0

        setRoles((prev) => [
          newDraftRole,
          ...prev.filter(
            (r) =>
              r.id !== newRoleId &&
              !(r.code === role.code && r.version === nextVersion),
          ),
        ])

        await fetchAssignedRoles()

        toast({
          title: 'Successor Draft Created',
          description: `Draft v${nextVersion} created with all configurations from v${role.version}. Click the edit icon to configure competencies and micro-skills.`,
          variant: 'success',
        })

        return
      } else {
        const errData = await res.json().catch(() => null)
        toast({
          title: res.status === 409 ? 'Active Draft Already Exists' : 'Draft Creation Failed',
          description: errData?.message || 'An active draft or in-flight revision already exists for this role.',
          variant: res.status === 409 ? 'warning' : 'destructive',
        })
        await fetchAssignedRoles()
        return
      }
    } catch {
      toast({
        title: 'Draft Creation Failed',
        description: 'Unable to reach server to create draft.',
        variant: 'destructive',
      })
      return
    }
  }

  // Configuration draft remains owned by the existing Role save/submit flow.

  const [isAuthoringModalOpen, setIsAuthoringModalOpen] = React.useState(false)
  const handleOpenAuthoring = (role: TargetRoleModel) => {
    setAuthoringRole(prepareConfiguration(role, realCompetencies))
    setIsAuthoringModalOpen(true)
  }

  // Explicit Save Draft Handler: Persists modifications to database and state

  const [isSavingDraft, setIsSavingDraft] = React.useState(false)
  const handleSaveAuthoringDraft = async () => {
    if (!authoringRole) return

    setIsSavingDraft(true)

    const updatedRole: TargetRoleModel = {
      ...authoringRole,
      status:
        authoringRole.status === 'published'
          ? 'published'
          : authoringRole.status === 'rejected'
            ? 'rejected'
            : authoringRole.status === 'sent'
              ? 'sent'
              : authoringRole.status === 'staged'
                ? 'staged'
                : 'draft',
      updatedAt: new Date().toISOString(),
    }

    try {
      const sanitizedTargets = roleRequirements(updatedRole.skillTargets)

      const res = await fetch(
        `/api/v1/organizations/${orgId}/roles/${authoringRole.id}`,
        {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            'X-User-Role': 'DOMAIN_EXPERT',
            'X-User-Id': currentExpertId,
          },
          body: JSON.stringify({
            name: updatedRole.title,
            familyCode: updatedRole.familyCode,
            track: updatedRole.track,
            responsibilities: updatedRole.responsibilities,
            assignedExpertId: updatedRole.assignedExpertId,
            description: updatedRole.description,
            version: updatedRole.version,
            status:
              updatedRole.status === 'published'
                ? 'ACTIVE'
                : updatedRole.status === 'rejected'
                  ? 'REJECTED'
                  : updatedRole.status === 'sent'
                    ? 'SENT'
                    : updatedRole.status === 'staged' || updatedRole.isStaffingEnabled
                      ? 'STAGED'
                      : 'DRAFT',
            skillTargets: sanitizedTargets,
            levels: updatedRole.levels,
            levelDurations: updatedRole.levelDurations,
            levelCompetencies: updatedRole.levelCompetencies,
            competencyIds: updatedRole.competencyIds,
            rejectionReason: updatedRole.rejectionReason,
          }),
        },
      )

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))

        throw new Error(
          errorData.message || 'Failed to save draft configuration',
        )
      }

      saveAndSetRoles((prev) =>
        prev.map((r) => (r.id === updatedRole.id ? updatedRole : r)),
      )

      await fetchAssignedRoles()

      toast({
        title: 'Draft Saved',
        description: `Draft configuration for ${updatedRole.title} (v${updatedRole.version}) saved successfully.`,
        variant: 'success',
      })

      setIsAuthoringModalOpen(false)

      setAuthoringRole(null)
    } catch (e) {
      console.error('Failed to save draft:', e)

      toast({
        title: 'Save Draft Failed',
        description: e instanceof Error ? e.message : 'Unable to save draft configuration. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsSavingDraft(false)
    }
  }

  const [isSubmittingConfiguration, setIsSubmittingConfiguration] = React.useState(false)

  // Submit completed micro-skill configuration to L&D Manager for approval/publication

  const handleSubmitConfigurationToManager = async (
    roleToSubmit?: TargetRoleModel,
  ) => {
    const role = roleToSubmit || authoringRole

    if (!role) return

    if (role.skillTargets.length === 0) {
      toast({
        title: 'Micro-skills Required',
        description:
          'You must configure at least one micro-skill target before submitting to the L&D Manager.',
        variant: 'destructive',
      })

      return
    }

    const updatedRole: TargetRoleModel = {
      ...role,
      status: 'submitted',
      rejectionReason: '',
      updatedAt: new Date().toISOString(),
    }

    try {
      setIsSubmittingConfiguration(true)
      const sanitizedTargets = roleRequirements(role.skillTargets)

      const res = await fetch(`/api/v1/organizations/${orgId}/roles/${role.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': 'DOMAIN_EXPERT',
          'X-User-Id': currentExpertId,
        },
        body: JSON.stringify({
          name: role.title,
          familyCode: role.familyCode,
          track: role.track,
          responsibilities: role.responsibilities,
          assignedExpertId: role.assignedExpertId,
          description: role.description,
          status: 'SUBMITTED',
          version: role.version,
          skillTargets: sanitizedTargets,
          levels: role.levels,
          levelDurations: role.levelDurations,
          levelCompetencies: role.levelCompetencies,
          competencyIds: role.competencyIds,
          rejectionReason: '',
        }),
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.message || 'Failed to submit role configuration to L&D Manager')
      }

      saveAndSetRoles((prev) =>
        prev.map((r) => (r.id === updatedRole.id ? updatedRole : r)),
      )

      await fetchAssignedRoles()

      if (authoringRole?.id === role.id) {
        setAuthoringRole(updatedRole)
        setIsAuthoringModalOpen(false)
      }

      toast({
        title: 'Configuration Submitted to L&D Manager',
        description: `${updatedRole.title} (${updatedRole.code} v${updatedRole.version}) has been submitted to the L&D Manager for approval and publication.`,
        variant: 'success',
      })
    } catch (err: unknown) {
      console.error('Failed to submit configuration:', err)
      toast({
        title: 'Submission Failed',
        description: err instanceof Error ? err.message : 'Unable to submit configuration to L&D Manager. Please try again.',
        variant: 'destructive',
      })
    } finally {
      setIsSubmittingConfiguration(false)
    }
  }

  const handleInitiateSubmitToManager = () => {
    if (!authoringRole) return

    if (authoringRole.skillTargets.length === 0) {
      toast({
        title: 'Micro-skills Required',
        description:
          'You must configure at least one micro-skill target before submitting to the L&D Manager.',
        variant: 'destructive',
      })

      return
    }

    handleSubmitConfigurationToManager(authoringRole)
  }

  return (
    <WorkspaceLayout>
      <div className="space-y-6 pb-16">
        <PageHeader
          icon={<Briefcase size={22} aria-hidden="true" />}
          title={language === 'vi' ? 'Vai trò được giao' : 'Assigned Roles'}
          description={language === 'vi' ? 'Xem các vai trò được giao, cấu hình năng lực theo cấp độ và chọn yêu cầu kiến thức.' : 'Review your assigned roles, configure competencies by level, and select knowledge requirements.'}
        />

        {/* Aggregate KPI StatCards */}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            variant="gradient"
            icon={<Briefcase className="h-4 w-4 text-primary" />}
            title="Total Roles"
            value={assignedRoles.length.toString()}
            valueClassName="text-primary"
            description="Assigned role profiles"
          />

          <StatCard
            variant="gradient"
            icon={<Clock className="h-4 w-4 text-warning" />}
            title="Submitted Roles"
            value={submittedCount.toString()}
            valueClassName="text-foreground"
            description="Submitted to L&D for confirmation"
          />

          <StatCard
            variant="gradient"
            icon={<CheckCircle2 className="h-4 w-4 text-success" />}
            title="Published Roles"
            value={publishedCount.toString()}
            valueClassName="text-success"
            description="Active in knowledge graph"
          />

          <StatCard
            variant="gradient"
            icon={<XCircle className="h-4 w-4 text-destructive" />}
            title="Rejected Roles"
            value={rejectedCount.toString()}
            valueClassName="text-destructive"
            description="Returned by L&D Manager for revision"
          />
        </div>

        {/* Target Roles Catalog Card */}

        <Card>
          <CardHeader>
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
              <div className="min-w-0 pr-2">
                <CardTitle className="flex items-center gap-2">
                  <Briefcase className="h-4 w-4 text-primary shrink-0" />
                  <span>Role Version Catalog</span>
                </CardTitle>

                <CardDescription>
                  {t('roleKnowledge.expertHelp')}
                </CardDescription>
              </div>

              {/* Search and Status Filters */}
              <div className="flex items-center gap-2.5 shrink-0 flex-wrap py-0.5">
                <div className="relative w-48 sm:w-56 shrink-0">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                  <input
                    type="text"
                    placeholder="Search roles..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-2xs transition-all"
                  />

                  {searchQuery && (
                    <button
                      type="button"

                      onClick={() => setSearchQuery('')}

                      className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded"

                      title="Clear search"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>

                <div className="flex min-w-0 items-center gap-2 shrink-0">
                  <span className="text-[11px] text-muted-foreground font-medium">
                    Status:
                  </span>
                  <Select size="sm" className="min-w-36" aria-label="Filter by Status" value={statusFilter} onChange={value => setStatusFilter(value as typeof statusFilter)} options={[
                      { value: 'all', label: `All (${assignedRoles.length})` },
                      { value: 'draft', label: `Drafts (${draftCount})` },
                      ...(stagedCount > 0 ? [{ value: 'staged', label: `Staged (${stagedCount})` }] : []),
                      { value: 'submitted', label: `Submitted (${submittedCount})` },
                      { value: 'published', label: `Published (${publishedCount})` },
                      { value: 'unpublished', label: `Unpublished (${unpublishedCount})` },
                      { value: 'rejected', label: `Rejected (${rejectedCount})` },
                    ]} />
                </div>

                <div className="flex min-w-0 items-center gap-2 shrink-0">
                  <span className="text-[11px] text-muted-foreground font-medium">
                    Sort:
                  </span>
                  <Select size="sm" className="min-w-32" aria-label="Sort Roles" value={sortBy} onChange={value => setSortBy(value as 'latest' | 'title')} options={[{ value: 'latest', label: 'Latest' }, { value: 'title', label: 'Title (A–Z)' }]} />
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-0">
            {isLoading ? (
              <PageLoader className="border-0 shadow-none" label="Loading target roles?" />
            ) : visibleRoles.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
                <p className="text-sm font-semibold">No roles found.</p>
                <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
                  {searchQuery || statusFilter !== 'all'
                    ? 'No roles match your active search query or status filter.'
                    : 'No roles are currently assigned to your expert profile.'}
                </p>

                {(searchQuery || statusFilter !== 'all') && (
                  <Button
                    variant="outline"

                    size="sm"

                    className="mt-3 font-semibold"

                    onClick={() => {
                      setStatusFilter('all')

                      setSearchQuery('')
                    }}
                  >
                    Clear Active Filters
                  </Button>
                )}
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-border bg-muted/40 text-muted-foreground uppercase text-[11px] font-semibold">
                        <th className="py-2.5 px-3">Role Code</th>
                        <th className="py-2.5 px-3">Title &amp; Version</th>
                        <th className="py-2.5 px-3">Job Position</th>
                        <th className="py-2.5 px-3 text-center whitespace-nowrap">
                          Levels
                        </th>
                        <th className="py-2.5 px-3 text-center">Competency</th>
                        <th className="py-2.5 px-3 text-center">Micro-skill</th>
                        <th className="py-2.5 px-3">Status</th>
                        <th className="py-2.5 px-3 text-right">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border">
                      {paginatedRoles.map((role) => {
                        const rawEffStatus = getExpertEffectiveStatus(role)
                        const hasAnyPublishedInLineage = assignedRoles.some(
                          (r) =>
                            (r.stableId === role.stableId || r.code === role.code) &&
                            (r.status === 'published' || (r.status as string) === 'ACTIVE' || (r.status as string) === 'PUBLISHED'),
                        )
                        const effStatus =
                          hasAnyPublishedInLineage && rawEffStatus === 'staged'
                            ? 'draft'
                            : rawEffStatus
                        const isDraft = effStatus === 'draft'
                        const isSubmitted = effStatus === 'submitted'
                        const isSent = effStatus === 'sent'
                        const isFeedback = effStatus === 'feedback'
                        const isRejected = effStatus === 'rejected'
                        const isPublished = effStatus === 'published'
                        const isUnpublished = effStatus === 'unpublished'
                        const isPublishedOrUnpublished = isPublished || isUnpublished
                        const cleanRejectionReason = (
                          role.rejectionReason || ''
                        ).replace(/^\[(EXPERT|LD_MANAGER)\]:\s*/, '')

                        // Lineage identification for published / unpublished versions

                        const publishedInLineage = assignedRoles
                          .filter(
                            (r) =>
                              (r.stableId === role.stableId ||
                                r.code === role.code) &&
                              (r.status === 'published' || r.status === 'unpublished'),
                          )
                          .sort((a, b) =>
                            compareRoleVersions(b.version, a.version),
                          )

                        const newestPublished = publishedInLineage[0]
                        const isNewestPublished =
                          isPublishedOrUnpublished &&
                          newestPublished &&
                          role.id === newestPublished.id
                        const isOlderPublished =
                          isPublishedOrUnpublished && !isNewestPublished
                        const hasOlderPublished =
                          isNewestPublished && publishedInLineage.length > 1
                        const lineageKey = role.stableId || role.code
                        const isLineageExpanded = Boolean(
                          expandedLineages[lineageKey],
                        )

                        // Collapse older versions if lineage dropdown is not expanded

                        if (isOlderPublished && !isLineageExpanded) {
                          return null
                        }

                        // Identify successor role placed under a published/unpublished role

                        const predecessorPublished = assignedRoles.find(
                          (r) =>
                            (r.stableId === role.stableId ||
                              r.code === role.code) &&
                            (r.status === 'published' || r.status === 'unpublished') &&
                            r.id !== role.id,
                        )

                        const isSuccessor =
                          !isPublishedOrUnpublished && Boolean(predecessorPublished)

                        // Check if this published/unpublished role lineage already has an active revision draft/submission

                        const hasActiveSuccessor = assignedRoles.some(
                          (r) =>
                            (r.stableId === role.stableId ||
                              r.code === role.code) &&
                            r.status !== 'published' &&
                            r.status !== 'unpublished' &&
                            r.id !== role.id,
                        )

                        return (
                          <tr
                            key={role.id}

                            onClick={() => {
                              if (hasOlderPublished) {
                                toggleLineage(lineageKey)
                              }
                            }}

                            className={`transition-colors ${
                              hasOlderPublished
                                ? 'cursor-pointer select-none hover:bg-primary/5'
                                : 'hover:bg-muted/20'
                            } ${
                              isOlderPublished
                                ? 'bg-muted/5 text-muted-foreground'
                                : isSuccessor
                                  ? 'bg-muted/10 border-l-2 border-l-primary/60'
                                  : ''
                            }`}

                            title={
                              hasOlderPublished
                                ? isLineageExpanded
                                  ? 'Click row to collapse previous versions'
                                  : 'Click row to view previous versions'
                                : undefined
                            }
                          >
                            <td className="py-3 px-3 font-mono font-bold text-foreground">
                              {isOlderPublished ? (
                                <div
                                  className="flex items-center gap-1.5 pl-6 text-muted-foreground"
                                  title={`Historical version v${role.version}`}
                                >
                                  <History className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                  <span className="text-muted-foreground font-normal">
                                    {role.code}
                                  </span>
                                </div>
                              ) : isSuccessor ? (
                                <div
                                  className="flex items-center gap-1.5 pl-3"
                                  title="Successor draft positioned below published version"
                                >
                                  <CornerDownRight className="h-3.5 w-3.5 text-primary shrink-0" />
                                  <span>{role.code}</span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5">
                                  {hasOlderPublished && (
                                    <span className="text-primary/70 shrink-0">
                                      {isLineageExpanded ? (
                                        <ChevronDown className="h-3.5 w-3.5" />
                                      ) : (
                                        <ChevronRight className="h-3.5 w-3.5" />
                                      )}
                                    </span>
                                  )}

                                  <span>{role.code}</span>
                                </div>
                              )}
                            </td>

                            <td className="py-3 px-3">
                              <div className="font-semibold text-foreground flex items-center gap-1.5 flex-wrap">
                                <span>{role.title}</span>

                                {isOlderPublished && (
                                  <Badge
                                    variant="outline"
                                    className="text-[9px] py-0 px-1 font-mono text-muted-foreground border-border"
                                  >
                                    Previous v{formatRoleVersion(role.version)}
                                  </Badge>
                                )}
                              </div>

                              <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5 flex-wrap">
                                <Badge
                                  variant="secondary"
                                  className="font-mono text-[10px] py-0 px-1"
                                >
                                  v{formatRoleVersion(role.version)}
                                </Badge>

                                <span>
                                  Updated {formatDate(role.updatedAt)}
                                </span>
                              </div>

                              {isFeedback && cleanRejectionReason && (
                                <div
                                  className="text-[11px] text-black flex items-center gap-1 mt-1 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/25 w-fit"
                                  title={cleanRejectionReason}
                                >
                                  <AlertTriangle className="h-3 w-3 shrink-0 text-black" />
                                  <span className="font-semibold text-black">
                                    Revision Feedback:
                                  </span>
                                  <span className="truncate max-w-xs text-black">
                                    {cleanRejectionReason}
                                  </span>
                                </div>
                              )}

                              {isRejected && cleanRejectionReason && (
                                <div
                                  className="text-[11px] text-destructive flex items-center gap-1 mt-1 bg-destructive/5 px-2 py-0.5 rounded border border-destructive/20 w-fit"
                                  title={cleanRejectionReason}
                                >
                                  <AlertTriangle className="h-3 w-3 shrink-0" />
                                  <span className="font-semibold">
                                    Proposal Rejected:
                                  </span>
                                  <span className="truncate max-w-xs">
                                    {cleanRejectionReason}
                                  </span>
                                </div>
                              )}
                            </td>

                            <td className="py-3 px-3">
                              {(() => {
                                const occ = resolveJobPositionForRole(role, orgId)

                                return (
                                  <span className="text-xs font-medium text-foreground">
                                    {role.jobPositionTitle || occ.name}
                                  </span>
                                )
                              })()}
                            </td>

                            <td className="py-3 px-3 text-center">
                              <span className="font-semibold text-foreground text-xs font-mono">
                                {
                                  (role.levels && role.levels.length > 0
                                    ? role.levels
                                    : ['Senior', 'Middle', 'Junior']
                                  ).length
                                }
                              </span>
                            </td>

                            <td className="py-3 px-3 text-center">
                              <span className="font-semibold text-foreground text-xs font-mono">
                                {role.competencyIds.length}
                              </span>
                            </td>

                            <td className="py-3 px-3 text-center">
                              <span className="font-semibold text-foreground text-xs font-mono">
                                {role.skillTargets.length}
                              </span>
                            </td>

                            <td className="py-3 px-3">
                              {(() => {
                                const roleCodeUpper = (role.code || '').toUpperCase().trim()
                                const hasAnyPublishedVersion = assignedRoles.some(
                                  (r) =>
                                    (r.code || '').toUpperCase().trim() === roleCodeUpper &&
                                    (r.status === 'published' || (r.status as string) === 'ACTIVE' || (r.status as string) === 'PUBLISHED')
                                )
                                const isRoleStaffing = Boolean(
                                  role.isStaffingEnabled ||
                                  (role.status as string)?.toLowerCase() === 'staged' ||
                                  assignedRoles.some(
                                    (r) =>
                                      (r.code || '').toUpperCase().trim() === roleCodeUpper &&
                                      (Boolean(r.isStaffingEnabled) || (r.status as string)?.toLowerCase() === 'staged')
                                  )
                                )
                                const showStagedPill = !hasAnyPublishedVersion && isRoleStaffing

                                return (
                                  <>
                                    {isPublished && (
                                      <Badge variant="success">PUBLISHED</Badge>
                                    )}

                                    {isUnpublished && (
                                      <Badge variant="outline" className="border-muted-foreground/40 text-muted-foreground font-bold">
                                        UNPUBLISHED
                                      </Badge>
                                    )}

                                    {isSubmitted && (
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <Badge variant="primary" className="font-bold">
                                          SUBMITTED
                                        </Badge>
                                        {showStagedPill && (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] py-0 px-1 font-semibold text-indigo-700 dark:text-indigo-400 border-indigo-500/30 bg-indigo-500/10 whitespace-nowrap"
                                            title="Staffing Enabled: Staged for employee assignment in organization administration"
                                          >
                                            STAGED FOR STAFFING
                                          </Badge>
                                        )}
                                      </div>
                                    )}

                                    {isSent && (
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <Badge
                                          variant="primary"
                                          className="bg-[#EA580C] text-white border-transparent font-bold hover:bg-[#C2410C]"
                                        >
                                          SENT
                                        </Badge>
                                        {showStagedPill && (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] py-0 px-1 font-semibold text-indigo-700 dark:text-indigo-400 border-indigo-500/30 bg-indigo-500/10 whitespace-nowrap"
                                            title="Staffing Enabled: Staged for employee assignment in organization administration"
                                          >
                                            STAGED FOR STAFFING
                                          </Badge>
                                        )}
                                      </div>
                                    )}

                                    {(isFeedback || isRejected) && (
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <Badge variant="destructive">REJECTED</Badge>
                                        {showStagedPill && (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] py-0 px-1 font-semibold text-indigo-700 dark:text-indigo-400 border-indigo-500/30 bg-indigo-500/10 whitespace-nowrap"
                                            title="Staffing Enabled: Staged for employee assignment in organization administration"
                                          >
                                            STAGED FOR STAFFING
                                          </Badge>
                                        )}
                                      </div>
                                    )}

                                    {effStatus === 'staged' && (
                                      <Badge
                                        variant="outline"
                                        className="bg-indigo-500/10 text-indigo-700 border-indigo-500/30 font-bold dark:text-indigo-400"
                                      >
                                        STAGED
                                      </Badge>
                                    )}

                                    {isDraft && (
                                      <div className="flex items-center gap-1.5 flex-wrap">
                                        <Badge variant="warning">DRAFT</Badge>
                                        {showStagedPill && (
                                          <Badge
                                            variant="outline"
                                            className="text-[9px] py-0 px-1 font-semibold text-indigo-700 dark:text-indigo-400 border-indigo-500/30 bg-indigo-500/10 whitespace-nowrap"
                                            title="Staffing Enabled: Staged for employee assignment in organization administration"
                                          >
                                            STAGED FOR STAFFING
                                          </Badge>
                                        )}
                                      </div>
                                    )}
                                  </>
                                )
                              })()}
                            </td>

                            <td className="py-3 px-3 text-right">
                              <div className="flex items-center justify-end gap-1.5">
                                {/* View Details */}

                                <Button
                                  variant="outline"

                                  size="sm"

                                  className="h-8 w-8 p-0"

                                  onClick={(e) => {
                                    e.stopPropagation()

                                    setViewingDetailsRole(role)
                                  }}

                                  title="View Details"

                                  aria-label="View Details"
                                >
                                  <Eye className="h-4 w-4 text-primary" />
                                </Button>

                                {/* View Knowledge Graph (REQ-018-F01) */}

                                <Button
                                  variant="outline"

                                  size="sm"

                                  className="h-8 w-8 p-0"

                                  onClick={(e) => {
                                    e.stopPropagation()

                                    setGraphRole(role)
                                  }}

                                  title="View Competency Knowledge Graph"

                                  aria-label="View Competency Knowledge Graph"
                                >
                                  <NetworkIcon className="h-4 w-4 text-primary" />
                                </Button>

                                {/* Create Successor Draft (Domain Expert creates later drafts) */}

                                {(isPublished || isUnpublished) &&
                                  isNewestPublished &&
                                  !hasActiveSuccessor && (
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 w-8 p-0 text-primary hover:bg-primary/10 border-primary/30"
                                      onClick={(e) => {
                                        e.stopPropagation()
                                        handleDraftNewVersion(role)
                                      }}
                                      title="Create Next Version Draft"
                                      aria-label="Create Next Version Draft"
                                    >
                                      <Plus className="h-4 w-4" />
                                    </Button>
                                  )}

                                {/* Configure Micro-skills (when in draft, sent, staged, or rejected) */}

                                {(isDraft ||
                                  isSent ||
                                  effStatus === 'staged' ||
                                  isFeedback ||
                                  isRejected) && (
                                  <Button
                                    variant="outline"

                                    size="sm"

                                    className="h-8 w-8 p-0 text-foreground hover:border-primary hover:text-primary"

                                    onClick={(e) => {
                                      e.stopPropagation()

                                      handleOpenAuthoring(role)
                                    }}

                                    title={
                                      isFeedback || isRejected
                                        ? 'Revise Micro-skills Based on Manager Feedback'
                                        : 'Edit Micro-skills'
                                    }

                                    aria-label={
                                      isFeedback || isRejected
                                        ? 'Revise Micro-skills Based on Manager Feedback'
                                        : 'Edit Micro-skills'
                                    }
                                  >
                                    <Edit3 className="h-4 w-4" />
                                  </Button>
                                )}

                                {/* Delete Role (Draft or Published for Domain Expert) */}
                                {(isDraft || isPublished) && !role.isStaffingEnabled && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10"
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setDeletingRole(role)
                                    }}
                                    title={
                                      isPublished
                                        ? 'Delete Published Role'
                                        : 'Delete Draft'
                                    }
                                    aria-label={
                                      isPublished
                                        ? 'Delete Published Role'
                                        : 'Delete Draft'
                                    }
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>

                {visibleRoles.length > 0 && (
                  <Pagination
                    currentPage={currentPage}

                    totalPages={totalPages}

                    totalItems={visibleRoles.length}

                    pageSize={pageSize}

                    onPageChange={setCurrentPage}

                    itemLabel="roles"
                  />
                )}
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {authoringRole && isAuthoringModalOpen && (
        <RoleConfigurationDialog
          key={authoringRole.id}
          open={isAuthoringModalOpen}
          role={authoringRole}
          organizationId={orgId}
          competencies={realCompetencies}
          skills={companyMicroSkills}
          departments={departments}
          jobPositions={jobPositions}
          modules={validationModules}
          bankQuestions={validationBankQuestions}
          validationLoading={isLoadingValidationContent}
          catalogLoading={isLoadingCatalog}
          catalogError={catalogError}
          saving={isSavingDraft}
          submitting={isSubmittingConfiguration}
          expertName={activeExpertName}
          onRetryCatalog={fetchSkills}
          onChange={setAuthoringRole}
          onClose={() => { setIsAuthoringModalOpen(false); setAuthoringRole(null) }}
          onSave={handleSaveAuthoringDraft}
          onSubmit={handleInitiateSubmitToManager}
        />
      )}

      {/* TARGET ROLE DETAILS MODAL (Read-Only Architectural Metadata for Domain Expert) */}

      {viewingDetailsRole && (
        <Dialog
          open={Boolean(viewingDetailsRole)}

          onOpenChange={(open) => !open && setViewingDetailsRole(null)}

          className="max-w-5xl w-full h-[88vh] max-h-[88vh] flex flex-col p-6 overflow-hidden"
        >
          <DialogHeader className="shrink-0 mb-3 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                  <Briefcase className="h-5 w-5" />
                </div>
                <div>
                  <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2 flex-wrap">
                    <span>Role Details: {viewingDetailsRole.title}</span>
                    <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border font-semibold">
                      {viewingDetailsRole.code} • v{viewingDetailsRole.version}
                    </span>
                  </DialogTitle>
                </div>
              </div>

              {(() => {
                const viewEffStatus = getExpertEffectiveStatus(viewingDetailsRole)
                return (
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge
                      variant={
                        viewEffStatus === 'published'
                          ? 'success'
                          : viewEffStatus === 'unpublished' || viewEffStatus === 'staged'
                            ? 'outline'
                            : viewEffStatus === 'feedback'
                              ? 'outline'
                              : viewEffStatus === 'rejected'
                                ? 'destructive'
                                : 'warning'
                      }
                      className={
                        viewEffStatus === 'unpublished'
                          ? 'border-muted-foreground/40 text-muted-foreground font-bold text-xs'
                          : viewEffStatus === 'staged'
                            ? 'bg-indigo-500/10 text-indigo-700 border-indigo-500/30 font-bold dark:text-indigo-400 text-xs'
                            : viewEffStatus === 'feedback'
                              ? 'bg-amber-500/15 !text-black border-amber-500/30 font-bold dark:!text-black text-xs'
                              : 'font-bold text-xs'
                      }
                    >
                      {viewEffStatus.toUpperCase()}
                    </Badge>
                    {(() => {
                      const viewingCodeUpper = (viewingDetailsRole.code || '').toUpperCase().trim()
                      const hasAnyPublished = assignedRoles.some(
                        (r) =>
                          (r.code || '').toUpperCase().trim() === viewingCodeUpper &&
                          (r.status === 'published' || (r.status as string) === 'ACTIVE' || (r.status as string) === 'PUBLISHED')
                      )
                      const isRoleStaffing = Boolean(
                        viewingDetailsRole.isStaffingEnabled ||
                        (viewingDetailsRole.status as string)?.toLowerCase() === 'staged' ||
                        assignedRoles.some(
                          (r) =>
                            (r.code || '').toUpperCase().trim() === viewingCodeUpper &&
                            (Boolean(r.isStaffingEnabled) || (r.status as string)?.toLowerCase() === 'staged')
                        )
                      )
                      return (
                        viewEffStatus !== 'staged' && viewEffStatus !== 'published' && viewEffStatus !== 'unpublished' && !hasAnyPublished && isRoleStaffing && (
                          <Badge
                            variant="outline"
                            className="bg-indigo-500/10 text-indigo-700 border-indigo-500/30 font-bold dark:text-indigo-400 text-xs"
                          >
                            STAGED FOR STAFFING
                          </Badge>
                        )
                      )
                    })()}
                  </div>
                )
              })()}
            </div>

            <DialogDescription className="text-xs text-muted-foreground">
              Comprehensive role specifications, competency requirements, and benchmark proficiency levels.
            </DialogDescription>
          </DialogHeader>

          {/* Top-Level Tabs: Specifications / Publication Readiness / Version Changes (Diff) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-border shrink-0">
            <div className="inline-flex p-1 rounded-xl bg-muted/60 border border-border gap-1">
              <button
                type="button"
                onClick={() => setDetailViewMode('specs')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  detailViewMode === 'specs'
                    ? 'bg-card text-foreground font-bold shadow-2xs border border-border/80'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Layers className="h-3.5 w-3.5 text-primary" />
                <span>Architecture Specifications</span>
              </button>

              <button
                type="button"
                onClick={() => setDetailViewMode('readiness')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  detailViewMode === 'readiness'
                    ? 'bg-card text-foreground font-bold shadow-2xs border border-border/80'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <FileCheck className="h-3.5 w-3.5 text-primary" />
                <span>Publication Readiness &amp; Validation</span>
              </button>

              <button
                type="button"
                onClick={() => setDetailViewMode('diff')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 ${
                  detailViewMode === 'diff'
                    ? 'bg-card text-foreground font-bold shadow-2xs border border-border/80'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Diff className="h-3.5 w-3.5 text-primary" />
                <span>Version Changes (Diff)</span>
              </button>
            </div>

            <span className="text-[11px] text-muted-foreground font-medium hidden sm:inline-block">
              {detailViewMode === 'diff'
                ? 'Compare against previous baseline'
                : detailViewMode === 'readiness'
                  ? 'Automated readiness and coverage audit'
                  : 'Level Competencies & Micro-skill Requirements'}
            </span>
          </div>

          <div className={`flex-1 ${detailViewMode === 'readiness' ? 'flex flex-col overflow-hidden' : 'overflow-y-auto'} [scrollbar-gutter:stable] pr-1.5 space-y-4 text-xs min-h-0 pt-2`}>
            {/* Rejection / Revision Feedback Callout */}
            {(() => {
              const viewEffStatus = getExpertEffectiveStatus(viewingDetailsRole)
              const cleanViewRejectionReason = (
                viewingDetailsRole.rejectionReason || ''
              ).replace(/^\[(EXPERT|LD_MANAGER)\]:\s*/, '')

              if (!cleanViewRejectionReason) return null

              if (viewEffStatus === 'feedback') {
                return (
                  <div className="p-3.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-xs text-black flex items-start gap-2.5 shrink-0">
                    <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-black" />
                    <div className="text-black">
                      <div className="font-bold text-black">
                        L&amp;D Manager Revision Feedback:
                      </div>
                      <div className="mt-1 leading-relaxed whitespace-pre-wrap text-black">
                        {cleanViewRejectionReason}
                      </div>
                    </div>
                  </div>
                )
              }

              if (viewEffStatus === 'rejected') {
                return (
                  <div className="p-3.5 rounded-lg bg-destructive/10 border border-destructive/25 text-xs text-destructive flex items-start gap-2.5 shrink-0">
                    <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-destructive" />
                    <div>
                      <div className="font-bold text-foreground">
                        Proposal Rejected Notes:
                      </div>
                      <div className="mt-1 text-foreground leading-relaxed whitespace-pre-wrap">
                        {cleanViewRejectionReason}
                      </div>
                    </div>
                  </div>
                )
              }

              return null
            })()}

            {detailViewMode === 'readiness' ? (
              <RolePublicationReadinessView
                role={viewingDetailsRole}
                modules={validationModules}
                bankQuestions={validationBankQuestions}
                isLoading={isLoadingValidationContent}
                actor="expert"
              />
            ) : detailViewMode === 'diff' ? (
              <TargetRoleVersionDiff
                currentRole={viewingDetailsRole}
                allRoles={assignedRoles}
                competencies={realCompetencies}
                microSkills={companyMicroSkills}
              />
            ) : (
              <>
                {/* Unified Role Overview Card */}
            {(() => {
              const occ = resolveJobPositionForRole(viewingDetailsRole, orgId)
              const assignedExpert =
                viewingDetailsRole.assignedExpertName ||
                ELIGIBLE_EXPERTS.find(
                  (e) => e.id === viewingDetailsRole.assignedExpertId,
                )?.name ||
                activeExpertName

              const detailRoleLevels =
                viewingDetailsRole.levels && viewingDetailsRole.levels.length > 0
                  ? viewingDetailsRole.levels
                  : ['Senior', 'Middle', 'Junior']

              const allLevelCompIds = new Set<string>()
              if (viewingDetailsRole.levelCompetencies) {
                Object.values(viewingDetailsRole.levelCompetencies).forEach((cList) => {
                  if (Array.isArray(cList)) cList.forEach((c) => allLevelCompIds.add(c))
                })
              }
              if (viewingDetailsRole.competencyIds) {
                viewingDetailsRole.competencyIds.forEach((c) => allLevelCompIds.add(c))
              }
              const totalDistinctComps = allLevelCompIds.size
              const totalConfiguredSkills = viewingDetailsRole.skillTargets?.length || 0

              return (
                <div className="p-4 rounded-xl border border-border bg-card space-y-3.5 shadow-2xs">
                  {/* Top Row: Job Position & Assigned Domain Expert */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-border/70">
                    <div className="space-y-1">
                      <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                        Industry Job Position &amp; Classification
                      </div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-foreground">
                          {viewingDetailsRole.jobPositionTitle || occ.name}
                        </span>
                        <Badge
                          variant="outline"
                          className="font-mono text-xs font-semibold text-primary border-primary/30 bg-primary/5"
                        >
                          {viewingDetailsRole.jobPositionCode || occ.code}
                        </Badge>
                      </div>
                    </div>

                    <div className="shrink-0 flex items-center gap-2 sm:border-l sm:border-border sm:pl-4">
                      <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground shrink-0 border border-border/80">
                        <User className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                          Assigned Expert
                        </div>
                        <div
                          className="text-xs font-semibold text-foreground truncate max-w-[200px]"
                          title={assignedExpert}
                        >
                          {assignedExpert}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Middle Row: Role Objective & Scope */}
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                      Role Objective &amp; Scope
                    </div>
                    <p className="text-foreground leading-relaxed text-xs">
                      {viewingDetailsRole.description ||
                        'Specialist responsible for enterprise prompt pipelines, agentic orchestration, and domain knowledge injection. Awaiting domain expert micro-skill configuration.'}
                    </p>
                  </div>

                  {/* Core Responsibilities if any */}
                  {viewingDetailsRole.responsibilities &&
                    viewingDetailsRole.responsibilities.length > 0 && (
                      <div className="pt-2 border-t border-border/60 space-y-1.5">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Core Responsibilities ({viewingDetailsRole.responsibilities.length})
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {viewingDetailsRole.responsibilities.map((resp, idx) => (
                            <span
                              key={idx}
                              className="inline-flex items-center px-2 py-0.5 rounded-md bg-muted/60 text-muted-foreground text-[11px] border border-border/70"
                            >
                              • {resp}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                  {/* Bottom Row: Key Metrics Summary Strip */}
                  <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-border/70">
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Mastery Ladder
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {detailRoleLevels.length} Progressive Levels
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Total Competencies
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {totalDistinctComps} Clusters
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Total Micro-skills
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {totalConfiguredSkills} Configured Targets
                      </div>
                    </div>
                  </div>
                </div>
              )
            })()}

                {/* Dynamic Target Role Levels & Competency Matrix */}
                {(() => {
                  const detailRoleLevels =
                    viewingDetailsRole.levels &&
                    viewingDetailsRole.levels.length > 0
                      ? viewingDetailsRole.levels
                      : ['Senior', 'Middle', 'Junior']

                  const hasExplicitLevelComps = Boolean(
                    viewingDetailsRole.levelCompetencies &&
                      Object.keys(viewingDetailsRole.levelCompetencies).length >
                        0 &&
                      Object.values(viewingDetailsRole.levelCompetencies).some(
                        (list) => Array.isArray(list) && list.length > 0,
                      ),
                  )

                  return (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Role Levels &amp; Competency Matrix
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 flex-wrap scrollbar-hidden">
                        <button
                          type="button"
                          onClick={() => setSelectedDetailLevelTab('ALL')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer shrink-0 ${
                            selectedDetailLevelTab === 'ALL'
                              ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                              : 'bg-card text-foreground hover:bg-muted/50 border-border'
                          }`}
                        >
                          All Levels Overview
                        </button>

                        {detailRoleLevels.map((lvl, lIdx) => {
                          const lvlDuration = resolveLevelDuration(viewingDetailsRole, lvl, lIdx)
                          const isSelected = selectedDetailLevelTab === lvl

                          return (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => setSelectedDetailLevelTab(lvl)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 shrink-0 ${
                                isSelected
                                  ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                  : 'bg-card text-foreground hover:bg-muted/50 border-border'
                              }`}
                            >
                              <span
                                className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                                  isSelected
                                    ? 'bg-primary-foreground/20 text-primary-foreground'
                                    : 'bg-muted text-muted-foreground'
                                }`}
                              >
                                Rank {lIdx + 1}
                              </span>
                              <span className="font-semibold">{lvl}</span>
                              <span
                                className={`text-[10px] font-mono ${
                                  isSelected
                                    ? 'text-primary-foreground/80'
                                    : 'text-muted-foreground'
                                }`}
                              >
                                ({lvlDuration})
                              </span>
                            </button>
                          )
                        })}
                      </div>

                      {/* Level Details View */}
                      {selectedDetailLevelTab === 'ALL' ? (
                        <div className="space-y-4">
                          {detailRoleLevels.map((lvl, lIdx) => {
                            const compIds =
                              viewingDetailsRole.levelCompetencies?.[lvl] ||
                              (!hasExplicitLevelComps &&
                              lvl === detailRoleLevels[0]
                                ? viewingDetailsRole.competencyIds
                                : []) ||
                              []
                            const lvlSkills =
                              viewingDetailsRole.skillTargets.filter(
                                (st) =>
                                  (st.level || detailRoleLevels[0]) === lvl,
                              )
                            const lvlDuration = resolveLevelDuration(viewingDetailsRole, lvl, lIdx)

                            return (
                              <div
                                key={lvl}
                                className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs"
                              >
                                {/* Level Card Header */}
                                <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
                                  <div className="flex items-center gap-2.5">
                                    <Badge
                                      variant="secondary"
                                      className="font-mono text-[10px] px-1.5 py-0.5"
                                    >
                                      Rank {lIdx + 1}
                                    </Badge>
                                    <span className="font-bold text-foreground text-sm">
                                      {lvl} Level
                                    </span>
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full font-mono">
                                      <Clock className="h-3 w-3" />
                                      Est. Duration: {lvlDuration}
                                    </span>
                                  </div>

                                  <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                                    <span className="font-medium">
                                      {compIds.length} Competencies
                                    </span>
                                    <span>•</span>
                                    <span className="font-medium">
                                      {lvlSkills.length} Micro-skills
                                    </span>
                                  </div>
                                </div>

                                <div className="p-4 space-y-3.5">
                                  {/* Required Competencies */}
                                  <div className="space-y-1.5">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                      Required Competencies ({compIds.length})
                                    </div>

                                    {compIds.length === 0 ? (
                                      <p className="text-[11px] text-muted-foreground italic">
                                        No competencies configured for this level.
                                      </p>
                                    ) : (
                                      <div className="flex flex-wrap gap-2">
                                        {compIds.map((cid) => {
                                          const comp = realCompetencies.find(
                                            (c) => c.id === cid || c.code === cid,
                                          )
                                          return (
                                            <div
                                              key={cid}
                                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/40 border border-border text-xs"
                                            >
                                              <span className="font-mono font-bold text-primary">
                                                {comp?.code || cid}
                                              </span>
                                              <span className="text-muted-foreground">|</span>
                                              <span className="font-medium text-foreground">
                                                {comp?.name || cid}
                                              </span>
                                            </div>
                                          )
                                        })}
                                      </div>
                                    )}
                                  </div>

                                  {/* Configured Micro-skills Table */}
                                  <div className="space-y-1.5">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                      Configured Micro-skills ({lvlSkills.length})
                                    </div>

                                    {lvlSkills.length === 0 ? (
                                      <p className="text-[11px] text-muted-foreground italic">
                                        No micro-skills configured for this level.
                                      </p>
                                    ) : (
                                      <div className="border border-border rounded-lg overflow-hidden">
                                        <table className="w-full text-left text-xs">
                                          <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                                            <tr>
                                              <th className="py-2 px-3 font-semibold">
                                                Skill Code &amp; Name
                                              </th>
                                              <th className="py-2 px-3 text-center font-semibold w-48">
                                                {t('roleKnowledge.required')}
                                              </th>
                                            </tr>
                                          </thead>
                                          <tbody className="divide-y divide-border/60">
                                            {lvlSkills.map((st) => (
                                              <tr
                                                key={st.skillId || st.skillCode}
                                                className="hover:bg-muted/20 transition-colors"
                                              >
                                                <td className="py-2 px-3">
                                                  <span className="font-mono font-bold text-foreground mr-2 bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">
                                                    {st.skillCode}
                                                  </span>
                                                  <span className="text-foreground font-medium">
                                                    {st.skillName}
                                                  </span>
                                                </td>
                                                <td className="py-2 px-3 text-center">
                                                  <Badge
                                                    variant="outline"
                                                    className="font-mono text-xs font-bold text-primary border-primary/30 bg-primary/5"
                                                  >
                                                    {formatRequiredKnowledge(
                                                      st.requiredKnowledgeLevels,
                                                      t,
                                                      st.level || lvl,
                                                    )}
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
                              </div>
                            )
                          })}
                        </div>
                      ) : (
                        // Single level active view
                        (() => {
                          const lvl = selectedDetailLevelTab
                          const selectedIdx = Math.max(0, detailRoleLevels.indexOf(lvl))
                          const selectedDur = resolveLevelDuration(viewingDetailsRole, lvl, selectedIdx)
                          const compIds =
                            viewingDetailsRole.levelCompetencies?.[lvl] ||
                            (!hasExplicitLevelComps &&
                            lvl === detailRoleLevels[0]
                              ? viewingDetailsRole.competencyIds
                              : []) ||
                            []
                          const lvlSkills =
                            viewingDetailsRole.skillTargets.filter(
                              (st) => (st.level || detailRoleLevels[0]) === lvl,
                            )

                          return (
                            <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                              {/* Level Card Header */}
                              <div className="bg-muted/40 border-b border-border px-4 py-3 flex items-center justify-between flex-wrap gap-2">
                                <div className="flex items-center gap-2.5">
                                  <Badge
                                    variant="secondary"
                                    className="font-mono text-[10px] px-1.5 py-0.5"
                                  >
                                    Rank {selectedIdx + 1}
                                  </Badge>
                                  <span className="font-bold text-foreground text-sm">
                                    {lvl} Level Architecture
                                  </span>
                                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary bg-primary/10 border border-primary/20 px-2.5 py-0.5 rounded-full font-mono">
                                    <Clock className="h-3 w-3" />
                                    Est. Duration: {selectedDur}
                                  </span>
                                </div>

                                <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                                  <span className="font-medium">
                                    {compIds.length} Competencies
                                  </span>
                                  <span>•</span>
                                  <span className="font-medium">
                                    {lvlSkills.length} Micro-skills
                                  </span>
                                </div>
                              </div>

                              <div className="p-4 space-y-4">
                                {/* Competencies Table */}
                                <div className="space-y-1.5">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                    Required Competencies for {lvl} ({compIds.length})
                                  </div>

                                  {compIds.length === 0 ? (
                                    <div className="p-4 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
                                      No competencies configured for {lvl} level yet.
                                    </div>
                                  ) : (
                                    <div className="border border-border rounded-lg overflow-hidden">
                                      <table className="w-full text-left text-xs">
                                        <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                                          <tr>
                                            <th className="py-2 px-3 font-semibold w-1/3">
                                              Code &amp; Name
                                            </th>
                                            <th className="py-2 px-3 font-semibold">
                                              Description
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                          {compIds.map((cid) => {
                                            const comp = realCompetencies.find(
                                              (c) =>
                                                c.id === cid || c.code === cid,
                                            )
                                            return (
                                              <tr
                                                key={cid}
                                                className="hover:bg-muted/20 transition-colors"
                                              >
                                                <td className="py-2.5 px-3 align-top">
                                                  <div className="font-mono font-bold text-primary">
                                                    {comp?.code || cid}
                                                  </div>
                                                  <div className="font-semibold text-foreground mt-0.5">
                                                    {comp?.name || cid}
                                                  </div>
                                                </td>
                                                <td className="py-2.5 px-3 align-top text-muted-foreground">
                                                  <div
                                                    className="line-clamp-2 text-xs text-muted-foreground leading-relaxed break-words"
                                                    title={comp?.description}
                                                  >
                                                    {comp?.description ||
                                                      'Core knowledge and functional capability cluster.'}
                                                  </div>
                                                </td>
                                              </tr>
                                            )
                                          })}
                                        </tbody>
                                      </table>
                                    </div>
                                  )}
                                </div>

                                {/* Micro-skills Table */}
                                <div className="space-y-1.5">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                                    Configured Micro-skills for {lvl} ({lvlSkills.length})
                                  </div>

                                  {lvlSkills.length === 0 ? (
                                    <div className="p-4 rounded-lg border border-dashed border-border text-center text-xs text-muted-foreground">
                                      No micro-skills configured for {lvl} level yet.
                                    </div>
                                  ) : (
                                    <div className="border border-border rounded-lg overflow-hidden">
                                      <table className="w-full text-left text-xs">
                                        <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                                          <tr>
                                            <th className="py-2 px-3 font-semibold">
                                              Skill Code &amp; Name
                                            </th>
                                            <th className="py-2 px-3 text-center font-semibold w-48">
                                              {t('roleKnowledge.required')}
                                            </th>
                                          </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border/60">
                                          {lvlSkills.map((st) => (
                                            <tr
                                              key={st.skillId || st.skillCode}
                                              className="hover:bg-muted/20 transition-colors"
                                            >
                                              <td className="py-2.5 px-3">
                                                <span className="font-mono font-bold text-foreground mr-2 bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">
                                                  {st.skillCode}
                                                </span>
                                                <span className="text-foreground font-medium">
                                                  {st.skillName}
                                                </span>
                                              </td>
                                              <td className="py-2.5 px-3 text-center">
                                                <Badge
                                                  variant="outline"
                                                  className="font-mono text-xs font-bold text-primary border-primary/30 bg-primary/5"
                                                >
                                                  {formatRequiredKnowledge(
                                                    st.requiredKnowledgeLevels,
                                                    t,
                                                    st.level || selectedDetailLevelTab,
                                                  )}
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
                            </div>
                          )
                        })()
                      )}
                    </div>
                  )
                })()}
              </>
            )}
          </div>

          <DialogFooter className="shrink-0 pt-3 border-t border-border mt-3 flex items-center justify-between sm:justify-between w-full">
            {viewingDetailsRole.status === 'draft' ||
            viewingDetailsRole.status === 'published' ||
            viewingDetailsRole.status === 'unpublished' ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  const r = viewingDetailsRole
                  setViewingDetailsRole(null)
                  setDeletingRole(r)
                }}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                {viewingDetailsRole.status === 'published'
                  ? 'Delete Published Role'
                  : 'Delete Draft'}
              </Button>
            ) : (
              <div />
            )}
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setViewingDetailsRole(null)}
              >
                Close
              </Button>
              {viewingDetailsRole.status !== 'published' &&
              viewingDetailsRole.status !== 'unpublished' && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const r = viewingDetailsRole
                    setViewingDetailsRole(null)
                    handleOpenAuthoring(r)
                  }}
                  leftIcon={<Sliders className="h-3.5 w-3.5" />}
                >
                  Configure Micro-skills
                </Button>
              )}
            </div>
          </DialogFooter>
        </Dialog>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog
        open={Boolean(deletingRole)}
        onOpenChange={(open) => !open && setDeletingRole(null)}
        className="max-w-md"
      >
        {deletingRole && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <Trash2 className="h-5 w-5 text-destructive shrink-0" />
                <span>
                  {deletingRole.status === 'published'
                    ? 'Delete Published Role'
                    : 'Discard Draft'}
                  : {deletingRole.title}
                </span>
              </DialogTitle>
              <DialogDescription>
                {deletingRole.status === 'published'
                  ? 'Are you sure you want to delete this published role?'
                  : 'Are you sure you want to discard this draft role?'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 my-2 text-xs">
              <div className="p-3 rounded-lg bg-card border border-border space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-foreground font-mono">
                    {deletingRole.code}
                  </span>
                  <Badge variant="outline" className="text-[10px] font-mono">
                    v{deletingRole.version}
                  </Badge>
                </div>
                <div className="text-muted-foreground text-xs">
                  {deletingRole.title}
                </div>
                <div className="text-[11px] text-muted-foreground pt-1 flex items-center gap-2">
                  <span>{deletingRole.department}</span>
                  <span>•</span>
                  <span>{deletingRole.skillTargets?.length || 0} Skills</span>
                  <span>•</span>
                  <span>
                    {deletingRole.competencyIds?.length || 0} Competencies
                  </span>
                </div>
              </div>

              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/25 text-xs flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 shrink-0 text-destructive mt-0.5" />
                <div className="text-[11.5px] leading-relaxed text-foreground">
                  <strong className="text-destructive font-semibold">
                    {deletingRole.status === 'published'
                      ? 'Active Role Impact:'
                      : 'Draft Removal Impact:'}
                  </strong>{' '}
                  {deletingRole.status === 'published'
                    ? 'Deleting this published role will detach all micro-skill targets and remove it from active employee career pathways immediately. This action cannot be undone.'
                    : 'All uncommitted micro-skill benchmark thresholds, responsibilities, and configuration changes for this draft will be permanently deleted from the database.'}
                </div>
              </div>
            </div>

            <DialogFooter className="pt-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setDeletingRole(null)}
                disabled={isDeleting}
              >
                Keep Role
              </Button>
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  if (deletingRole) {
                    handleDeleteRole(deletingRole)
                  }
                }}
                disabled={isDeleting}
                leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              >
                {isDeleting
                  ? 'Deleting...'
                  : deletingRole.status === 'published'
                    ? 'Delete Published Role'
                    : 'Delete Draft Role'}
              </Button>
            </DialogFooter>
          </>
        )}
      </Dialog>

      {/* Target-Role Knowledge Graph View Modal (REQ-018-F01) */}

      <TargetRoleGraphModal
        open={Boolean(graphRole)}

        onOpenChange={(open: boolean) => !open && setGraphRole(null)}

        roleId={graphRole?.id || null}

        organizationId={orgId}

        roleTitle={graphRole?.title}

        role={graphRole}

        skillTargets={graphRole?.skillTargets}

        levels={graphRole?.levels}
      />
    </WorkspaceLayout>
  )
}
