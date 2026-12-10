import { useResettableState } from '../../../shared/hooks/useResettableState'
import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  Check,
  Edit3,
  Eye,
  GitBranch,
  Layers,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import { OntologyExcelImportModal } from './components/OntologyExcelImportModal'
import * as React from 'react'
import {
createCompetency,
deleteCompetency,
fetchCompetencies,
updateCompetency,
} from '../../../shared/api/competencyApi'
import { fetchDepartments,type DepartmentDto } from '../../../shared/api/departmentApi'
import { fetchJobPositions,type JobPositionDto } from '../../../shared/api/jobPositionApi'
import {
createMicroSkill,
deleteMicroSkill,
fetchMicroSkills,
updateMicroSkill,
type MicroSkillDto,
} from '../../../shared/api/microSkillApi'
import {
createPrerequisite,
deletePrerequisite,
fetchPrerequisites,
} from '../../../shared/api/prerequisiteApi'
import { workspaceFetch as fetch } from '../../../shared/api/workspaceFetch'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import {
QuickConfigImportModal,
type ImportPreset,
} from '../../../shared/components/import/QuickConfigImportModal'
import { Badge } from '../../../shared/components/ui/Badge'
import { Button } from '../../../shared/components/ui/Button'
import { Card,CardContent,CardDescription,CardHeader,CardTitle } from '../../../shared/components/ui/Card'
import { Combobox,type ComboboxOption } from '../../../shared/components/ui/Combobox'
import { ConfirmationModal } from '../../../shared/components/ui/ConfirmationModal'
import {
Dialog,
DialogBody,
DialogDescription,
DialogFooter,
DialogHeader,
DialogTitle,
} from '../../../shared/components/ui/Dialog'
import { PageHeader } from '../../../shared/components/ui/PageHeader'
import { Pagination } from '../../../shared/components/ui/Pagination'
import { StatCard } from '../../../shared/components/ui/StatCard'
import { Tabs,TabsContent,TabsList,TabsTrigger } from '../../../shared/components/ui/Tabs'
import { useToast } from "../../../shared/hooks/useToast"
import { WorkspaceLayout } from '../../../shared/layouts/WorkspaceLayout'
import { cn } from '../../../shared/lib/utils'
import {
getActiveCompany,
resolveWorkspaceOrgId,
updateActiveCompany,
} from '../../../shared/stores/companyStore'
import { getMembers, getMyAssignment, type Member } from '../../subscription/subscriptionApi'
import {
type CompetencyModel,
type MicroSkillModel,
type PrerequisiteEdge,
type TargetRoleModel,
} from '../data/ldManagerMockData'
import { roleRequirements } from '../target-roles/roleRequirements'
import { cleanJobPositionTitle,extractJobPositionCode } from './CompetencyOntologyPage.helpers'
import { OntologyGraphPlayground } from './components/OntologyGraphPlayground'
import { SkillProvisionFields } from './SkillProvisionFields'
import { provisionForm, provisionPayload, validateSkillProvision } from './skillProvisionForm'

const ONTOLOGY_PRESETS: ImportPreset[] = [
  {
    id: 'preset-foundation-models',
    name: 'Foundation Models & LLM Engineering',
    description: '2 Competencies, 4 Micro-skills, and 2 Prerequisite edges based on Stanford CS324.',
    badge: 'AI Curricula',
    itemCount: 6,
    previewSnippet: JSON.stringify(
      {
        competencies: [
          { code: 'COMP-LLM-01', name: 'Transformer Architectures & Attention Mechanisms' },
          { code: 'COMP-RAG-01', name: 'Retrieval Augmented Generation & Vector Indices' },
        ],
        microSkills: [
          { code: 'SKILL-ATTN-01', name: 'Implement Multi-Head Scaled Dot-Product Attention' },
          { code: 'SKILL-KV-01', name: 'Configure KV-Cache Quantization & PagedAttention' },
        ],
      },
      null,
      2
    ),
    payload: {
      competencies: [
        {
          id: 'comp-llm-01',
          code: 'COMP-LLM-01',
          name: 'Transformer Architectures & Attention Mechanisms',
          description: 'Deep understanding of self-attention matrices, positional encodings, and modern transformer layers.',
          status: 'ACTIVE',
          skillIds: ['skill-attn-01', 'skill-kv-01'],
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        {
          id: 'comp-rag-01',
          code: 'COMP-RAG-01',
          name: 'Retrieval Augmented Generation & Vector Indices',
          description: 'Engineering neural search indexing, re-ranking filters, and hybrid lexical-semantic retrieval.',
          status: 'ACTIVE',
          skillIds: ['skill-vec-01', 'skill-rr-01'],
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      ],
      microSkills: [
        {
          id: 'skill-attn-01',
          code: 'SKILL-ATTN-01',
          name: 'Implement Multi-Head Scaled Dot-Product Attention',
          description: 'Derives queries, keys, values tensors and computes masked softmax weights without memory leakage.',
          status: 'ACTIVE',
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        {
          id: 'skill-kv-01',
          code: 'SKILL-KV-01',
          name: 'Configure KV-Cache Quantization & PagedAttention',
          description: 'Profiles vLLM chunked prefill memory allocations under high token concurrency.',
          status: 'ACTIVE',
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        {
          id: 'skill-vec-01',
          code: 'SKILL-VEC-01',
          name: 'Construct HNSW Vector Graph Embedding Pipeline',
          description: 'Builds approximate nearest neighbor graph index with recall@10 >= 0.95.',
          status: 'ACTIVE',
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
        },
        {
          id: 'skill-rr-01',
          code: 'SKILL-RR-01',
          name: 'Integrate Cross-Encoder Reciprocal Rank Fusion',
          description: 'Applies reranking scoring to boost precision on complex domain queries.',
          status: 'ACTIVE',
          createdAt: new Date().toISOString().slice(0, 10),
          updatedAt: new Date().toISOString().slice(0, 10),
        },
      ],
      prerequisites: [
        {
          id: 'pre-attn-kv',
          sourceSkillId: 'skill-attn-01',
          targetSkillId: 'skill-kv-01',
          requiredThreshold: 80,
          type: 'hard_prerequisite',
          ruleRef: 'ATTN-PREQ',
        },
        {
          id: 'pre-vec-rr',
          sourceSkillId: 'skill-vec-01',
          targetSkillId: 'skill-rr-01',
          requiredThreshold: 75,
          type: 'recommended',
          ruleRef: 'VEC-PREQ',
        },
      ],
    },
  },
]

export function CompetencyOntologyPage() {
  const identity = React.useContext(WorkspaceSessionContext)?.identity
  return <OwnedCompetencyOntologyPage key={`${identity?.organizationId ?? ''}:${identity?.accountId ?? ''}:${identity?.roles?.join(',') ?? ''}`} />
}
function OwnedCompetencyOntologyPage() {
  const { toast } = useToast()
  const session = React.useContext(WorkspaceSessionContext)
  const accountId = session?.identity?.accountId ?? ''
  const activeCompany = getActiveCompany()
  const effectiveOrgId = resolveWorkspaceOrgId(session?.identity?.organizationId || activeCompany?.id)

  // State for active tab
  const [activeTab, setActiveTab] = React.useState('graph')
  const [isLoading, setIsLoading] = React.useState(true)
  const [catalogLoadFailed, setCatalogLoadFailed] = React.useState(false)
  // Target Roles State for Explore Graph Authoring
  const [targetRoles, setTargetRoles] = React.useState<TargetRoleModel[]>(() => {
    const active = getActiveCompany()
    return (active?.targetRoles ?? []).filter((r) => {
      if (r.title?.toLowerCase() === 'testing1' || r.code?.toUpperCase() === 'ROLE-07TM') return false
      return true
    })
  })

  const handleUpdateTargetRole = React.useCallback(async (updatedRole: TargetRoleModel) => {
      const response = await fetch(`/api/v1/organizations/${effectiveOrgId}/roles/${updatedRole.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-User-Role': 'DOMAIN_EXPERT',
          'X-User-Id': accountId,
        },
        body: JSON.stringify({
          name: updatedRole.title,
          description: updatedRole.description,
          levels: updatedRole.levels || ['Senior', 'Middle', 'Junior'],
          levelCompetencies: updatedRole.levelCompetencies || {},
          competencyIds: updatedRole.competencyIds || [],
          skillTargets: roleRequirements(updatedRole.skillTargets || []),
        }),
      })
    if (!response.ok) {
      const error = await response.json().catch(() => null)
      throw new Error(error?.message || `Unable to save Role (${response.status})`)
    }
    setTargetRoles((prev) => prev.map((r) => (r.id === updatedRole.id ? updatedRole : r)))
    updateActiveCompany((comp) => ({ ...comp, targetRoles: (comp.targetRoles || []).map((r) => (r.id === updatedRole.id ? updatedRole : r)) }))
    window.dispatchEvent(new CustomEvent('target_roles_updated', { detail: updatedRole }))
  }, [effectiveOrgId, accountId])


  // Search, filter, and pagination states for Tab 1 (Micro-skills)
  const [skillSearchQuery, setSkillSearchQuery] = React.useState('')
  const [skillSortBy, setSkillSortBy] = React.useState<'latest' | 'title' | 'code'>('latest')
    const [skillPageSize] = React.useState(10)

  const formatDate = React.useCallback((isoString?: string): string => {
    if (!isoString) return 'Recent'
    try {
      const d = new Date(isoString)
      return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    } catch {
      return 'Recent'
    }
  }, [])

  const [skillCurrentPage, setSkillCurrentPage] = useResettableState(1, [skillSearchQuery, skillSortBy])

  // Search, filter, and pagination states for Tab: Competencies
  const [competencySearchQuery, setCompetencySearchQuery] = React.useState('')
  const [competencySortBy, setCompetencySortBy] = React.useState<'latest' | 'title' | 'code'>('latest')
  const [competencyCurrentPage, setCompetencyCurrentPage] = React.useState(1)
  const [competencyPageSize] = React.useState(10)

  // Competency CRUD Modals
  const [isCompetencyModalOpen, setIsCompetencyModalOpen] = React.useState(false)
  const [isExcelImportModalOpen, setIsExcelImportModalOpen] = React.useState(false)
  const [excelImportMode, setExcelImportMode] = React.useState<'competency' | 'micro-skill'>('competency')
  const [selectedCompetency, setSelectedCompetency] = React.useState<CompetencyModel | null>(null)
  const [deletingCompetency, setDeletingCompetency] = React.useState<CompetencyModel | null>(null)
  const [viewingCompetencyDetails, setViewingCompetencyDetails] = React.useState<CompetencyModel | null>(null)

  const [compMemberSearch, setCompMemberSearch] = React.useState('')
  const [newMemberSkillId, setNewMemberSkillId] = React.useState('')
  const [skillCompetencyFilter, setSkillCompetencyFilter] = React.useState<string>('all')
  const [competencyForm, setCompetencyForm] = React.useState({
    code: '',
    name: '',
    description: '',
    status: 'ACTIVE' as 'ACTIVE' | 'DRAFT',
    skillIds: [] as string[],
  })

  // Search, filter, and pagination states for Tab 2 (Prerequisites)
  const [prereqSearchQuery, setPrereqSearchQuery] = React.useState('')
  const [prereqTypeFilter, setPrereqTypeFilter] = React.useState('all')
  const [prereqCurrentPage, setPrereqCurrentPage] = React.useState(1)
  const [prereqPageSize] = React.useState(10)

  // State for entities
  const [competencies, setCompetencies] = React.useState<CompetencyModel[]>([])
  const [microSkills, setMicroSkills] = React.useState<MicroSkillModel[]>([])
  const [liveSkillDefinitions, setLiveSkillDefinitions] = React.useState<Record<string, MicroSkillDto>>({})
  const [knowledgeForm, setKnowledgeForm] = React.useState(() => provisionForm())
  const [prerequisites, setPrerequisites] = React.useState<PrerequisiteEdge[]>([])

  const [departments, setDepartments] = React.useState<DepartmentDto[]>([])
  const [jobPositions, setJobPositions] = React.useState<JobPositionDto[]>([])
  const [currentMember, setCurrentMember] = React.useState<Member | null>(null)
  const [competencyDeptFilter, setCompetencyDeptFilter] = React.useState<string>('all')
  const [competencyJobPosFilter, setCompetencyJobPosFilter] = React.useState<string>('all')

  const isExpert = (session?.identity?.roles || []).includes('DOMAIN_EXPERT')
  const localAssignment = React.useMemo(() => {
    if (!session?.identity?.email) return null
    try {
      const raw = localStorage.getItem(`alg_employee_assignment_${session.identity.email.toLowerCase().trim()}`)
      if (raw) return JSON.parse(raw)
    } catch {}
    return null
  }, [session])

  const matchedExpertJobPosition = React.useMemo(() => {
    const refId = currentMember?.jobPositionReferenceId || localAssignment?.jobPositionReferenceId || ''
    const cleanTitle = cleanJobPositionTitle(currentMember?.jobPositionName || localAssignment?.jobPositionName || '')
    return (
      jobPositions.find(
        (jp) =>
          (refId && (jp.id === refId || jp.code === refId)) ||
          (cleanTitle && jp.name.toLowerCase() === cleanTitle.toLowerCase())
      ) || null
    )
  }, [currentMember, localAssignment, jobPositions])

  const expertScopedCatalogFallback = React.useMemo(() => {
    if (!isExpert) return null
    const assignedRoles = targetRoles.filter(
      (r) => accountId && r.assignedExpertId && r.assignedExpertId.toLowerCase() === accountId.toLowerCase()
    )
    for (const r of assignedRoles) {
      const compIds = new Set<string>([
        ...(r.competencyIds || []),
        ...Object.values(r.levelCompetencies || {}).flat(),
      ])
      const match = competencies.find(
        (c) =>
          (compIds.has(c.id) || (c.code && compIds.has(c.code))) &&
          (c.departmentId || c.departmentName || c.jobPositionCode || c.jobPositionTitle)
      )
      if (match) return match
    }
    return null
  }, [isExpert, targetRoles, accountId, competencies])

  const rawExpertJpTitle = currentMember?.jobPositionName || localAssignment?.jobPositionName || ''
  const effectiveExpertDeptId =
    currentMember?.departmentId ||
    localAssignment?.departmentId ||
    expertScopedCatalogFallback?.departmentId ||
    ''
  const effectiveExpertDeptName =
    currentMember?.departmentName ||
    localAssignment?.departmentName ||
    departments.find((d) => d.id === effectiveExpertDeptId)?.name ||
    expertScopedCatalogFallback?.departmentName ||
    ''
  const effectiveExpertJobPosTitle =
    matchedExpertJobPosition?.name ||
    cleanJobPositionTitle(rawExpertJpTitle) ||
    expertScopedCatalogFallback?.jobPositionTitle ||
    ''
  const effectiveExpertJobPosCode =
    matchedExpertJobPosition?.code ||
    extractJobPositionCode(rawExpertJpTitle) ||
    currentMember?.jobPositionReferenceId ||
    localAssignment?.jobPositionReferenceId ||
    expertScopedCatalogFallback?.jobPositionCode ||
    ''

  

  const isCompetencyCrossDept = React.useCallback(
    (comp?: CompetencyModel | null): boolean => {
      if (!comp || !isExpert) return false
      if (!effectiveExpertDeptId && !effectiveExpertDeptName) return false
      if (!comp.departmentId && !comp.departmentName) return false
      if (effectiveExpertDeptId && comp.departmentId && comp.departmentId === effectiveExpertDeptId) {
        return false
      }
      if (
        effectiveExpertDeptName &&
        comp.departmentName &&
        comp.departmentName.trim().toLowerCase() === effectiveExpertDeptName.trim().toLowerCase()
      ) {
        return false
      }
      return true
    },
    [isExpert, effectiveExpertDeptId, effectiveExpertDeptName],
  )

  const isSkillCrossDept = React.useCallback(
    (skill?: (MicroSkillModel & { departmentId?: string; departmentName?: string }) | null): boolean => {
      if (!skill || !isExpert) return false
      if (!effectiveExpertDeptId && !effectiveExpertDeptName) return false
      if (skill.departmentId || skill.departmentName) {
        if (effectiveExpertDeptId && skill.departmentId && skill.departmentId === effectiveExpertDeptId) {
          return false
        }
        if (
          effectiveExpertDeptName &&
          skill.departmentName &&
          skill.departmentName.trim().toLowerCase() === effectiveExpertDeptName.trim().toLowerCase()
        ) {
          return false
        }
        return true
      }
      const parentCompsWithDept = competencies.filter(
        (c) =>
          (c.departmentId || c.departmentName) &&
          ((c.skillIds || []).includes(skill.id) || (skill.code ? (c.skillIds || []).includes(skill.code) : false)),
      )
      if (parentCompsWithDept.length > 0) {
        return parentCompsWithDept.every((c) => isCompetencyCrossDept(c))
      }
      return false
    },
    [isExpert, effectiveExpertDeptId, effectiveExpertDeptName, competencies, isCompetencyCrossDept],
  )

  const getSkillScopeInfo = React.useCallback(
    (skill?: (MicroSkillModel & { departmentId?: string; departmentName?: string; jobPositionCode?: string; jobPositionTitle?: string }) | null) => {
      if (!skill) return { deptNames: [] as string[], jpTitles: [] as string[] }
      const deptSet = new Set<string>()
      const jpSet = new Set<string>()
      if (skill.departmentName) deptSet.add(skill.departmentName.trim())
      if (skill.jobPositionTitle) jpSet.add(cleanJobPositionTitle(skill.jobPositionTitle))

      competencies.forEach((c) => {
        const hasSkill = (c.skillIds || []).includes(skill.id) || (skill.code ? (c.skillIds || []).includes(skill.code) : false)
        if (!hasSkill) return
        if (c.departmentName) deptSet.add(c.departmentName.trim())
        if (c.jobPositionTitle) jpSet.add(cleanJobPositionTitle(c.jobPositionTitle))
      })

      return {
        deptNames: Array.from(deptSet).filter(Boolean),
        jpTitles: Array.from(jpSet).filter(Boolean),
      }
    },
    [competencies],
  )

  const memberSkillComboboxOptions: ComboboxOption[] = React.useMemo(() => {
    const configuredIds = new Set(competencyForm.skillIds)
    return microSkills
      .filter((s) => (s.status || '').toUpperCase() !== 'DRAFT' && !configuredIds.has(s.id) && !configuredIds.has(s.code))
      .map((skill) => ({
        value: skill.id,
        label: `${skill.code} — ${skill.name}`,
        description: skill.description || undefined,
      }))
  }, [microSkills, competencyForm.skillIds])

  const prereqSkillComboboxOptions: ComboboxOption[] = React.useMemo(() => {
    return microSkills
      .filter((s) => (s.status || '').toUpperCase() !== 'DRAFT')
      .map((skill) => ({
        value: skill.id,
        label: `${skill.code} — ${skill.name}`,
        description: skill.description || undefined,
      }))
  }, [microSkills])

  // Helper to reliably compute the unique canonical member skill count for a competency
  const getUniqueMemberSkillsCount = React.useCallback(
    (comp: CompetencyModel): number => {
      if (!comp.skillIds || comp.skillIds.length === 0) return 0
      const uniqueIds = new Set(
        comp.skillIds.map((sId) => {
          const skill = microSkills.find((s) => s.id === sId || s.code === sId)
          return skill ? skill.id : sId
        })
      )
      return uniqueIds.size
    },
    [microSkills]
  )

  // Synchronize state when active company scope changes & fetch live from Neo4j
  const handleSync = React.useCallback(async () => {
      const orgId = effectiveOrgId
      setIsLoading(true)
      setCatalogLoadFailed(false)

      try {
        const [liveSkills, liveComps, livePrereqs, liveRolesRes, liveDepts, liveJobPositions, myAssignment, liveMembers] = await Promise.all([
          fetchMicroSkills(orgId),
          fetchCompetencies(orgId),
          fetchPrerequisites(orgId).catch(() => []),
          fetch(`/api/v1/organizations/${orgId}/roles`, {
            headers: {
              'X-User-Role': 'DOMAIN_EXPERT',
              'X-User-Id': accountId,
            },
          }).catch(() => null),
          fetchDepartments(orgId).catch(() => []),
          fetchJobPositions(orgId).catch(() => []),
          getMyAssignment(orgId),
          getMembers(orgId).catch(() => []),
        ])
        setLiveSkillDefinitions(Object.fromEntries(liveSkills.map(skill => [skill.id, skill])))
        if (Array.isArray(liveDepts)) setDepartments(liveDepts)
        if (Array.isArray(liveJobPositions)) setJobPositions(liveJobPositions)
        if (myAssignment) {
          setCurrentMember(myAssignment)
        } else if (Array.isArray(liveMembers)) {
          const me = liveMembers.find(
            (m) =>
              (accountId && m.accountId === accountId) ||
              (session?.identity?.email && m.email.toLowerCase() === session.identity.email.toLowerCase())
          )
          if (me) setCurrentMember(me)
        }

        let resolvedSkills: (MicroSkillModel & {
          departmentId?: string
          departmentName?: string
          jobPositionCode?: string
          jobPositionTitle?: string
        })[] = []
        if (Array.isArray(liveSkills) && liveSkills.length > 0) {
          resolvedSkills = liveSkills.map((s) => {
            const skillMeta = s as typeof s & {
              departmentId?: string
              departmentName?: string
              jobPositionCode?: string
              jobPositionTitle?: string
            }
            const isUnfilledDraft = (s.description || '').trim() === '--'
            return {
              id: s.id,
              code: s.code,
              name: s.name,
              description: isUnfilledDraft ? '' : (s.description || ''),
              status: isUnfilledDraft ? 'DRAFT' : ((s.status as MicroSkillModel['status']) || 'ACTIVE'),
              departmentId: skillMeta.departmentId || undefined,
              departmentName: skillMeta.departmentName || undefined,
              jobPositionCode: skillMeta.jobPositionCode || undefined,
              jobPositionTitle: skillMeta.jobPositionTitle || undefined,
              createdAt: s.createdAt || '',
              updatedAt: s.updatedAt || s.createdAt || '',
            }
          })
        }
        setMicroSkills(resolvedSkills)

        if (Array.isArray(liveComps) && liveComps.length > 0) {
          const mappedComps: CompetencyModel[] = liveComps.map((c) => {
            const canonicalSkillIds: string[] = Array.from(
              new Set(
                (c.skillIds || []).map((sid: string) => {
                  const match = resolvedSkills.find((s) => s.id === sid || s.code === sid)
                  return (match ? match.id : sid) as string
                })
              )
            )

            const isUnfilledDraft = (c.description || '').trim() === '--'
            return {
              id: c.id,
              code: c.code || c.id,
              name: c.name,
              description: isUnfilledDraft ? '' : (c.description || ''),
              status: isUnfilledDraft ? 'DRAFT' : ((c.status as CompetencyModel['status']) || 'ACTIVE'),
              skillIds: canonicalSkillIds,
              levelCodes: c.levelCodes || [],
              departmentId: c.departmentId || undefined,
              departmentName: c.departmentName || undefined,
              jobPositionCode: c.jobPositionCode || undefined,
              jobPositionTitle: c.jobPositionTitle || undefined,
              createdAt: c.createdAt ? String(c.createdAt) : '',
              updatedAt: c.updatedAt ? String(c.updatedAt) : (c.createdAt ? String(c.createdAt) : ''),
            }
          })
          setCompetencies(mappedComps)
        } else {
          setCompetencies([])
        }

        if (livePrereqs && livePrereqs.length > 0) {
          const seenSkillPairs = new Set<string>()
          const mappedPrereqs: PrerequisiteEdge[] = []
          for (const p of livePrereqs) {
            const pairKey = `${p.sourceSkillId}::${p.targetSkillId}`
            if (seenSkillPairs.has(pairKey)) continue
            seenSkillPairs.add(pairKey)
            mappedPrereqs.push({
              id: `edge-${p.sourceSkillId}-${p.targetSkillId}`,
              sourceSkillId: p.sourceSkillId,
              sourceSkillCode: p.sourceSkillCode,
              sourceSkillName: p.sourceSkillName,
              targetSkillId: p.targetSkillId,
              targetSkillCode: p.targetSkillCode,
              targetSkillName: p.targetSkillName,
              dependentKnowledgeLevel: p.dependentKnowledgeLevel,
              prerequisiteKnowledgeLevel: p.prerequisiteKnowledgeLevel,
              status: p.status,
              createdAt: p.createdAt || '2026-01-01T00:00:00.000Z',
              updatedAt: p.updatedAt || p.createdAt || '2026-01-01T00:00:00.000Z',
            })
          }
          setPrerequisites(mappedPrereqs)
        } else {
          setPrerequisites([])
        }

        if (liveRolesRes && liveRolesRes.ok) {
          const rolesData = await liveRolesRes.json()
          if (Array.isArray(rolesData)) {
            const mappedRoles: TargetRoleModel[] = rolesData.map((r: any) => {
              const rawStatus = String(r.status || '').toLowerCase()
              const isStaffing = rawStatus === 'staged' || (Boolean(r.isStaffingEnabled) && rawStatus !== 'published' && rawStatus !== 'active' && rawStatus !== 'rejected')
              const effStatus = isStaffing || rawStatus === 'staged'
                ? 'staged'
                : rawStatus === 'draft' || rawStatus === 'sent'
                  ? 'draft'
                  : rawStatus === 'rejected'
                    ? 'rejected'
                    : rawStatus === 'submitted'
                      ? 'submitted'
                      : rawStatus === 'unpublished'
                        ? 'unpublished'
                        : 'published'

              return {
                id: String(r.id || ''),
                stableId: String(r.code || ''),
                code: String(r.code || ''),
                title: String(r.name || ''),
                familyCode: String(r.familyCode || ''),
                track: r.track || 'PROFESSIONAL',
                assignedExpertId: r.assignedExpertId ? String(r.assignedExpertId) : undefined,
                description: String(r.description || ''),
                responsibilities: Array.isArray(r.responsibilities) ? r.responsibilities : [],
                version: String(r.version || '1.0'),
                status: effStatus as TargetRoleModel['status'],
                isStaffingEnabled: isStaffing,
                rejectionReason: String(r.rejectionReason || ''),
                levels: Array.isArray(r.levels) && r.levels.length > 0 ? r.levels : ['Senior', 'Middle', 'Junior'],
                levelCompetencies: (r.levelCompetencies as Record<string, string[]>) || {},
                competencyIds: Array.isArray(r.competencyIds) ? r.competencyIds : [],
                skillTargets: Array.isArray(r.skillTargets) ? r.skillTargets : [],
                activeEnrollments: 0,
                updatedAt: String(r.updatedAt || new Date().toISOString()),
              }
            })

            const authorableRoles = mappedRoles.filter((r) => {
              if (r.title?.toLowerCase() === 'testing1' || r.code?.toUpperCase() === 'ROLE-07TM') return false
              return true
            })
            setTargetRoles(authorableRoles)

            // Purge ghost/stale mock roles from activeCompany so outdated testing items don't linger
            updateActiveCompany((comp) => {
              const currentCompRoles = comp.targetRoles || []
              const backendIds = new Set(mappedRoles.map((m) => m.id))
              const backendCodes = new Set(mappedRoles.map((m) => m.code.toUpperCase()))
              const validCompRoles = currentCompRoles.filter(
                (cr) =>
                  cr.title?.toLowerCase() !== 'testing1' &&
                  cr.code?.toUpperCase() !== 'ROLE-07TM' &&
                  (backendIds.has(cr.id) || backendCodes.has(cr.code.toUpperCase())),
              )
              return { ...comp, targetRoles: validCompRoles.length > 0 ? validCompRoles : mappedRoles }
            })
          }
        }
      } catch {
        setCatalogLoadFailed(true)
        setMicroSkills([])
        setCompetencies([])
        setPrerequisites([])
        setTargetRoles([])
      } finally {
        setIsLoading(false)
      }
  }, [effectiveOrgId, accountId, session])

  React.useEffect(() => {
    // oxlint-disable-next-line react/set-state-in-effect -- Synchronize the pending state of the external data request when its scope changes.
    handleSync()
    window.addEventListener('active_company_changed', handleSync)
    window.addEventListener('target_roles_updated', handleSync)
    return () => {
      window.removeEventListener('active_company_changed', handleSync)
      window.removeEventListener('target_roles_updated', handleSync)
    }
  }, [handleSync])



  const saveAndSetMicroSkills = React.useCallback(
    (updater: MicroSkillModel[] | ((prev: MicroSkillModel[]) => MicroSkillModel[])) => {
      setMicroSkills((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        updateActiveCompany((c) => ({ ...c, microSkills: next }))
        return next
      })
    },
    []
  )

  const saveAndSetPrerequisites = React.useCallback(
    (updater: PrerequisiteEdge[] | ((prev: PrerequisiteEdge[]) => PrerequisiteEdge[])) => {
      setPrerequisites((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater
        updateActiveCompany((c) => ({ ...c, prerequisites: next }))
        return next
      })
    },
    []
  )

  // Modals state
  const [isSkillModalOpen, setIsSkillModalOpen] = React.useState(false)
  const [isPrereqModalOpen, setIsPrereqModalOpen] = React.useState(false)
  const [isImportModalOpen, setIsImportModalOpen] = React.useState(false)

  const handleImportOntology = (payload: unknown) => {
    const payloadObj = (typeof payload === 'object' && payload !== null ? payload : {}) as Record<string, unknown>
    const rawComps: unknown[] = Array.isArray(payload) ? payload : Array.isArray(payloadObj.competencies) ? (payloadObj.competencies as unknown[]) : []
    const rawSkills: unknown[] = Array.isArray(payloadObj.microSkills) ? (payloadObj.microSkills as unknown[]) : []
    const rawPrereqs: unknown[] = Array.isArray(payloadObj.prerequisites) ? (payloadObj.prerequisites as unknown[]) : []

    const normalizedComps: CompetencyModel[] = rawComps.map((compRecord: unknown, idx: number) => {
      const c = (typeof compRecord === 'object' && compRecord !== null ? compRecord : {}) as Record<string, unknown>
      return {
        id: String(c.id || `comp-${Date.now()}-${idx}`),
        code: String(c.code || `COMP-${idx + 1}`).trim().toUpperCase(),
        name: String(c.name || 'Untitled Competency Domain').trim(),
        description: String(c.description || c.definition || 'Domain description and scope.').trim(),
        status: (c.status === 'DRAFT' || c.status === 'RETIRED' || c.status === 'draft' || c.status === 'archived') ? c.status : 'ACTIVE',
        skillIds: Array.isArray(c.skillIds) ? (c.skillIds as string[]) : [],
        createdAt: String(c.createdAt || new Date().toISOString().slice(0, 10)),
        updatedAt: String(c.updatedAt || new Date().toISOString().slice(0, 10)),
      }
    })

    const normalizedSkills: MicroSkillModel[] = rawSkills.map((skillRecord: unknown, idx: number) => {
      const s = (typeof skillRecord === 'object' && skillRecord !== null ? skillRecord : {}) as Record<string, unknown>
      return {
        id: String(s.id || `skill-${Date.now()}-${idx}`),
        code: String(s.code || `SKILL-${idx + 1}`).trim().toUpperCase(),
        name: String(s.name || 'Untitled Micro-skill').trim(),
        description: String(s.description || s.observableOutcome || 'Skill description and scope.').trim(),
        status: (s.status === 'DRAFT' || s.status === 'RETIRED' || s.status === 'draft' || s.status === 'archived') ? s.status : 'ACTIVE',
        createdAt: String(s.createdAt || new Date().toISOString().slice(0, 10)),
        updatedAt: String(s.updatedAt || new Date().toISOString().slice(0, 10)),
      }
    })

    const normalizedPrereqs: PrerequisiteEdge[] = rawPrereqs.map((prereqRecord: unknown, idx: number) => {
      const p = (typeof prereqRecord === 'object' && prereqRecord !== null ? prereqRecord : {}) as Record<string, unknown>
      return {
        id: String(p.id || `edge-${Date.now()}-${idx}`),
        sourceSkillId: String(p.sourceSkillId || ''),
        targetSkillId: String(p.targetSkillId || ''),
        relationshipType: String(p.relationshipType || 'strictly_requires'),
        rationale: String(p.rationale || 'Prerequisite dependency'),
        pedagogicalWeight: typeof p.pedagogicalWeight === 'number' ? p.pedagogicalWeight : 1.0,
        minMastery: typeof p.minMastery === 'number' ? p.minMastery : 0.75,
        createdAt: String(p.createdAt || new Date().toISOString().slice(0, 10)),
      }
    })

    const updatedComps = [...normalizedComps, ...competencies]
    const updatedSkills = [...normalizedSkills, ...microSkills]
    const updatedPrereqs = [...normalizedPrereqs, ...prerequisites]

    setCompetencies(updatedComps)
    setMicroSkills(updatedSkills)
    setPrerequisites(updatedPrereqs)
    updateActiveCompany((c) => ({
      ...c,
      competencies: updatedComps,
      microSkills: updatedSkills,
      prerequisites: updatedPrereqs,
    }))
  }

  // Details Modals state (Miro Flow)
  const [viewingSkillDetails, setViewingSkillDetails] = React.useState<MicroSkillModel | null>(null)
  const [viewingEdgeDetails, setViewingEdgeDetails] = React.useState<PrerequisiteEdge | null>(null)

  // Deletion confirmation state
  const [deletingEdge, setDeletingEdge] = React.useState<PrerequisiteEdge | null>(null)
  const [deletingSkill, setDeletingSkill] = React.useState<MicroSkillModel | null>(null)

  // Selection states
  const [selectedSkill, setSelectedSkill] = React.useState<MicroSkillModel | null>(null)

  // Micro-Skill Form (Strictly aligned with neo4j_schema.md)
  const [skillForm, setSkillForm] = React.useState<{
    code: string
    name: string
    description: string
    competencyIds: string[]
  }>({
    code: '',
    name: '',
    description: '',
    competencyIds: [],
  })

  const [newParentCompetencyId, setNewParentCompetencyId] = React.useState('')
  const [parentCompSearch, setParentCompSearch] = React.useState('')

  const parentCompetencyComboboxOptions: ComboboxOption[] = React.useMemo(() => {
    return competencies
      .filter((c) => (c.status || '').toUpperCase() !== 'DRAFT' && !skillForm.competencyIds.includes(c.id) && !skillForm.competencyIds.includes(c.code))
      .map((c) => ({
        value: c.id,
        label: `${c.code} — ${c.name}`,
        description: c.description || 'Domain Competency',
      }))
  }, [competencies, skillForm.competencyIds])

  // Direction: dependent skill HAS_SKILL_PREREQUISITE prerequisite skill.
  const [prereqForm, setPrereqForm] = React.useState({
    sourceSkillId: '',
    targetSkillId: '',
  })
  const [editingPrerequisite, setEditingPrerequisite] = React.useState<PrerequisiteEdge | null>(null)

  const handleOpenCreatePrerequisite = () => {
    setEditingPrerequisite(null)
    setPrereqForm({
      sourceSkillId: '',
      targetSkillId: '',
    })
    setIsPrereqModalOpen(true)
  }

  const handleOpenEditPrerequisite = (edge: PrerequisiteEdge) => {
    setEditingPrerequisite(edge)
    setPrereqForm({
      sourceSkillId: edge.sourceSkillId,
      targetSkillId: edge.targetSkillId,
    })
    setIsPrereqModalOpen(true)
  }

  // Graph state

  // ------------------------------------------------------------------
  // Micro-Skill Handlers (REQ-012)
  // ------------------------------------------------------------------
  const handleOpenCreateSkill = () => {
    setKnowledgeForm(provisionForm())
    const count = microSkills.length + 1
    const pad = count < 10 ? `0${count}` : `${count}`
    setSkillForm({
      code: `MS-SKILL${pad}`,
      name: '',
      description: '',
      competencyIds: [],
    })
    setSelectedSkill(null)
    setNewParentCompetencyId('')
    setParentCompSearch('')
    setIsSkillModalOpen(true)
  }

  const handleOpenEditSkill = (skill: MicroSkillModel) => {
    const definition = liveSkillDefinitions[skill.id]
    if (!definition) {
      toast({ title: 'Skill unavailable', description: 'Reload the catalog before editing this skill.', variant: 'destructive' })
      return
    }
    setKnowledgeForm(provisionForm(definition))
    setSelectedSkill(skill)
    const parentComps = competencies.filter(
      (c) => (c.skillIds || []).includes(skill.id) || (c.skillIds || []).includes(skill.code)
    )
    setSkillForm({
      code: skill.code,
      name: skill.name,
      description: skill.description || '',
      competencyIds: parentComps.map((c) => c.id),
    })
    setNewParentCompetencyId('')
    setParentCompSearch('')
    setIsSkillModalOpen(true)
  }

  const handleSaveSkill = async (targetStatus: 'ACTIVE' | 'DRAFT' = 'ACTIVE') => {
    const isDraftSave = targetStatus === 'DRAFT'
    const trimmedSkillName = skillForm.name.trim()
    const trimmedSkillDesc = skillForm.description.trim()
    if (!trimmedSkillName || (!isDraftSave && !trimmedSkillDesc)) {
      toast({
        title: 'Validation Error',
        description: isDraftSave
          ? 'Micro-skill name is required.'
          : 'Name and Definition are strictly required.',
        variant: 'destructive',
      })
      return
    }
    if (trimmedSkillName.length < 2 || trimmedSkillName.length > 128) {
      toast({
        title: 'Validation Error',
        description: 'Micro-skill name must be between 2 and 128 characters.',
        variant: 'destructive',
      })
      return
    }
    if (trimmedSkillDesc && (trimmedSkillDesc.length < 2 || trimmedSkillDesc.length > 128)) {
      toast({
        title: 'Validation Error',
        description: 'Micro-skill description must be between 2 and 128 characters.',
        variant: 'destructive',
      })
      return
    }
    if (!isDraftSave && trimmedSkillDesc.length < 2) {
      toast({
        title: 'Validation Error',
        description: 'Micro-skill description must be between 2 and 128 characters.',
        variant: 'destructive',
      })
      return
    }

    const orgId = effectiveOrgId
    const effectiveDesc = trimmedSkillDesc || '--'

    const normalizedCode = skillForm.code.trim().toUpperCase()
    if (!normalizedCode) {
      toast({ title: 'Validation Error', description: 'Skill code is strictly required.', variant: 'destructive' })
      return
    }
    if (normalizedCode.length < 2 || normalizedCode.length > 64 || !/^[A-Z0-9_-]+$/.test(normalizedCode)) {
      toast({
        title: 'Validation Error',
        description: 'Micro-skill code must be 2–64 characters using letters, numbers, hyphens, or underscores.',
        variant: 'destructive',
      })
      return
    }

    if (!isDraftSave) {
      const provisionCheck = validateSkillProvision(knowledgeForm)
      if (!provisionCheck.valid) {
        toast({
          title: 'Knowledge Verification Required',
          description: `Select Module and assessment or Certificate for: ${provisionCheck.missingLevels.join(', ')}.`,
          variant: 'destructive',
        })
        return
      }
    }

    if (selectedSkill) {
      if (microSkills.some((s) => s.id !== selectedSkill.id && s.code.trim().toUpperCase() === normalizedCode)) {
        toast({ title: 'Duplicate Code', description: 'Skill code must be globally unique.', variant: 'destructive' })
        return
      }

      try {
        const updated = await updateMicroSkill(orgId, selectedSkill.id, {
          code: normalizedCode,
          name: trimmedSkillName,
          description: effectiveDesc,
          status: targetStatus,
          expectedVersion: liveSkillDefinitions[selectedSkill.id]?.version ?? null,
          departmentId: effectiveExpertDeptId || undefined,
          departmentName: effectiveExpertDeptName || undefined,
          jobPositionCode: effectiveExpertJobPosCode || undefined,
          jobPositionTitle: effectiveExpertJobPosTitle || undefined,
          ...provisionPayload(knowledgeForm),
        })
        setLiveSkillDefinitions(previous => ({ ...previous, [updated.id]: updated }))

        // Sync competency mapping for selectedSkill (HAS_SKILL edges)
        const skillId = selectedSkill.id
        const skillCode = selectedSkill.code
        const targetCompIds = new Set(skillForm.competencyIds)

        const updatedCompetencies = [...competencies]
        for (const comp of updatedCompetencies) {
          const hasSkill = (comp.skillIds || []).includes(skillId) || (comp.skillIds || []).includes(skillCode)
          const shouldHaveSkill = targetCompIds.has(comp.id) || targetCompIds.has(comp.code)

          if (hasSkill && !shouldHaveSkill) {
            const nextSkills = (comp.skillIds || []).filter((id) => id !== skillId && id !== skillCode)
            await updateCompetency(orgId, comp.id, {
              name: comp.name,
              description: comp.description,
              skillIds: nextSkills,
            }).catch(() => {})
            comp.skillIds = nextSkills
          } else if (!hasSkill && shouldHaveSkill) {
            const nextSkills = Array.from(new Set([...(comp.skillIds || []), skillId]))
            await updateCompetency(orgId, comp.id, {
              name: comp.name,
              description: comp.description,
              skillIds: nextSkills,
            }).catch(() => {})
            comp.skillIds = nextSkills
          }
        }
        setCompetencies([...updatedCompetencies])
        updateActiveCompany((c) => ({ ...c, competencies: updatedCompetencies }))

        const updatedSkill: MicroSkillModel = {
          ...selectedSkill,
          code: updated.code,
          name: updated.name,
          description: updated.description || '',
          updatedAt: updated.updatedAt || new Date().toISOString(),
        }
        saveAndSetMicroSkills((prev) => [
          updatedSkill,
          ...prev.filter((s) => s.id !== selectedSkill.id),
        ])
        setSkillCurrentPage(1)
        await handleSync()
        toast({ title: 'Micro-skill Updated', description: `Saved changes to ${updated.code}.`, variant: 'success' })
        setIsSkillModalOpen(false)
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to update micro-skill on server.'
        toast({
          title: 'Update Failed',
          description: message,
          variant: 'destructive',
        })
      }
    } else {
      if (microSkills.some((s) => s.code.trim().toUpperCase() === normalizedCode)) {
        toast({ title: 'Duplicate Code', description: 'Skill code must be globally unique.', variant: 'destructive' })
        return
      }

      try {
        let created = await createMicroSkill(orgId, {
          code: normalizedCode,
          name: trimmedSkillName,
          description: effectiveDesc,
          departmentId: effectiveExpertDeptId || undefined,
          departmentName: effectiveExpertDeptName || undefined,
          jobPositionCode: effectiveExpertJobPosCode || undefined,
          jobPositionTitle: effectiveExpertJobPosTitle || undefined,
          ...provisionPayload(knowledgeForm),
        })
        if (isDraftSave) {
          created = await updateMicroSkill(orgId, created.id, {
            code: created.code || normalizedCode,
            name: trimmedSkillName,
            description: effectiveDesc,
            status: 'DRAFT',
            expectedVersion: created.version ?? null,
            ...provisionPayload(knowledgeForm),
          })
        }

        // Map all selected parent competencies to the newly created skill
        const updatedCompetencies = [...competencies]
        for (const compId of skillForm.competencyIds) {
          const comp = updatedCompetencies.find((c) => c.id === compId || c.code === compId)
          if (comp) {
            const nextSkills = Array.from(new Set([...(comp.skillIds || []), created.id]))
            await updateCompetency(orgId, comp.id, {
              name: comp.name,
              description: comp.description,
              skillIds: nextSkills,
            }).catch(() => {})
            comp.skillIds = nextSkills
          }
        }
        setCompetencies([...updatedCompetencies])
        updateActiveCompany((c) => ({ ...c, competencies: updatedCompetencies }))

        const newSkill: MicroSkillModel = {
          id: created.id,
          code: created.code,
          name: created.name,
          description: created.description || '',
          status: 'ACTIVE',
          createdAt: created.createdAt || new Date().toISOString(),
          updatedAt: created.updatedAt || new Date().toISOString(),
        }

        saveAndSetMicroSkills([newSkill, ...microSkills])
        setSkillCurrentPage(1)
        await handleSync()
        setIsSkillModalOpen(false)

        toast({
          title: 'Micro-skill Created',
          description: `Registered ${newSkill.code} successfully in catalog.`,
          variant: 'success',
        })
      } catch (err: unknown) {
        const message = err instanceof Error ? err.message : 'Failed to create micro-skill on server.'
        toast({
          title: 'Create Failed',
          description: message,
          variant: 'destructive',
        })
      }
    }
  }

  const handleDeleteSkill = async (skill: MicroSkillModel) => {
    const orgId = effectiveOrgId

    try {
      await deleteMicroSkill(orgId, skill.id)
      saveAndSetMicroSkills((prev) => prev.filter((s) => s.id !== skill.id))
      saveAndSetPrerequisites((prev) => prev.filter((p) => p.sourceSkillId !== skill.id && p.targetSkillId !== skill.id))
      toast({
        title: 'Micro-skill Deleted',
        description: `Successfully deleted ${skill.code}.`,
        variant: 'success',
      })
      setDeletingSkill(null)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Micro-skill is currently in use or required by a target role.'
      toast({
        title: 'Cannot Delete Micro-skill',
        description: message,
        variant: 'destructive',
      })
      setDeletingSkill(null)
    }
  }

  // ------------------------------------------------------------------
  // Prerequisite Edge Handlers (REQ-018-F02: Self-edge & Cycle Detection)
  // ------------------------------------------------------------------
  const handleSavePrerequisite = async () => {
    const { sourceSkillId, targetSkillId } = prereqForm

    // 1. Reject self-edges
    if (sourceSkillId === targetSkillId) {
      toast({
        title: 'Self-Edge Rejected',
        description: 'A micro-skill cannot be a prerequisite of itself.',
        variant: 'destructive',
      })
      return
    }

    const orgId = effectiveOrgId

    try {
      if (editingPrerequisite) {
        if (
          editingPrerequisite.sourceSkillId === sourceSkillId &&
          editingPrerequisite.targetSkillId === targetSkillId &&
          !editingPrerequisite.dependentKnowledgeLevel &&
          !editingPrerequisite.prerequisiteKnowledgeLevel
        ) {
          setIsPrereqModalOpen(false)
          setEditingPrerequisite(null)
          return
        }
        await deletePrerequisite(
          orgId,
          editingPrerequisite.sourceSkillId,
          editingPrerequisite.targetSkillId,
          editingPrerequisite.dependentKnowledgeLevel,
          editingPrerequisite.prerequisiteKnowledgeLevel
        )
      }

      const created = await createPrerequisite(orgId, {
        sourceSkillId,
        targetSkillId,
      })

      const newEdge: PrerequisiteEdge = {
        id: `edge-${created.sourceSkillId}-${created.targetSkillId}`,
        sourceSkillId: created.sourceSkillId,
        sourceSkillCode: created.sourceSkillCode,
        sourceSkillName: created.sourceSkillName,
        targetSkillId: created.targetSkillId,
        targetSkillCode: created.targetSkillCode,
        targetSkillName: created.targetSkillName,
        dependentKnowledgeLevel: created.dependentKnowledgeLevel,
        prerequisiteKnowledgeLevel: created.prerequisiteKnowledgeLevel,
        status: created.status,
        createdAt: created.createdAt,
        updatedAt: created.updatedAt,
      }

      if (editingPrerequisite) {
        saveAndSetPrerequisites(
          prerequisites.map((p) => (p.id === editingPrerequisite.id ? newEdge : p))
        )
      } else {
        saveAndSetPrerequisites([
          ...prerequisites.filter((p) => p.id !== newEdge.id),
          newEdge,
        ])
        setPrereqCurrentPage(1)
      }
      setIsPrereqModalOpen(false)
      setEditingPrerequisite(null)

      const sourceSkill = microSkills.find((s) => s.id === sourceSkillId)
      const targetSkill = microSkills.find((s) => s.id === targetSkillId)

      toast({
        title: editingPrerequisite ? 'Prerequisite Edge Updated' : 'Prerequisite Edge Created',
        description: `${sourceSkill?.code || created.sourceSkillCode} requires ${targetSkill?.code || created.targetSkillCode}.`,
        variant: 'success',
      })
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to save prerequisite edge on server.'
      toast({
        title: 'Prerequisite Rejected',
        description: message,
        variant: 'destructive',
      })
    }
  }

  const handleDeletePrereq = async (edge: PrerequisiteEdge) => {
    const orgId = effectiveOrgId

    try {
      await deletePrerequisite(orgId, edge.sourceSkillId, edge.targetSkillId, edge.dependentKnowledgeLevel, edge.prerequisiteKnowledgeLevel)
      saveAndSetPrerequisites((prev) =>
        prev.filter((p) => p.id !== edge.id)
      )
      toast({ title: 'Edge Removed', description: 'Prerequisite edge deleted.', variant: 'info' })
      setDeletingEdge(null)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not delete prerequisite edge from server.'
      toast({
        title: 'Failed to Delete Edge',
        description: message,
        variant: 'destructive',
      })
      setDeletingEdge(null)
    }
  }

  // Computed filter & pagination for Tab 1 (Micro-skills)
  const filteredMicroSkills = React.useMemo(() => {
    return microSkills
      .filter((skill) => {
        const matchesSearch =
          skill.code.toLowerCase().includes(skillSearchQuery.toLowerCase()) ||
          skill.name.toLowerCase().includes(skillSearchQuery.toLowerCase()) ||
          (skill.description || '').toLowerCase().includes(skillSearchQuery.toLowerCase())
        const parentComps = competencies.filter(
          (c) => (c.skillIds || []).includes(skill.id) || (c.skillIds || []).includes(skill.code)
        )
        const matchesCompetency =
          skillCompetencyFilter === 'all'
            ? true
            : parentComps.some((c) => c.id === skillCompetencyFilter || c.code === skillCompetencyFilter)
        return matchesSearch && matchesCompetency
      })
      .sort((a, b) => {
        if (skillSortBy === 'title') return a.name.localeCompare(b.name)
        if (skillSortBy === 'code') return a.code.localeCompare(b.code)
        const timeA = Math.max(
          a.updatedAt ? new Date(a.updatedAt).getTime() : 0,
          a.createdAt ? new Date(a.createdAt).getTime() : 0
        )
        const timeB = Math.max(
          b.updatedAt ? new Date(b.updatedAt).getTime() : 0,
          b.createdAt ? new Date(b.createdAt).getTime() : 0
        )
        if (timeA !== timeB) return timeB - timeA
        return (a.code || a.id || '').localeCompare(b.code || b.id || '')
      })
  }, [microSkills, skillSearchQuery, skillCompetencyFilter, competencies, skillSortBy])

  const skillTotalPages = Math.ceil(filteredMicroSkills.length / skillPageSize) || 1
  const paginatedMicroSkills = filteredMicroSkills.slice(
    (skillCurrentPage - 1) * skillPageSize,
    skillCurrentPage * skillPageSize
  )

  // Computed filter & pagination for Tab 2 (Prerequisites)
  const filteredPrerequisites = React.useMemo(() => {
    return prerequisites
      .filter((edge) => {
        const source = microSkills.find((s) => s.id === edge.sourceSkillId || s.code === edge.sourceSkillId)
        const target = microSkills.find((s) => s.id === edge.targetSkillId || s.code === edge.targetSkillId)
        const matchesSearch =
          (source?.code.toLowerCase().includes(prereqSearchQuery.toLowerCase()) ?? false) ||
          (source?.name.toLowerCase().includes(prereqSearchQuery.toLowerCase()) ?? false) ||
          (target?.code.toLowerCase().includes(prereqSearchQuery.toLowerCase()) ?? false) ||
          (target?.name.toLowerCase().includes(prereqSearchQuery.toLowerCase()) ?? false) ||
          (edge.sourceSkillCode?.toLowerCase().includes(prereqSearchQuery.toLowerCase()) ?? false) ||
          (edge.targetSkillCode?.toLowerCase().includes(prereqSearchQuery.toLowerCase()) ?? false)
        const matchesType = prereqTypeFilter === 'all' || (edge.status || 'ACTIVE') === prereqTypeFilter
        return matchesSearch && matchesType
      })
      .sort((a, b) => {
        const timeA = Math.max(
          a.updatedAt ? new Date(a.updatedAt).getTime() : 0,
          a.createdAt ? new Date(a.createdAt).getTime() : 0
        )
        const timeB = Math.max(
          b.updatedAt ? new Date(b.updatedAt).getTime() : 0,
          b.createdAt ? new Date(b.createdAt).getTime() : 0
        )
        if (timeA !== timeB) return timeB - timeA
        return b.id.localeCompare(a.id)
      })
  }, [prerequisites, microSkills, prereqSearchQuery, prereqTypeFilter])

  const prereqTotalPages = Math.ceil(filteredPrerequisites.length / prereqPageSize) || 1
  const paginatedPrerequisites = filteredPrerequisites.slice(
    (prereqCurrentPage - 1) * prereqPageSize,
    prereqCurrentPage * prereqPageSize
  )

  // Computed filter & pagination for Tab: Competencies
  const filteredCompetencies = React.useMemo(() => {
    return competencies
      .filter((c) => {
        const q = competencySearchQuery.toLowerCase().trim()
        const matchesSearch =
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.code.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q))
        if (!matchesSearch) return false

        if (competencyDeptFilter !== 'all') {
          if (c.departmentId !== competencyDeptFilter && c.departmentName !== competencyDeptFilter) {
            return false
          }
        }

        if (competencyJobPosFilter !== 'all') {
          if (c.jobPositionCode !== competencyJobPosFilter && c.jobPositionTitle !== competencyJobPosFilter) {
            return false
          }
        }

        return true
      })
      .sort((a, b) => {
        if (competencySortBy === 'title') return a.name.localeCompare(b.name)
        if (competencySortBy === 'code') return a.code.localeCompare(b.code)
        const timeA = Math.max(
          a.updatedAt ? new Date(a.updatedAt).getTime() : 0,
          a.createdAt ? new Date(a.createdAt).getTime() : 0
        )
        const timeB = Math.max(
          b.updatedAt ? new Date(b.updatedAt).getTime() : 0,
          b.createdAt ? new Date(b.createdAt).getTime() : 0
        )
        if (timeA !== timeB) return timeB - timeA
        return (a.code || a.id || '').localeCompare(b.code || b.id || '')
      })
  }, [competencies, competencySearchQuery, competencyDeptFilter, competencyJobPosFilter, competencySortBy])

  const availableDeptOptions = React.useMemo(() => {
    const map = new Map<string, { label: string; count: number }>()
    departments.forEach((d) => {
      map.set(d.id, { label: d.name, count: 0 })
    })
    competencies.forEach((c) => {
      const key = c.departmentId || c.departmentName || 'unassigned'
      const label = c.departmentName || (c.departmentId ? 'Department' : 'Unassigned')
      const cur = map.get(key)
      if (cur) {
        cur.count += 1
      } else {
        map.set(key, { label, count: 1 })
      }
    })
    const list: ComboboxOption[] = [
      { value: 'all', label: 'All Departments' },
    ]
    map.forEach((val, key) => {
      list.push({ value: key, label: val.label })
    })
    return list
  }, [competencies, departments])

  const availableJobPosOptions = React.useMemo(() => {
    const map = new Map<string, { label: string; count: number }>()
    jobPositions.forEach((jp) => {
      map.set(jp.code, { label: cleanJobPositionTitle(jp.name), count: 0 })
    })
    competencies.forEach((c) => {
      if (competencyDeptFilter !== 'all' && c.departmentId !== competencyDeptFilter && c.departmentName !== competencyDeptFilter) {
        return
      }
      const key = c.jobPositionCode || c.jobPositionTitle || 'unassigned'
      const rawLabel = c.jobPositionTitle || c.jobPositionCode || 'Unassigned'
      const label = cleanJobPositionTitle(rawLabel)
      const cur = map.get(key)
      if (cur) {
        cur.count += 1
      } else {
        map.set(key, { label, count: 1 })
      }
    })
    const list: ComboboxOption[] = [
      { value: 'all', label: 'All Job Positions' },
    ]
    map.forEach((val, key) => {
      list.push({ value: key, label: val.label })
    })
    return list
  }, [competencies, jobPositions, competencyDeptFilter])

  const competencyTotalPages = Math.max(1, Math.ceil(filteredCompetencies.length / competencyPageSize))
  const paginatedCompetencies = React.useMemo(() => {
    const start = (competencyCurrentPage - 1) * competencyPageSize
    return filteredCompetencies.slice(start, start + competencyPageSize)
  }, [filteredCompetencies, competencyCurrentPage, competencyPageSize])

  const handleOpenCreateCompetency = () => {
    setCompetencyForm({
      code: `COMP-${Math.random().toString(36).substring(2, 6).toUpperCase()}-01`,
      name: '',
      description: '',
      status: 'ACTIVE',
      skillIds: [],
    })
    setSelectedCompetency(null)
    setIsCompetencyModalOpen(true)
  }

  const handleOpenEditCompetency = (comp: CompetencyModel) => {
    setSelectedCompetency(comp)
    const uniqueSkillIds = Array.from(
      new Set(
        (comp.skillIds || []).map((sid) => {
          const found = microSkills.find((s) => s.id === sid || s.code === sid)
          return found ? found.id : sid
        }).filter(Boolean)
      )
    )
    setCompetencyForm({
      code: comp.code,
      name: comp.name,
      description: comp.description || '',
      status: comp.status?.toUpperCase() === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
      skillIds: uniqueSkillIds,
    })
    setIsCompetencyModalOpen(true)
  }

  const handleSaveCompetency = async (targetStatus: 'ACTIVE' | 'DRAFT' = 'ACTIVE') => {
    const isDraftSave = targetStatus === 'DRAFT'
    const normalizedCode = competencyForm.code.trim().toUpperCase()
    if (!normalizedCode) {
      toast({
        title: 'Validation Error',
        description: 'Competency code is strictly required.',
        variant: 'destructive',
      })
      return
    }

    if (!competencyForm.name.trim()) {
      toast({
        title: 'Validation Error',
        description: 'Competency name is strictly required.',
        variant: 'destructive',
      })
      return
    }

    const trimmedCompName = competencyForm.name.trim()
    const trimmedCompDesc = competencyForm.description.trim()
    if (trimmedCompName.length < 2 || trimmedCompName.length > 128) {
      toast({
        title: 'Validation Error',
        description: 'Competency name must be between 2 and 128 characters.',
        variant: 'destructive',
      })
      return
    }
    if (trimmedCompDesc && (trimmedCompDesc.length < 2 || trimmedCompDesc.length > 128)) {
      toast({
        title: 'Validation Error',
        description: 'Competency description must be between 2 and 128 characters.',
        variant: 'destructive',
      })
      return
    }
    if (!isDraftSave && trimmedCompDesc.length < 2) {
      toast({
        title: 'Validation Error',
        description: 'Competency description must be between 2 and 128 characters.',
        variant: 'destructive',
      })
      return
    }
    const effectiveDesc = trimmedCompDesc || '--'

    const isDuplicate = competencies.some(
      (c) =>
        c.code?.trim().toUpperCase() === normalizedCode &&
        (!selectedCompetency || c.id !== selectedCompetency.id)
    )
    if (isDuplicate) {
      toast({
        title: 'Duplicate Competency Code',
        description: `A competency with code "${normalizedCode}" already exists. Competency codes must be unique.`,
        variant: 'destructive',
      })
      return
    }

    const orgId = effectiveOrgId

    try {
      if (selectedCompetency) {
        const canonicalSkillIds = Array.from(
          new Set(
            competencyForm.skillIds.map((sid) => {
              const found = microSkills.find((s) => s.id === sid || s.code === sid)
              return found ? found.id : sid
            }).filter(Boolean)
          )
        )
        const updated = await updateCompetency(orgId, selectedCompetency.id, {
          code: competencyForm.code.trim().toUpperCase() || selectedCompetency.code,
          name: trimmedCompName,
          description: effectiveDesc,
          status: targetStatus,
          skillIds: canonicalSkillIds,
          departmentId: selectedCompetency.departmentId || effectiveExpertDeptId || undefined,
          departmentName: selectedCompetency.departmentName || effectiveExpertDeptName || undefined,
          jobPositionCode: selectedCompetency.jobPositionCode || effectiveExpertJobPosCode || undefined,
          jobPositionTitle: selectedCompetency.jobPositionTitle || effectiveExpertJobPosTitle || undefined,
        })
        const updatedComp: CompetencyModel = {
          ...selectedCompetency,
          code: updated.code || competencyForm.code.trim().toUpperCase() || selectedCompetency.code,
          name: updated.name,
          description: updated.description || '',
          status: (updated.status as CompetencyModel['status']) || 'ACTIVE',
          skillIds: updated.skillIds || [],
          departmentId: updated.departmentId || selectedCompetency.departmentId || effectiveExpertDeptId || undefined,
          departmentName: updated.departmentName || selectedCompetency.departmentName || effectiveExpertDeptName || undefined,
          jobPositionCode: updated.jobPositionCode || selectedCompetency.jobPositionCode || effectiveExpertJobPosCode || undefined,
          jobPositionTitle: updated.jobPositionTitle || selectedCompetency.jobPositionTitle || effectiveExpertJobPosTitle || undefined,
          updatedAt: new Date().toISOString(),
        }
        setCompetencies((prev) => [
          updatedComp,
          ...prev.filter((c) => c.id !== selectedCompetency.id),
        ])
        updateActiveCompany((c) => ({
          ...c,
          competencies: (c.competencies || []).map((item) =>
            item.id === selectedCompetency.id ? updatedComp : item
          ),
        }))
        setCompetencyCurrentPage(1)
        toast({
          title: 'Competency Updated',
          description: `Saved changes to ${updatedComp.code}.`,
          variant: 'success',
        })
      } else {
        const canonicalSkillIds = Array.from(
          new Set(
            competencyForm.skillIds.map((sid) => {
              const found = microSkills.find((s) => s.id === sid || s.code === sid)
              return found ? found.id : sid
            }).filter(Boolean)
          )
        )
        const created = await createCompetency(orgId, {
          code: competencyForm.code.trim().toUpperCase(),
          name: trimmedCompName,
          description: effectiveDesc,
          status: targetStatus,
          skillIds: canonicalSkillIds,
          departmentId: effectiveExpertDeptId || undefined,
          departmentName: effectiveExpertDeptName || undefined,
          jobPositionCode: effectiveExpertJobPosCode || undefined,
          jobPositionTitle: effectiveExpertJobPosTitle || undefined,
        })
        const newComp: CompetencyModel = {
          id: created.id,
          code: created.code || competencyForm.code.trim().toUpperCase(),
          name: created.name,
          description: created.description || '',
          status: (created.status as CompetencyModel['status']) || 'ACTIVE',
          skillIds: created.skillIds || [],
          departmentId: created.departmentId || effectiveExpertDeptId || undefined,
          departmentName: created.departmentName || effectiveExpertDeptName || undefined,
          jobPositionCode: created.jobPositionCode || effectiveExpertJobPosCode || undefined,
          jobPositionTitle: created.jobPositionTitle || effectiveExpertJobPosTitle || undefined,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        }
        setCompetencies((prev) => [newComp, ...prev])
        updateActiveCompany((c) => ({
          ...c,
          competencies: [newComp, ...(c.competencies || []).filter((item) => item.id !== newComp.id)],
        }))
        setCompetencyCurrentPage(1)
        toast({
          title: 'Competency Created',
          description: `Registered ${newComp.code} successfully.`,
          variant: 'success',
        })
      }
      setIsCompetencyModalOpen(false)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to save competency.'
      toast({
        title: 'Save Failed',
        description: msg,
        variant: 'destructive',
      })
    }
  }

  const handleDeleteCompetency = async (comp: CompetencyModel) => {
    const linkedSkillsCount = getUniqueMemberSkillsCount(comp)
    const activeRoles = targetRoles.length > 0 ? targetRoles : (getActiveCompany()?.targetRoles || [])
    const boundRolesCount = activeRoles.filter((r) => {
      const hasDirect = (r.competencyIds || []).some((cid) => cid === comp.id || cid === comp.code)
      const hasInLevels = Object.values(r.levelCompetencies || {}).some((ids) =>
        (ids || []).some((cid) => cid === comp.id || cid === comp.code)
      )
      return hasDirect || hasInLevels
    }).length

    if (linkedSkillsCount > 0 || boundRolesCount > 0) {
      const reasons: string[] = []
      if (linkedSkillsCount > 0) reasons.push(`${linkedSkillsCount} micro-skill(s)`)
      if (boundRolesCount > 0) reasons.push(`${boundRolesCount} target role binding(s)`)
      toast({
        title: 'Cannot Delete Competency',
        description: `Cannot delete ${comp.code} because it is still linked to: ${reasons.join(' and ')}. Unlink them first.`,
        variant: 'destructive',
      })
      setDeletingCompetency(null)
      return
    }

    const orgId = effectiveOrgId

    try {
      await deleteCompetency(orgId, comp.id)
      setCompetencies((prev) => prev.filter((c) => c.id !== comp.id))
      updateActiveCompany((c) => ({
        ...c,
        competencies: (c.competencies || []).filter((item) => item.id !== comp.id),
      }))
      toast({
        title: 'Competency Deleted',
        description: `Successfully removed ${comp.code}.`,
        variant: 'success',
      })
      setDeletingCompetency(null)
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Cannot delete competency while referenced.'
      toast({
        title: 'Delete Failed',
        description: msg,
        variant: 'destructive',
      })
      setDeletingCompetency(null)
    }
  }

  return (
    <WorkspaceLayout>
      <div className="space-y-6 pb-16">
        {/* Actions Bar */}
        <PageHeader
          title="Competency Ontology"
          description="Manage domain competencies, technical micro-skills, and prerequisite relationships across your knowledge graph."
          actions={
            <div className="flex items-center gap-2">
              {activeTab === 'skills' && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => {
                      setExcelImportMode('micro-skill')
                      setIsExcelImportModalOpen(true)
                    }}
                    className="bg-secondary text-primary border border-primary/20 hover:bg-secondary/80 font-semibold shadow-2xs"
                  >
                    Import
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={handleOpenCreateSkill}
                    className="font-semibold shadow-2xs"
                  >
                    Create
                  </Button>
                </>
              )}
              {activeTab === 'competencies' && (
                <>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Upload className="h-4 w-4" aria-hidden="true" />}
                    onClick={() => {
                      setExcelImportMode('competency')
                      setIsExcelImportModalOpen(true)
                    }}
                    className="bg-secondary text-primary border border-primary/20 hover:bg-secondary/80 font-semibold shadow-2xs"
                  >
                    Import
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Plus className="h-4 w-4" />}
                    onClick={handleOpenCreateCompetency}
                    className="font-semibold shadow-2xs"
                  >
                    Create
                  </Button>
                </>
              )}
              {activeTab === 'prerequisites' && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<Plus className="h-4 w-4" />}
                  onClick={handleOpenCreatePrerequisite}
                  className="font-semibold shadow-2xs"
                >
                  Create
                </Button>
              )}
            </div>
          }
        />

        {catalogLoadFailed && !isLoading && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[hsl(var(--destructive)/0.3)] bg-[hsl(var(--destructive)/0.06)] px-4 py-3"
          >
            <div className="flex items-center gap-2 text-[length:var(--text-body-sm)] text-[hsl(var(--destructive))]">
              <AlertCircle className="h-4 w-4 shrink-0" />
              Could not load this organization's micro-skills and competencies.
            </div>
            <Button variant="outline" size="sm" onClick={() => void handleSync()}>
              Retry
            </Button>
          </div>
        )}

        {/* Aggregate KPI StatCards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <StatCard
            variant="gradient"
            icon={<Layers className="h-4 w-4 text-primary" />}
            title="Micro-skills"
            value={isLoading ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : microSkills.length.toString()}
            valueClassName="text-primary"
            description="Target learning objectives and skills"
          />

          <StatCard
            variant="gradient"
            icon={<BookOpen className="h-4 w-4 text-success" />}
            title="Competencies"
            value={isLoading ? <Loader2 className="h-6 w-6 animate-spin text-success" /> : competencies.length.toString()}
            valueClassName="text-success"
            description="Role & level competency mappings"
          />

          <StatCard
            variant="gradient"
            icon={<GitBranch className="h-4 w-4 text-warning" />}
            title="Skill Prerequisites"
            value={isLoading ? <Loader2 className="h-6 w-6 animate-spin text-warning" /> : prerequisites.length.toString()}
            valueClassName="text-warning"
            description="Foundational learning sequences"
          />
        </div>

        {/* Tabbed Console - Natural flex-wrap width prevents overlap */}
        <div className="rounded-2xl border border-border/90 bg-card p-4 shadow-xs">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
          <TabsList className="inline-flex flex-wrap h-auto p-1 bg-muted/80 rounded-lg gap-1 border border-border">
            <TabsTrigger value="graph" className="px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">
              Explore Graph
            </TabsTrigger>
            <TabsTrigger value="competencies" className="px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">
              Competencies
            </TabsTrigger>
            <TabsTrigger value="skills" className="px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">
              Micro-skills
            </TabsTrigger>
            <TabsTrigger value="prerequisites" className="px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap">
              Skill Prerequisites
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: MICRO-SKILLS */}
          <TabsContent value="skills" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="min-w-0 pr-2">
                    <CardTitle className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-primary shrink-0" />
                      <span>Micro-skills Catalog</span>
                    </CardTitle>
                    <CardDescription>
                      Explore and manage technical micro-skills, competency alignments, and required learning prerequisites.
                    </CardDescription>
                  </div>

                  {/* Search and Filter Controls */}
                  <div className="flex items-center gap-2.5 shrink-0 flex-wrap py-0.5">
                    <div className="relative w-44 sm:w-52 shrink-0">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search skills..."
                        value={skillSearchQuery}
                        onChange={(e) => {
                          setSkillSearchQuery(e.target.value)
                          setSkillCurrentPage(1)
                        }}
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-2xs transition-colors"
                      />
                    </div>

                    {/* Competency Filter */}
                    <div className="w-56 shrink-0">
                      <Combobox
                        size="sm"
                        clearable={false}
                        options={[
                          { value: 'all', label: `All Competencies (${microSkills.length})` },
                          ...competencies.map((c) => ({
                            value: c.id,
                            label: c.code ? `${c.code} — ${c.name}` : c.name,
                          })),
                        ]}
                        value={skillCompetencyFilter}
                        onChange={(val) => {
                          setSkillCompetencyFilter(val || 'all')
                          setSkillCurrentPage(1)
                        }}
                        placeholder="All Competencies"
                        searchPlaceholder="Filter competency..."
                      />
                    </div>

                    {skillCompetencyFilter !== 'all' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSkillCompetencyFilter('all')
                          setSkillCurrentPage(1)
                        }}
                        className="text-[11px] text-primary hover:underline font-semibold cursor-pointer px-1 py-1"
                      >
                        Reset
                      </button>
                    )}

                    <div className="flex items-center gap-1.5 bg-background border border-border rounded-lg px-2.5 py-1.5 shadow-2xs shrink-0">
                      <span className="text-[11px] text-muted-foreground font-medium">Sort:</span>
                      <select
                        value={skillSortBy}
                        onChange={(e) => setSkillSortBy(e.target.value as 'latest' | 'title' | 'code')}
                        className="text-xs bg-transparent text-foreground border-0 focus:outline-none cursor-pointer font-medium"
                      >
                        <option value="latest">Latest</option>
                        <option value="title">Title (A–Z)</option>
                        <option value="code">Code (A–Z)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {filteredMicroSkills.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
                    <p className="text-sm font-semibold">No micro-skills match your search or filter.</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => {
                        setSkillSearchQuery('')
                        setSkillCompetencyFilter('all')
                        setSkillCurrentPage(1)
                      }}
                    >
                      Reset Filters
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground uppercase text-[11px] font-semibold">
                            <th className="py-2.5 px-3">Skill Code</th>
                            <th className="py-2.5 px-3">Title &amp; Observable Scope</th>
                            <th className="py-2.5 px-3 text-center">Competency</th>
                            <th className="py-2.5 px-3 text-center">Prerequisites</th>
                            <th className="py-2.5 px-3 text-center">Role Bindings</th>
                            <th className="py-2.5 px-3">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {paginatedMicroSkills.map((skill) => {
                            const prereqCount = prerequisites.filter(
                              (p) =>
                                p.status === 'ACTIVE' &&
                                (p.sourceSkillId === skill.id ||
                                  p.sourceSkillId === skill.code ||
                                  p.sourceSkillCode === skill.code)
                            ).length
                            const companyRoles = targetRoles.length > 0 ? targetRoles : (getActiveCompany()?.targetRoles || [])
                            const boundRolesCount = companyRoles.filter((r) =>
                              (r.skillTargets || []).some(
                                (st) => st.skillId === skill.id || st.skillCode === skill.code
                              )
                            ).length

                            return (
                              <tr
                                key={skill.id}
                                className="hover:bg-muted/20 transition-colors"
                              >
                                <td className="py-3 px-3 font-mono font-bold text-foreground">
                                  <div className="flex items-center gap-1.5">
                                    <span>{skill.code}</span>
                                  </div>
                                </td>
                                <td className="py-3 px-3">
                                  <div className="font-semibold text-foreground flex items-center gap-1.5 flex-wrap">
                                    <span>{skill.name}</span>
                                  </div>
                                  <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5 flex-wrap">
                                    <span className="truncate max-w-sm">
                                      {skill.description || 'Verified micro-skill objective and domain scope.'}
                                    </span>
                                    <span className="text-muted-foreground/60">• Updated {formatDate(skill.updatedAt || skill.createdAt)}</span>
                                  </div>
                                  {(() => {
                                    const { deptNames, jpTitles } = getSkillScopeInfo(skill)
                                    if (deptNames.length === 0 && jpTitles.length === 0) return null
                                    return (
                                      <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                        {deptNames.map((dept) => (
                                          <Badge key={dept} variant="outline" className="text-[10px] font-medium text-muted-foreground border-border py-0 px-1.5 bg-muted/30">
                                            <Building2 className="w-2.5 h-2.5 mr-1 text-primary/70 inline" />
                                            {dept}
                                          </Badge>
                                        ))}
                                        {jpTitles.map((jp) => (
                                          <Badge key={jp} variant="secondary" className="text-[10px] font-medium py-0 px-1.5">
                                            <Briefcase className="w-2.5 h-2.5 mr-1 text-primary inline" />
                                            {jp}
                                          </Badge>
                                        ))}
                                      </div>
                                    )
                                  })()}
                                </td>
                                <td className="py-3 px-3 text-center whitespace-nowrap">
                                  {(() => {
                                    const parentComps = competencies.filter(
                                      (c) => (c.skillIds || []).includes(skill.id) || (c.skillIds || []).includes(skill.code)
                                    )
                                    return (
                                      <span
                                        className={cn(
                                          'font-mono text-xs font-semibold',
                                          parentComps.length === 0 ? 'text-muted-foreground/60' : 'text-foreground'
                                        )}
                                        title={
                                          parentComps.length > 0
                                            ? `${parentComps.length} competencies:\n${parentComps.map((c) => (c.code ? `${c.code} - ${c.name}` : c.name)).join('\n')}`
                                            : 'Unassigned'
                                        }
                                      >
                                        {parentComps.length}
                                      </span>
                                    )
                                  })()}
                                </td>
                                <td className="py-3 px-3 text-center whitespace-nowrap">
                                  <span className="font-mono text-xs font-semibold text-foreground">
                                    {prereqCount}
                                  </span>
                                </td>
                                <td className="py-3 px-3 text-center whitespace-nowrap">
                                  <span className="font-mono text-xs font-semibold text-foreground">
                                    {boundRolesCount}
                                  </span>
                                </td>
                                <td className="py-3 px-3 whitespace-nowrap">
                                  <Badge
                                    variant={skill.status === 'ACTIVE' || skill.status === 'published' ? 'success' : 'secondary'}
                                    className="text-[10px] font-semibold"
                                  >
                                    {skill.status || 'ACTIVE'}
                                  </Badge>
                                </td>
                                <td className="py-3 px-3 text-right whitespace-nowrap">
                                  <div className="flex items-center justify-end gap-1.5">
                                    {skill.status !== 'draft' && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-8 w-8 p-0"
                                        onClick={() => setViewingSkillDetails(skill)}
                                        title="View Details"
                                        aria-label="View Details"
                                      >
                                        <Eye className="h-4 w-4 text-primary" />
                                      </Button>
                                    )}
                                    {!isSkillCrossDept(skill) && (
                                      <>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-8 w-8 p-0"
                                          onClick={() => handleOpenEditSkill(skill)}
                                          title="Edit Micro-skill"
                                          aria-label="Edit Micro-skill"
                                        >
                                          <Edit3 className="h-4 w-4 text-muted-foreground hover:text-foreground" />
                                        </Button>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-8 w-8 p-0 text-destructive hover:bg-destructive/10 hover:border-destructive/40 transition-colors"
                                          onClick={() => setDeletingSkill(skill)}
                                          title="Delete Micro-skill"
                                          aria-label="Delete Micro-skill"
                                        >
                                          <Trash2 className="h-4 w-4 text-destructive" />
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {filteredMicroSkills.length > 0 && (
                      <Pagination
                        currentPage={skillCurrentPage}
                        totalPages={skillTotalPages}
                        totalItems={filteredMicroSkills.length}
                        pageSize={skillPageSize}
                        onPageChange={setSkillCurrentPage}
                        itemLabel="micro-skills"
                      />
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 2: SKILL PREREQUISITES */}
          <TabsContent value="prerequisites" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="min-w-0 pr-2">
                    <CardTitle className="flex items-center gap-2">
                      <GitBranch className="h-4 w-4 text-primary shrink-0" />
                      <span>Skill Prerequisites &amp; Readiness</span>
                    </CardTitle>
                    <CardDescription>
                      Define foundational skill dependencies to guide adaptive learning sequences and readiness.
                    </CardDescription>
                  </div>

                  {/* Search and Filters */}
                  <div className="flex items-center gap-2.5 shrink-0 flex-wrap py-0.5">
                    <div className="relative w-48 sm:w-56 shrink-0">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search prerequisites..."
                        value={prereqSearchQuery}
                        onChange={(e) => {
                          setPrereqSearchQuery(e.target.value)
                          setPrereqCurrentPage(1)
                        }}
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-2xs transition-colors"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 bg-background border border-border rounded-lg px-2.5 py-1.5 shadow-2xs shrink-0">
                      <span className="text-[11px] text-muted-foreground font-medium">Status:</span>
                      <select
                        value={prereqTypeFilter}
                        onChange={(e) => {
                          setPrereqTypeFilter(e.target.value)
                          setPrereqCurrentPage(1)
                        }}
                        className="text-xs bg-transparent text-foreground border-0 focus:outline-none cursor-pointer font-medium"
                      >
                        <option value="all">All</option>
                        <option value="ACTIVE">Active</option>
                        <option value="INACTIVE">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                {filteredPrerequisites.length === 0 ? (
                  <div className="text-center py-12 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
                    <p className="text-sm font-semibold">No skill prerequisites match your search or filter.</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => {
                        setPrereqSearchQuery('')
                        setPrereqTypeFilter('all')
                        setPrereqCurrentPage(1)
                      }}
                    >
                      Reset Filters
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground uppercase text-[11px] font-semibold">
                            <th className="py-2.5 px-3">Dependent Micro-skill</th>
                            <th className="py-2.5 px-3 text-center">Relationship</th>
                            <th className="py-2.5 px-3">Prerequisite Micro-skill</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-right">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {paginatedPrerequisites.map((edge) => {
                            const source = microSkills.find((s) => s.id === edge.sourceSkillId || s.code === edge.sourceSkillId)
                            const target = microSkills.find((s) => s.id === edge.targetSkillId || s.code === edge.targetSkillId)

                            return (
                              <tr key={edge.id} className="hover:bg-muted/20">
                                <td className="py-3 px-3 font-semibold text-foreground">
                                  <span className="font-mono text-primary font-bold mr-1.5">{source?.code || edge.sourceSkillCode}</span>
                                  {source?.name || edge.sourceSkillName}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <span className="inline-flex items-center gap-1 font-mono text-[10px] text-muted-foreground bg-muted px-2 py-0.5 rounded">
                                    REQUIRES <ArrowRight className="h-3 w-3 text-primary" />
                                  </span>
                                </td>
                                <td className="py-3 px-3 font-semibold text-foreground">
                                  <span className="font-mono text-primary font-bold mr-1.5">{target?.code || edge.targetSkillCode}</span>
                                  {target?.name || edge.targetSkillName}
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <Badge variant={edge.status === 'ACTIVE' ? 'success' : 'outline'} className="font-mono text-[10px]">
                                    {edge.status || 'ACTIVE'}
                                  </Badge>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 w-8 p-0"
                                      onClick={() => setViewingEdgeDetails(edge)}
                                      title="View Details"
                                      aria-label="View Details"
                                    >
                                      <Eye className="h-4 w-4 text-primary" />
                                    </Button>
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 w-8 p-0"
                                      onClick={() => handleOpenEditPrerequisite(edge)}
                                      title="Edit Edge"
                                      aria-label="Edit Edge"
                                    >
                                      <Edit3 className="h-4 w-4 text-primary" />
                                    </Button>
                                    <Button
                                      variant="destructive"
                                      size="sm"
                                      className="h-8 w-8 p-0"
                                      onClick={() => setDeletingEdge(edge)}
                                      title="Delete Edge"
                                      aria-label="Delete Edge"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </Button>
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {filteredPrerequisites.length > 0 && (
                      <Pagination
                        currentPage={prereqCurrentPage}
                        totalPages={prereqTotalPages}
                        totalItems={filteredPrerequisites.length}
                        pageSize={prereqPageSize}
                        onPageChange={setPrereqCurrentPage}
                        itemLabel="prerequisite edges"
                      />
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* TAB 4: EXPLORE ONTOLOGY GRAPH */}
          <TabsContent value="graph" className="space-y-4">
            <OntologyGraphPlayground
              microSkills={microSkills}
              competencies={competencies}
              prerequisites={prerequisites.filter(edge => edge.status === 'ACTIVE')}
              targetRoles={targetRoles}
              skillDefinitions={liveSkillDefinitions}
              onSkillDefinitionUpdated={(skill) => setLiveSkillDefinitions((prev) => ({ ...prev, [skill.id]: skill }))}
              onUpdateTargetRole={handleUpdateTargetRole}
              organizationId={effectiveOrgId}
              defaultDepartmentId={effectiveExpertDeptId}
              defaultDepartmentName={effectiveExpertDeptName}
              defaultJobPositionCode={effectiveExpertJobPosCode}
              defaultJobPositionTitle={effectiveExpertJobPosTitle}
              isCompetencyCrossDept={isCompetencyCrossDept}
              isSkillCrossDept={isSkillCrossDept}
              activeTab={activeTab}
              onRefreshData={handleSync}
              isLoading={isLoading}
              onViewCompetencyDetails={(comp) => setViewingCompetencyDetails(comp)}
              onViewSkillDetails={(skill) => setViewingSkillDetails(skill)}
            />
          </TabsContent>

          {/* TAB: COMPETENCIES */}
          <TabsContent value="competencies" className="space-y-4">
            <Card>
              <CardHeader>
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                  <div className="min-w-0 pr-2">
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-primary shrink-0" />
                      <span>Domain Competencies Catalog</span>
                    </CardTitle>
                    <CardDescription>
                      Explore, define, and govern domain competencies and their member micro-skills across proficiency levels.
                    </CardDescription>
                  </div>

                  {/* Search and Filter Controls */}
                  <div className="flex items-center gap-2.5 shrink-0 flex-wrap py-0.5">
                    <div className="relative w-44 sm:w-48 shrink-0">
                      <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                      <input
                        type="text"
                        placeholder="Search competencies..."
                        value={competencySearchQuery}
                        onChange={(e) => {
                          setCompetencySearchQuery(e.target.value)
                          setCompetencyCurrentPage(1)
                        }}
                        className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg bg-background border border-border text-foreground focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-2xs transition-colors"
                      />
                    </div>

                    {/* Department Filter */}
                    <div className="w-48 shrink-0">
                      <Combobox
                        size="sm"
                        clearable={false}
                        options={availableDeptOptions}
                        value={competencyDeptFilter}
                        onChange={(val) => {
                          setCompetencyDeptFilter(val || 'all')
                          setCompetencyJobPosFilter('all')
                          setCompetencyCurrentPage(1)
                        }}
                        placeholder="All Departments"
                        searchPlaceholder="Filter department..."
                      />
                    </div>

                    {/* Job Position Filter */}
                    <div className="w-52 shrink-0">
                      <Combobox
                        size="sm"
                        clearable={false}
                        options={availableJobPosOptions}
                        value={competencyJobPosFilter}
                        onChange={(val) => {
                          setCompetencyJobPosFilter(val || 'all')
                          setCompetencyCurrentPage(1)
                        }}
                        placeholder="All Job Positions"
                        searchPlaceholder="Filter position..."
                      />
                    </div>

                    {(competencyDeptFilter !== 'all' || competencyJobPosFilter !== 'all') && (
                      <button
                        type="button"
                        onClick={() => {
                          setCompetencyDeptFilter('all')
                          setCompetencyJobPosFilter('all')
                          setCompetencyCurrentPage(1)
                        }}
                        className="text-[11px] text-primary hover:underline font-semibold cursor-pointer px-1 py-1"
                      >
                        Reset
                      </button>
                    )}

                    <div className="flex items-center gap-1.5 bg-background border border-border rounded-lg px-2.5 py-1.5 shadow-2xs shrink-0">
                      <span className="text-[11px] text-muted-foreground font-medium">Sort:</span>
                      <select
                        value={competencySortBy}
                        onChange={(e) => setCompetencySortBy(e.target.value as 'latest' | 'title' | 'code')}
                        className="text-xs bg-transparent text-foreground border-0 focus:outline-none cursor-pointer font-medium"
                      >
                        <option value="latest">Latest</option>
                        <option value="title">Name (A–Z)</option>
                        <option value="code">Code (A–Z)</option>
                      </select>
                    </div>
                  </div>
                </div>
              </CardHeader>

              <CardContent className="p-0">
                {filteredCompetencies.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground">
                    <AlertCircle className="h-8 w-8 mx-auto mb-2 text-muted-foreground/60" />
                    <p className="text-sm font-semibold">No competencies match your search.</p>
                    <Button
                      variant="outline"
                      size="sm"
                      className="mt-3"
                      onClick={() => {
                        setCompetencySearchQuery('')
                        setCompetencyDeptFilter('all')
                        setCompetencyJobPosFilter('all')
                        setCompetencyCurrentPage(1)
                      }}
                    >
                      Clear Filters
                    </Button>
                  </div>
                ) : (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="border-b border-border bg-muted/40 text-muted-foreground uppercase text-[11px] font-semibold">
                            <th className="py-2.5 px-3">Competency Code</th>
                            <th className="py-2.5 px-3">Title &amp; Scope</th>
                            <th className="py-2.5 px-3 text-center">Member Micro-skills</th>
                            <th className="py-2.5 px-3 text-center">Status</th>
                            <th className="py-2.5 px-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {paginatedCompetencies.map((comp) => {
                            const isDraft = comp.status?.toUpperCase() === 'DRAFT'
                            const isCrossDept = isCompetencyCrossDept(comp)
                            return (
                              <tr key={comp.id} className="hover:bg-muted/20">
                                <td className="py-3 px-3 font-mono font-bold text-primary">
                                  {comp.code}
                                </td>
                                <td className="py-3 px-3 max-w-sm">
                                  <div className="font-semibold text-foreground text-xs">{comp.name}</div>
                                  <div className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5">
                                    {comp.description || 'Domain competency capability scope.'}
                                  </div>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                                    {comp.departmentName && (
                                      <Badge variant="outline" className="text-[10px] font-medium text-muted-foreground border-border py-0 px-1.5 bg-muted/30">
                                        <Building2 className="w-2.5 h-2.5 mr-1 text-primary/70 inline" />
                                        {comp.departmentName}
                                      </Badge>
                                    )}
                                    {comp.jobPositionTitle && (
                                      <Badge variant="secondary" className="text-[10px] font-medium py-0 px-1.5">
                                        <Briefcase className="w-2.5 h-2.5 mr-1 text-primary inline" />
                                        {cleanJobPositionTitle(comp.jobPositionTitle)}
                                      </Badge>
                                    )}
                                  </div>
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <Badge
                                    variant="secondary"
                                    className="font-mono text-[10px] py-0 px-2 cursor-pointer hover:bg-secondary-hover"
                                    onClick={() => setViewingCompetencyDetails(comp)}
                                    title="Click to view member skills"
                                  >
                                    {getUniqueMemberSkillsCount(comp)} skills
                                  </Badge>
                                </td>
                                <td className="py-3 px-3 text-center">
                                  <Badge variant={isDraft ? 'warning' : 'success'} className="font-mono text-[10px]">
                                    {comp.status || 'ACTIVE'}
                                  </Badge>
                                </td>
                                <td className="py-3 px-3 text-right">
                                  <div className="flex items-center justify-end gap-1.5">
                                    <Button
                                      variant="outline"
                                      size="sm"
                                      className="h-8 w-8 p-0"
                                      onClick={() => setViewingCompetencyDetails(comp)}
                                      title="View Details"
                                      aria-label="View Details"
                                    >
                                      <Eye className="h-4 w-4 text-primary" />
                                    </Button>
                                    {!isCrossDept && (
                                      <>
                                        <Button
                                          variant="outline"
                                          size="sm"
                                          className="h-8 w-8 p-0"
                                          onClick={() => handleOpenEditCompetency(comp)}
                                          title="Edit Competency"
                                          aria-label="Edit Competency"
                                        >
                                          <Edit3 className="h-4 w-4 text-foreground" />
                                        </Button>
                                        <Button
                                          variant="destructive"
                                          size="sm"
                                          className="h-8 w-8 p-0"
                                          onClick={() => setDeletingCompetency(comp)}
                                          title="Delete Competency"
                                          aria-label="Delete Competency"
                                        >
                                          <Trash2 className="h-4 w-4" />
                                        </Button>
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>

                    {filteredCompetencies.length > 0 && (
                      <Pagination
                        currentPage={competencyCurrentPage}
                        totalPages={competencyTotalPages}
                        totalItems={filteredCompetencies.length}
                        pageSize={competencyPageSize}
                        onPageChange={setCompetencyCurrentPage}
                        itemLabel="competencies"
                      />
                    )}
                  </>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
        </div>
      </div>


      {/* CREATE / EDIT MICRO-SKILL MODAL */}
      <Dialog
        open={isSkillModalOpen}
        onOpenChange={setIsSkillModalOpen}
        size="wide"
        className="max-w-2xl sm:max-w-3xl w-full p-6 sm:p-8"
      >

          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                <Layers className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <span>{selectedSkill ? 'Edit Micro-skill' : 'Create New Micro-skill'}</span>
                  {selectedSkill && (
                    <Badge variant="outline" className="font-mono text-[10px] text-primary border-primary/30 bg-primary/5">
                      {selectedSkill.code}
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Define an atomic micro-skill and align it with its competency domain.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <DialogBody className="space-y-5 text-xs pr-2 pb-2">
            {/* Code & Title Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="font-semibold text-foreground flex items-center gap-1 mb-1.5">
                  Micro-skill code <span className="text-destructive">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. SKILL-CYPHER-01"
                  value={skillForm.code}
                  onChange={(e) => setSkillForm({ ...skillForm, code: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-foreground font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                />
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  Uppercase identifier for graph indexing (unique within organization).
                </span>
              </div>

              <div>
                <label className="font-semibold text-foreground flex items-center justify-between gap-1 mb-1.5">
                  <span>Skill Title <span className="text-destructive">*</span></span>
                  <span className="text-[10px] font-mono text-muted-foreground">{skillForm.name.trim().length}/128</span>
                </label>
                <input
                  type="text"
                  minLength={2}
                  maxLength={128}
                  placeholder="e.g. Neo4j Cypher DDL"
                  value={skillForm.name}
                  onChange={(e) => setSkillForm({ ...skillForm, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
                />
                <span className="text-[10px] text-muted-foreground mt-1 block">
                  2–128 characters. Clear, action-oriented capability title.
                </span>
              </div>
            </div>

            {/* Configured Parent Competencies (Matching Picture 2) */}
            <div className="space-y-3 pt-2 border-t border-border/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-xs font-bold text-foreground">
                    Required Competencies for {skillForm.name || selectedSkill?.name || 'Micro-skill'} ({skillForm.competencyIds.length})
                  </span>
                </div>
                <Badge variant="outline" className="text-[10px] font-semibold text-primary border-primary/30 bg-primary/5 self-start sm:self-auto">
                  Competency Alignment
                </Badge>
              </div>

              <div className="text-[11px] text-muted-foreground leading-relaxed">
                Domain knowledge &amp; functional capability clusters containing this micro-skill.
              </div>

              {/* Add Competency Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-muted/30 p-3 rounded-lg border border-border relative z-20">
                <div className="flex-1">
                  <Combobox
                    size="sm"
                    clearable={false}
                    options={parentCompetencyComboboxOptions}
                    value={newParentCompetencyId}
                    onChange={(val) => setNewParentCompetencyId(val)}
                    placeholder="Search & select competency..."
                    searchPlaceholder="Search by competency code or title..."
                    emptyMessage="All domain competencies are already added."
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={!newParentCompetencyId}
                  onClick={() => {
                    if (newParentCompetencyId && !skillForm.competencyIds.includes(newParentCompetencyId)) {
                      setSkillForm((prev) => ({
                        ...prev,
                        competencyIds: [...prev.competencyIds, newParentCompetencyId],
                      }))
                      setNewParentCompetencyId('')
                    }
                  }}
                  className="whitespace-nowrap font-semibold shadow-2xs text-xs px-3"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add Competency
                </Button>
              </div>

              {/* Search filter for configured competencies */}
              {skillForm.competencyIds.length > 2 && (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Filter configured competencies by code or name..."
                    value={parentCompSearch}
                    onChange={(e) => setParentCompSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}

              {/* Configured Competencies Table */}
              {skillForm.competencyIds.length === 0 ? (
                <div className="p-6 rounded-lg border border-dashed border-border text-center text-muted-foreground space-y-1.5 min-h-[140px] flex flex-col items-center justify-center">
                  <AlertCircle className="h-5 w-5 mx-auto text-warning" />
                  <p className="font-semibold text-foreground text-xs">No Parent Competencies Configured</p>
                  <p className="text-[11px]">Select and add competencies from the catalog above to associate them with this micro-skill.</p>
                </div>
              ) : (
                <div className="rounded-lg border border-border overflow-hidden max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 border-b border-border text-[10.5px] uppercase font-bold text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-xs">
                      <tr>
                        <th className="py-2 px-3">Competency Code &amp; Name</th>
                        <th className="py-2 px-3">Description</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {skillForm.competencyIds
                        .map((cid) => competencies.find((c) => c.id === cid || c.code === cid) || { id: cid, code: cid, name: 'Competency', description: '', status: 'ACTIVE' as const, skillIds: [] })
                        .filter((c) => {
                          if (!parentCompSearch.trim()) return true
                          const q = parentCompSearch.toLowerCase()
                          return c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q) || (c.description || '').toLowerCase().includes(q)
                        })
                        .map((comp) => (
                          <tr key={comp.id} className="hover:bg-muted/30 transition-colors">
                            <td className="py-2 px-3 align-top whitespace-nowrap">
                              <div className="font-semibold text-foreground flex flex-col gap-0.5">
                                <span className="text-primary font-mono text-[11px] font-bold">{comp.code}</span>
                                <span className="text-xs">{comp.name}</span>
                              </div>
                            </td>
                            <td className="py-2 px-3 text-muted-foreground text-[11px] leading-relaxed align-top">
                              {comp.description || 'No description provided.'}
                            </td>
                            <td className="py-2 px-3 text-right align-top">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSkillForm((prev) => ({
                                    ...prev,
                                    competencyIds: prev.competencyIds.filter((id) => id !== comp.id && id !== comp.code),
                                  }))
                                }}
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                title="Remove parent competency"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <SkillProvisionFields value={knowledgeForm} onChange={setKnowledgeForm} />

            {/* Description Textarea */}
            <div>
              <label className="font-semibold text-foreground flex items-center justify-between gap-1 mb-1.5">
                <span>Description &amp; Observable Scope <span className="text-destructive">*</span></span>
                <span className="text-[10px] font-mono text-muted-foreground">{skillForm.description.trim().length}/128</span>
              </label>
              <textarea
                rows={4}
                minLength={2}
                maxLength={128}
                placeholder="Describe what learners will know, understand, or perform upon mastering this micro-skill (2–128 characters)..."
                value={skillForm.description}
                onChange={(e) => setSkillForm({ ...skillForm, description: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs leading-relaxed min-h-[100px]"
              />
            </div>
          </DialogBody>

          <DialogFooter className="pt-3 border-t border-border mt-4 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setIsSkillModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={
                !skillForm.code.trim() ||
                skillForm.name.trim().length < 2 ||
                skillForm.name.trim().length > 128
              }
              onClick={() => void handleSaveSkill('DRAFT')}
              className="font-semibold"
            >
              Save as Draft
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={
                !skillForm.code.trim() ||
                skillForm.name.trim().length < 2 ||
                skillForm.name.trim().length > 128 ||
                skillForm.description.trim().length < 2 ||
                skillForm.description.trim().length > 128
              }
              onClick={() => void handleSaveSkill('ACTIVE')}
              className="gap-1.5 font-semibold shadow-2xs"
            >
              <Check size={14} />
              <span>{selectedSkill ? 'Save Changes' : 'Create Micro-skill'}</span>
            </Button>
          </DialogFooter>
      </Dialog>

      {/* ADD / EDIT PREREQUISITE EDGE MODAL (WITH CYCLE PREVENTION) */}
      <Dialog
        open={isPrereqModalOpen}
        onOpenChange={(open) => {
          setIsPrereqModalOpen(open)
          if (!open) setEditingPrerequisite(null)
        }}
        className="max-w-4xl w-full p-6 sm:p-8 max-h-[92vh] flex flex-col justify-between overflow-y-auto overflow-x-visible"
      >
        {(() => {
          const selectedSourceSkill = microSkills.find((s) => s.id === prereqForm.sourceSkillId)
          const selectedTargetSkill = microSkills.find((s) => s.id === prereqForm.targetSkillId)
          const isSelfPrereq = Boolean(
            prereqForm.sourceSkillId && prereqForm.sourceSkillId === prereqForm.targetSkillId
          )

          return (
            <div className="space-y-6 flex-1 flex flex-col justify-between">
              <DialogHeader>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                    <GitBranch className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <DialogTitle className="text-base font-bold text-foreground">
                      {editingPrerequisite ? 'Edit Skill Prerequisite Edge' : 'Add Skill Prerequisite Edge'}
                    </DialogTitle>
                    <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                      Define a prerequisite dependency between two micro-skills.
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>

              <div className="space-y-5 text-xs flex-1">
                {/* Visual Sequence Card */}
                <div className="rounded-xl border border-border/80 bg-muted/20 p-5 space-y-4">
                  {/* Step 1: Source Skill */}
                  <div className="space-y-2 relative z-30">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                        <span className="w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                          1
                        </span>
                        <span>Dependent Skill</span>
                        <span className="text-destructive">*</span>
                      </label>
                      {selectedSourceSkill && (
                        <Badge
                          variant="outline"
                          className="font-mono font-bold tracking-wider text-[9.5px] uppercase border-border/80 bg-background text-foreground shadow-2xs px-2 py-0"
                        >
                          {selectedSourceSkill.code}
                        </Badge>
                      )}
                    </div>
                    <Combobox
                      size="sm"
                      clearable={false}
                      options={prereqSkillComboboxOptions}
                      value={prereqForm.sourceSkillId}
                      onChange={(val) => setPrereqForm((prev) => ({ ...prev, sourceSkillId: val }))}
                      placeholder="Select dependent micro-skill..."
                      searchPlaceholder="Search by skill code or title..."
                      emptyMessage="No matching micro-skills found."
                    />
                    {selectedSourceSkill?.description && (
                      <p className="text-[11px] text-muted-foreground line-clamp-2 italic px-0.5">
                        "{selectedSourceSkill.description}"
                      </p>
                    )}
                  </div>

                  {/* Directional Connector Bridge */}
                  <div className="flex items-center justify-center my-1">
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary font-mono text-[10px] font-bold tracking-wider shadow-2xs">
                      <span>REQUIRES</span>
                      <ArrowDown className="h-3.5 w-3.5" />
                    </div>
                  </div>

                  {/* Step 2: Target Skill */}
                  <div className="space-y-2 relative z-20">
                    <div className="flex items-center justify-between">
                      <label className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                        <span className="w-4 h-4 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center">
                          2
                        </span>
                        <span>Prerequisite Skill</span>
                        <span className="text-destructive">*</span>
                      </label>
                      {selectedTargetSkill && (
                        <Badge
                          variant="outline"
                          className="font-mono font-bold tracking-wider text-[9.5px] uppercase border-border/80 bg-background text-foreground shadow-2xs px-2 py-0"
                        >
                          {selectedTargetSkill.code}
                        </Badge>
                      )}
                    </div>
                    <Combobox
                      size="sm"
                      clearable={false}
                      options={prereqSkillComboboxOptions}
                      value={prereqForm.targetSkillId}
                      onChange={(val) => setPrereqForm((prev) => ({ ...prev, targetSkillId: val }))}
                      placeholder="Select prerequisite micro-skill..."
                      searchPlaceholder="Search by skill code or title..."
                      emptyMessage="No matching micro-skills found."
                      className={cn(
                        isSelfPrereq && 'border-destructive ring-1 ring-destructive rounded-md'
                      )}
                    />
                    {isSelfPrereq ? (
                      <p className="text-[11px] text-destructive font-medium px-0.5 flex items-center gap-1">
                        <AlertCircle className="h-3 w-3" />
                        Source and target skills cannot be identical.
                      </p>
                    ) : selectedTargetSkill?.description ? (
                      <p className="text-[11px] text-muted-foreground line-clamp-2 italic px-0.5">
                        "{selectedTargetSkill.description}"
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* Automatic Graph Validation Banner */}
                <div className="p-3.5 rounded-lg bg-primary/5 border border-primary/20 text-[11px] text-muted-foreground flex items-center gap-2.5">
                  <ShieldCheck className="h-4 w-4 text-primary shrink-0" />
                  <span>
                    <strong className="text-foreground font-semibold">Acyclic Graph Guard:</strong> Automated cycle detection verifies this edge will not create circular dependency deadlocks before saving.
                  </span>
                </div>
              </div>

              <DialogFooter className="pt-3 border-t border-border mt-6 flex items-center justify-end gap-2.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setIsPrereqModalOpen(false)
                    setEditingPrerequisite(null)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={
                    isSelfPrereq ||
                    !prereqForm.sourceSkillId ||
                    !prereqForm.targetSkillId
                  }
                  onClick={handleSavePrerequisite}
                  className="gap-1.5 font-semibold shadow-2xs"
                >
                  <Check size={14} />
                  <span>{editingPrerequisite ? 'Save Changes' : 'Create Edge'}</span>
                </Button>
              </DialogFooter>
            </div>
          )
        })()}
      </Dialog>

      {/* 6. VIEW MICRO-SKILL DETAILS MODAL (Miro Flow) */}
      <Dialog
        open={Boolean(viewingSkillDetails)}
        onOpenChange={(open) => !open && setViewingSkillDetails(null)}
        className="max-w-5xl w-full h-[90vh] max-h-[90vh] flex flex-col p-6 overflow-hidden"
      >
        {viewingSkillDetails && (() => {
          const parentComps = competencies.filter(
            (c) => (c.skillIds || []).includes(viewingSkillDetails.id) || (c.skillIds || []).includes(viewingSkillDetails.code)
          )
          const incomingPrereqs = prerequisites.filter(
            (p) =>
              p.status === 'ACTIVE' &&
              (p.sourceSkillId === viewingSkillDetails.id ||
                p.sourceSkillId === viewingSkillDetails.code ||
                p.sourceSkillCode === viewingSkillDetails.code)
          )
          const companyRoles = targetRoles.length > 0 ? targetRoles : (getActiveCompany()?.targetRoles || [])
          const boundRoles = companyRoles.filter((r) =>
            (r.skillTargets || []).some(
              (st) => st.skillId === viewingSkillDetails.id || st.skillCode === viewingSkillDetails.code
            )
          )
          const companyModules = getActiveCompany()?.modules || []
          const boundModules = companyModules.filter((m) =>
            (m.teachesSkillIds || []).some(
              (tId) => tId === viewingSkillDetails.id || tId === viewingSkillDetails.code
            )
          )

          return (
            <div className="flex flex-col h-full overflow-hidden">
              <DialogHeader className="shrink-0 mb-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                      <Layers className="h-5 w-5" />
                    </div>
                    <div>
                      <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2 flex-wrap">
                        <span>{viewingSkillDetails.name}</span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border font-semibold">
                          {viewingSkillDetails.code}
                        </span>
                      </DialogTitle>
                    </div>
                  </div>
                  <Badge
                    variant={viewingSkillDetails.status === 'ACTIVE' || viewingSkillDetails.status === 'published' ? 'success' : 'warning'}
                    className="font-mono text-xs font-bold"
                  >
                    {viewingSkillDetails.status || 'ACTIVE'}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-muted-foreground">
                  View micro-skill details, mapped competencies, prerequisites, and curriculum bindings.
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto [scrollbar-gutter:stable] pr-1.5 space-y-4 text-xs min-h-0">
                {/* Unified Overview Card */}
                <div className="p-4 rounded-xl border border-border bg-card space-y-3.5 shadow-2xs">
                  <div className="space-y-1">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                      Micro-skill Scope &amp; Description
                    </div>
                    <p className="text-foreground leading-relaxed text-xs">
                      {viewingSkillDetails.description || 'No description provided.'}
                    </p>
                    {(() => {
                      const { deptNames, jpTitles } = getSkillScopeInfo(viewingSkillDetails)
                      if (deptNames.length === 0 && jpTitles.length === 0) return null
                      return (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                          {deptNames.map((dept) => (
                            <Badge key={dept} variant="outline" className="text-[10px] font-medium text-muted-foreground border-border py-0 px-1.5 bg-muted/30">
                              <Building2 className="w-2.5 h-2.5 mr-1 text-primary/70 inline" />
                              {dept}
                            </Badge>
                          ))}
                          {jpTitles.map((jp) => (
                            <Badge key={jp} variant="secondary" className="text-[10px] font-medium py-0 px-1.5">
                              <Briefcase className="w-2.5 h-2.5 mr-1 text-primary inline" />
                              {jp}
                            </Badge>
                          ))}
                        </div>
                      )
                    })()}
                  </div>

                  {/* Summary Metric Strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-3 border-t border-border/70">
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Competencies
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {parentComps.length} Clusters
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Prerequisites
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {incomingPrereqs.length} Requirements
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Target Roles
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {boundRoles.length} Bindings
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Modules
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {boundModules.length} Modules
                      </div>
                    </div>
                  </div>
                </div>

                {/* Parent Competencies Card */}
                <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                  <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">Parent Competencies</span>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {parentComps.length}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">Skill Clusters</span>
                  </div>
                  <div className="p-4">
                    {parentComps.length === 0 ? (
                      <p className="text-muted-foreground italic text-xs">No parent competencies mapped yet.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {parentComps.map((c) => (
                          <div
                            key={c.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-muted/40 border border-border text-xs"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-primary" />
                            <span className="font-mono font-bold text-primary">{c.code}</span>
                            <span className="text-muted-foreground">|</span>
                            <span className="font-medium text-foreground">{c.name}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Prerequisites Card */}
                <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                  <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">Prerequisites &amp; Sequence</span>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {incomingPrereqs.length}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">Curriculum Unlocks</span>
                  </div>
                  <div className="p-4">
                    {incomingPrereqs.length === 0 ? (
                      <div className="p-3 rounded-lg border border-dashed border-border text-center text-muted-foreground text-xs">
                        0 prerequisites required (foundational micro-skill).
                      </div>
                    ) : (
                      <div className="border border-border rounded-lg overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                            <tr>
                              <th className="py-2 px-3 font-semibold">Prerequisite Skill</th>
                              <th className="py-2 px-3 text-center font-semibold w-36">Relationship</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/60">
                            {incomingPrereqs.map((p) => {
                              const srcSkill = microSkills.find(
                                (s) => s.id === p.targetSkillId || s.code === p.targetSkillId || s.code === p.targetSkillCode
                              )
                              return (
                                <tr key={p.id} className="hover:bg-muted/20 transition-colors">
                                  <td className="py-2.5 px-3">
                                    <span className="font-mono font-bold text-foreground mr-2 bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">
                                      {srcSkill?.code || p.targetSkillCode || p.targetSkillId}
                                    </span>
                                    <span className="text-foreground font-medium">
                                      {srcSkill?.name || p.targetSkillName || 'Prerequisite Skill'}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <Badge variant="outline" className="font-mono text-xs font-bold text-primary border-primary/30 bg-primary/5">
                                      Prerequisite
                                    </Badge>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Target Role Bindings Card */}
                <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                  <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">Target Role Bindings</span>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {boundRoles.length}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">Workforce Profiles</span>
                  </div>
                  <div className="p-4">
                    {boundRoles.length === 0 ? (
                      <div className="p-3 rounded-lg border border-dashed border-border text-center text-muted-foreground text-xs">
                        0 target roles bound to this micro-skill.
                      </div>
                    ) : (
                      <div className="border border-border rounded-lg overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                            <tr>
                              <th className="py-2 px-3 font-semibold">Role Code &amp; Title</th>
                              <th className="py-2 px-3 text-center font-semibold w-40">Target Mastery</th>
                              <th className="py-2 px-3 text-center font-semibold w-32">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/60">
                            {boundRoles.map((role) => {
                              const target = (role.skillTargets || []).find(
                                (st) => st.skillId === viewingSkillDetails.id || st.skillCode === viewingSkillDetails.code
                              )
                              return (
                                <tr key={role.id} className="hover:bg-muted/20 transition-colors">
                                  <td className="py-2.5 px-3">
                                    <span className="font-mono font-bold text-foreground mr-2 bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">
                                      {role.code}
                                    </span>
                                    <span className="text-foreground font-medium">
                                      {role.title}
                                    </span>
                                  </td>
                                  <td className="py-2.5 px-3 text-center font-mono">
                                    {target ? (
                                      <Badge variant="outline" className="font-mono text-xs font-semibold">
                                        {target.threshold}%
                                      </Badge>
                                    ) : (
                                      <span className="text-muted-foreground">-</span>
                                    )}
                                  </td>
                                  <td className="py-2.5 px-3 text-center">
                                    <Badge
                                      variant={role.status === 'published' ? 'success' : 'secondary'}
                                      className="text-[10px] capitalize font-semibold"
                                    >
                                      {role.status}
                                    </Badge>
                                  </td>
                                </tr>
                              )
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>

                {/* Module Bindings Card */}
                <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                  <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">Learning Module Bindings</span>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {boundModules.length}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">Curriculum Delivery</span>
                  </div>
                  <div className="p-4">
                    {boundModules.length === 0 ? (
                      <div className="p-3 rounded-lg border border-dashed border-border text-center text-muted-foreground text-xs">
                        0 learning modules bound to teach this micro-skill.
                      </div>
                    ) : (
                      <div className="border border-border rounded-lg overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                            <tr>
                              <th className="py-2 px-3 font-semibold">Module Code &amp; Title</th>
                              <th className="py-2 px-3 text-center font-semibold w-28">Version</th>
                              <th className="py-2 px-3 text-center font-semibold w-32">Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/60">
                            {boundModules.map((mod) => (
                              <tr key={mod.id} className="hover:bg-muted/20 transition-colors">
                                <td className="py-2.5 px-3">
                                  <span className="font-mono font-bold text-foreground mr-2 bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">
                                    {mod.code}
                                  </span>
                                  <span className="text-foreground font-medium">
                                    {mod.title}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono text-muted-foreground">
                                  v{mod.version}
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <Badge
                                    variant={mod.status === 'published' ? 'success' : 'secondary'}
                                    className="text-[10px] capitalize font-semibold"
                                  >
                                    {mod.status}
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

              <DialogFooter className="shrink-0 pt-3 border-t border-border mt-3 flex items-center justify-between sm:justify-between w-full">
                {!isSkillCrossDept(viewingSkillDetails) ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      const s = viewingSkillDetails
                      setViewingSkillDetails(null)
                      setDeletingSkill(s)
                    }}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Delete Micro-skill
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground italic">Read-only (other department)</span>
                )}
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setViewingSkillDetails(null)}>
                    Close
                  </Button>
                  {!isSkillCrossDept(viewingSkillDetails) && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      onClick={() => {
                        const skill = viewingSkillDetails
                        setViewingSkillDetails(null)
                        handleOpenEditSkill(skill)
                      }}
                    >
                      Edit Micro-skill
                    </Button>
                  )}
                </div>
              </DialogFooter>
            </div>
          )
        })()}
      </Dialog>

      {/* 7. VIEW PREREQUISITE EDGE DETAILS MODAL (Miro Flow) */}
      <Dialog
        open={Boolean(viewingEdgeDetails)}
        onOpenChange={(open) => !open && setViewingEdgeDetails(null)}
        className="max-w-5xl w-full h-[90vh] max-h-[90vh] flex flex-col p-6 overflow-hidden"
      >
        {viewingEdgeDetails && (() => {
          const source = microSkills.find(
            (s) => s.id === viewingEdgeDetails.sourceSkillId || s.code === viewingEdgeDetails.sourceSkillId
          )
          const target = microSkills.find(
            (s) => s.id === viewingEdgeDetails.targetSkillId || s.code === viewingEdgeDetails.targetSkillId
          )
          const pairLabel = `${source?.code || viewingEdgeDetails.sourceSkillCode || viewingEdgeDetails.sourceSkillId} → ${target?.code || viewingEdgeDetails.targetSkillCode || viewingEdgeDetails.targetSkillId}`

          return (
            <div className="flex flex-col h-full overflow-hidden">
              <DialogHeader className="shrink-0 mb-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                      <GitBranch className="h-5 w-5" />
                    </div>
                    <div>
                      <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2 flex-wrap">
                        <span>Prerequisite Relationship Details</span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border font-semibold">
                          {pairLabel}
                        </span>
                      </DialogTitle>
                    </div>
                  </div>
                  <Badge
                    variant={viewingEdgeDetails.status === 'ACTIVE' ? 'success' : 'outline'}
                    className="font-mono text-xs font-bold"
                  >
                    {viewingEdgeDetails.status || 'ACTIVE'}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-muted-foreground">
                  Directed learning sequence governing skill progression and curriculum unlocks.
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto [scrollbar-gutter:stable] pr-1.5 space-y-4 text-xs min-h-0">
                {/* Visual Sequence Pipeline Flow Banner */}
                <div className="p-4 rounded-xl bg-card border border-border shadow-2xs space-y-3">
                  <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    Directed Graph Sequence
                  </div>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 rounded-lg bg-muted/20 border border-border/80">
                    {/* Source Card */}
                    <div className="flex-1 p-3 rounded-lg bg-card border border-border shadow-2xs">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block mb-1">
                        Dependent Requirement
                      </span>
                      <strong className="font-mono text-primary font-bold text-sm block">
                        {source?.code || viewingEdgeDetails.sourceSkillCode}
                      </strong>
                      <span className="text-foreground font-semibold text-xs mt-0.5 line-clamp-1">
                        {source?.name || viewingEdgeDetails.sourceSkillName}
                      </span>
                    </div>

                    {/* Arrow Connector */}
                    <div className="flex sm:flex-col items-center justify-center shrink-0 px-2 gap-1 text-center">
                      <ArrowRight className="h-4 w-4 text-primary hidden sm:block mt-0.5" />
                      <ArrowDown className="h-4 w-4 text-primary sm:hidden" />
                      <span className="text-[9.5px] text-muted-foreground uppercase font-bold tracking-wider">
                        Requires
                      </span>
                    </div>

                    {/* Target Card */}
                    <div className="flex-1 p-3 rounded-lg bg-card border border-border shadow-2xs">
                      <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider block mb-1">
                        Required Prerequisite
                      </span>
                      <strong className="font-mono text-primary font-bold text-sm block">
                        {target?.code || viewingEdgeDetails.targetSkillCode}
                      </strong>
                      <span className="text-foreground font-semibold text-xs mt-0.5 line-clamp-1">
                        {target?.name || viewingEdgeDetails.targetSkillName}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metric Summary Grid */}
                <div className="p-4 rounded-xl border border-border bg-card shadow-2xs space-y-3">
                  <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                    Relationship Governance &amp; Policy
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Skill Sequence
                      </div>
                      <div className="text-xs font-mono font-bold text-primary mt-1">
                        {pairLabel}
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Enforcement Status
                      </div>
                      <div className="text-xs font-bold text-foreground mt-1 flex items-center justify-center gap-1.5">
                        <Badge
                          variant={viewingEdgeDetails.status === 'ACTIVE' ? 'success' : 'outline'}
                          className="text-[10px] font-semibold"
                        >
                          {viewingEdgeDetails.status || 'ACTIVE'}
                        </Badge>
                        <span className="text-[11px] text-muted-foreground">Adaptive Graph</span>
                      </div>
                    </div>

                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Last Audit / Update
                      </div>
                      <div className="text-xs font-semibold text-muted-foreground mt-1">
                        {formatDate(viewingEdgeDetails.updatedAt || viewingEdgeDetails.createdAt)}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Skill Scope & Architectural Descriptions */}
                <div className="space-y-3">
                  <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                    <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-foreground text-xs">
                        <BookOpen className="h-3.5 w-3.5 text-primary" />
                        <span>Dependent Skill Scope:</span>
                        <span className="font-mono text-primary">{source?.code || viewingEdgeDetails.sourceSkillCode}</span>
                        <span className="text-muted-foreground">— {source?.name || viewingEdgeDetails.sourceSkillName}</span>
                      </div>
                      <Badge variant="secondary" className="font-mono text-[10px]">Dependent Skill</Badge>
                    </div>
                    <div className="p-4 text-xs text-foreground leading-relaxed">
                      {source?.description || 'Dependent capability requiring verified mastery of its prerequisite skill.'}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                    <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-bold text-foreground text-xs">
                        <BookOpen className="h-3.5 w-3.5 text-primary" />
                        <span>Prerequisite Skill Scope:</span>
                        <span className="font-mono text-primary">{target?.code || viewingEdgeDetails.targetSkillCode}</span>
                        <span className="text-muted-foreground">— {target?.name || viewingEdgeDetails.targetSkillName}</span>
                      </div>
                      <Badge variant="secondary" className="font-mono text-[10px]">Prerequisite Skill</Badge>
                    </div>
                    <div className="p-4 text-xs text-foreground leading-relaxed">
                      {target?.description || 'Foundational prerequisite capability and knowledge scope.'}
                    </div>
                  </div>
                </div>
              </div>

              <DialogFooter className="shrink-0 pt-3 border-t border-border mt-3 flex items-center justify-between sm:justify-between w-full">
                <Button
                  variant="destructive"
                  size="sm"
                  leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const edgeToDelete = viewingEdgeDetails
                    setViewingEdgeDetails(null)
                    setDeletingEdge(edgeToDelete)
                  }}
                >
                  Delete Edge
                </Button>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setViewingEdgeDetails(null)}>
                    Close
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                    onClick={() => {
                      const edgeToEdit = viewingEdgeDetails
                      setViewingEdgeDetails(null)
                      handleOpenEditPrerequisite(edgeToEdit)
                    }}
                  >
                    Edit Edge
                  </Button>
                </div>
              </DialogFooter>
            </div>
          )
        })()}
      </Dialog>

      {/* CONFIRMATION PROMPTS */}

      <ConfirmationModal
        open={Boolean(deletingEdge)}
        onOpenChange={(open) => !open && setDeletingEdge(null)}
        title="Delete Prerequisite Edge?"
        description={`Are you sure you want to remove the prerequisite relationship between ${deletingEdge?.sourceSkillCode || deletingEdge?.sourceSkillId} and ${deletingEdge?.targetSkillCode || deletingEdge?.targetSkillId}?`}
        confirmText="Delete Edge"
        cancelText="Cancel"
        variant="destructive"
        onConfirm={() => {
          if (deletingEdge) {
            handleDeletePrereq(deletingEdge)
          }
        }}
      />

      <ConfirmationModal
        open={Boolean(deletingSkill)}
        onOpenChange={(open) => !open && setDeletingSkill(null)}
        title={`Delete Micro-skill ${deletingSkill?.code}?`}
        description={`Are you sure you want to delete ${deletingSkill?.name}? If this micro-skill is referenced by prerequisite dependencies or assigned to target roles, deletion will be blocked.`}
        confirmText="Delete Micro-skill"
        cancelText="Cancel"
        variant="destructive"
        onConfirm={() => {
          if (deletingSkill) {
            handleDeleteSkill(deletingSkill)
          }
        }}
      />

      {/* CREATE / EDIT COMPETENCY MODAL */}
      <Dialog
        open={isCompetencyModalOpen}
        onOpenChange={setIsCompetencyModalOpen}
        className="max-w-5xl w-full p-6 sm:p-8 min-h-[700px] sm:min-h-[760px] max-h-[92vh] flex flex-col justify-between overflow-y-auto overflow-x-visible"
      >
        <div className="space-y-6 flex-1 flex flex-col justify-between">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center shrink-0">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <DialogTitle className="text-base font-bold text-foreground flex items-center gap-2">
                  <span>{selectedCompetency ? 'Edit Competency' : 'Create New Competency'}</span>
                  {selectedCompetency && (
                    <Badge variant="outline" className="font-mono text-[10px] text-primary border-primary/30 bg-primary/5">
                      {selectedCompetency.code}
                    </Badge>
                  )}
                </DialogTitle>
                <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                  Define a domain competency and associate required member technical micro-skills.
                </DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-5 text-xs flex-1">
            {/* Department & Job Position Auto-Assignment Indicator */}
            <div className="rounded-lg border border-border/80 bg-muted/30 p-3 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                  Assigned Scope (Auto-Assigned from Domain Expert)
                </span>
                <Badge variant="outline" className="text-[10px] text-muted-foreground bg-background">
                  Read-only
                </Badge>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="flex items-start gap-2.5 p-2 rounded-md bg-background border border-border/60">
                  <Building2 className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground font-medium">Department</div>
                    <div className="font-semibold text-foreground truncate">
                      {selectedCompetency?.departmentName || effectiveExpertDeptName || 'Software Department'}
                    </div>
                  </div>
                </div>
                <div className="flex items-start gap-2.5 p-2 rounded-md bg-background border border-border/60">
                  <Briefcase className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-muted-foreground font-medium">Job Position</div>
                    <div className="font-semibold text-foreground truncate">
                      {cleanJobPositionTitle(selectedCompetency?.jobPositionTitle || effectiveExpertJobPosTitle) || 'Software Quality Assurance Analysts and Testers'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Code */}
            <div>
              <label className="font-semibold text-foreground flex items-center gap-1 mb-1.5">
                Competency Code <span className="text-destructive">*</span>
              </label>
              <input
                type="text"
                placeholder="e.g. COMP-SEC-01"
                value={competencyForm.code}
                onChange={(e) => setCompetencyForm({ ...competencyForm, code: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground font-mono text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
              />
            </div>

            {/* Name */}
            <div>
              <label className="font-semibold text-foreground flex items-center justify-between gap-1 mb-1.5">
                <span>Competency Name <span className="text-destructive">*</span></span>
                <span className="text-[10px] font-mono text-muted-foreground">{competencyForm.name.trim().length}/128</span>
              </label>
              <input
                type="text"
                minLength={2}
                maxLength={128}
                placeholder="e.g. Network Security Architecture & Perimeter Defense"
                value={competencyForm.name}
                onChange={(e) => setCompetencyForm({ ...competencyForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs"
              />
            </div>

            {/* Description */}
            <div>
              <label className="font-semibold text-foreground flex items-center justify-between gap-1 mb-1.5">
                <span>Description &amp; Knowledge Scope <span className="text-destructive">*</span></span>
                <span className="text-[10px] font-mono text-muted-foreground">{competencyForm.description.trim().length}/128</span>
              </label>
              <textarea
                rows={3}
                minLength={2}
                maxLength={128}
                placeholder="Describe the domain competency scope, capabilities, and observable mastery (2–128 characters)..."
                value={competencyForm.description}
                onChange={(e) => setCompetencyForm({ ...competencyForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary transition-all shadow-2xs leading-relaxed"
              />
            </div>

            {/* Configured Member Micro-skills for Competency (Image 2 Redesign) */}
            <div className="space-y-3 pt-2 border-t border-border/80">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Layers className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-xs font-bold text-foreground">
                    Configured Micro-skills for {competencyForm.name || selectedCompetency?.name || 'Competency'} ({
                    Array.from(
                      new Set(
                        competencyForm.skillIds.map((sid) => {
                          const found = microSkills.find((s) => s.id === sid || s.code === sid)
                          return found ? (found.code || found.id) : sid
                        })
                      )
                    ).length
                  })
                  </span>
                </div>
                <Badge variant="outline" className="text-[10px] font-mono text-primary border-primary/30 bg-primary/5 self-start sm:self-auto">
                  Rule: All Member Skills Required
                </Badge>
              </div>

              <div className="text-[11px] text-muted-foreground leading-relaxed">
                Competencies represent composite capabilities. A learner attains this competency when all associated micro-skills meet their target mastery at the designated mastery level.
              </div>

              {/* Add Member Skill Row */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-muted/30 p-3 rounded-lg border border-border relative z-20">
                <div className="flex-1">
                  <Combobox
                    size="sm"
                    clearable={false}
                    options={memberSkillComboboxOptions}
                    value={newMemberSkillId}
                    onChange={(val) => setNewMemberSkillId(val)}
                    placeholder="Select micro-skill to map to this competency..."
                    searchPlaceholder="Search by skill code or title..."
                    emptyMessage="All catalog micro-skills are already added."
                  />
                </div>
                <Button
                  type="button"
                  variant="primary"
                  size="sm"
                  disabled={!newMemberSkillId}
                  onClick={() => {
                    if (newMemberSkillId) {
                      const targetSkill = microSkills.find((s) => s.id === newMemberSkillId || s.code === newMemberSkillId)
                      const canonicalId = targetSkill ? targetSkill.id : newMemberSkillId
                      const alreadyConfigured = competencyForm.skillIds.some(
                        (sid) => sid === canonicalId || (targetSkill && sid === targetSkill.code)
                      )
                      if (!alreadyConfigured) {
                        setCompetencyForm((prev) => ({
                          ...prev,
                          skillIds: Array.from(new Set([...prev.skillIds, canonicalId])),
                        }))
                        setNewMemberSkillId('')
                      }
                    }
                  }}
                  className="whitespace-nowrap font-semibold shadow-2xs text-xs px-3"
                  leftIcon={<Plus className="h-3.5 w-3.5" />}
                >
                  Add Member Skill
                </Button>
              </div>

              {/* Search filter for configured skills */}
              {competencyForm.skillIds.length > 2 && (
                <div className="relative">
                  <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Filter configured member skills by code or name..."
                    value={compMemberSearch}
                    onChange={(e) => setCompMemberSearch(e.target.value)}
                    className="w-full pl-8 pr-3 py-1.5 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                  />
                </div>
              )}

              {/* Configured Member Skills Table */}
              {competencyForm.skillIds.length === 0 ? (
                <div className="p-8 rounded-lg border border-dashed border-border text-center text-muted-foreground space-y-2 min-h-[160px] flex flex-col items-center justify-center">
                  <AlertCircle className="h-5 w-5 mx-auto text-warning" />
                  <p className="font-semibold text-foreground text-xs">No Micro-skills Configured</p>
                  <p className="text-[11px]">Select and add micro-skills from the catalog above to map them to this competency.</p>
                </div>
              ) : (
                <div className="rounded-lg border border-border overflow-hidden max-h-56 overflow-y-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-muted/50 border-b border-border text-[10.5px] uppercase font-bold text-muted-foreground sticky top-0 bg-background/95 backdrop-blur-xs">
                      <tr>
                        <th className="py-2 px-3">Level</th>
                        <th className="py-2 px-3">Skill Code &amp; Name</th>
                        <th className="py-2 px-3">Definition &amp; Scope</th>
                        <th className="py-2 px-3 text-center">Status</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {Array.from(
                        new Map(
                          competencyForm.skillIds
                            .map((sid) => microSkills.find((s) => s.id === sid || s.code === sid) || { id: sid, code: sid, name: 'Micro-skill', description: '', status: 'ACTIVE' as const, createdAt: '', updatedAt: '' })
                            .map((s) => [s.code || s.id, s])
                        ).values()
                      )
                        .filter((s) => {
                          if (!compMemberSearch.trim()) return true
                          const q = compMemberSearch.toLowerCase()
                          return s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)
                        })
                        .map((skill) => {
                          const owningLevel = selectedCompetency?.levelCodes?.[0] || 'Level 1'
                          const prereqCount = prerequisites.filter(
                            (p) =>
                              p.status === 'ACTIVE' &&
                              (p.sourceSkillId === skill.id || p.sourceSkillId === skill.code || p.sourceSkillCode === skill.code)
                          ).length
                          return (
                            <tr key={skill.id} className="hover:bg-muted/20">
                              <td className="py-2 px-3">
                                <Badge variant="secondary" className="font-semibold text-[10px]">
                                  {owningLevel}
                                </Badge>
                              </td>
                              <td className="py-2 px-3">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-mono font-bold text-foreground">{skill.code}</span>
                                  <span className="text-muted-foreground">{skill.name}</span>
                                  {prereqCount > 0 && (
                                    <Badge variant="outline" className="text-[9px] font-mono text-primary border-primary/30 bg-primary/5">
                                      {prereqCount} prereq{prereqCount > 1 ? 's' : ''}
                                    </Badge>
                                  )}
                                </div>
                              </td>
                              <td className="py-2 px-3 text-muted-foreground max-w-xs truncate text-[11px]" title={skill.description}>
                                {skill.description || 'Verified micro-skill objective.'}
                              </td>
                              <td className="py-2 px-3 text-center">
                                <Badge variant="success" className="text-[9.5px]">ACTIVE</Badge>
                              </td>
                              <td className="py-2 px-3 text-right">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                                  onClick={() => {
                                    setCompetencyForm((prev) => ({
                                      ...prev,
                                      skillIds: prev.skillIds.filter((id) => id !== skill.id && id !== skill.code),
                                    }))
                                  }}
                                  title="Remove from competency"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            </tr>
                          )
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <DialogFooter className="pt-3 border-t border-border mt-6 flex items-center justify-end gap-2.5">
            <Button variant="outline" size="sm" onClick={() => setIsCompetencyModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={
                !competencyForm.code.trim() ||
                competencyForm.name.trim().length < 2 ||
                competencyForm.name.trim().length > 128
              }
              onClick={() => void handleSaveCompetency('DRAFT')}
              className="font-semibold"
            >
              Save as Draft
            </Button>
            <Button
              variant="primary"
              size="sm"
              disabled={
                !competencyForm.code.trim() ||
                competencyForm.name.trim().length < 2 ||
                competencyForm.name.trim().length > 128 ||
                competencyForm.description.trim().length < 2 ||
                competencyForm.description.trim().length > 128
              }
              onClick={() => void handleSaveCompetency('ACTIVE')}
              className="gap-1.5 font-semibold shadow-2xs"
            >
              <Check size={14} />
              <span>{selectedCompetency ? 'Save Changes' : 'Create Competency'}</span>
            </Button>
          </DialogFooter>
        </div>
      </Dialog>

      {/* VIEW COMPETENCY DETAILS MODAL */}
      <Dialog
        open={Boolean(viewingCompetencyDetails)}
        onOpenChange={(open) => !open && setViewingCompetencyDetails(null)}
        className="max-w-5xl w-full h-[90vh] max-h-[90vh] flex flex-col p-6 overflow-hidden"
      >
        {viewingCompetencyDetails && (() => {
          const uniqueMemberSkills = Array.from(new Set((viewingCompetencyDetails.skillIds || []).map((sId) => {
            const skill = microSkills.find((s) => s.id === sId || s.code === sId)
            return skill ? skill.id : sId
          }))).map((resolvedId) => {
            const skill = microSkills.find((s) => s.id === resolvedId || s.code === resolvedId)
            return {
              id: resolvedId,
              code: skill?.code || resolvedId,
              name: skill?.name || 'Micro-skill',
              description: skill?.description,
            }
          })

          return (
            <div className="flex flex-col h-full overflow-hidden">
              <DialogHeader className="shrink-0 mb-3 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 border border-primary/20">
                      <BookOpen className="h-5 w-5" />
                    </div>
                    <div>
                      <DialogTitle className="text-lg font-bold text-foreground flex items-center gap-2 flex-wrap">
                        <span>{viewingCompetencyDetails.name}</span>
                        <span className="font-mono text-xs px-2 py-0.5 rounded-md bg-muted text-muted-foreground border border-border font-semibold">
                          {viewingCompetencyDetails.code}
                        </span>
                      </DialogTitle>
                    </div>
                  </div>
                  <Badge
                    variant={viewingCompetencyDetails.status?.toUpperCase() === 'DRAFT' ? 'warning' : 'success'}
                    className="font-mono text-xs font-bold"
                  >
                    {viewingCompetencyDetails.status || 'ACTIVE'}
                  </Badge>
                </div>
                <DialogDescription className="text-xs text-muted-foreground">
                  Domain competency definition, architectural scope, and mapped micro-skills.
                </DialogDescription>
              </DialogHeader>

              <div className="flex-1 overflow-y-auto [scrollbar-gutter:stable] pr-1.5 space-y-4 text-xs min-h-0">
                {/* Unified Overview Card */}
                <div className="p-4 rounded-xl border border-border bg-card space-y-3.5 shadow-2xs">
                  <div className="space-y-1">
                    <div className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">
                      Competency Scope &amp; Description
                    </div>
                    <p className="text-foreground leading-relaxed text-xs">
                      {viewingCompetencyDetails.description || 'No description provided.'}
                    </p>
                  </div>

                  {/* Summary Metric Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-3 border-t border-border/70">
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Member Micro-skills
                      </div>
                      <div className="text-sm font-bold text-foreground mt-0.5">
                        {uniqueMemberSkills.length} Mapped Skills
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Competency Code
                      </div>
                      <div className="text-xs font-mono font-bold text-primary mt-1">
                        {viewingCompetencyDetails.code}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-muted/30 border border-border/60 text-center">
                      <div className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                        Status
                      </div>
                      <div className="text-xs font-bold text-foreground mt-1">
                        <Badge
                          variant={viewingCompetencyDetails.status?.toUpperCase() === 'DRAFT' ? 'warning' : 'success'}
                          className="text-[10px] font-semibold"
                        >
                          {viewingCompetencyDetails.status || 'ACTIVE'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Member Micro-skills Card */}
                <div className="rounded-xl border border-border bg-card overflow-hidden shadow-2xs">
                  <div className="bg-muted/40 border-b border-border px-4 py-2.5 flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-foreground text-sm">Member Micro-skills</span>
                      <Badge variant="secondary" className="font-mono text-[10px]">
                        {uniqueMemberSkills.length}
                      </Badge>
                    </div>
                    <span className="text-xs text-muted-foreground font-mono">Curriculum Units</span>
                  </div>
                  <div className="p-4">
                    {uniqueMemberSkills.length === 0 ? (
                      <p className="text-muted-foreground italic text-xs">No micro-skills mapped yet.</p>
                    ) : (
                      <div className="border border-border rounded-lg overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-muted/50 border-b border-border text-[10px] uppercase font-bold text-muted-foreground">
                            <tr>
                              <th className="py-2 px-3 font-semibold">Skill Code &amp; Name</th>
                              <th className="py-2 px-3 text-center font-semibold w-36">Classification</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-border/60">
                            {uniqueMemberSkills.map((item) => (
                              <tr key={item.id} className="hover:bg-muted/20 transition-colors">
                                <td className="py-2.5 px-3">
                                  <span className="font-mono font-bold text-foreground mr-2 bg-muted/60 px-1.5 py-0.5 rounded border border-border/60">
                                    {item.code}
                                  </span>
                                  <span className="text-foreground font-medium">
                                    {item.name}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3 text-center">
                                  <Badge variant="outline" className="font-mono text-[10px] font-semibold text-primary border-primary/25 bg-primary/5">
                                    Member Skill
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

              <DialogFooter className="shrink-0 pt-3 border-t border-border mt-3 flex items-center justify-between sm:justify-between w-full">
                {!isCompetencyCrossDept(viewingCompetencyDetails) ? (
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={() => {
                      const comp = viewingCompetencyDetails
                      setViewingCompetencyDetails(null)
                      setDeletingCompetency(comp)
                    }}
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                  >
                    Delete Competency
                  </Button>
                ) : (
                  <span className="text-xs text-muted-foreground italic">
                    Read-only ({viewingCompetencyDetails?.departmentName || 'other department'})
                  </span>
                )}
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" onClick={() => setViewingCompetencyDetails(null)}>
                    Close
                  </Button>
                  {!isCompetencyCrossDept(viewingCompetencyDetails) && (
                    <Button
                      variant="primary"
                      size="sm"
                      leftIcon={<Edit3 className="h-3.5 w-3.5" />}
                      onClick={() => {
                        const comp = viewingCompetencyDetails
                        setViewingCompetencyDetails(null)
                        handleOpenEditCompetency(comp)
                      }}
                    >
                      Edit Competency
                    </Button>
                  )}
                </div>
              </DialogFooter>
            </div>
          )
        })()}
      </Dialog>

      <ConfirmationModal
        open={Boolean(deletingCompetency)}
        onOpenChange={(open) => !open && setDeletingCompetency(null)}
        title={`Delete Competency ${deletingCompetency?.code}?`}
        description={`Are you sure you want to delete ${deletingCompetency?.name}? This action will remove its associations with skills and levels.`}
        confirmText="Delete Competency"
        cancelText="Cancel"
        variant="destructive"
        onConfirm={() => {
          if (deletingCompetency) {
            handleDeleteCompetency(deletingCompetency)
          }
        }}
      />

      <QuickConfigImportModal
        open={isImportModalOpen}
        onOpenChange={setIsImportModalOpen}
        title="Import Ontology & Skill Blueprint"
        entityName="Competencies & Skills"
        description="Select an industry blueprint to rapidly provision competencies, micro-skills, and prerequisite dependencies for your organization."
        presets={ONTOLOGY_PRESETS}
        onImport={handleImportOntology}
        sampleJsonPlaceholder={`{\n  "competencies": [\n    {\n      "code": "COMP-LLM-01",\n      "name": "Transformer Architectures & Attention Mechanisms",\n      "description": "Deep understanding of self-attention matrices and transformer layers."\n    }\n  ],\n  "microSkills": [\n    {\n      "code": "SKILL-ATTN-01",\n      "name": "Implement Multi-Head Scaled Dot-Product Attention",\n      "description": "Derives queries, keys, values tensors and computes masked softmax weights."\n    }\n  ]\n}`}
      />

      <OntologyExcelImportModal
        open={isExcelImportModalOpen}
        onOpenChange={setIsExcelImportModalOpen}
        mode={excelImportMode}
        organizationId={effectiveOrgId}
        existingCompetencies={competencies}
        existingMicroSkills={microSkills}
        existingPrerequisites={prerequisites}
        defaultDepartmentId={effectiveExpertDeptId}
        defaultDepartmentName={effectiveExpertDeptName}
        defaultJobPositionCode={effectiveExpertJobPosCode}
        defaultJobPositionTitle={effectiveExpertJobPosTitle}
        onImportSuccess={handleSync}
      />
    </WorkspaceLayout>
  )
}
