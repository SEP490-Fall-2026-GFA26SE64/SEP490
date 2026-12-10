import {
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUp,
  Check,
  CheckCircle2,
  Copy,
  Crosshair,
  Eraser,
  Eye,
  EyeOff,
  Filter,
  GripVertical,
  Keyboard,
  Link as LinkIcon,
  Loader2,
  Maximize2,
  Minimize2,
  Network as NetworkIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
  History,
} from 'lucide-react'
import * as React from 'react'
import { Network, type Options, type Node, type Edge } from 'vis-network'
import { DataSet } from 'vis-data'
import { Badge } from '../../../../shared/components/ui/Badge'
import { Button } from '../../../../shared/components/ui/Button'
import { Combobox } from '../../../../shared/components/ui/Combobox'
import { Input } from '../../../../shared/components/ui/Input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../../../../shared/components/ui/Tabs'
import { RequiredKnowledgePicker } from '../../target-roles/components/RequiredKnowledgePicker'
import { Dialog, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '../../../../shared/components/ui/Dialog'
import { useToast } from "../../../../shared/hooks/useToast";
import { useTranslation } from "../../../../shared/i18n/LanguageContext";
import { cn } from '../../../../shared/lib/utils'
import { type CompetencyModel, type MicroSkillModel, type PrerequisiteEdge, type TargetRoleModel, type SkillTargetConfig } from '../../data/ldManagerMockData'
import { getActiveCompany, updateActiveCompany } from '../../../../shared/stores/companyStore'
import { createPrerequisite, deletePrerequisite, reversePrerequisite } from '../../../../shared/api/prerequisiteApi'
import { createCompetency, deleteCompetency, updateCompetency } from '../../../../shared/api/competencyApi'
import { createMicroSkill, deleteMicroSkill, updateMicroSkill, type MicroSkillDto } from '../../../../shared/api/microSkillApi'
import { fetchLearningModules, updateLearningModule, type LearningModuleDto } from '../../../../shared/api/learningModuleApi'
import { type CatalogModule } from '../../../../shared/api/moduleAuthoringApi'
import { CatalogModuleDetails } from '../../../expert/modules/CatalogModuleDetails'
import { ontologyNodeStyle } from '../../../../shared/components/ui/ontologyGraphStyle'
import { provisionForm, provisionPayload, validateSkillProvision, type ProvisionForm } from '../skillProvisionForm'
import { TargetRoleDetailsDialog } from './TargetRoleDetailsDialog'
import {
  analyzeStagedChanges,
  applyStagedChangesToCatalog,
  computeRollbackChanges,
  describeStagedChange,
  doesChangeAffectNode,
  formatRelationshipLabel,
  getStagedChangeDetails,
  loadStagedChanges,
  saveStagedChanges,
  type StagedGraphChange,
} from './ontologyGraphStagedChanges'

function generateDraftNodeCode(type: 'competency' | 'skill'): string {
  const suffix = Math.random().toString(36).substring(2, 6).toUpperCase()
  return type === 'competency' ? `COMP-${suffix}-01` : `SKL-${suffix}-01`
}

function generateLocalScopedId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
}

export interface OntologyGraphPlaygroundProps {
  microSkills: MicroSkillModel[]
  competencies: CompetencyModel[]
  prerequisites: PrerequisiteEdge[]
  targetRoles?: TargetRoleModel[]
  skillDefinitions?: Record<string, MicroSkillDto>
  onSkillDefinitionUpdated?: (skill: MicroSkillDto) => void
  onUpdateTargetRole?: (role: TargetRoleModel) => Promise<void> | void
  organizationId: string
  defaultDepartmentId?: string
  defaultDepartmentName?: string
  defaultJobPositionCode?: string
  defaultJobPositionTitle?: string
  isCompetencyCrossDept?: (comp?: CompetencyModel | null) => boolean
  isSkillCrossDept?: (skill?: (MicroSkillModel & { departmentId?: string; departmentName?: string }) | null) => boolean
  activeTab?: string
  onRefreshData?: () => Promise<void>
  isLoading?: boolean
  onViewCompetencyDetails?: (comp: CompetencyModel) => void
  onViewSkillDetails?: (skill: MicroSkillModel) => void
}

export interface PlaygroundCustomNode extends Node {
  id: string
  nodeType: 'targetRole' | 'level' | 'competency' | 'skill' | 'module'
  code: string
  name: string
  definition?: string
  status?: string
  targetRoleId?: string
  levelName?: string
  durationMinutes?: number
  teachesSkillIds?: string[]
  provision?: ProvisionForm
}

class PlaygroundErrorBoundary extends React.Component<
  { children: React.ReactNode; onReset?: () => void },
  { hasError: boolean; error: Error | null }
> {
  constructor(props: { children: React.ReactNode; onReset?: () => void }) {
    super(props)
    this.state = { hasError: false, error: null }
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error }
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    console.error('Playground Graph crashed:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-8 rounded-xl border border-destructive/20 bg-destructive/5 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
          <h3 className="text-base font-bold text-foreground">Graph Explorer Encountered an Issue</h3>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            {this.state.error?.message || 'An unexpected rendering error occurred inside the graph canvas.'}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              this.setState({ hasError: false, error: null })
              this.props.onReset?.()
            }}
          >
            Reload Graph Playground
          </Button>
        </div>
      )
    }
    return this.props.children
  }
}

export function OntologyGraphPlayground(props: OntologyGraphPlaygroundProps) {
  return (
    <PlaygroundErrorBoundary onReset={props.onRefreshData}>
      <OntologyGraphPlaygroundInner {...props} />
    </PlaygroundErrorBoundary>
  )
}

function OntologyGraphPlaygroundInner({
  microSkills,
  competencies,
  prerequisites,
  targetRoles = [],
  skillDefinitions = {},
  onSkillDefinitionUpdated,
  onUpdateTargetRole,
  organizationId,
  defaultDepartmentId,
  defaultDepartmentName,
  defaultJobPositionCode,
  defaultJobPositionTitle,
  isCompetencyCrossDept,
  isSkillCrossDept,
  activeTab,
  onRefreshData,
  isLoading = false,
  onViewCompetencyDetails,
  onViewSkillDetails,
}: OntologyGraphPlaygroundProps) {
  const { toast } = useToast()
  const { language } = useTranslation()
  const copy = React.useCallback((en: string, vi: string) => (language === 'vi' ? vi : en), [language])
  const containerRef = React.useRef<HTMLDivElement>(null)
  const networkRef = React.useRef<Network | null>(null)

  // Stable prop refs to prevent vis-network re-instantiation on prop refreshes
  const microSkillsRef = React.useRef(microSkills)
  const competenciesRef = React.useRef(competencies)
  const prerequisitesRef = React.useRef(prerequisites)
  const targetRolesRef = React.useRef(targetRoles)
  const skillDefinitionsRef = React.useRef(skillDefinitions)
  const onSkillDefinitionUpdatedRef = React.useRef(onSkillDefinitionUpdated)
  const onUpdateTargetRoleRef = React.useRef(onUpdateTargetRole)
  React.useLayoutEffect(() => { microSkillsRef.current = microSkills }, [microSkills])
  React.useLayoutEffect(() => { competenciesRef.current = competencies }, [competencies])
  React.useLayoutEffect(() => { prerequisitesRef.current = prerequisites }, [prerequisites])
  React.useLayoutEffect(() => { targetRolesRef.current = targetRoles }, [targetRoles])
  React.useLayoutEffect(() => { skillDefinitionsRef.current = skillDefinitions }, [skillDefinitions])
  React.useLayoutEffect(() => { onSkillDefinitionUpdatedRef.current = onSkillDefinitionUpdated }, [onSkillDefinitionUpdated])
  React.useLayoutEffect(() => { onUpdateTargetRoleRef.current = onUpdateTargetRole }, [onUpdateTargetRole])

  // Fast vis-data DataSets for 60fps graph manipulation
  const nodesDataSetRef = React.useRef<DataSet<PlaygroundCustomNode>>(new DataSet<PlaygroundCustomNode>([]))
  const edgesDataSetRef = React.useRef<DataSet<Edge>>(new DataSet<Edge>([]))

  // Canvas State synced for UI tracking
  const [canvasNodes, setCanvasNodes] = React.useState<PlaygroundCustomNode[]>([])
  const [canvasEdges, setCanvasEdges] = React.useState<Edge[]>([])
  const canvasNodesRef = React.useRef<PlaygroundCustomNode[]>([])
  const canvasEdgesRef = React.useRef<Edge[]>([])

  React.useLayoutEffect(() => { canvasNodesRef.current = canvasNodes }, [canvasNodes])
  React.useLayoutEffect(() => { canvasEdgesRef.current = canvasEdges }, [canvasEdges])

  // Selection & Mode State
  const [selectedNode, setSelectedNode] = React.useState<PlaygroundCustomNode | null>(null)
  const [selectedEdge, setSelectedEdge] = React.useState<Edge | null>(null)
  const selectedNodeRef = React.useRef<PlaygroundCustomNode | null>(null)
  const selectedEdgeRef = React.useRef<Edge | null>(null)
  React.useLayoutEffect(() => { selectedNodeRef.current = selectedNode }, [selectedNode])
  React.useLayoutEffect(() => { selectedEdgeRef.current = selectedEdge }, [selectedEdge])
  const activeTabRef = React.useRef(activeTab)
  React.useLayoutEffect(() => { activeTabRef.current = activeTab }, [activeTab])
  const [quickConnectAnchor, setQuickConnectAnchor] = React.useState<{
    node: PlaygroundCustomNode
    top: { x: number; y: number }
    right: { x: number; y: number }
    bottom: { x: number; y: number }
    left: { x: number; y: number }
  } | null>(null)
  const isHoveringQuickConnectRef = React.useRef(false)
  const blurQuickConnectTimerRef = React.useRef<number | null>(null)
  const copiedNodeRef = React.useRef<PlaygroundCustomNode | null>(null)
  const liveEditDraftRef = React.useRef<{
    nodeId: string
    code?: string
    name?: string
    description?: string
    provision?: ProvisionForm
  } | null>(null)
  const [rightSidebarTab, setRightSidebarTab] = React.useState<'actions' | 'edit' | 'changes'>('actions')
  const [isChangesPanelOpen, setIsChangesPanelOpen] = React.useState(false)
  const [viewingModuleDetails, setViewingModuleDetails] = React.useState<CatalogModule | null>(null)
  const [viewingRoleDetails, setViewingRoleDetails] = React.useState<TargetRoleModel | null>(null)
  const [isCreatingDraftNode, setIsCreatingDraftNode] = React.useState(false)
  const [isFullscreen, setIsFullscreen] = React.useState(false)
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = React.useState(false)
  const [zoomPercent, setZoomPercent] = React.useState(100)
  const [selectedNodeToolbarPos, setSelectedNodeToolbarPos] = React.useState<{ x: number; y: number } | null>(null)
  const isCompactViewRef = React.useRef(false)
  const canvasWrapperRef = React.useRef<HTMLDivElement>(null)

  // Learning Modules & Staged Local-Storage Changes
  const [learningModules, setLearningModules] = React.useState<LearningModuleDto[]>([])
  const learningModulesRef = React.useRef<LearningModuleDto[]>([])
  React.useLayoutEffect(() => { learningModulesRef.current = learningModules }, [learningModules])

  React.useEffect(() => {
    let cancelled = false
    if (!organizationId) return
    fetchLearningModules(organizationId)
      .then((list) => {
        if (!cancelled) setLearningModules(list)
      })
      .catch(() => {
        if (!cancelled) setLearningModules([])
      })
    return () => {
      cancelled = true
    }
  }, [organizationId])

  const [stagedChanges, setStagedChanges] = React.useState<StagedGraphChange[]>(() =>
    loadStagedChanges(organizationId)
  )
  const stagedChangesRef = React.useRef<StagedGraphChange[]>(stagedChanges)
  React.useLayoutEffect(() => { stagedChangesRef.current = stagedChanges }, [stagedChanges])

  const updateStagedChanges = React.useCallback(
    (updater: (prev: StagedGraphChange[]) => StagedGraphChange[]) => {
      setStagedChanges((prev) => {
        const next = updater(prev)
        saveStagedChanges(organizationId, next)
        stagedChangesRef.current = next
        return next
      })
    },
    [organizationId]
  )

  const effectiveCatalog = React.useMemo(
    () =>
      applyStagedChangesToCatalog(
        competencies,
        microSkills,
        prerequisites,
        learningModules,
        targetRoles,
        stagedChanges
      ),
    [competencies, microSkills, prerequisites, learningModules, targetRoles, stagedChanges]
  )
  const effectiveCatalogRef = React.useRef(effectiveCatalog)
  React.useLayoutEffect(() => { effectiveCatalogRef.current = effectiveCatalog }, [effectiveCatalog])

  const [showCommitConfirm, setShowCommitConfirm] = React.useState(false)
  const [isCommittingChanges, setIsCommittingChanges] = React.useState(false)
  const [inspectingChange, setInspectingChange] = React.useState<StagedGraphChange | null>(null)
  const [inspectingChangeTab, setInspectingChangeTab] = React.useState<'details' | 'conflicts'>('details')

  const stagedConflictsMap = React.useMemo(
    () =>
      analyzeStagedChanges(
        competencies,
        microSkills,
        prerequisites,
        learningModules,
        targetRoles,
        stagedChanges
      ),
    [competencies, microSkills, prerequisites, learningModules, targetRoles, stagedChanges]
  )

  const isNodeCrossDept = (node?: PlaygroundCustomNode | null): boolean => {
    if (!node) return false
    if (node.nodeType === 'competency') {
      const comp = effectiveCatalogRef.current.competencies.find((c) => c.id === node.id || c.code === node.code)
      return isCompetencyCrossDept ? isCompetencyCrossDept(comp) : false
    }
    if (node.nodeType === 'skill') {
      const skill = effectiveCatalogRef.current.microSkills.find((s) => s.id === node.id || s.code === node.code) as
        | (MicroSkillModel & { departmentId?: string; departmentName?: string })
        | undefined
      return isSkillCrossDept ? isSkillCrossDept(skill) : false
    }
    return false
  }

  const isNodeIdCrossDept = (nodeId: string): boolean => {
    const canvasMatch = canvasNodesRef.current.find((n) => n.id === nodeId)
    if (canvasMatch) return isNodeCrossDept(canvasMatch)
    const comp = effectiveCatalogRef.current.competencies.find((c) => c.id === nodeId || c.code === nodeId)
    if (comp) return isCompetencyCrossDept ? isCompetencyCrossDept(comp) : false
    const skill = effectiveCatalogRef.current.microSkills.find((s) => s.id === nodeId || s.code === nodeId) as
      | (MicroSkillModel & { departmentId?: string; departmentName?: string })
      | undefined
    if (skill) return isSkillCrossDept ? isSkillCrossDept(skill) : false
    return false
  }

  // Direct Interactive Connection Mode
  const [isConnectMode, setIsConnectMode] = React.useState(false)
  const [connectSourceNode, setConnectSourceNode] = React.useState<PlaygroundCustomNode | null>(null)
  const isConnectModeRef = React.useRef(false)
  const connectSourceNodeRef = React.useRef<PlaygroundCustomNode | null>(null)
  React.useLayoutEffect(() => { isConnectModeRef.current = isConnectMode }, [isConnectMode])
  React.useLayoutEffect(() => { connectSourceNodeRef.current = connectSourceNode }, [connectSourceNode])

  const handleNodeClickForConnectRef = React.useRef<(targetNode: PlaygroundCustomNode) => Promise<void>>(async () => {})

  const [pendingRoleRequirement, setPendingRoleRequirement] = React.useState<{ role: TargetRoleModel; skill: PlaygroundCustomNode; level: PlaygroundCustomNode; parent: string } | null>(null)
  const [requiredKnowledge, setRequiredKnowledge] = React.useState<string[]>([])
  const [savingRequirement, setSavingRequirement] = React.useState(false)

  // Palette & Filter State
  const [isPaletteOpen, setIsPaletteOpen] = React.useState(true)
  const [searchQuery, setSearchQuery] = React.useState('')
  const [filterType, setFilterType] = React.useState<'all' | 'targetRole' | 'competency' | 'skill' | 'module'>('all')
  const [filterStatus, setFilterStatus] = React.useState<string>('all')
  const [filterDepartment, setFilterDepartment] = React.useState<string>('all')

  // Target Role Level Filter State
  const [activeRoleLevelFilter, setActiveRoleLevelFilter] = React.useState<{ roleId: string; levelName: string | null } | null>(null)

  function buildTargetRoleNode(r: TargetRoleModel, pos?: { x: number; y: number }): PlaygroundCustomNode {
    const isCompact = isCompactViewRef.current
    return {
      id: r.id,
      nodeType: 'targetRole',
      code: r.code || r.id,
      name: r.title,
      definition: r.description,
      status: r.status,
      targetRoleId: r.id,
      label: isCompact ? (r.code || r.id) : `<b>${r.code || r.id}</b>`,
      shape: 'box',
      shapeProperties: { borderRadius: 8 },
      margin: isCompact ? { top: 6, right: 10, bottom: 6, left: 10 } : { top: 12, right: 16, bottom: 12, left: 16 },
      widthConstraint: isCompact ? { maximum: 130 } : { maximum: 200 },
      color: {
        background: '#FFF7ED',
        border: '#EA580C',
        highlight: { background: '#FFEDD5', border: '#C2410C' },
        hover: { background: '#FFEDD5', border: '#EA580C' },
      },
      font: {
        multi: 'html',
        color: '#0F172A',
        size: isCompact ? 9.5 : 13,
        face: 'IBM Plex Sans, sans-serif',
      },
      borderWidth: 2,
      x: pos?.x,
      y: pos?.y,
      ...ontologyNodeStyle('targetRole', r.code || r.id, r.title, isCompact),
    }
  }

  function buildLevelNode(role: TargetRoleModel, levelName: string, pos?: { x: number; y: number }): PlaygroundCustomNode {
    const isCompact = isCompactViewRef.current
    const levelId = `level-${role.id}-${levelName.toLowerCase().replace(/[^a-z0-9]/g, '-')}`
    return {
      id: levelId,
      nodeType: 'level',
      code: levelName,
      name: levelName,
      definition: `Target proficiency tier ${levelName} for ${role.title}`,
      targetRoleId: role.id,
      levelName: levelName,
      label: isCompact ? levelName : `<b>${levelName}</b>`,
      shape: 'box',
      shapeProperties: { borderRadius: 10 },
      margin: isCompact ? { top: 4, right: 8, bottom: 4, left: 8 } : { top: 8, right: 14, bottom: 8, left: 14 },
      widthConstraint: isCompact ? { maximum: 100 } : { maximum: 160 },
      color: {
        background: '#EEF2FF',
        border: '#4F46E5',
        highlight: { background: '#E0E7FF', border: '#4338CA' },
        hover: { background: '#E0E7FF', border: '#4F46E5' },
      },
      font: {
        multi: 'html',
        color: '#1E1B4B',
        size: isCompact ? 9 : 11,
        face: 'IBM Plex Sans, sans-serif',
      },
      borderWidth: 1.5,
      x: pos?.x,
      y: pos?.y,
      ...ontologyNodeStyle('level', levelName, levelName, isCompact),
    }
  }

  function buildHasLevelEdge(roleId: string, levelId: string): Edge {
    return {
      id: `has-level-${roleId}-${levelId}`,
      from: roleId,
      to: levelId,
      label: formatRelationshipLabel('HAS_LEVEL'),
      title: 'Has Level: Target Role contains proficiency level',
      font: { size: 9, color: '#4F46E5', strokeWidth: 0, align: 'horizontal' },
      color: { color: '#818CF8', highlight: '#4F46E5', hover: '#4338CA' },
      arrows: { to: { enabled: true, scaleFactor: 0.6 } },
      width: 1.5,
      dashes: false,
    }
  }

  function buildRequiresCompetencyEdge(levelId: string, compId: string): Edge {
    return {
      id: `requires-comp-${levelId}-${compId}`,
      from: levelId,
      to: compId,
      label: formatRelationshipLabel('HAS_COMPETENCY'),
      title: 'Has Competency: Target Role level requires competency',
      font: { size: 8, color: '#9333EA', strokeWidth: 0, align: 'horizontal' },
      color: { color: '#C084FC', highlight: '#9333EA', hover: '#7E22CE' },
      arrows: { to: { enabled: true, scaleFactor: 0.6 } },
      width: 1.5,
      dashes: false,
    }
  }

  function buildRequiresSkillEdge(levelId: string, skillId: string, knowledge: string[] = []): Edge {
    return {
      id: `requires-skill-${levelId}-${skillId}`,
      from: levelId,
      to: skillId,
      title: `Requires Skill (${knowledge.join(' · ') || 'Unclassified'})`,
      label: formatRelationshipLabel('REQUIRES_SKILL'),
      font: { size: 7.5, color: '#64748B', strokeWidth: 0, align: 'horizontal' },
      color: { color: '#CBD5E1', highlight: '#64748B', hover: '#475569' },
      arrows: { to: { enabled: true, scaleFactor: 0.5 } },
      dashes: [4, 4],
      width: 1,
    }
  }

  function buildCompetencyNode(c: CompetencyModel, pos?: { x: number; y: number }): PlaygroundCustomNode {
    const isCompact = isCompactViewRef.current
    const isUnfilledDraft = (c.description || '').trim() === '--'
    const isDraftStatus = (c.status || '').toUpperCase() === 'DRAFT' || isUnfilledDraft
    const cleanDesc = isUnfilledDraft ? '' : c.description
    const rawCode = c.code || c.id
    const isUuidCode = rawCode.length > 24 && rawCode.includes('-')
    const displayCode = isUuidCode ? c.name : rawCode
    return {
      id: c.id,
      nodeType: 'competency',
      code: isUuidCode ? 'PRACTICE' : rawCode,
      name: c.name,
      definition: cleanDesc,
      status: isDraftStatus ? 'DRAFT' : (c.status || 'ACTIVE'),
      x: pos?.x,
      y: pos?.y,
      ...ontologyNodeStyle('competency', displayCode, c.name, isCompact),
      shapeProperties: {
        borderRadius: 10,
        borderDashes: isDraftStatus ? [6, 4] : false,
      },
      borderWidth: isDraftStatus ? 2 : 1.5,
    }
  }

  function buildSkillNode(s: MicroSkillModel, pos?: { x: number; y: number }): PlaygroundCustomNode {
    const isCompact = isCompactViewRef.current
    const isUnfilledDraft = (s.description || '').trim() === '--'
    const isDraftStatus = (s.status || '').toUpperCase() === 'DRAFT' || isUnfilledDraft
    const cleanDesc = isUnfilledDraft ? '' : s.description
    return {
      id: s.id,
      nodeType: 'skill',
      code: s.code,
      name: s.name,
      definition: cleanDesc,
      status: isDraftStatus ? 'DRAFT' : (s.status || 'ACTIVE'),
      x: pos?.x,
      y: pos?.y,
      ...ontologyNodeStyle('skill', s.code, s.name, isCompact),
      shapeProperties: {
        borderRadius: 14,
        borderDashes: isDraftStatus ? [6, 4] : false,
      },
      borderWidth: isDraftStatus ? 2 : 1.5,
    }
  }

  function buildHasSkillEdge(compId: string, skillId: string): Edge {
    return {
      id: `has-skill-${compId}-${skillId}`,
      from: compId,
      to: skillId,
      label: formatRelationshipLabel('HAS_SKILL'),
      title: 'Has Skill: Competency contains Micro-skill',
      font: { size: 8, color: '#16A34A', strokeWidth: 0, align: 'horizontal' },
      color: { color: '#86EFAC', highlight: '#16A34A', hover: '#15803D' },
      arrows: { to: { enabled: true, scaleFactor: 0.6 } },
      width: 1.5,
      dashes: false,
    }
  }

  function buildPrereqEdge(sourceSkillId: string, targetSkillId: string, _dependent?: string | null, _prerequisite?: string | null): Edge {
    return {
      id: `prereq-${sourceSkillId}-${targetSkillId}`,
      from: sourceSkillId,
      to: targetSkillId,
      label: formatRelationshipLabel('HAS_SKILL_PREREQUISITE'),
      title: 'Prerequisite: Skill prerequisite relationship',
      font: {
        size: 8.5,
        color: '#DC2626',
        background: '#FEF2F2',
        strokeWidth: 0,
        align: 'horizontal',
      },
      color: { color: '#F87171', highlight: '#DC2626', hover: '#DC2626' },
      arrows: { to: { enabled: true, scaleFactor: 0.8 } },
      width: 2,
      dashes: [4, 4],
    }
  }

  function buildModuleNode(m: LearningModuleDto, pos?: { x: number; y: number }): PlaygroundCustomNode {
    const isCompact = isCompactViewRef.current
    const isDraftStatus = (m.status || '').toUpperCase() === 'DRAFT'
    return {
      id: m.id,
      nodeType: 'module',
      code: m.code || m.id,
      name: m.title,
      definition: m.contentUri || '',
      status: m.status || 'ACTIVE',
      durationMinutes: m.durationMinutes,
      teachesSkillIds: m.teachesSkillIds || [],
      x: pos?.x,
      y: pos?.y,
      ...ontologyNodeStyle('module', m.code || m.id, m.title, isCompact),
      shapeProperties: {
        borderRadius: 10,
        borderDashes: isDraftStatus ? [6, 4] : false,
      },
      borderWidth: isDraftStatus ? 2 : 1.5,
    }
  }

  function buildTeachesSkillEdge(moduleId: string, skillId: string): Edge {
    return {
      id: `teaches-skill-${moduleId}-${skillId}`,
      from: moduleId,
      to: skillId,
      label: formatRelationshipLabel('TEACHES_SKILL'),
      title: 'Teaches Skill: Learning Module teaches Micro-skill',
      font: { size: 8, color: '#0E7490', strokeWidth: 0, align: 'horizontal' },
      color: { color: '#67E8F9', highlight: '#0891B2', hover: '#0E7490' },
      arrows: { to: { enabled: true, scaleFactor: 0.65 } },
      width: 1.5,
      dashes: false,
    }
  }

  const getNodeTheme = React.useCallback((n: PlaygroundCustomNode, isCompact: boolean) => {
    const style = ontologyNodeStyle(n.nodeType, n.levelName || n.code || n.id, n.name, isCompact)
    return {
      color: style.color,
      fontColor: typeof style.font === 'object' ? style.font.color : undefined,
      fontSize: typeof style.font === 'object' ? style.font.size : undefined,
      label: style.label,
      margin: style.margin,
      widthConstraint: style.widthConstraint,
    }
  }, [])

  function getEdgeTheme(e: Edge) {
    const idStr = String(e.id || '')
    if (idStr.startsWith('has-level-')) {
      return {
        color: { color: '#818CF8', highlight: '#4F46E5', hover: '#4338CA' },
        activeColor: { color: '#4F46E5', highlight: '#4F46E5', hover: '#4338CA' },
        width: 1.5,
        activeWidth: 2,
      }
    }
    if (idStr.startsWith('requires-comp-') || idStr.startsWith('has-comp-')) {
      return {
        color: { color: '#C084FC', highlight: '#9333EA', hover: '#7E22CE' },
        activeColor: { color: '#9333EA', highlight: '#9333EA', hover: '#7E22CE' },
        width: 1.5,
        activeWidth: 2,
      }
    }
    if (idStr.startsWith('requires-skill-')) {
      return {
        color: { color: '#CBD5E1', highlight: '#64748B', hover: '#475569' },
        activeColor: { color: '#64748B', highlight: '#64748B', hover: '#475569' },
        width: 1,
        activeWidth: 1.5,
      }
    }
    if (idStr.startsWith('has-skill-')) {
      return {
        color: { color: '#86EFAC', highlight: '#16A34A', hover: '#15803D' },
        activeColor: { color: '#16A34A', highlight: '#16A34A', hover: '#15803D' },
        width: 1.5,
        activeWidth: 2,
      }
    }
    if (idStr.startsWith('teaches-skill-')) {
      return {
        color: { color: '#67E8F9', highlight: '#0891B2', hover: '#0E7490' },
        activeColor: { color: '#0891B2', highlight: '#0891B2', hover: '#0E7490' },
        width: 1.5,
        activeWidth: 2,
      }
    }
    if (idStr.startsWith('prereq-')) {
      return {
        color: { color: '#F87171', highlight: '#DC2626', hover: '#DC2626' },
        activeColor: { color: '#DC2626', highlight: '#DC2626', hover: '#DC2626' },
        width: 2,
        activeWidth: 2.5,
      }
    }
    return {
      color: { color: '#94A3B8', highlight: '#EA580C', hover: '#64748B' },
      activeColor: { color: '#EA580C', highlight: '#EA580C', hover: '#EA580C' },
      width: 1.5,
      activeWidth: 2,
    }
  }

  // Level-of-Detail (LOD): Semantic Zooming updates node labels
  const applyLOD = React.useCallback((isCompact: boolean) => {
    const all = nodesDataSetRef.current.get()
    const updates = all.map((n) => {
      const theme = getNodeTheme(n, isCompact)
      return {
        id: n.id,
        label: theme.label,
        font: {
          size: theme.fontSize,
          multi: 'html' as const,
          face: 'IBM Plex Sans, sans-serif',
          color: theme.fontColor,
        },
        margin: theme.margin,
        widthConstraint: theme.widthConstraint,
      }
    })
    nodesDataSetRef.current.update(updates)
  }, [getNodeTheme])

  // Neighbor Dimming on Selection / Focus
  const applyNeighborDimming = React.useCallback((activeId: string) => {
    if (!networkRef.current) return
    const connectedNodeIds = new Set(networkRef.current.getConnectedNodes(activeId).map(String))
    connectedNodeIds.add(activeId)
    const connectedEdgeIds = new Set(networkRef.current.getConnectedEdges(activeId).map(String))

    const isCompact = isCompactViewRef.current
    const allNodes = nodesDataSetRef.current.get()
    const nodeUpdates = allNodes.map((n) => {
      const isConnected = connectedNodeIds.has(n.id)
      const theme = getNodeTheme(n, isCompact)
      const isHidden = (n as { hidden?: boolean }).hidden ?? false
      if (isConnected) {
        return {
          id: n.id,
          hidden: isHidden,
          opacity: 1,
          color: theme.color,
          font: {
            color: theme.fontColor,
            size: theme.fontSize,
            multi: 'html' as const,
            face: 'IBM Plex Sans, sans-serif',
          },
        }
      } else {
        return {
          id: n.id,
          hidden: isHidden,
          opacity: 0.15,
          color: {
            background: 'rgba(248, 250, 252, 0.4)',
            border: 'rgba(203, 213, 225, 0.4)',
            highlight: { background: 'rgba(248, 250, 252, 0.4)', border: 'rgba(203, 213, 225, 0.4)' },
            hover: { background: 'rgba(248, 250, 252, 0.4)', border: 'rgba(203, 213, 225, 0.4)' },
          },
          font: {
            color: 'rgba(148, 163, 184, 0.35)',
            size: theme.fontSize,
            multi: 'html' as const,
            face: 'IBM Plex Sans, sans-serif',
          },
        }
      }
    })
    nodesDataSetRef.current.update(nodeUpdates)

    const allEdges = edgesDataSetRef.current.get()
    const edgeUpdates = allEdges.map((e) => {
      const isConnected = connectedEdgeIds.has(String(e.id))
      const edgeTheme = getEdgeTheme(e)
      if (isConnected) {
        return {
          id: e.id,
          color: {
            ...edgeTheme.activeColor,
            opacity: 1,
          },
          width: edgeTheme.activeWidth,
        }
      } else {
        return {
          id: e.id,
          color: {
            color: '#CBD5E1',
            opacity: 0.1,
          },
          width: 1,
        }
      }
    })
    edgesDataSetRef.current.update(edgeUpdates)
  }, [getNodeTheme])

  const clearNeighborDimming = React.useCallback(() => {
    const isCompact = isCompactViewRef.current
    const allNodes = nodesDataSetRef.current.get()
    const nodeUpdates = allNodes.map((n) => {
      const theme = getNodeTheme(n, isCompact)
      return {
        id: n.id,
        hidden: (n as { hidden?: boolean }).hidden ?? false,
        opacity: 1,
        color: theme.color,
        font: {
          color: theme.fontColor,
          size: theme.fontSize,
          multi: 'html' as const,
          face: 'IBM Plex Sans, sans-serif',
        },
      }
    })
    nodesDataSetRef.current.update(nodeUpdates)

    const allEdges = edgesDataSetRef.current.get()
    const edgeUpdates = allEdges.map((e) => {
      const edgeTheme = getEdgeTheme(e)
      return {
        id: e.id,
        color: {
          ...edgeTheme.color,
          opacity: 1,
        },
        width: edgeTheme.width,
      }
    })
    edgesDataSetRef.current.update(edgeUpdates)
  }, [getNodeTheme])

  // Anti-collision: Ensure nodes cannot overlap each other
  const resolveNoOverlap = React.useCallback(
    (
      targetId: string,
      targetPos: { x: number; y: number },
      allPositions?: Record<string, { x: number; y: number }>
    ): { x: number; y: number } => {
      const positions = allPositions || (networkRef.current ? networkRef.current.getPositions() : {})
      const nodes = canvasNodesRef.current
      const targetNode = nodes.find((n) => n.id === targetId)
      const targetIsComp = targetNode?.nodeType === 'competency'

      let currentX = targetPos.x
      let currentY = targetPos.y

      // Run relaxation passes to resolve collisions against all neighboring nodes
      for (let pass = 0; pass < 6; pass++) {
        let hadCollision = false

        for (const otherNode of nodes) {
          if (otherNode.id === targetId) continue
          const otherPos = positions[otherNode.id]
          if (!otherPos) continue

          const otherIsComp = otherNode.nodeType === 'competency'
          // Elliptical safe clearance: width & height based on node bounding box
          const safeW = targetIsComp && otherIsComp ? 230 : targetIsComp || otherIsComp ? 200 : 180
          const safeH = targetIsComp && otherIsComp ? 85 : targetIsComp || otherIsComp ? 75 : 65

          let dx = currentX - otherPos.x
          let dy = currentY - otherPos.y

          if (dx === 0 && dy === 0) {
            dx = 15
            dy = 15
          }

          const normDistSq = (dx * dx) / (safeW * safeW) + (dy * dy) / (safeH * safeH)

          if (normDistSq < 1.0) {
            hadCollision = true
            const normDist = Math.sqrt(normDistSq)
            const penetration = Math.max(1.06 / Math.max(normDist, 0.05), 1.06)
            currentX = Math.round(otherPos.x + dx * penetration)
            currentY = Math.round(otherPos.y + dy * penetration)
          }
        }

        if (!hadCollision) break
      }

      return { x: currentX, y: currentY }
    },
    []
  )

  // Find nearest clear slot on canvas that does not overlap any existing node
  const findClearSlot = React.useCallback(
    (
      basePos: { x: number; y: number },
      nodeType: 'targetRole' | 'level' | 'competency' | 'skill' | 'module'
    ): { x: number; y: number } => {
      const positions = networkRef.current ? networkRef.current.getPositions() : {}
      const existing = canvasNodesRef.current
      if (existing.length === 0) return basePos

      const isComp = nodeType === 'competency' || nodeType === 'targetRole' || nodeType === 'level'

      const isCollisionFree = (candidate: { x: number; y: number }) => {
        for (const other of existing) {
          const otherPos = positions[other.id] || { x: other.x ?? 0, y: other.y ?? 0 }
          const otherIsComp = other.nodeType === 'competency'
          const safeW = isComp && otherIsComp ? 230 : isComp || otherIsComp ? 200 : 180
          const safeH = isComp && otherIsComp ? 85 : isComp || otherIsComp ? 75 : 65

          const dx = candidate.x - otherPos.x
          const dy = candidate.y - otherPos.y
          const normDistSq = (dx * dx) / (safeW * safeW) + (dy * dy) / (safeH * safeH)
          if (normDistSq < 1.0) return false
        }
        return true
      }

      if (isCollisionFree(basePos)) return basePos

      // Spiral outward to find the nearest non-overlapping slot
      for (let ring = 1; ring <= 15; ring++) {
        const stepRadius = ring * 140
        const steps = Math.max(6 * ring, 8)
        for (let i = 0; i < steps; i++) {
          const angle = (i / steps) * 2 * Math.PI
          const candidate = {
            x: Math.round(basePos.x + stepRadius * 1.4 * Math.cos(angle)),
            y: Math.round(basePos.y + stepRadius * 0.7 * Math.sin(angle)),
          }
          if (isCollisionFree(candidate)) {
            return candidate
          }
        }
      }

      return basePos
    },
    []
  )

  const addDraftNodeToCanvas = (
    type: 'competency' | 'skill',
    canvasPos?: { x: number; y: number }
  ) => {
    if (isCreatingDraftNode) return
    setIsCreatingDraftNode(true)
    const code = generateDraftNodeCode(type)
    const slot = findClearSlot(canvasPos || { x: 0, y: 0 }, type)
    const changeId = generateLocalScopedId('chg')

    try {
      let stagedNode: PlaygroundCustomNode
      if (type === 'competency') {
        const tempId = `local-comp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        const defaultName = copy('New Competency', 'Competency mới')
        const change: StagedGraphChange = {
          changeId,
          kind: 'create_competency',
          tempId,
          data: {
            id: tempId,
            code,
            name: defaultName,
            description: '',
            status: 'DRAFT',
            skillIds: [],
            departmentId: defaultDepartmentId || undefined,
            departmentName: defaultDepartmentName || undefined,
            jobPositionCode: defaultJobPositionCode || undefined,
            jobPositionTitle: defaultJobPositionTitle || undefined,
          },
        }
        updateStagedChanges((prev) => [...prev, change])
        stagedNode = buildCompetencyNode(
          {
            id: tempId,
            code,
            name: defaultName,
            description: '',
            status: 'DRAFT',
            skillIds: [],
            departmentId: defaultDepartmentId || undefined,
            departmentName: defaultDepartmentName || undefined,
            jobPositionCode: defaultJobPositionCode || undefined,
            jobPositionTitle: defaultJobPositionTitle || undefined,
          },
          slot
        )
        toast({
          title: copy('Competency Staged Locally', 'Đã tạo Competency tạm thời'),
          description: copy(
            `${code} — ${defaultName}. Click Save Changes to persist.`,
            `${code} — ${defaultName}. Nhấn Lưu thay đổi để ghi vào hệ thống.`
          ),
          variant: 'success',
        })
      } else {
        const tempId = generateLocalScopedId('local-skill')
        const defaultName = copy('New Micro-skill', 'Micro-skill mới')
        const emptyProv: ProvisionForm = provisionForm()
        const change: StagedGraphChange = {
          changeId,
          kind: 'create_skill',
          tempId,
          data: {
            id: tempId,
            code,
            name: defaultName,
            description: '',
            status: 'DRAFT',
            provision: emptyProv,
            departmentId: defaultDepartmentId || undefined,
            departmentName: defaultDepartmentName || undefined,
            jobPositionCode: defaultJobPositionCode || undefined,
            jobPositionTitle: defaultJobPositionTitle || undefined,
          },
        }
        updateStagedChanges((prev) => [...prev, change])
        stagedNode = {
          ...buildSkillNode(
            {
              id: tempId,
              code,
              name: defaultName,
              description: '',
              status: 'DRAFT',
            },
            slot
          ),
          provision: emptyProv,
        }
        toast({
          title: copy('Micro-skill Staged Locally', 'Đã tạo Micro-skill tạm thời'),
          description: copy(
            `${code} — ${defaultName}. Click Save Changes to persist.`,
            `${code} — ${defaultName}. Nhấn Lưu thay đổi để ghi vào hệ thống.`
          ),
          variant: 'success',
        })
      }

      nodesDataSetRef.current.add(stagedNode)
      setCanvasNodes((prev) => [...prev, stagedNode])
      setSelectedNode(stagedNode)
      setSelectedEdge(null)
      setIsChangesPanelOpen(false)
      setRightSidebarTab('edit')
      networkRef.current?.selectNodes([stagedNode.id])
    } finally {
      setIsCreatingDraftNode(false)
    }
  }

  const duplicateNodeToCanvas = (sourceNode: PlaygroundCustomNode) => {
    if (sourceNode.nodeType !== 'competency' && sourceNode.nodeType !== 'skill') return
    const type = sourceNode.nodeType
    const existingCodes = new Set<string>([
      ...effectiveCatalogRef.current.competencies.map((c) => (c.code || '').toUpperCase()),
      ...effectiveCatalogRef.current.microSkills.map((s) => (s.code || '').toUpperCase()),
      ...canvasNodesRef.current.map((n) => (n.code || '').toUpperCase()),
    ])
    let code = generateDraftNodeCode(type)
    while (existingCodes.has(code.toUpperCase())) {
      code = generateDraftNodeCode(type)
    }

    const basePos = networkRef.current?.getPosition(sourceNode.id) || {
      x: sourceNode.x ?? 0,
      y: sourceNode.y ?? 0,
    }
    const slot = findClearSlot({ x: basePos.x + 90, y: basePos.y + 60 }, type)
    const changeId = generateLocalScopedId('chg')

    if (type === 'competency') {
      const base = effectiveCatalogRef.current.competencies.find((c) => c.id === sourceNode.id)
      const tempId = generateLocalScopedId('local-comp')
      const dupName = `${(base?.name || sourceNode.name || copy('Competency', 'Competency')).trim()} - Copy`
      const dupDesc = base?.description ?? sourceNode.definition ?? ''
      const dupStatus: 'ACTIVE' | 'DRAFT' = base?.status === 'ACTIVE' ? 'ACTIVE' : 'DRAFT'
      const dupSkillIds = [...(base?.skillIds || [])]
      const deptId = base?.departmentId || defaultDepartmentId || undefined
      const deptName = base?.departmentName || defaultDepartmentName || undefined
      const jobCode = base?.jobPositionCode || defaultJobPositionCode || undefined
      const jobTitle = base?.jobPositionTitle || defaultJobPositionTitle || undefined

      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId,
          kind: 'create_competency',
          tempId,
          data: {
            id: tempId,
            code,
            name: dupName,
            description: dupDesc,
            status: dupStatus,
            skillIds: dupSkillIds,
            departmentId: deptId,
            departmentName: deptName,
            jobPositionCode: jobCode,
            jobPositionTitle: jobTitle,
          },
        },
      ])

      const dupNode = buildCompetencyNode(
        {
          id: tempId,
          code,
          name: dupName,
          description: dupDesc,
          status: dupStatus,
          skillIds: dupSkillIds,
          departmentId: deptId,
          departmentName: deptName,
          jobPositionCode: jobCode,
          jobPositionTitle: jobTitle,
        },
        slot
      )
      nodesDataSetRef.current.add(dupNode)
      setCanvasNodes((prev) => [...prev, dupNode])

      const visibleSkillIds = new Set(
        canvasNodesRef.current.filter((n) => n.nodeType === 'skill').map((n) => n.id)
      )
      const newEdges: Edge[] = []
      dupSkillIds.forEach((sid) => {
        if (visibleSkillIds.has(sid)) {
          const edge = buildHasSkillEdge(tempId, sid)
          edgesDataSetRef.current.update(edge)
          newEdges.push(edge)
        }
      })
      if (newEdges.length > 0) {
        setCanvasEdges((prev) => [
          ...prev.filter((e) => !newEdges.some((ne) => ne.id === e.id)),
          ...newEdges,
        ])
      }

      setSelectedNode(dupNode)
      setSelectedEdge(null)
      setIsChangesPanelOpen(false)
      setRightSidebarTab('edit')
      networkRef.current?.selectNodes([dupNode.id])
      toast({
        title: copy('Competency Duplicated (Staged)', 'Đã nhân bản Competency (tạm thời)'),
        description: `${code} — ${dupName}`,
        variant: 'success',
      })
    } else {
      const base = effectiveCatalogRef.current.microSkills.find((s) => s.id === sourceNode.id) as
        | (MicroSkillModel & {
            departmentId?: string
            departmentName?: string
            jobPositionCode?: string
            jobPositionTitle?: string
          })
        | undefined
      const tempId = generateLocalScopedId('local-skill')
      const dupName = `${(base?.name || sourceNode.name || copy('Micro-skill', 'Micro-skill')).trim()} - Copy`
      const dupDesc = base?.description ?? sourceNode.definition ?? ''
      const dupProvision: ProvisionForm =
        sourceNode.provision || provisionForm(skillDefinitionsRef.current[sourceNode.id])
      const deptId = base?.departmentId || defaultDepartmentId || undefined
      const deptName = base?.departmentName || defaultDepartmentName || undefined
      const jobCode = base?.jobPositionCode || defaultJobPositionCode || undefined
      const jobTitle = base?.jobPositionTitle || defaultJobPositionTitle || undefined

      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId,
          kind: 'create_skill',
          tempId,
          data: {
            id: tempId,
            code,
            name: dupName,
            description: dupDesc,
            status: 'DRAFT',
            provision: dupProvision,
            departmentId: deptId,
            departmentName: deptName,
            jobPositionCode: jobCode,
            jobPositionTitle: jobTitle,
          },
        },
      ])

      const dupNode: PlaygroundCustomNode = {
        ...buildSkillNode(
          {
            id: tempId,
            code,
            name: dupName,
            description: dupDesc,
            status: 'DRAFT',
          },
          slot
        ),
        provision: dupProvision,
      }
      nodesDataSetRef.current.add(dupNode)
      setCanvasNodes((prev) => [...prev, dupNode])
      setSelectedNode(dupNode)
      setSelectedEdge(null)
      setIsChangesPanelOpen(false)
      setRightSidebarTab('edit')
      networkRef.current?.selectNodes([dupNode.id])
      toast({
        title: copy('Micro-skill Duplicated (Staged)', 'Đã nhân bản Micro-skill (tạm thời)'),
        description: `${code} — ${dupName}`,
        variant: 'success',
      })
    }
  }

  // Track expanded neighbor node IDs per root node so double-click toggles show/hide
  const expandedNeighborsMapRef = React.useRef<Map<string, string[]>>(new Map())

  // Toggle Neighbors (Expand if hidden, Hide all neighbors if already showing)
  const handleExpandNeighbors = React.useCallback((nodeId: string) => {
    const current = canvasNodesRef.current.find((n) => n.id === nodeId)
    if (!current) return

    const hideNeighbors = (candidateIds: string[]) => {
      const nodeById = new Map(canvasNodesRef.current.map((n) => [String(n.id), n]))
      const allEdges = edgesDataSetRef.current ? edgesDataSetRef.current.get() : canvasEdgesRef.current

      const getConnectedOtherIds = (targetId: string) => {
        const res: string[] = []
        allEdges.forEach((e) => {
          const from = String(e.from)
          const to = String(e.to)
          if (from === targetId && to !== targetId) res.push(to)
          else if (to === targetId && from !== targetId) res.push(from)
        })
        return res
      }

      // Allowed node types to hide based on the hierarchy of the clicked node
      const allowedTypesForRoot: Record<PlaygroundCustomNode['nodeType'], PlaygroundCustomNode['nodeType'][]> = {
        targetRole: ['level', 'competency', 'skill', 'module'],
        level: ['competency', 'skill', 'module'],
        competency: ['skill', 'module'],
        skill: ['skill', 'competency', 'module'],
        module: ['skill'],
      }
      const allowedSet = new Set(allowedTypesForRoot[current.nodeType] || [])

      // Expand candidates downward through the hierarchy so Target Role & Level hide their full subtree
      const expandedCandidates = new Set(candidateIds.filter((id) => id !== nodeId && nodeById.has(id)))
      if (current.nodeType === 'targetRole') {
        const queue = Array.from(expandedCandidates)
        while (queue.length > 0) {
          const cid = queue.shift()!
          const cn = nodeById.get(cid)
          if (!cn) continue
          const childTypes: PlaygroundCustomNode['nodeType'][] =
            cn.nodeType === 'level'
              ? ['competency', 'skill']
              : cn.nodeType === 'competency'
              ? ['skill']
              : cn.nodeType === 'skill'
              ? ['module']
              : []
          if (childTypes.length === 0) continue
          getConnectedOtherIds(cid).forEach((otherId) => {
            const on = nodeById.get(otherId)
            if (on && childTypes.includes(on.nodeType) && !expandedCandidates.has(otherId) && otherId !== nodeId) {
              expandedCandidates.add(otherId)
              queue.push(otherId)
            }
          })
        }
      } else if (current.nodeType === 'level') {
        const queue = Array.from(expandedCandidates)
        while (queue.length > 0) {
          const cid = queue.shift()!
          const cn = nodeById.get(cid)
          if (!cn) continue
          const childTypes: PlaygroundCustomNode['nodeType'][] =
            cn.nodeType === 'competency'
              ? ['skill']
              : cn.nodeType === 'skill'
              ? ['module']
              : []
          if (childTypes.length === 0) continue
          getConnectedOtherIds(cid).forEach((otherId) => {
            const on = nodeById.get(otherId)
            if (on && childTypes.includes(on.nodeType) && !expandedCandidates.has(otherId) && otherId !== nodeId) {
              expandedCandidates.add(otherId)
              queue.push(otherId)
            }
          })
        }
      } else if (current.nodeType === 'competency') {
        Array.from(expandedCandidates).forEach((cid) => {
          const cn = nodeById.get(cid)
          if (cn?.nodeType === 'skill') {
            getConnectedOtherIds(cid).forEach((otherId) => {
              if (nodeById.get(otherId)?.nodeType === 'module') {
                expandedCandidates.add(otherId)
              }
            })
          }
        })
      }

      // Iteratively prune any candidate that is still anchored by a surviving node outside the removal set
      const removalSet = new Set(
        Array.from(expandedCandidates).filter((id) => {
          const n = nodeById.get(id)
          return Boolean(n && allowedSet.has(n.nodeType))
        })
      )

      let changed = true
      while (changed) {
        changed = false
        for (const id of Array.from(removalSet)) {
          const n = nodeById.get(id)
          if (!n) {
            removalSet.delete(id)
            changed = true
            continue
          }
          const connectedIds = getConnectedOtherIds(id)
          let keep = false

          if (current.nodeType === 'targetRole') {
            // Keep competency/skill/module if attached to another visible level or competency NOT in removalSet
            if (n.nodeType === 'competency') {
              keep = connectedIds.some((oid) => {
                const on = nodeById.get(oid)
                return on && on.nodeType === 'level' && !removalSet.has(oid)
              })
            } else if (n.nodeType === 'skill') {
              keep = connectedIds.some((oid) => {
                const on = nodeById.get(oid)
                return on && (on.nodeType === 'level' || on.nodeType === 'competency') && !removalSet.has(oid)
              })
            } else if (n.nodeType === 'module') {
              keep = connectedIds.some((oid) => {
                const on = nodeById.get(oid)
                return on && on.nodeType === 'skill' && !removalSet.has(oid)
              })
            }
          } else if (current.nodeType === 'level') {
            if (n.nodeType === 'competency') {
              keep = connectedIds.some((oid) => {
                const on = nodeById.get(oid)
                return on && on.nodeType === 'level' && oid !== nodeId
              })
            } else if (n.nodeType === 'skill') {
              keep = connectedIds.some((oid) => {
                const on = nodeById.get(oid)
                if (!on) return false
                if (on.nodeType === 'level' && oid !== nodeId) return true
                if (on.nodeType === 'competency' && !removalSet.has(oid)) return true
                return false
              })
            } else if (n.nodeType === 'module') {
              keep = connectedIds.some((oid) => {
                const on = nodeById.get(oid)
                return on && on.nodeType === 'skill' && !removalSet.has(oid)
              })
            }
          } else if (current.nodeType === 'competency') {
            keep = connectedIds.some((oid) => {
              const on = nodeById.get(oid)
              if (!on) return false
              if (on.nodeType === 'level') return true
              if (on.nodeType === 'competency' && oid !== nodeId) return true
              if (n.nodeType === 'module' && on.nodeType === 'skill' && !removalSet.has(oid)) return true
              return false
            })
          } else if (current.nodeType === 'skill') {
            if (n.nodeType === 'competency') {
              keep = connectedIds.some((oid) => nodeById.get(oid)?.nodeType === 'level')
            }
          } else if (current.nodeType === 'module') {
            keep = connectedIds.some((oid) => {
              const on = nodeById.get(oid)
              if (!on) return false
              return on.nodeType === 'competency' || on.nodeType === 'level' || (on.nodeType === 'module' && oid !== nodeId)
            })
          }

          if (keep) {
            removalSet.delete(id)
            changed = true
          }
        }
      }

      const toRemove = Array.from(removalSet)

      expandedNeighborsMapRef.current.delete(nodeId)
      if (toRemove.length === 0) return false
      const removeSet = new Set(toRemove)
      const edgeIdsToRemove = allEdges
        .filter((e) => removeSet.has(String(e.from)) || removeSet.has(String(e.to)))
        .map((e) => String(e.id || ''))
        .filter(Boolean)
      nodesDataSetRef.current?.remove(toRemove)
      if (edgeIdsToRemove.length > 0) edgesDataSetRef.current?.remove(edgeIdsToRemove)
      const edgeRemoveSet = new Set(edgeIdsToRemove)
      setCanvasNodes((prev) => prev.filter((n) => !removeSet.has(String(n.id))))
      setCanvasEdges((prev) => prev.filter((e) => !edgeRemoveSet.has(String(e.id || ''))))
      toast({
        title: copy('Neighbors Hidden', 'Đã ẩn các nút lân cận'),
        description: copy(
          `Hid ${toRemove.length} connected node${toRemove.length === 1 ? '' : 's'} around ${current.code}.`,
          `Đã ẩn ${toRemove.length} nút liên kết với ${current.code}.`
        ),
        variant: 'default',
      })
      return true
    }

    if (expandedNeighborsMapRef.current.has(nodeId)) {
      const tracked = expandedNeighborsMapRef.current.get(nodeId) || []
      if (hideNeighbors(tracked)) return
    }

    const centerPos = networkRef.current?.getPosition(nodeId) || { x: 0, y: 0 }
    const existingNodeIds = new Set<string>([
      ...canvasNodesRef.current.map((n) => String(n.id)),
      ...(nodesDataSetRef.current ? nodesDataSetRef.current.getIds().map(String) : [])
    ])
    const existingEdgeIds = new Set<string>([
      ...canvasEdgesRef.current.map((e) => String(e.id || '')),
      ...(edgesDataSetRef.current ? edgesDataSetRef.current.getIds().map(String) : [])
    ])

    const nodesToAdd: PlaygroundCustomNode[] = []
    const edgesToAdd: Edge[] = []

    if (current.nodeType === 'targetRole') {
      const activeComp = getActiveCompany()
      const allRoles = effectiveCatalogRef.current.targetRoles
      const role =
        allRoles.find((r: TargetRoleModel) => r.id === current.id || r.code === current.code) ||
        activeComp?.targetRoles?.find((r: TargetRoleModel) => r.id === current.id || r.code === current.code)
      if (role) {
        // Find effective level competencies: if this role has empty mappings, inherit from predecessor in the same lineage
        const baseCode = (role.stableId || role.code || '').split('#')[0].trim().toUpperCase()
        const lineageRoleWithComps = allRoles.find((r: TargetRoleModel) => {
          const rBase = (r.stableId || r.code || '').split('#')[0].trim().toUpperCase()
          return rBase === baseCode && (
            (r.levelCompetencies && Object.values(r.levelCompetencies).some((list) => Array.isArray(list) && list.length > 0)) ||
            (r.competencyIds && r.competencyIds.length > 0)
          )
        })
        const effectiveLevelCompetencies = (
          role.levelCompetencies && Object.values(role.levelCompetencies).some((list) => Array.isArray(list) && list.length > 0)
        ) ? role.levelCompetencies : (lineageRoleWithComps?.levelCompetencies || {})

        const effectiveRoleCompIds = new Set<string>()
        Object.values(effectiveLevelCompetencies).flat().forEach((cid) => effectiveRoleCompIds.add(cid as string))
        if (effectiveRoleCompIds.size === 0) {
          ;(role.competencyIds || []).forEach((cid) => effectiveRoleCompIds.add(cid))
          ;(lineageRoleWithComps?.competencyIds || []).forEach((cid) => effectiveRoleCompIds.add(cid))
        }

        // Only include competencies strictly assigned to this role
        const relevantComps = effectiveCatalogRef.current.competencies.filter((c) =>
          effectiveRoleCompIds.has(c.id) || (c.code && effectiveRoleCompIds.has(c.code))
        )

        // Deduplicate relevantComps by ID
        const seenCompIds = new Set<string>()
        const uniqueRelevantComps = relevantComps.filter((c) => {
          if (!c?.id || seenCompIds.has(c.id)) return false
          seenCompIds.add(c.id)
          return true
        })

        const configuredLevels = Array.isArray(role.levels) && role.levels.length > 0 ? role.levels : []
        const levelNamesFromComps = Object.keys(effectiveLevelCompetencies)
        const levelNamesFromSkills = (role.skillTargets || []).map((st: SkillTargetConfig) => st.level).filter(Boolean) as string[]
        const combinedLevels = Array.from(new Set([...configuredLevels, ...levelNamesFromComps, ...levelNamesFromSkills]))
        const effectiveLevels = combinedLevels.length > 0 ? combinedLevels : ['Junior', 'Middle', 'Senior', 'Fresher']

        const levelSpacing = 230
        const totalWidth = (effectiveLevels.length - 1) * levelSpacing
        const startX = centerPos.x - totalWidth / 2
        const levelY = centerPos.y + 150

        const levelNodeMap: Record<string, PlaygroundCustomNode> = {}

        // 1. Build and position Level nodes
        effectiveLevels.forEach((lvl, lIdx) => {
          const rawPos = {
            x: Math.round(startX + lIdx * levelSpacing),
            y: levelY,
          }
          const pos = findClearSlot(rawPos, 'level')
          const lvlNode = buildLevelNode(role, lvl, pos)
          levelNodeMap[lvl.toLowerCase()] = lvlNode
          if (!existingNodeIds.has(lvlNode.id)) {
            nodesToAdd.push(lvlNode)
            existingNodeIds.add(lvlNode.id)
          }
          const levelEdge = buildHasLevelEdge(role.id, lvlNode.id)
          if (!existingEdgeIds.has(String(levelEdge.id))) {
            existingEdgeIds.add(String(levelEdge.id))
            edgesToAdd.push(levelEdge)
          }
        })

        // 2. Build and position Competency nodes in a clean multi-row grid (max 4 per row)
        const compStartY = levelY + 165
        const compCols = Math.min(4, Math.max(1, uniqueRelevantComps.length))
        const compSpacingX = 270
        const compRowGapY = 120
        const compRowsCount = Math.ceil(uniqueRelevantComps.length / compCols)
        const compNodeMap: Record<string, PlaygroundCustomNode> = {}

        uniqueRelevantComps.forEach((comp, cIdx) => {
          const row = Math.floor(cIdx / compCols)
          const col = cIdx % compCols
          const itemsInRow = row === compRowsCount - 1 ? uniqueRelevantComps.length - row * compCols : compCols
          const rowStartX = centerPos.x - ((itemsInRow - 1) * compSpacingX) / 2
          let compNode = canvasNodesRef.current.find((n) => n.id === comp.id) || nodesToAdd.find((n) => n.id === comp.id)
          if (!compNode && !existingNodeIds.has(comp.id)) {
            const rawCompPos = {
              x: Math.round(rowStartX + col * compSpacingX),
              y: compStartY + row * compRowGapY,
            }
            const compSlot = findClearSlot(rawCompPos, 'competency')
            compNode = buildCompetencyNode(comp, compSlot)
            nodesToAdd.push(compNode)
            existingNodeIds.add(comp.id)
          }
          if (compNode) {
            compNodeMap[comp.id] = compNode
            if (comp.code) compNodeMap[comp.code] = compNode
          }

          // Connect level(s) to this competency via HAS_COMPETENCY
          const assignedLevelNames = Object.entries(effectiveLevelCompetencies)
            .filter(([, compIds]) => Array.isArray(compIds) && (compIds.includes(comp.id) || (comp.code && compIds.includes(comp.code))))
            .map(([lvl]) => lvl)

          const targetLevelNames = assignedLevelNames.length > 0
            ? assignedLevelNames
            : (effectiveLevels.length > 0 ? [effectiveLevels[0]] : [])

          targetLevelNames.forEach((lvl) => {
            const lvlNode = levelNodeMap[lvl.toLowerCase()]
            if (lvlNode) {
              const reqEdge = buildRequiresCompetencyEdge(lvlNode.id, comp.id)
              if (!existingEdgeIds.has(String(reqEdge.id))) {
                existingEdgeIds.add(String(reqEdge.id))
                edgesToAdd.push(reqEdge)
              }
            }
          })
        })

        // 3. Build and position unique Micro-skill nodes in a clean multi-row grid grouped by parent competency
        const configuredSkillTargets = role.skillTargets || []
        const lastCompRowY = compStartY + Math.max(0, compRowsCount - 1) * compRowGapY
        const skillStartY = lastCompRowY + 170

        const uniqueSkillEntries: Array<{ skill: MicroSkillModel; parentComp?: CompetencyModel }> = []
        const seenSkillIds = new Set<string>()
        configuredSkillTargets.forEach((st: SkillTargetConfig) => {
          const targetSkill = effectiveCatalogRef.current.microSkills.find(
            (s) => s.id === st.skillId || s.code === st.skillCode || s.code === st.skillId
          )
          if (!targetSkill || seenSkillIds.has(targetSkill.id)) return
          seenSkillIds.add(targetSkill.id)
          const parentComp = uniqueRelevantComps.find(
            (c) =>
              c.skillIds?.includes(targetSkill.id) ||
              (targetSkill.code && c.skillIds?.includes(targetSkill.code))
          )
          uniqueSkillEntries.push({ skill: targetSkill, parentComp })
        })

        // Sort so skills belonging to the same competency sit adjacent in the grid
        uniqueSkillEntries.sort((a, b) => (a.parentComp?.code || '').localeCompare(b.parentComp?.code || ''))

        const skillCols = Math.min(4, Math.max(1, uniqueSkillEntries.length))
        const skillSpacingX = 270
        const skillRowGapY = 110
        const skillRowsCount = Math.ceil(uniqueSkillEntries.length / skillCols)

        const getKnowledgeTierRank = (m: LearningModuleDto): number => {
          const text = `${m.title || ''} ${m.contentType || ''} ${m.moduleType || ''}`.toUpperCase()
          if (text.includes('ADVANCED') || text.includes('ADVANCE')) return 0
          if (text.includes('INTERMEDIATE')) return 1
          if (text.includes('FOUNDATION')) return 2
          return 3
        }

        const skillPosMap = new Map<string, { x: number; y: number }>()
        uniqueSkillEntries.forEach(({ skill: targetSkill }, idx) => {
          const row = Math.floor(idx / skillCols)
          const col = idx % skillCols
          const itemsInRow = row === skillRowsCount - 1 ? uniqueSkillEntries.length - row * skillCols : skillCols
          const rowStartX = centerPos.x - ((itemsInRow - 1) * skillSpacingX) / 2
          const rowStaggerX = row % 2 === 1 && itemsInRow === skillCols ? Math.round(skillSpacingX / 2) : 0
          if (!existingNodeIds.has(targetSkill.id)) {
            const rawSkillPos = {
              x: Math.round(rowStartX + col * skillSpacingX + rowStaggerX),
              y: skillStartY + row * skillRowGapY,
            }
            const skillSlot = findClearSlot(rawSkillPos, 'skill')
            nodesToAdd.push(buildSkillNode(targetSkill, skillSlot))
            existingNodeIds.add(targetSkill.id)
            skillPosMap.set(targetSkill.id, skillSlot)
          } else {
            const existingCanvasSkill = canvasNodesRef.current.find((n) => n.id === targetSkill.id)
            skillPosMap.set(targetSkill.id, {
              x: Math.round(existingCanvasSkill?.x ?? rowStartX + col * skillSpacingX),
              y: Math.round(existingCanvasSkill?.y ?? skillStartY + row * skillRowGapY),
            })
          }
        })

        configuredSkillTargets.forEach((st: SkillTargetConfig) => {
          const targetSkill = effectiveCatalogRef.current.microSkills.find(
            (s) => s.id === st.skillId || s.code === st.skillCode || s.code === st.skillId
          )
          if (!targetSkill) return
          const parentComp = uniqueRelevantComps.find(
            (c) =>
              c.skillIds?.includes(targetSkill.id) ||
              (targetSkill.code && c.skillIds?.includes(targetSkill.code))
          )
          const parentCompNode = parentComp ? compNodeMap[parentComp.id] : null
          const targetLvlNode = st.level
            ? levelNodeMap[st.level.toLowerCase()]
            : (parentCompNode ? null : Object.values(levelNodeMap)[0])

          if (parentComp) {
            const hasSkillEdge = buildHasSkillEdge(parentComp.id, targetSkill.id)
            if (!existingEdgeIds.has(String(hasSkillEdge.id))) {
              existingEdgeIds.add(String(hasSkillEdge.id))
              edgesToAdd.push(hasSkillEdge)
            }
          }

          if (targetLvlNode) {
            const reqSkillEdge = buildRequiresSkillEdge(targetLvlNode.id, targetSkill.id, st.requiredKnowledgeLevels ?? [])
            if (!existingEdgeIds.has(String(reqSkillEdge.id))) {
              existingEdgeIds.add(String(reqSkillEdge.id))
              edgesToAdd.push(reqSkillEdge)
            }
          }
        })

        // 4. Module layer below the Micro-skill layer, grouped by Micro-skill column (Advanced -> Intermediate -> Foundation)
        const assignedModuleIds = new Set<string>(existingNodeIds)
        const skillModuleGroups: Array<{ skill: MicroSkillModel; modules: LearningModuleDto[] }> = []

        uniqueSkillEntries.forEach(({ skill: targetSkill }) => {
          const stack = effectiveCatalogRef.current.modules
            .filter(
              (m) =>
                !assignedModuleIds.has(m.id) &&
                (m.teachesSkillIds || []).some(
                  (sId) => sId === targetSkill.id || (targetSkill.code && sId === targetSkill.code)
                )
            )
            .sort((a, b) => {
              const rankDiff = getKnowledgeTierRank(a) - getKnowledgeTierRank(b)
              return rankDiff !== 0 ? rankDiff : (a.title || '').localeCompare(b.title || '')
            })
          if (stack.length > 0) {
            stack.forEach((m) => assignedModuleIds.add(m.id))
            skillModuleGroups.push({ skill: targetSkill, modules: stack })
          }
        })

        const lastSkillRowY = skillStartY + Math.max(0, skillRowsCount - 1) * skillRowGapY
        const modStartY = lastSkillRowY + 150
        const modSpacingX = 270
        const modRowGapY = 115
        const zigzagStepY = 95

        // Order module columns left-to-right by their parent Micro-skill's X coordinate to minimize crossing edges
        skillModuleGroups.sort((a, b) => {
          const ax = skillPosMap.get(a.skill.id)?.x ?? 0
          const bx = skillPosMap.get(b.skill.id)?.x ?? 0
          return ax - bx
        })

        const modGroupStartX = centerPos.x - ((skillModuleGroups.length - 1) * modSpacingX) / 2

        skillModuleGroups.forEach(({ skill: targetSkill, modules: stack }, groupIdx) => {
          const groupX =
            skillRowsCount === 1 && skillPosMap.has(targetSkill.id)
              ? skillPosMap.get(targetSkill.id)!.x
              : Math.round(modGroupStartX + groupIdx * modSpacingX)
          const zigzagOffsetY = (groupIdx % 2) * zigzagStepY

          stack.forEach((m, stackIdx) => {
            if (!existingNodeIds.has(m.id)) {
              const rawModPos = {
                x: groupX,
                y: modStartY + zigzagOffsetY + stackIdx * modRowGapY,
              }
              const modSlot = findClearSlot(rawModPos, 'module')
              nodesToAdd.push(buildModuleNode(m, modSlot))
              existingNodeIds.add(m.id)
            }
          })
        })
      }
    } else if (current.nodeType === 'level') {
      const roleId = current.targetRoleId
      const allRoles = effectiveCatalogRef.current.targetRoles
      const role = allRoles.find((r) => r.id === roleId)
      if (role && current.levelName) {
        const baseCode = (role.stableId || role.code || '').split('#')[0].trim().toUpperCase()
        const lineageRole = allRoles.find((r: TargetRoleModel) => {
          const rBase = (r.stableId || r.code || '').split('#')[0].trim().toUpperCase()
          return rBase === baseCode && r.levelCompetencies?.[current.levelName!]?.length
        })
        const lvlComps = (role.levelCompetencies?.[current.levelName] && role.levelCompetencies[current.levelName].length > 0)
          ? role.levelCompetencies[current.levelName]
          : (lineageRole?.levelCompetencies?.[current.levelName] || [])

        const matchingComps = effectiveCatalogRef.current.competencies.filter((c) =>
          lvlComps.includes(c.id) || (c.code && lvlComps.includes(c.code))
        )
        matchingComps.forEach((comp, idx) => {
          if (!existingNodeIds.has(comp.id)) {
            const angle = (idx / Math.max(matchingComps.length, 1)) * 2 * Math.PI
            const pos = findClearSlot({
              x: Math.round(centerPos.x + 220 * Math.cos(angle)),
              y: Math.round(centerPos.y + 220 * Math.sin(angle)),
            }, 'competency')
            nodesToAdd.push(buildCompetencyNode(comp, pos))
            existingNodeIds.add(comp.id)
          }
          const reqEdge = buildRequiresCompetencyEdge(current.id, comp.id)
          if (!existingEdgeIds.has(String(reqEdge.id || ''))) {
            existingEdgeIds.add(String(reqEdge.id || ''))
            edgesToAdd.push(reqEdge)
          }
        })

        // Also expand/connect required skills from role.skillTargets for this level
        const matchingSkills = (role.skillTargets || []).filter(
          (st: SkillTargetConfig) => st.level?.toLowerCase() === current.levelName!.toLowerCase()
        )
        matchingSkills.forEach((st, idx) => {
          const s = microSkillsRef.current.find(
            (sk) => sk.id === st.skillId || sk.code === st.skillCode || sk.code === st.skillId
          )
          if (s) {
            if (!existingNodeIds.has(s.id)) {
              const angle = ((matchingComps.length + idx) / Math.max(matchingComps.length + matchingSkills.length, 1)) * 2 * Math.PI
              const pos = findClearSlot({
                x: Math.round(centerPos.x + 280 * Math.cos(angle)),
                y: Math.round(centerPos.y + 280 * Math.sin(angle)),
              }, 'skill')
              nodesToAdd.push(buildSkillNode(s, pos))
              existingNodeIds.add(s.id)
            }
            const reqSkillEdge = buildRequiresSkillEdge(current.id, s.id, st.requiredKnowledgeLevels ?? [])
            if (!existingEdgeIds.has(String(reqSkillEdge.id || ''))) {
              existingEdgeIds.add(String(reqSkillEdge.id || ''))
              edgesToAdd.push(reqSkillEdge)
            }
          }
        })
      }
    
    } else if (current.nodeType === 'competency') {
      const comp = effectiveCatalogRef.current.competencies.find((c) => c.id === current.id)
      if (comp) {
        const memberSkillIds = comp.skillIds || []
        const missingSkills = effectiveCatalogRef.current.microSkills.filter(
          (s) => (memberSkillIds.includes(s.id) || memberSkillIds.includes(s.code)) && !existingNodeIds.has(s.id)
        )

        const radius = Math.max(220, Math.round(missingSkills.length * 35))
        missingSkills.forEach((s, idx) => {
          const angle = (idx / Math.max(missingSkills.length, 1)) * 2 * Math.PI
          const rawPos = {
            x: Math.round(centerPos.x + radius * Math.cos(angle)),
            y: Math.round(centerPos.y + radius * Math.sin(angle)),
          }
          const pos = findClearSlot(rawPos, 'skill')
          nodesToAdd.push(buildSkillNode(s, pos))
          existingNodeIds.add(s.id)
        })
      }
    } else if (current.nodeType === 'module') {
      const mod = effectiveCatalogRef.current.modules.find((m) => m.id === current.id || m.code === current.code)
      if (mod) {
        const teachesIds = mod.teachesSkillIds || []
        const missingSkills = effectiveCatalogRef.current.microSkills.filter(
          (s) => (teachesIds.includes(s.id) || teachesIds.includes(s.code)) && !existingNodeIds.has(s.id)
        )
        const radius = Math.max(220, Math.round(missingSkills.length * 35))
        missingSkills.forEach((s, idx) => {
          const angle = (idx / Math.max(missingSkills.length, 1)) * 2 * Math.PI
          const rawPos = {
            x: Math.round(centerPos.x + radius * Math.cos(angle)),
            y: Math.round(centerPos.y + radius * Math.sin(angle)),
          }
          const pos = findClearSlot(rawPos, 'skill')
          nodesToAdd.push(buildSkillNode(s, pos))
          existingNodeIds.add(s.id)
        })
      }
    } else {
      // MicroSkill: find parent competencies, prerequisite skills, & teaching modules
      const parentComps = effectiveCatalogRef.current.competencies.filter(
        (c) => (c.skillIds || []).includes(current.id) || (c.skillIds || []).includes(current.code)
      )
      const missingComps = parentComps.filter((c) => !existingNodeIds.has(c.id))

      const prereqSkillIds = new Set<string>()
      effectiveCatalogRef.current.prerequisites.forEach((p) => {
        if (p.sourceSkillId === current.id || p.sourceSkillCode === current.code) {
          if (p.targetSkillId && !existingNodeIds.has(p.targetSkillId)) prereqSkillIds.add(p.targetSkillId)
        }
        if (p.targetSkillId === current.id || p.targetSkillCode === current.code) {
          if (p.sourceSkillId && !existingNodeIds.has(p.sourceSkillId)) prereqSkillIds.add(p.sourceSkillId)
        }
      })
      const missingPrereqSkills = effectiveCatalogRef.current.microSkills.filter(
        (s) => prereqSkillIds.has(s.id) && !existingNodeIds.has(s.id)
      )
      const missingModules = effectiveCatalogRef.current.modules.filter(
        (m) =>
          !existingNodeIds.has(m.id) &&
          ((m.teachesSkillIds || []).includes(current.id) || (m.teachesSkillIds || []).includes(current.code))
      )

      const totalMissing = missingComps.length + missingPrereqSkills.length + missingModules.length
      let count = 0
      const radius = Math.max(240, Math.round(totalMissing * 35))

      missingComps.forEach((c) => {
        const angle = (count / Math.max(totalMissing, 1)) * 2 * Math.PI
        count++
        const rawPos = {
          x: Math.round(centerPos.x + radius * Math.cos(angle)),
          y: Math.round(centerPos.y + radius * Math.sin(angle)),
        }
        const pos = findClearSlot(rawPos, 'competency')
        nodesToAdd.push(buildCompetencyNode(c, pos))
        existingNodeIds.add(c.id)
      })

      missingPrereqSkills.forEach((s) => {
        const angle = (count / Math.max(totalMissing, 1)) * 2 * Math.PI
        count++
        const rawPos = {
          x: Math.round(centerPos.x + radius * Math.cos(angle)),
          y: Math.round(centerPos.y + radius * Math.sin(angle)),
        }
        const pos = findClearSlot(rawPos, 'skill')
        nodesToAdd.push(buildSkillNode(s, pos))
        existingNodeIds.add(s.id)
      })

      missingModules.forEach((m) => {
        const angle = (count / Math.max(totalMissing, 1)) * 2 * Math.PI
        count++
        const rawPos = {
          x: Math.round(centerPos.x + radius * Math.cos(angle)),
          y: Math.round(centerPos.y + radius * Math.sin(angle)),
        }
        const pos = findClearSlot(rawPos, 'module')
        nodesToAdd.push(buildModuleNode(m, pos))
        existingNodeIds.add(m.id)
      })
    }

    // Connect any missing edges between all nodes that will now be visible
    const allFutureNodeIds = existingNodeIds

    effectiveCatalogRef.current.competencies.forEach((c) => {
      if (allFutureNodeIds.has(c.id)) {
        ;(c.skillIds || []).forEach((sId) => {
          const target = effectiveCatalogRef.current.microSkills.find((s) => s.id === sId || s.code === sId)
          if (target && allFutureNodeIds.has(target.id)) {
            const edgeId = `has-skill-${c.id}-${target.id}`
            if (!existingEdgeIds.has(edgeId)) {
              existingEdgeIds.add(edgeId)
              edgesToAdd.push(buildHasSkillEdge(c.id, target.id))
            }
          }
        })
      }
    })

    effectiveCatalogRef.current.prerequisites.forEach((p) => {
      if (allFutureNodeIds.has(p.sourceSkillId) && allFutureNodeIds.has(p.targetSkillId)) {
        const edgeId = `prereq-${p.sourceSkillId}-${p.targetSkillId}`
        if (!existingEdgeIds.has(edgeId)) {
          existingEdgeIds.add(edgeId)
          edgesToAdd.push(buildPrereqEdge(p.sourceSkillId, p.targetSkillId, p.dependentKnowledgeLevel, p.prerequisiteKnowledgeLevel))
        }
      }
    })

    effectiveCatalogRef.current.modules.forEach((m) => {
      if (allFutureNodeIds.has(m.id)) {
        ;(m.teachesSkillIds || []).forEach((sId) => {
          const target = effectiveCatalogRef.current.microSkills.find((s) => s.id === sId || s.code === sId)
          if (target && allFutureNodeIds.has(target.id)) {
            const edgeId = `teaches-skill-${m.id}-${target.id}`
            if (!existingEdgeIds.has(edgeId)) {
              existingEdgeIds.add(edgeId)
              edgesToAdd.push(buildTeachesSkillEdge(m.id, target.id))
            }
          }
        })
      }
    })

    // Connect Level -> Competency (HAS_COMPETENCY) and Level -> Skill (REQUIRES_SKILL) for visible levels
    const allVisibleNodes = [...canvasNodesRef.current, ...nodesToAdd]
    const allRoles = effectiveCatalogRef.current.targetRoles || targetRolesRef.current || targetRoles || []

    allVisibleNodes.forEach((node) => {
      if (node.nodeType === 'level' && allFutureNodeIds.has(node.id)) {
        const role = allRoles.find((r) => r.id === node.targetRoleId)
        const lvlName = node.levelName || node.code
        if (role && lvlName) {
          const lvlComps = role.levelCompetencies?.[lvlName] || []
          lvlComps.forEach((cId) => {
            const comp = effectiveCatalogRef.current.competencies.find((c) => c.id === cId || c.code === cId)
            if (comp && allFutureNodeIds.has(comp.id)) {
              const edgeId = `requires-comp-${node.id}-${comp.id}`
              if (!existingEdgeIds.has(edgeId)) {
                existingEdgeIds.add(edgeId)
                edgesToAdd.push(buildRequiresCompetencyEdge(node.id, comp.id))
              }
            }
          })
          ;(role.skillTargets || []).forEach((st) => {
            if (st.level?.toLowerCase() === lvlName.toLowerCase()) {
              const skill = effectiveCatalogRef.current.microSkills.find(
                (s) => s.id === st.skillId || s.code === st.skillCode || s.code === st.skillId
              )
              if (skill && allFutureNodeIds.has(skill.id)) {
                const edgeId = `requires-skill-${node.id}-${skill.id}`
                if (!existingEdgeIds.has(edgeId)) {
                  existingEdgeIds.add(edgeId)
                  edgesToAdd.push(buildRequiresSkillEdge(node.id, skill.id, st.requiredKnowledgeLevels ?? []))
                }
              }
            }
          })
        }
      }
    })

    // Final deduplication against both nodesDataSetRef and within the batch
    const currentDataSetNodeIds = new Set(nodesDataSetRef.current ? nodesDataSetRef.current.getIds().map(String) : [])
    const uniqueNodesToAdd: PlaygroundCustomNode[] = []
    const seenBatchNodeIds = new Set<string>()

    for (const node of nodesToAdd) {
      const idStr = String(node.id)
      if (!currentDataSetNodeIds.has(idStr) && !seenBatchNodeIds.has(idStr)) {
        seenBatchNodeIds.add(idStr)
        uniqueNodesToAdd.push(node)
      }
    }

    const currentDataSetEdgeIds = new Set(edgesDataSetRef.current ? edgesDataSetRef.current.getIds().map(String) : [])
    const uniqueEdgesToAdd: Edge[] = []
    const seenBatchEdgeIds = new Set<string>()

    for (const edge of edgesToAdd) {
      const idStr = String(edge.id || '')
      if (idStr && !currentDataSetEdgeIds.has(idStr) && !seenBatchEdgeIds.has(idStr)) {
        seenBatchEdgeIds.add(idStr)
        uniqueEdgesToAdd.push(edge)
      }
    }

    if (uniqueNodesToAdd.length === 0 && uniqueEdgesToAdd.length === 0) {
      const liveEdges = edgesDataSetRef.current ? edgesDataSetRef.current.get() : canvasEdgesRef.current
      const directNeighbors = liveEdges
        .map((e) =>
          String(e.from) === nodeId
            ? String(e.to)
            : String(e.to) === nodeId
            ? String(e.from)
            : null
        )
        .filter((id): id is string => Boolean(id))
      if (directNeighbors.length > 0 && hideNeighbors(directNeighbors)) {
        return
      }
      toast({
        title: copy('No Neighbors Found', 'Không có nút lân cận'),
        description: copy(
          `"${current.code}" has no connected relationships yet.`,
          `"${current.code}" chưa có liên kết nào.`
        ),
        variant: 'default',
      })
      return
    }

    if (uniqueNodesToAdd.length > 0) {
      nodesDataSetRef.current?.add(uniqueNodesToAdd)
      setCanvasNodes((prev) => [...prev, ...uniqueNodesToAdd])
      expandedNeighborsMapRef.current.set(
        nodeId,
        uniqueNodesToAdd.map((n) => String(n.id))
      )
      const focusNodeIds = [nodeId, ...uniqueNodesToAdd.map((n) => String(n.id))]
      setTimeout(() => {
        networkRef.current?.fit({
          nodes: focusNodeIds,
          animation: { duration: 480, easingFunction: 'easeInOutCubic' },
        })
      }, 60)
    }
    if (uniqueEdgesToAdd.length > 0) {
      edgesDataSetRef.current?.add(uniqueEdgesToAdd)
      setCanvasEdges((prev) => [...prev, ...uniqueEdgesToAdd])
    }

    toast({
      title: copy('Neighbors Expanded', 'Đã mở rộng các nút lân cận'),
      description: copy(
        `Added ${uniqueNodesToAdd.length} connected node${uniqueNodesToAdd.length === 1 ? '' : 's'} around ${current.code}.`,
        `Đã thêm ${uniqueNodesToAdd.length} nút liên kết với ${current.code}.`
      ),
      variant: 'success',
    })
  }, [copy, findClearSlot, toast, targetRoles])

  // Helper to resolve the TargetRole associated with the currently selected node (role or level node)
  const selectedRole = React.useMemo(() => {
    if (!selectedNode) return null
    const allRoles = effectiveCatalog.targetRoles
    const activeComp = getActiveCompany()
    if (selectedNode.nodeType === 'targetRole') {
      return (
        allRoles.find((r) => r.id === selectedNode.id || r.code === selectedNode.code) ||
        activeComp?.targetRoles?.find((r) => r.id === selectedNode.id || r.code === selectedNode.code) ||
        null
      )
    }
    if (selectedNode.nodeType === 'level' && selectedNode.targetRoleId) {
      return (
        allRoles.find((r) => r.id === selectedNode.targetRoleId) ||
        activeComp?.targetRoles?.find((r) => r.id === selectedNode.targetRoleId) ||
        null
      )
    }
    return null
  }, [selectedNode, effectiveCatalog.targetRoles])

  // Active role for filter toolbar (either currently selected or currently filtered)
  const activeRoleForFilter = React.useMemo(() => {
    if (selectedRole) return selectedRole
    if (activeRoleLevelFilter?.roleId) {
      const allRoles = targetRoles || []
      const activeComp = getActiveCompany()
      return (
        allRoles.find((r) => r.id === activeRoleLevelFilter.roleId) ||
        activeComp?.targetRoles?.find((r) => r.id === activeRoleLevelFilter.roleId) ||
        null
      )
    }
    return null
  }, [selectedRole, activeRoleLevelFilter, targetRoles])

  const activeRoleLevels = React.useMemo(() => {
    if (!activeRoleForFilter) return []
    const allRoles = targetRoles || []
    const baseCode = (activeRoleForFilter.stableId || activeRoleForFilter.code || '').split('#')[0].trim().toUpperCase()
    const lineageRoleWithComps = allRoles.find((r: TargetRoleModel) => {
      const rBase = (r.stableId || r.code || '').split('#')[0].trim().toUpperCase()
      return (
        rBase === baseCode &&
        ((r.levelCompetencies && Object.values(r.levelCompetencies).some((list) => Array.isArray(list) && list.length > 0)) ||
          (r.competencyIds && r.competencyIds.length > 0))
      )
    })
    const effectiveLevelCompetencies =
      activeRoleForFilter.levelCompetencies &&
      Object.values(activeRoleForFilter.levelCompetencies).some((list) => Array.isArray(list) && list.length > 0)
        ? activeRoleForFilter.levelCompetencies
        : lineageRoleWithComps?.levelCompetencies || {}

    const configuredLevels = Array.isArray(activeRoleForFilter.levels) && activeRoleForFilter.levels.length > 0 ? activeRoleForFilter.levels : []
    const levelNamesFromComps = Object.keys(effectiveLevelCompetencies)
    const levelNamesFromSkills = (activeRoleForFilter.skillTargets || []).map((st: SkillTargetConfig) => st.level).filter(Boolean) as string[]
    const combinedLevels = Array.from(new Set([...configuredLevels, ...levelNamesFromComps, ...levelNamesFromSkills]))
    return combinedLevels.length > 0 ? combinedLevels : ['Junior', 'Middle', 'Senior', 'Fresher']
  }, [activeRoleForFilter, targetRoles])

  // Clear role filter completely (show all nodes/edges on canvas)
  const handleClearRoleFilter = React.useCallback(() => {
    setActiveRoleLevelFilter(null)
    const allNodes = nodesDataSetRef.current.get()
    const allEdges = edgesDataSetRef.current.get()
    nodesDataSetRef.current.update(allNodes.map((n) => ({ id: n.id, hidden: false })))
    edgesDataSetRef.current.update(allEdges.map((e) => ({ id: e.id, hidden: false })))
    if (networkRef.current) {
      networkRef.current.fit({
        animation: { duration: 350, easingFunction: 'easeInOutQuad' },
      })
    }
  }, [])

  // Filter role level handler:
  // - If levelName is provided (e.g. 'Junior'): only show that level, and ONLY the competencies & micro-skills required by that level.
  // - If levelName is null ('All Levels'): show all levels of this role, and ONLY competencies & micro-skills that at least one level has.
  const handleApplyRoleLevelFilter = React.useCallback(
    (roleId: string, levelName: string | null) => {
      const allRoles = effectiveCatalogRef.current.targetRoles
      const activeComp = getActiveCompany()
      const role =
        allRoles.find((r: TargetRoleModel) => r.id === roleId || r.code === roleId) ||
        activeComp?.targetRoles?.find((r: TargetRoleModel) => r.id === roleId || r.code === roleId)

      if (!role) return

      // Ensure level nodes exist on canvas before filtering
      const hasLevelNodes = canvasNodesRef.current.some(
        (n) => n.nodeType === 'level' && (n.targetRoleId === role.id || n.id.startsWith(`level-${role.id}`))
      )
      if (!hasLevelNodes) {
        handleExpandNeighbors(role.id)
      }

      // Track active filter (keeping roleId and levelName, where null means All Levels of this role)
      setActiveRoleLevelFilter({ roleId: role.id, levelName })

      const baseCode = (role.stableId || role.code || '').split('#')[0].trim().toUpperCase()
      const lineageRoleWithComps = allRoles.find((r: TargetRoleModel) => {
        const rBase = (r.stableId || r.code || '').split('#')[0].trim().toUpperCase()
        return (
          rBase === baseCode &&
          ((r.levelCompetencies &&
            Object.values(r.levelCompetencies).some((list) => Array.isArray(list) && list.length > 0)) ||
            (r.competencyIds && r.competencyIds.length > 0) ||
            (r.skillTargets && r.skillTargets.length > 0))
        )
      })
      const effectiveLevelCompetencies: Record<string, string[]> =
        role.levelCompetencies &&
        Object.values(role.levelCompetencies).some((list) => Array.isArray(list) && list.length > 0)
          ? role.levelCompetencies
          : lineageRoleWithComps?.levelCompetencies || {}

      const effectiveSkillTargets: SkillTargetConfig[] =
        role.skillTargets && role.skillTargets.length > 0
          ? role.skillTargets
          : lineageRoleWithComps?.skillTargets || []

      const currentNodes = canvasNodesRef.current
      const allNodes = nodesDataSetRef.current.get()
      const allEdges = edgesDataSetRef.current.get()

      const allowedCompIds = new Set<string>()
      const allowedSkillIds = new Set<string>()
      const isGenericCode = (code?: string) => {
        const u = (code || '').trim().toUpperCase()
        return !u || u === 'PRACTICE' || u === 'MODULE'
      }

      if (levelName) {
        // --- SPECIFIC LEVEL (e.g. 'Junior' / 'Professional') ---
        const targetLevelNode = currentNodes.find(
          (n) =>
            n.nodeType === 'level' &&
            (n.targetRoleId === role.id || n.id.startsWith(`level-${role.id}`)) &&
            (n.levelName || n.code).toLowerCase() === levelName.toLowerCase()
        )

        if (targetLevelNode) {
          // Strictly show only Competencies & Micro-skills directly connected to this Level node on the canvas
          allEdges.forEach((e) => {
            if (String(e.from) !== targetLevelNode.id) return
            const compNode = currentNodes.find((n) => n.id === String(e.to) && n.nodeType === 'competency')
            if (compNode) {
              allowedCompIds.add(compNode.id.toUpperCase())
              if (!isGenericCode(compNode.code)) allowedCompIds.add(compNode.code.toUpperCase())
            }
            const skillNode = currentNodes.find((n) => n.id === String(e.to) && n.nodeType === 'skill')
            if (skillNode) {
              allowedSkillIds.add(skillNode.id.toUpperCase())
              if (!isGenericCode(skillNode.code)) allowedSkillIds.add(skillNode.code.toUpperCase())
            }
          })
        } else {
          // Fallback if level node is not yet on canvas: use configured levelCompetencies & skillTargets
          Object.entries(effectiveLevelCompetencies).forEach(([lvl, cids]) => {
            if (lvl.toLowerCase() === levelName.toLowerCase() && Array.isArray(cids)) {
              cids.forEach((cid) => {
                allowedCompIds.add(String(cid).toUpperCase())
                const fullComp = effectiveCatalogRef.current.competencies.find((c) => c.id === cid || c.code === cid)
                if (fullComp) {
                  allowedCompIds.add(fullComp.id.toUpperCase())
                  if (fullComp.code) allowedCompIds.add(fullComp.code.toUpperCase())
                }
              })
            }
          })

          effectiveSkillTargets.forEach((st: SkillTargetConfig) => {
            if (st.level && st.level.toLowerCase() === levelName.toLowerCase()) {
              if (st.skillId) allowedSkillIds.add(st.skillId.toUpperCase())
              if (st.skillCode) allowedSkillIds.add(st.skillCode.toUpperCase())
              const fullSkill = microSkillsRef.current.find(
                (s) => s.id === st.skillId || s.code === st.skillCode || s.code === st.skillId
              )
              if (fullSkill) {
                allowedSkillIds.add(fullSkill.id.toUpperCase())
                if (fullSkill.code) allowedSkillIds.add(fullSkill.code.toUpperCase())
              }
            }
          })
        }
      } else {
        // --- ALL LEVELS OF THIS ROLE ---
        // "to only show the micro-skill and competency that they has (this mean that if 1 level has that comp or skill it will still show it)"
        // 1. Competencies configured for AT LEAST ONE level of this role
        Object.values(effectiveLevelCompetencies).forEach((cids) => {
          if (Array.isArray(cids)) {
            cids.forEach((cid) => {
              allowedCompIds.add(String(cid).toUpperCase())
              const fullComp = effectiveCatalogRef.current.competencies.find((c) => c.id === cid || c.code === cid)
              if (fullComp) {
                allowedCompIds.add(fullComp.id.toUpperCase())
                if (fullComp.code) allowedCompIds.add(fullComp.code.toUpperCase())
              }
            })
          }
        })
        ;(role.competencyIds || []).forEach((cid) => allowedCompIds.add(String(cid).toUpperCase()))
        ;(lineageRoleWithComps?.competencyIds || []).forEach((cid) => allowedCompIds.add(String(cid).toUpperCase()))

        const roleLevelNodes = currentNodes.filter(
          (n) => n.nodeType === 'level' && (n.targetRoleId === role.id || n.id.startsWith(`level-${role.id}`))
        )
        const roleLevelNodeIds = new Set(roleLevelNodes.map((n) => n.id))

        canvasEdgesRef.current.forEach((e) => {
          if (roleLevelNodeIds.has(String(e.from))) {
            const compNode = currentNodes.find((n) => n.id === e.to && n.nodeType === 'competency')
            if (compNode) {
              allowedCompIds.add(compNode.id.toUpperCase())
              if (!isGenericCode(compNode.code)) allowedCompIds.add(compNode.code.toUpperCase())
            }
          }
        })

        // 2. Micro-skills configured for AT LEAST ONE level of this role
        effectiveSkillTargets.forEach((st: SkillTargetConfig) => {
          if (st.skillId) allowedSkillIds.add(st.skillId.toUpperCase())
          if (st.skillCode) allowedSkillIds.add(st.skillCode.toUpperCase())
          const fullSkill = microSkillsRef.current.find(
            (s) => s.id === st.skillId || s.code === st.skillCode || s.code === st.skillId
          )
          if (fullSkill) {
            allowedSkillIds.add(fullSkill.id.toUpperCase())
            if (fullSkill.code) allowedSkillIds.add(fullSkill.code.toUpperCase())
          }
        })

        canvasEdgesRef.current.forEach((e) => {
          if (roleLevelNodeIds.has(String(e.from))) {
            const skillNode = currentNodes.find((n) => n.id === e.to && n.nodeType === 'skill')
            if (skillNode) {
              allowedSkillIds.add(skillNode.id.toUpperCase())
              if (skillNode.code) allowedSkillIds.add(skillNode.code.toUpperCase())
            }
          }
        })
      }

      // Compute node visibility
      const visibleNodeIds: string[] = []
      const nodeUpdates = allNodes.map((n) => {
        let isHidden = true

        if (n.nodeType === 'targetRole') {
          // Show the active role
          isHidden = (n.id !== role.id && n.code !== role.code)
        } else if (n.nodeType === 'level') {
          const isThisRoleLevel = n.targetRoleId === role.id || n.id.startsWith(`level-${role.id}`)
          if (!isThisRoleLevel) {
            isHidden = true
          } else if (levelName) {
            // Specific level
            isHidden = (n.levelName || n.code).toLowerCase() !== levelName.toLowerCase()
          } else {
            // All levels of this role
            isHidden = false
          }
        } else if (n.nodeType === 'competency') {
          const compIdUpper = n.id.toUpperCase()
          const compCodeUpper = (n.code || '').toUpperCase()
          const hasComp =
            allowedCompIds.has(compIdUpper) ||
            (!isGenericCode(compCodeUpper) && allowedCompIds.has(compCodeUpper))
          isHidden = !hasComp
        } else if (n.nodeType === 'skill') {
          const skillIdUpper = n.id.toUpperCase()
          const skillCodeUpper = (n.code || '').toUpperCase()
          const hasSkill = allowedSkillIds.has(skillIdUpper) || allowedSkillIds.has(skillCodeUpper)
          isHidden = !hasSkill
        } else if (n.nodeType === 'module') {
          const fullMod = learningModulesRef.current.find((m) => m.id === n.id)
          const teachesIds = fullMod?.teachesSkillIds || n.teachesSkillIds || []
          const teachesVisibleSkill = teachesIds.some((sid) =>
            allowedSkillIds.has(String(sid).toUpperCase())
          )
          isHidden = !teachesVisibleSkill
        }

        if (!isHidden) {
          visibleNodeIds.push(n.id)
        }
        return { id: n.id, hidden: isHidden }
      })

      nodesDataSetRef.current.update(nodeUpdates)

      // Compute edge visibility: edge is visible ONLY if both ends are visible
      const visibleNodeIdSet = new Set(visibleNodeIds)
      const edgeUpdates = allEdges.map((e) => {
        const fromVisible = visibleNodeIdSet.has(String(e.from))
        const toVisible = visibleNodeIdSet.has(String(e.to))
        return {
          id: e.id,
          hidden: !fromVisible || !toVisible,
        }
      })
      edgesDataSetRef.current.update(edgeUpdates)

      if (networkRef.current && visibleNodeIds.length > 0) {
        networkRef.current.fit({
          nodes: visibleNodeIds,
          animation: { duration: 400, easingFunction: 'easeInOutQuad' },
        })
      }
    },
    [handleExpandNeighbors]
  )

  const applyLODRef = React.useRef(applyLOD)
  React.useLayoutEffect(() => { applyLODRef.current = applyLOD }, [applyLOD])
  const applyNeighborDimmingRef = React.useRef(applyNeighborDimming)
  React.useLayoutEffect(() => { applyNeighborDimmingRef.current = applyNeighborDimming }, [applyNeighborDimming])
  const clearNeighborDimmingRef = React.useRef(clearNeighborDimming)
  React.useLayoutEffect(() => { clearNeighborDimmingRef.current = clearNeighborDimming }, [clearNeighborDimming])
  const handleExpandNeighborsRef = React.useRef(handleExpandNeighbors)
  React.useLayoutEffect(() => { handleExpandNeighborsRef.current = handleExpandNeighbors }, [handleExpandNeighbors])
  const resolveNoOverlapRef = React.useRef(resolveNoOverlap)
  React.useLayoutEffect(() => { resolveNoOverlapRef.current = resolveNoOverlap }, [resolveNoOverlap])

  // Initialize vis-network once on mount
  React.useEffect(() => {
    if (!containerRef.current) return

    const options: Options = {
      layout: { improvedLayout: false },
      nodes: {
        borderWidth: 2,
        shadow: {
          enabled: true,
          color: 'rgba(15, 23, 42, 0.08)',
          size: 10,
          x: 0,
          y: 3,
        },
      },
      edges: {
        width: 1.6,
        hoverWidth: 1.5,
        selectionWidth: 2,
        smooth: { enabled: true, type: 'cubicBezier', roundness: 0.4 },
      },
      physics: {
        enabled: false,
      },
      interaction: {
        hover: true,
        hoverConnectedEdges: true,
        tooltipDelay: 80,
        zoomView: true,
        dragView: true,
        dragNodes: true,
        keyboard: true,
      },
    }

    const network = new Network(
      containerRef.current,
      { nodes: nodesDataSetRef.current, edges: edgesDataSetRef.current },
      options
    )
    networkRef.current = network

    // Level-of-Detail (LOD): Semantic Zooming
    network.on('zoom', (params) => {
      setQuickConnectAnchor(null)
      const scale = params.scale
      setZoomPercent(Math.max(10, Math.round(scale * 100)))
      const isCompact = scale < 0.6
      if (isCompact !== isCompactViewRef.current) {
        isCompactViewRef.current = isCompact
        applyLODRef.current(isCompact)
      }
      if (selectedNodeRef.current) {
        try {
          const box = network.getBoundingBox(selectedNodeRef.current.id)
          const topCenter = network.canvasToDOM({ x: (box.left + box.right) / 2, y: box.top })
          setSelectedNodeToolbarPos({ x: topCenter.x, y: topCenter.y - 34 })
        } catch {
          setSelectedNodeToolbarPos(null)
        }
      }
    })

    // Quick-connect arrow anchor on node hover
    network.on('hoverNode', (params) => {
      if (isConnectModeRef.current) {
        setQuickConnectAnchor(null)
        return
      }
      if (blurQuickConnectTimerRef.current !== null) {
        window.clearTimeout(blurQuickConnectTimerRef.current)
        blurQuickConnectTimerRef.current = null
      }
      const nodeId = String(params.node)
      const hovered = canvasNodesRef.current.find((n) => n.id === nodeId)
      if (!hovered || hovered.nodeType === 'targetRole') {
        setQuickConnectAnchor(null)
        return
      }
      try {
        const box = network.getBoundingBox(nodeId)
        const midX = (box.left + box.right) / 2
        const midY = (box.top + box.bottom) / 2
        const top = network.canvasToDOM({ x: midX, y: box.top })
        const right = network.canvasToDOM({ x: box.right, y: midY })
        const bottom = network.canvasToDOM({ x: midX, y: box.bottom })
        const left = network.canvasToDOM({ x: box.left, y: midY })
        setQuickConnectAnchor({ node: hovered, top, right, bottom, left })
      } catch {
        setQuickConnectAnchor(null)
      }
    })

    network.on('blurNode', () => {
      if (blurQuickConnectTimerRef.current !== null) {
        window.clearTimeout(blurQuickConnectTimerRef.current)
      }
      blurQuickConnectTimerRef.current = window.setTimeout(() => {
        if (!isHoveringQuickConnectRef.current) {
          setQuickConnectAnchor(null)
        }
      }, 140)
    })

    network.on('dragging', () => {
      setQuickConnectAnchor(null)
      setSelectedNodeToolbarPos(null)
    })

    // Selection & Connection Click Listener
    network.on('click', (params) => {
      // 1. If Connecting Mode is active, clicking any node on canvas links it as target!
      if (isConnectModeRef.current && connectSourceNodeRef.current) {
        if (params.nodes && params.nodes.length > 0) {
          const targetId = String(params.nodes[0])
          const targetNode = canvasNodesRef.current.find((n) => n.id === targetId)
          if (targetNode) {
            handleNodeClickForConnectRef.current(targetNode)
            return
          }
        }
        // Clicking empty space cancels connect mode
        setIsConnectMode(false)
        setConnectSourceNode(null)
        isConnectModeRef.current = false
        connectSourceNodeRef.current = null
        return
      }

      // 2. Normal Node Selection
      if (params.nodes && params.nodes.length > 0) {
        const nodeId = String(params.nodes[0])
        const clicked = canvasNodesRef.current.find((n) => n.id === nodeId)
        if (clicked) {
          setSelectedNode(clicked)
          setSelectedEdge(null)
          setIsChangesPanelOpen(false)
          applyNeighborDimmingRef.current(clicked.id)
          return
        }
      }

      // 3. Normal Edge Selection
      if (params.edges && params.edges.length > 0) {
        const edgeId = String(params.edges[0])
        const edge = canvasEdgesRef.current.find((e) => e.id === edgeId)
        if (edge) {
          setSelectedEdge(edge)
          setSelectedNode(null)
          setIsChangesPanelOpen(false)
          clearNeighborDimmingRef.current()
          return
        }
      }

      // 4. Click empty canvas -> deselect
      setSelectedNode(null)
      setSelectedEdge(null)
      clearNeighborDimmingRef.current()
    })

    // Double-click any node -> expand its neighbors cleanly
    network.on('doubleClick', (params) => {
      if (params.nodes && params.nodes.length > 0) {
        const nodeId = String(params.nodes[0])
        handleExpandNeighborsRef.current(nodeId)
      }
    })

    // Anti-collision & location persistence: prevent node overlap and keep dragged location permanent
    network.on('dragEnd', (params) => {
      if (params.nodes && params.nodes.length > 0) {
        const allPositions = network.getPositions()
        params.nodes.forEach((nodeId: string | number) => {
          const idStr = String(nodeId)
          const currentPos = allPositions[idStr]
          if (currentPos) {
            const resolvedPos = resolveNoOverlapRef.current(idStr, currentPos, allPositions)
            if (resolvedPos.x !== currentPos.x || resolvedPos.y !== currentPos.y) {
              network.moveNode(idStr, resolvedPos.x, resolvedPos.y)
              allPositions[idStr] = resolvedPos
            }
            nodesDataSetRef.current.update({ id: idStr, x: resolvedPos.x, y: resolvedPos.y })
            canvasNodesRef.current = canvasNodesRef.current.map((n) =>
              n.id === idStr ? { ...n, x: resolvedPos.x, y: resolvedPos.y } : n
            )
          }
        })
      }
      if (selectedNodeRef.current) {
        try {
          const box = network.getBoundingBox(selectedNodeRef.current.id)
          const topCenter = network.canvasToDOM({ x: (box.left + box.right) / 2, y: box.top })
          setSelectedNodeToolbarPos({ x: topCenter.x, y: topCenter.y - 34 })
        } catch {
          setSelectedNodeToolbarPos(null)
        }
      }
    })

    return () => {
      if (blurQuickConnectTimerRef.current !== null) {
        window.clearTimeout(blurQuickConnectTimerRef.current)
        blurQuickConnectTimerRef.current = null
      }
      try { network.destroy() } catch {}
      networkRef.current = null
    }
  }, [])

  // Keep vis-network canvas sized to container (fixes fullscreen clipping/hidden nodes)
  React.useEffect(() => {
    const el = containerRef.current
    if (!el || typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(() => {
      if (!networkRef.current || !containerRef.current) return
      const w = containerRef.current.clientWidth
      const h = containerRef.current.clientHeight
      if (w > 0 && h > 0) {
        networkRef.current.setSize(`${w}px`, `${h}px`)
        networkRef.current.redraw()
      }
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  // Keep floating mini-toolbar anchored above selected node
  React.useEffect(() => {
    if (!selectedNode || isConnectMode || !networkRef.current) {
      setSelectedNodeToolbarPos(null)
      return
    }
    const timer = window.setTimeout(() => {
      if (!networkRef.current) return
      try {
        const box = networkRef.current.getBoundingBox(selectedNode.id)
        const topCenter = networkRef.current.canvasToDOM({
          x: (box.left + box.right) / 2,
          y: box.top,
        })
        setSelectedNodeToolbarPos({ x: topCenter.x, y: topCenter.y - 34 })
      } catch {
        setSelectedNodeToolbarPos(null)
      }
    }, 30)
    return () => window.clearTimeout(timer)
  }, [selectedNode, isConnectMode, canvasNodes, isFullscreen, isPaletteOpen])

  // Resize network when the activeTab becomes 'graph' or fullscreen changes
  const hasFittedGraphRef = React.useRef(false)
  React.useEffect(() => {
    if (activeTab === 'graph') {
      const timer = setTimeout(() => {
        if (networkRef.current && containerRef.current) {
          const w = containerRef.current.clientWidth || 800
          const h = containerRef.current.clientHeight || 650
          networkRef.current.setSize(`${w}px`, `${h}px`)
          networkRef.current.redraw()
          if (!hasFittedGraphRef.current && canvasNodesRef.current.length > 0) {
            hasFittedGraphRef.current = true
            networkRef.current.fit({ animation: { duration: 300, easingFunction: 'easeInOutQuad' } })
          }
        }
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [activeTab, isFullscreen])

  // Clear Canvas (starts fresh on every page reload while keeping stagedChanges in localStorage)
  const handleClearCanvas = () => {
    expandedNeighborsMapRef.current.clear()
    nodesDataSetRef.current.clear()
    edgesDataSetRef.current.clear()
    setCanvasNodes([])
    setCanvasEdges([])
    setSelectedNode(null)
    setSelectedEdge(null)
    setActiveRoleLevelFilter(null)
    toast({ title: 'Canvas Cleared', description: 'Removed all nodes from playground canvas.', variant: 'default' })
  }

  const requestClearCanvas = () => {
    handleClearCanvas()
  }

  // Add Item to Canvas (via click or drag)
  const handleAddItemToCanvas = (
    item: {
      id: string
      type: 'targetRole' | 'level' | 'competency' | 'skill' | 'module'
      code: string
      name: string
      description?: string
      status?: string
    },
    specificPos?: { x: number; y: number }
  ) => {
    const existing = canvasNodesRef.current.find((n) => n.id === item.id || n.code === item.code)
    if (existing) {
      networkRef.current?.selectNodes([existing.id])
      networkRef.current?.focus(existing.id, {
        scale: 1.25,
        animation: { duration: 350, easingFunction: 'easeInOutCubic' },
      })
      setSelectedNode(existing)
      applyNeighborDimming(existing.id)
      toast({
        title: 'Node Already on Canvas',
        description: `Focused camera on "${existing.code}". Duplicate nodes are prevented in the playground.`,
        variant: 'default',
      })
      return
    }

    let pos = specificPos
    if (!pos) {
      const viewPos = networkRef.current?.getViewPosition() || { x: 0, y: 0 }
      pos = findClearSlot(viewPos, item.type)
    } else {
      pos = findClearSlot(pos, item.type)
    }

    const eff = effectiveCatalogRef.current
    let newNode: PlaygroundCustomNode
    if (item.type === 'targetRole') {
      const fullRole = eff.targetRoles.find((r) => r.id === item.id || r.code === item.code)
      const rawStatus = (fullRole?.status || item.status || 'DRAFT').trim().toUpperCase()
      const isStaged = rawStatus === 'STAGED' || (Boolean(fullRole?.isStaffingEnabled) && rawStatus !== 'PUBLISHED' && rawStatus !== 'ACTIVE')
      if (fullRole) {
        newNode = buildTargetRoleNode(fullRole, pos)
      } else {
        newNode = buildTargetRoleNode({
          id: item.id,
          stableId: item.code,
          code: item.code,
          title: item.name,
          version: '1.0',
          status: isStaged ? 'staged' : (rawStatus === 'PUBLISHED' || rawStatus === 'ACTIVE') ? 'published' : (rawStatus === 'REJECTED' || rawStatus === 'REJECT') ? 'rejected' : 'draft',
          isStaffingEnabled: isStaged,
          competencyIds: [],
          skillTargets: [],
          activeEnrollments: 0,
          description: '',
          updatedAt: new Date().toISOString(),
        }, pos)
      }
    } else if (item.type === 'competency') {
      const fullComp = eff.competencies.find((c) => c.id === item.id) || {
        id: item.id,
        code: item.code,
        name: item.name,
        description: item.description || '',
        status: (item.status as CompetencyModel['status']) || ('ACTIVE' as const),
        skillIds: [],
      }
      newNode = buildCompetencyNode(fullComp, pos)
    } else if (item.type === 'module') {
      const fullMod = eff.modules.find((m) => m.id === item.id || m.code === item.code) || {
        id: item.id,
        code: item.code,
        title: item.name,
        status: item.status || 'ACTIVE',
        teachesSkillIds: [],
      }
      newNode = buildModuleNode(fullMod, pos)
    } else {
      const fullSkill = eff.microSkills.find((s) => s.id === item.id) || {
        id: item.id,
        code: item.code,
        name: item.name,
        description: item.description || '',
        status: (item.status as MicroSkillModel['status']) || ('ACTIVE' as const),
      }
      newNode = buildSkillNode(fullSkill, pos)
    }

    const newEdges: Edge[] = []
    const existingIds = new Set(canvasNodesRef.current.map((n) => n.id))
    const allRoles = eff.targetRoles

    if (newNode.nodeType === 'competency') {
      const comp = eff.competencies.find((c) => c.id === newNode.id)
      if (comp) {
        ;(comp.skillIds || []).forEach((sId) => {
          const target = canvasNodesRef.current.find((n) => n.id === sId || n.code === sId)
          if (target) newEdges.push(buildHasSkillEdge(newNode.id, target.id))
        })
      }
      canvasNodesRef.current.forEach((n) => {
        if (n.nodeType === 'level') {
          const r = allRoles.find((tr) => tr.id === n.targetRoleId)
          const lvlName = n.levelName || n.code
          const lvlComps = r?.levelCompetencies?.[lvlName] || []
          if (lvlComps.includes(newNode.id) || (newNode.code && lvlComps.includes(newNode.code))) {
            newEdges.push(buildRequiresCompetencyEdge(n.id, newNode.id))
          }
        }
      })
    } else if (newNode.nodeType === 'module') {
      const mod = eff.modules.find((m) => m.id === newNode.id)
      if (mod) {
        ;(mod.teachesSkillIds || []).forEach((sId) => {
          const target = canvasNodesRef.current.find((n) => n.id === sId || n.code === sId)
          if (target) newEdges.push(buildTeachesSkillEdge(newNode.id, target.id))
        })
      }
    } else if (newNode.nodeType === 'skill') {
      eff.competencies.forEach((comp) => {
        if ((comp.skillIds || []).includes(newNode.id) || (comp.skillIds || []).includes(newNode.code)) {
          if (existingIds.has(comp.id)) newEdges.push(buildHasSkillEdge(comp.id, newNode.id))
        }
      })
      eff.modules.forEach((mod) => {
        if ((mod.teachesSkillIds || []).includes(newNode.id) || (mod.teachesSkillIds || []).includes(newNode.code)) {
          if (existingIds.has(mod.id)) newEdges.push(buildTeachesSkillEdge(mod.id, newNode.id))
        }
      })
      eff.prerequisites.forEach((p) => {
        if (p.sourceSkillId === newNode.id || p.sourceSkillCode === newNode.code) {
          const tgt = canvasNodesRef.current.find((n) => n.id === p.targetSkillId || n.code === p.targetSkillCode)
          if (tgt) newEdges.push(buildPrereqEdge(newNode.id, tgt.id, p.dependentKnowledgeLevel, p.prerequisiteKnowledgeLevel))
        }
        if (p.targetSkillId === newNode.id || p.targetSkillCode === newNode.code) {
          const src = canvasNodesRef.current.find((n) => n.id === p.sourceSkillId || n.code === p.sourceSkillCode)
          if (src) newEdges.push(buildPrereqEdge(src.id, newNode.id, p.dependentKnowledgeLevel, p.prerequisiteKnowledgeLevel))
        }
      })
      canvasNodesRef.current.forEach((n) => {
        if (n.nodeType === 'level') {
          const r = allRoles.find((tr) => tr.id === n.targetRoleId)
          const lvlName = n.levelName || n.code
          const st = (r?.skillTargets || []).find(
            (target) =>
              (target.skillId === newNode.id || target.skillCode === newNode.code || target.skillId === newNode.code) &&
              target.level?.toLowerCase() === lvlName?.toLowerCase()
          )
          if (st) {
            newEdges.push(buildRequiresSkillEdge(n.id, newNode.id, st.requiredKnowledgeLevels ?? []))
          }
        }
      })
    } else if (newNode.nodeType === 'level') {
      const r = allRoles.find((tr) => tr.id === newNode.targetRoleId)
      const lvlName = newNode.levelName || newNode.code
      if (r && lvlName) {
        // Link to role
        const roleNode = canvasNodesRef.current.find((n) => n.id === r.id)
        if (roleNode) {
          newEdges.push(buildHasLevelEdge(roleNode.id, newNode.id))
        }
        // Link to competencies
        const lvlComps = r.levelCompetencies?.[lvlName] || []
        canvasNodesRef.current.forEach((n) => {
          if (n.nodeType === 'competency' && (lvlComps.includes(n.id) || (n.code && lvlComps.includes(n.code)))) {
            newEdges.push(buildRequiresCompetencyEdge(newNode.id, n.id))
          }
          if (n.nodeType === 'skill') {
            const st = (r.skillTargets || []).find(
              (target) =>
                (target.skillId === n.id || target.skillCode === n.code || target.skillId === n.code) &&
                target.level?.toLowerCase() === lvlName.toLowerCase()
            )
            if (st) {
              newEdges.push(buildRequiresSkillEdge(newNode.id, n.id, st.requiredKnowledgeLevels ?? []))
            }
          }
        })
      }
    }

    const seenNewEdgeIds = new Set<string>()
    const uniqueNewEdges: Edge[] = []
    newEdges.forEach((e) => {
      const eId = String(e.id || '')
      if (eId && !seenNewEdgeIds.has(eId) && !edgesDataSetRef.current?.get(eId)) {
        seenNewEdgeIds.add(eId)
        uniqueNewEdges.push(e)
      }
    })

    nodesDataSetRef.current.add(newNode)
    if (uniqueNewEdges.length > 0) edgesDataSetRef.current.add(uniqueNewEdges)

    setCanvasNodes((prev) => [...prev, newNode])
    if (uniqueNewEdges.length > 0) setCanvasEdges((prev) => [...prev, ...uniqueNewEdges])
    setSelectedNode(newNode)

    toast({
      title: 'Node Added to Canvas',
      description: `Added ${newNode.code} to playground (${newEdges.length} relationship${newEdges.length === 1 ? '' : 's'} linked).`,
      variant: 'success',
    })
  }

  // Remove single node from canvas
  const handleRemoveNodeFromCanvas = (nodeId: string) => {
    expandedNeighborsMapRef.current.delete(nodeId)
    const connectedEdgeIds = networkRef.current?.getConnectedEdges(nodeId) || []
    nodesDataSetRef.current.remove(nodeId)
    edgesDataSetRef.current.remove(connectedEdgeIds)

    setCanvasNodes((prev) => prev.filter((n) => n.id !== nodeId))
    setCanvasEdges((prev) => prev.filter((e) => !connectedEdgeIds.includes(String(e.id))))
    setSelectedNode(null)
    clearNeighborDimming()
    if (activeRoleLevelFilter?.roleId === nodeId) {
      setActiveRoleLevelFilter(null)
    }
    toast({ title: 'Node Removed', description: 'Removed node from playground canvas.', variant: 'default' })
  }

  // Drag and Drop from Palette to Canvas
  const handleDragStart = (e: React.DragEvent, item: { id: string; type: 'targetRole' | 'level' | 'competency' | 'skill' | 'module'; code: string; name: string }) => {
    e.dataTransfer.setData('application/json', JSON.stringify(item))
    e.dataTransfer.effectAllowed = 'copy'
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    if (!containerRef.current || !networkRef.current) return

    const rawData = e.dataTransfer.getData('application/json')
    if (!rawData) return

    try {
      const data = JSON.parse(rawData) as { id: string; type: 'targetRole' | 'level' | 'competency' | 'skill'; code: string; name: string }
      const rect = containerRef.current.getBoundingClientRect()
      const canvasPos = networkRef.current.DOMtoCanvas({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
      handleAddItemToCanvas(data, canvasPos)
    } catch (err) {
      console.error(err)
    }
  }

  const handleCancelConnect = React.useCallback(() => {
    setIsConnectMode(false)
    setConnectSourceNode(null)
    isConnectModeRef.current = false
    connectSourceNodeRef.current = null
  }, [])

  const renderNodePill = (node: { code: string; name: string }) => (
    <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2 min-w-0">
      <Badge variant="secondary" className="font-mono text-[11px] shrink-0">
        {node.code}
      </Badge>
      <span className="text-xs font-medium text-foreground truncate">{node.name || copy('Untitled', 'Chưa đặt tên')}</span>
    </div>
  )

  const renderRelationshipPreview = (
    fromNode: { code: string; name: string },
    toNode: { code: string; name: string },
    relLabel: string,
    mode: 'create' | 'delete' | 'reverse'
  ) => (
    <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-2.5">
      {mode === 'reverse' && (
        <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
          {copy('Current direction', 'Chiều hiện tại')}
        </div>
      )}
      <div className="space-y-1.5">
        {renderNodePill(fromNode)}
        <div className="flex items-center justify-center gap-2 py-0.5">
          <span className="h-px flex-1 bg-border" />
          <Badge variant={mode === 'delete' ? 'destructive' : 'outline'} className="font-mono text-[10px]">
            {relLabel}
          </Badge>
          <span className="h-px flex-1 bg-border" />
        </div>
        {renderNodePill(toNode)}
      </div>
      {mode === 'reverse' && (
        <div className="pt-2.5 border-t border-border space-y-1.5">
          <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">
            {copy('New direction after switch', 'Chiều mới sau khi đổi')}
          </div>
          {renderNodePill(toNode)}
          <div className="flex items-center justify-center gap-2 py-0.5">
            <span className="h-px flex-1 bg-primary/30" />
            <Badge variant="primary" className="font-mono text-[10px]">
              {relLabel}
            </Badge>
            <span className="h-px flex-1 bg-primary/30" />
          </div>
          {renderNodePill(fromNode)}
        </div>
      )}
    </div>
  )

  // Interactive Connection Mode: Click source, then click target
  const handleStartConnect = (sourceNode: PlaygroundCustomNode) => {
    if (sourceNode.nodeType === 'module') {
      toast({
        title: copy('Module Links Are Read-Only', 'Liên kết học phần chỉ đọc'),
        description: copy(
          'Module–skill relationships cannot be modified in the Ontology Playground. Manage them in the Modules catalog.',
          'Không thể thay đổi liên kết giữa học phần và micro-skill tại đây. Vui lòng chỉnh sửa trong danh mục Học phần.'
        ),
        variant: 'default',
      })
      return
    }
    if ((sourceNode.status || '').toUpperCase() === 'DRAFT') {
      toast({
        title: copy('Draft Node Locked', 'Nút nháp chưa thể liên kết'),
        description: copy(
          'Save this draft as Active before creating relationships.',
          'Hãy hoàn tất và lưu nút nháp sang Active trước khi tạo liên kết.'
        ),
        variant: 'destructive',
      })
      return
    }
    setIsConnectMode(true)
    setConnectSourceNode(sourceNode)
    isConnectModeRef.current = true
    connectSourceNodeRef.current = sourceNode
    // Restore all nodes to full opacity so every potential target is crisp and clearly visible
    clearNeighborDimming()
  }

  async function handleLinkSkillToCompetency(compNode: PlaygroundCustomNode, skillNode: PlaygroundCustomNode) {
    const active = effectiveCatalogRef.current.competencies.find((c) => c.id === compNode.id)
    if (!active) return

    const currentSkills = active.skillIds || []
    if (currentSkills.includes(skillNode.id) || currentSkills.includes(skillNode.code)) {
      const edgeId = `has-skill-${compNode.id}-${skillNode.id}`
      if (!edgesDataSetRef.current?.get(edgeId)) {
        const newEdge = buildHasSkillEdge(compNode.id, skillNode.id)
        const nid = newEdge.id
        if (nid !== undefined && edgesDataSetRef.current?.get(nid)) {
          edgesDataSetRef.current.update(newEdge)
        } else {
          edgesDataSetRef.current?.add(newEdge)
        }
        setCanvasEdges((prev) => prev.some((e) => e.id === newEdge.id) ? prev : [...prev, newEdge])
      }
      toast({
        title: 'Already Mapped',
        description: `${skillNode.code} is already a member of ${compNode.name}.`,
        variant: 'default',
      })
      return
    }

    updateStagedChanges((prev) => [
      ...prev,
      {
        changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'add_has_skill',
        compId: compNode.id,
        compCode: compNode.code,
        compName: compNode.name,
        skillId: skillNode.id,
        skillCode: skillNode.code,
        skillName: skillNode.name,
      },
    ])

    const newEdge = buildHasSkillEdge(compNode.id, skillNode.id)
    const nid = newEdge.id
    if (nid !== undefined && edgesDataSetRef.current?.get(nid)) {
      edgesDataSetRef.current.update(newEdge)
    } else {
      edgesDataSetRef.current?.add(newEdge)
    }
    setCanvasEdges((prev) => prev.some((e) => e.id === newEdge.id) ? prev : [...prev, newEdge])

    toast({
      title: copy('Relationship Staged', 'Đã ghi nhận liên kết tạm thời'),
      description: copy(
        `Linked ${skillNode.code} to ${compNode.name} (Has Skill). Save Changes to persist.`,
        `Đã nối ${skillNode.code} vào ${compNode.name} (Has Skill). Nhấn Lưu thay đổi để ghi.`
      ),
      variant: 'success',
    })
  }

  const handleNodeClickForConnect = async (targetNode: PlaygroundCustomNode) => {
    const sourceNode = connectSourceNodeRef.current || connectSourceNode
    if (!sourceNode) return

    const isRoleLevelLink = sourceNode.nodeType === 'level' || targetNode.nodeType === 'level'
    if (!isRoleLevelLink && isNodeCrossDept(sourceNode) && isNodeCrossDept(targetNode)) {
      toast({
        title: copy('Department Scope Restricted', 'Giới hạn theo phòng ban'),
        description: copy(
          'At least one competency or micro-skill in the relationship must belong to your department.',
          'Ít nhất một Competency hoặc Micro-skill trong liên kết phải thuộc phòng ban của bạn.'
        ),
        variant: 'destructive',
      })
      handleCancelConnect()
      return
    }

    if (sourceNode.id === targetNode.id && sourceNode.nodeType !== 'skill') {
      toast({
        title: 'Self-Loop Disallowed',
        description: 'A node cannot form a prerequisite or membership relationship with itself.',
        variant: 'destructive',
      })
      handleCancelConnect()
      return
    }

    // Branch 0: Level + Competency (Requires Competency)
    if (
      (sourceNode.nodeType === 'level' && targetNode.nodeType === 'competency') ||
      (sourceNode.nodeType === 'competency' && targetNode.nodeType === 'level')
    ) {
      const levelNode = sourceNode.nodeType === 'level' ? sourceNode : targetNode
      const compNode = sourceNode.nodeType === 'competency' ? sourceNode : targetNode

      const roleId = levelNode.targetRoleId
      const levelName = levelNode.levelName || levelNode.code
      const role = effectiveCatalogRef.current.targetRoles.find((r) => r.id === roleId)

      if (!role) {
        toast({
          title: 'Target Role Not Found',
          description: 'Could not resolve the parent Target Role for this level.',
          variant: 'destructive',
        })
        handleCancelConnect()
        return
      }

      const currentLvlComps = role.levelCompetencies?.[levelName] || []
      const compIdToAdd = compNode.code || compNode.id

      if (currentLvlComps.includes(compIdToAdd) || currentLvlComps.includes(compNode.id)) {
        const edgeId = `requires-comp-${levelNode.id}-${compNode.id}`
        if (!edgesDataSetRef.current?.get(edgeId)) {
          const newEdge = buildRequiresCompetencyEdge(levelNode.id, compNode.id)
          edgesDataSetRef.current?.update(newEdge)
          setCanvasEdges((prev) => prev.some((e) => e.id === newEdge.id) ? prev : [...prev, newEdge])
        }
        toast({
          title: 'Competency Connected',
          description: `${compNode.code} is assigned to ${levelName} level in ${role.code}.`,
          variant: 'default',
        })
        handleCancelConnect()
        return
      }

      const updatedLevelCompetencies = {
        ...(role.levelCompetencies || {}),
        [levelName]: [...currentLvlComps, compIdToAdd],
      }
      const updatedCompetencyIds = Array.from(
        new Set([...(role.competencyIds || []), compIdToAdd, compNode.id])
      )

      const updatedRole: TargetRoleModel = {
        ...role,
        levelCompetencies: updatedLevelCompetencies,
        competencyIds: updatedCompetencyIds,
      }

      handleCancelConnect()
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'update_role',
          roleId: role.id,
          roleCode: role.code,
          roleTitle: role.title,
          summary: `${levelName} + ${compNode.code}`,
          prevRole: role,
          nextRole: updatedRole,
        },
      ])
      const newEdge = buildRequiresCompetencyEdge(levelNode.id, compNode.id)
      edgesDataSetRef.current?.add(newEdge)
      setCanvasEdges((prev) => [...prev, newEdge])
      toast({
        title: copy('Role Competency Staged', 'Đã ghi nhận Competency cho vai trò'),
        description: copy(
          `Connected "${compNode.code}" to ${levelName} in "${role.code}". Save Changes to sync Edit Role.`,
          `Đã gán "${compNode.code}" vào cấp ${levelName} của "${role.code}". Nhấn Lưu thay đổi để đồng bộ.`
        ),
        variant: 'success',
      })
      return
    }

    // Branch 0b: Level + MicroSkill (Requires Skill)
    if (
      (sourceNode.nodeType === 'level' && targetNode.nodeType === 'skill') ||
      (sourceNode.nodeType === 'skill' && targetNode.nodeType === 'level')
    ) {
      const levelNode = sourceNode.nodeType === 'level' ? sourceNode : targetNode
      const skillNode = sourceNode.nodeType === 'skill' ? sourceNode : targetNode

      const roleId = levelNode.targetRoleId
      const levelName = levelNode.levelName || levelNode.code
      const role = effectiveCatalogRef.current.targetRoles.find((r) => r.id === roleId)

      if (!role) {
        toast({
          title: 'Target Role Not Found',
          description: 'Could not resolve the parent Target Role for this level.',
          variant: 'destructive',
        })
        handleCancelConnect()
        return
      }

      const currentLvlComps = role.levelCompetencies?.[levelName] || []
      const assignedCompObjs = effectiveCatalogRef.current.competencies.filter((c) =>
        currentLvlComps.includes(c.id) || (c.code && currentLvlComps.includes(c.code))
      )
      const parentComp = assignedCompObjs.find((c) =>
        c.skillIds?.includes(skillNode.id) ||
        (skillNode.code && c.skillIds?.includes(skillNode.code))
      )

      if (!parentComp) {
        toast({
          title: 'Competency Required First',
          description: `You must connect "${levelName}" level to a Competency first before selecting its micro-skills.`,
          variant: 'destructive',
        })
        handleCancelConnect()
        return
      }

      const existingTargets: SkillTargetConfig[] = role.skillTargets || []
      const existingTarget = existingTargets.find(
        (st: SkillTargetConfig) =>
          (st.skillId === skillNode.id || st.skillCode === skillNode.code || st.skillId === skillNode.code) &&
          st.level?.toLowerCase() === levelName.toLowerCase()
      )

      if (existingTarget) {
        const edgeId = `requires-skill-${levelNode.id}-${skillNode.id}`
        if (!edgesDataSetRef.current?.get(edgeId)) {
          const newEdge = buildRequiresSkillEdge(
            levelNode.id,
            skillNode.id,
            existingTarget.requiredKnowledgeLevels ?? []
          )
          edgesDataSetRef.current?.update(newEdge)
          setCanvasEdges((prev) => prev.some((e) => e.id === newEdge.id) ? prev : [...prev, newEdge])
        }
        toast({
          title: 'Skill Requirement Connected',
          description: `${skillNode.code} is connected as a required skill for ${levelName} level in ${role.code}.`,
          variant: 'default',
        })
        handleCancelConnect()
        return
      }

      setPendingRoleRequirement({ role, skill: skillNode, level: levelNode, parent: parentComp.code || parentComp.id })
      setRequiredKnowledge([])
      handleCancelConnect()
      return
    }

    // Branch 1: Competency + MicroSkill (Has Skill)
    if (
      (sourceNode.nodeType === 'competency' && targetNode.nodeType === 'skill') ||
      (sourceNode.nodeType === 'skill' && targetNode.nodeType === 'competency')
    ) {
      const compNode = sourceNode.nodeType === 'competency' ? sourceNode : targetNode
      const skillNode = sourceNode.nodeType === 'skill' ? sourceNode : targetNode
      handleCancelConnect()
      await handleLinkSkillToCompetency(compNode, skillNode)
      return
    }

    // Branch 1b: Module + MicroSkill (Read-only in Ontology Playground)
    if (
      (sourceNode.nodeType === 'module' && targetNode.nodeType === 'skill') ||
      (sourceNode.nodeType === 'skill' && targetNode.nodeType === 'module')
    ) {
      handleCancelConnect()
      toast({
        title: copy('Module Links Are Read-Only', 'Liên kết học phần chỉ đọc'),
        description: copy(
          'Module–skill relationships cannot be modified in the Ontology Playground. Manage them in the Modules catalog.',
          'Không thể thay đổi liên kết giữa học phần và micro-skill tại đây. Vui lòng chỉnh sửa trong danh mục Học phần.'
        ),
        variant: 'default',
      })
      return
    }

    // Branch 2: MicroSkill + MicroSkill (Prerequisite)
    if (sourceNode.nodeType === 'skill' && targetNode.nodeType === 'skill') {
      handleCancelConnect()
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'add_prereq',
          sourceSkillId: String(sourceNode.id),
          sourceCode: sourceNode.code,
          sourceName: sourceNode.name,
          targetSkillId: String(targetNode.id),
          targetCode: targetNode.code,
          targetName: targetNode.name,
        },
      ])
      const newEdge = buildPrereqEdge(sourceNode.id, targetNode.id)
      const nid = newEdge.id
      if (nid !== undefined && edgesDataSetRef.current?.get(nid)) {
        edgesDataSetRef.current.update(newEdge)
      } else {
        edgesDataSetRef.current?.add(newEdge)
      }
      setCanvasEdges((prev) => prev.some((e) => e.id === newEdge.id) ? prev : [...prev, newEdge])
      toast({
        title: copy('Prerequisite Staged', 'Đã ghi nhận quan hệ tiên quyết'),
        description: `${sourceNode.code} → ${targetNode.code}. Save Changes to persist.`,
        variant: 'success',
      })
      return
    }

    toast({
      title: 'Invalid Relationship',
      description: 'Supported connections: Competency ↔ Micro-skill (Has Skill), Module ↔ Micro-skill (Teaches Skill), Micro-skill ↔ Micro-skill (Prerequisite), or Role Level ↔ Competency/Skill.',
      variant: 'destructive',
    })
    handleCancelConnect()
  }

  React.useLayoutEffect(() => { handleNodeClickForConnectRef.current = handleNodeClickForConnect })

  const confirmRoleRequirement = async () => {
    if (!pendingRoleRequirement || !requiredKnowledge.length || savingRequirement) return
    setSavingRequirement(true)
    const { role, skill, level } = pendingRoleRequirement
    try {
      const updated: TargetRoleModel = {
        ...role,
        skillTargets: [
          ...role.skillTargets,
          {
            skillId: skill.id,
            skillCode: skill.code,
            skillName: skill.name,
            level: level.levelName || level.code,
            threshold: 0,
            requiredKnowledgeLevels: [...requiredKnowledge],
          },
        ],
      }
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'update_role',
          roleId: role.id,
          roleCode: role.code,
          roleTitle: role.title,
          summary: `${level.levelName || level.code} + ${skill.code}`,
          prevRole: role,
          nextRole: updated,
        },
      ])
      const edge = buildRequiresSkillEdge(level.id, skill.id, requiredKnowledge)
      const eid = edge.id
      if (eid !== undefined && edgesDataSetRef.current?.get(eid)) {
        edgesDataSetRef.current.update(edge)
      } else {
        edgesDataSetRef.current?.add(edge)
      }
      setCanvasEdges((previous) => previous.some((e) => e.id === edge.id) ? previous : [...previous, edge])
      setPendingRoleRequirement(null)
      toast({
        title: copy('Role Requirement Staged', 'Đã ghi nhận yêu cầu kỹ năng'),
        description: copy('Save Changes to sync with Edit Role.', 'Nhấn Lưu thay đổi để đồng bộ với trang Vai trò.'),
        variant: 'success',
      })
    } finally {
      setSavingRequirement(false)
    }
  }

  // Switch Edge Direction (Reverse arrow between nodes - staged locally)
  const handleSwitchEdgeDirection = (edge: Edge) => {
    if (!edge.from || !edge.to || edge.id === undefined) return
    const edgeId = edge.id
    const fromStr = String(edge.from)
    const toStr = String(edge.to)

    if (String(edgeId).startsWith('prereq-')) {
      const fromNode = resolveNodeSummary(fromStr)
      const toNode = resolveNodeSummary(toStr)
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'reverse_prereq',
          sourceSkillId: fromStr,
          sourceCode: fromNode.code,
          sourceName: fromNode.name,
          targetSkillId: toStr,
          targetCode: toNode.code,
          targetName: toNode.name,
        },
      ])
      const replacement = buildPrereqEdge(toStr, fromStr)
      edgesDataSetRef.current.remove(edgeId)
      if (replacement.id !== undefined && edgesDataSetRef.current.get(replacement.id)) {
        edgesDataSetRef.current.update(replacement)
      } else {
        edgesDataSetRef.current.add(replacement)
      }
      setCanvasEdges((previous) => [...previous.filter((item) => item.id !== edgeId && item.id !== replacement.id), replacement])
      setSelectedEdge(replacement)
      toast({
        title: copy('Direction Reversed (Staged)', 'Đã đảo chiều tạm thời'),
        description: `${toNode.code} → ${fromNode.code}`,
        variant: 'success',
      })
    } else {
      toast({
        title: 'Cannot Reverse Relationship',
        description: 'Only Prerequisite relationships can be reversed.',
        variant: 'default',
      })
    }
  }

  // Delete Relationship (staged locally, no confirmation modal)
  const handleDeleteEdge = (edge: Edge) => {
    if (!edge.from || !edge.to || edge.id === undefined) return
    const edgeId = edge.id
    const fromStr = String(edge.from)
    const toStr = String(edge.to)

    if (String(edgeId).startsWith('prereq-')) {
      const fromNode = resolveNodeSummary(fromStr)
      const toNode = resolveNodeSummary(toStr)
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'remove_prereq',
          sourceSkillId: fromStr,
          sourceCode: fromNode.code,
          sourceName: fromNode.name,
          targetSkillId: toStr,
          targetCode: toNode.code,
          targetName: toNode.name,
        },
      ])
      edgesDataSetRef.current.remove(edgeId)
      setCanvasEdges((prev) => prev.filter((e) => e.id !== edgeId))
      toast({
        title: copy('Prerequisite Removed (Staged)', 'Đã gỡ quan hệ tiên quyết (tạm thời)'),
        description: `${fromNode.code} → ${toNode.code}`,
        variant: 'success',
      })
    } else if (String(edgeId).startsWith('requires-comp-')) {
      const levelNode = canvasNodesRef.current.find((n) => n.id === fromStr && n.nodeType === 'level')
      const compNode = canvasNodesRef.current.find((n) => n.id === toStr && n.nodeType === 'competency')
      if (levelNode && compNode) {
        const roleId = levelNode.targetRoleId
        const levelName = levelNode.levelName || levelNode.code
        const role = effectiveCatalogRef.current.targetRoles.find((r) => r.id === roleId)
        if (role) {
          const currentLvlComps = role.levelCompetencies?.[levelName] || []
          const updatedLvlComps = currentLvlComps.filter(
            (cid) => cid !== compNode.id && cid !== compNode.code
          )
          const updatedRole: TargetRoleModel = {
            ...role,
            levelCompetencies: {
              ...(role.levelCompetencies || {}),
              [levelName]: updatedLvlComps,
            },
          }
          updateStagedChanges((prev) => [
            ...prev,
            {
              changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              kind: 'update_role',
              roleId: role.id,
              roleCode: role.code,
              roleTitle: role.title,
              summary: `${levelName} - ${compNode.code}`,
              prevRole: role,
              nextRole: updatedRole,
            },
          ])
          edgesDataSetRef.current.remove(edgeId)
          setCanvasEdges((prev) => prev.filter((e) => e.id !== edgeId))
          toast({
            title: copy('Requirement Removed (Staged)', 'Đã gỡ yêu cầu (tạm thời)'),
            description: `Unlinked ${compNode.code} from ${levelName} level for ${role.code}.`,
            variant: 'success',
          })
        }
      }
    } else if (String(edgeId).startsWith('requires-skill-')) {
      const levelNode = canvasNodesRef.current.find((n) => n.id === fromStr && n.nodeType === 'level')
      const skillNode = canvasNodesRef.current.find((n) => n.id === toStr && n.nodeType === 'skill')
      if (levelNode && skillNode) {
        const roleId = levelNode.targetRoleId
        const levelName = levelNode.levelName || levelNode.code
        const role = effectiveCatalogRef.current.targetRoles.find((r) => r.id === roleId)
        if (role) {
          const updatedSkillTargets = (role.skillTargets || []).filter(
            (st: SkillTargetConfig) =>
              !(
                (st.skillId === skillNode.id || st.skillCode === skillNode.code) &&
                st.level?.toLowerCase() === levelName.toLowerCase()
              )
          )
          const updatedRole: TargetRoleModel = {
            ...role,
            skillTargets: updatedSkillTargets,
          }
          updateStagedChanges((prev) => [
            ...prev,
            {
              changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              kind: 'update_role',
              roleId: role.id,
              roleCode: role.code,
              roleTitle: role.title,
              summary: `${levelName} - ${skillNode.code}`,
              prevRole: role,
              nextRole: updatedRole,
            },
          ])
          edgesDataSetRef.current.remove(edgeId)
          setCanvasEdges((prev) => prev.filter((e) => e.id !== edgeId))
          toast({
            title: copy('Requirement Removed (Staged)', 'Đã gỡ yêu cầu (tạm thời)'),
            description: `Unlinked ${skillNode.code} from ${levelName} level for ${role.code}.`,
            variant: 'success',
          })
        }
      }
    } else if (String(edgeId).startsWith('has-skill-')) {
      const comp = effectiveCatalogRef.current.competencies.find((c) => c.id === fromStr)
      const skill = effectiveCatalogRef.current.microSkills.find((s) => s.id === toStr || s.code === toStr)
      if (comp) {
        updateStagedChanges((prev) => [
          ...prev,
          {
            changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            kind: 'remove_has_skill',
            compId: comp.id,
            compCode: comp.code,
            compName: comp.name,
            skillId: skill?.id || toStr,
            skillCode: skill?.code || toStr,
            skillName: skill?.name || toStr,
          },
        ])
        edgesDataSetRef.current.remove(edgeId)
        setCanvasEdges((prev) => prev.filter((e) => e.id !== edgeId))
        toast({
          title: copy('Membership Removed (Staged)', 'Đã gỡ liên kết (tạm thời)'),
          description: 'Unmapped skill from competency.',
          variant: 'success',
        })
      }
    } else if (String(edgeId).startsWith('teaches-skill-')) {
      toast({
        title: copy('Module Links Are Read-Only', 'Liên kết học phần chỉ đọc'),
        description: copy(
          'Module–skill relationships cannot be removed in the Ontology Playground. Manage them in the Modules catalog.',
          'Không thể gỡ liên kết giữa học phần và micro-skill tại đây. Vui lòng chỉnh sửa trong danh mục Học phần.'
        ),
        variant: 'default',
      })
      setSelectedEdge(null)
      return
    }
    setSelectedEdge(null)
  }

  const resolveNodeSummary = (nodeId: string) => {
    const found = canvasNodesRef.current.find((n) => n.id === nodeId)
    return found ? { code: found.code, name: found.name } : { code: nodeId, name: nodeId }
  }

  const isEdgeCrossDept = (edge: Edge): boolean => {
    const edgeId = String(edge.id || '')
    if (!edgeId.startsWith('prereq-') && !edgeId.startsWith('has-skill-')) return false
    return isNodeIdCrossDept(String(edge.from || '')) && isNodeIdCrossDept(String(edge.to || ''))
  }

  const requestSwitchEdgeDirection = (edge: Edge) => {
    if (!edge.from || !edge.to || edge.id === undefined) return
    if (isEdgeCrossDept(edge)) {
      toast({
        title: copy('Department Scope Restricted', 'Giới hạn theo phòng ban'),
        description: copy(
          'You can only modify relationships for competencies and micro-skills in your own department.',
          'Bạn chỉ có thể sửa liên kết của Competency và Micro-skill thuộc phòng ban của mình.'
        ),
        variant: 'destructive',
      })
      return
    }
    handleSwitchEdgeDirection(edge)
  }

  const requestDeleteEdge = (edge: Edge) => {
    if (!edge.from || !edge.to || edge.id === undefined) return
    if (isEdgeCrossDept(edge)) {
      toast({
        title: copy('Department Scope Restricted', 'Giới hạn theo phòng ban'),
        description: copy(
          'You can only delete relationships for competencies and micro-skills in your own department.',
          'Bạn chỉ có thể xóa liên kết của Competency và Micro-skill thuộc phòng ban của mình.'
        ),
        variant: 'destructive',
      })
      return
    }
    handleDeleteEdge(edge)
  }

  const syncCanvasWithCatalog = (nextCatalog: ReturnType<typeof applyStagedChangesToCatalog>) => {
    const existingIds = new Set(canvasNodesRef.current.map((n) => n.id))
    const nextNodes: PlaygroundCustomNode[] = []
    canvasNodesRef.current.forEach((cn) => {
      if (cn.nodeType === 'competency') {
        const c = nextCatalog.competencies.find((item) => item.id === cn.id)
        if (c) nextNodes.push(buildCompetencyNode(c, { x: cn.x ?? 0, y: cn.y ?? 0 }))
      } else if (cn.nodeType === 'skill') {
        const s = nextCatalog.microSkills.find((item) => item.id === cn.id)
        if (s) nextNodes.push(buildSkillNode(s, { x: cn.x ?? 0, y: cn.y ?? 0 }))
      } else if (cn.nodeType === 'module') {
        const m = nextCatalog.modules.find((item) => item.id === cn.id)
        if (m) nextNodes.push(buildModuleNode(m, { x: cn.x ?? 0, y: cn.y ?? 0 }))
      } else {
        nextNodes.push(cn)
      }
    })
    const removedIds = Array.from(existingIds).filter((id) => !nextNodes.some((n) => n.id === id))
    if (removedIds.length > 0) nodesDataSetRef.current.remove(removedIds)
    nextNodes.forEach((n) => {
      if (nodesDataSetRef.current.get(n.id)) nodesDataSetRef.current.update(n)
      else nodesDataSetRef.current.add(n)
    })
    setCanvasNodes(nextNodes)

    const nodeIds = new Set(nextNodes.map((n) => n.id))
    const nextEdges: Edge[] = []
    nextCatalog.competencies.forEach((c) => {
      if (nodeIds.has(c.id)) {
        ;(c.skillIds || []).forEach((sId) => {
          const t = nextCatalog.microSkills.find((s) => s.id === sId || s.code === sId)
          if (t && nodeIds.has(t.id)) nextEdges.push(buildHasSkillEdge(c.id, t.id))
        })
      }
    })
    nextCatalog.prerequisites.forEach((p) => {
      if (nodeIds.has(p.sourceSkillId) && nodeIds.has(p.targetSkillId)) {
        nextEdges.push(buildPrereqEdge(p.sourceSkillId, p.targetSkillId, p.dependentKnowledgeLevel, p.prerequisiteKnowledgeLevel))
      }
    })
    nextCatalog.modules.forEach((m) => {
      if (nodeIds.has(m.id)) {
        ;(m.teachesSkillIds || []).forEach((sId) => {
          const t = nextCatalog.microSkills.find((s) => s.id === sId || s.code === sId)
          if (t && nodeIds.has(t.id)) nextEdges.push(buildTeachesSkillEdge(m.id, t.id))
        })
      }
    })
    nextNodes.forEach((n) => {
      if (n.nodeType === 'level') {
        const r = nextCatalog.targetRoles.find((tr) => tr.id === n.targetRoleId)
        const lvlName = n.levelName || n.code
        if (r && lvlName) {
          const lvlComps = r.levelCompetencies?.[lvlName] || []
          lvlComps.forEach((cId) => {
            const comp = nextCatalog.competencies.find((c) => c.id === cId || c.code === cId)
            if (comp && nodeIds.has(comp.id)) nextEdges.push(buildRequiresCompetencyEdge(n.id, comp.id))
          })
          ;(r.skillTargets || []).forEach((st) => {
            if (st.level?.toLowerCase() === lvlName.toLowerCase()) {
              const sk = nextCatalog.microSkills.find((s) => s.id === st.skillId || s.code === st.skillCode)
              if (sk && nodeIds.has(sk.id)) nextEdges.push(buildRequiresSkillEdge(n.id, sk.id, st.requiredKnowledgeLevels ?? []))
            }
          })
        }
      }
    })
    edgesDataSetRef.current.clear()
    edgesDataSetRef.current.add(nextEdges)
    setCanvasEdges(nextEdges)
  }

  const validateNodeForActivation = (
    nodeType: 'competency' | 'skill',
    id: string,
    code: string,
    name: string,
    description: string,
    provision?: ProvisionForm
  ): string | null => {
    const normCode = code.trim().toUpperCase()
    const normName = name.trim()
    const normDesc = description.trim()
    if (!normCode) return copy('Code is required.', 'Mã không được để trống.')
    if (normCode.length < 2 || normCode.length > 64 || !/^[A-Z0-9_-]+$/.test(normCode)) {
      return copy(
        'Code must be 2–64 characters using letters, numbers, hyphens, or underscores.',
        'Mã phải dài 2–64 ký tự (chữ hoa, số, gạch ngang hoặc gạch dưới).'
      )
    }
    const dupCode =
      nodeType === 'competency'
        ? effectiveCatalogRef.current.competencies.some((c) => c.id !== id && (c.code || '').trim().toUpperCase() === normCode)
        : effectiveCatalogRef.current.microSkills.some((s) => s.id !== id && (s.code || '').trim().toUpperCase() === normCode)
    if (dupCode) {
      return copy('This code already exists in the organization.', 'Mã này đã tồn tại trong tổ chức.')
    }
    if (normName.length < 2 || normName.length > 128) {
      return copy('Name must be between 2 and 128 characters.', 'Tên phải có từ 2 đến 128 ký tự.')
    }
    if (normDesc.length < 2 || normDesc.length > 128 || normDesc === '--') {
      return copy('Description must be between 2 and 128 characters.', 'Mô tả phải có từ 2 đến 128 ký tự.')
    }
    if (nodeType === 'skill') {
      const prov = provision || provisionForm(skillDefinitionsRef.current[id])
      const check = validateSkillProvision(prov)
      if (!check.valid) {
        return copy(
          `Select Learning Module or Certificate for: ${check.missingLevels.join(', ')}.`,
          `Chọn Học phần đào tạo hoặc Chứng chỉ cho: ${check.missingLevels.join(', ')}.`
        )
      }
    }
    return null
  }

  const handleActivateNode = (
    nodeType: 'competency' | 'skill',
    nodeId: string,
    overrides?: { code?: string; name?: string; description?: string; provision?: ProvisionForm }
  ): boolean => {
    const canvasMatch = canvasNodesRef.current.find((n) => n.id === nodeId)
    const pos = networkRef.current?.getPosition(nodeId) || { x: canvasMatch?.x ?? 0, y: canvasMatch?.y ?? 0 }

    if (nodeType === 'competency') {
      const base = effectiveCatalogRef.current.competencies.find((c) => c.id === nodeId)
      const code = (overrides?.code ?? base?.code ?? canvasMatch?.code ?? '').trim().toUpperCase()
      const name = (overrides?.name ?? base?.name ?? canvasMatch?.name ?? '').trim()
      const description = (overrides?.description ?? base?.description ?? canvasMatch?.definition ?? '').trim()
      const err = validateNodeForActivation('competency', nodeId, code, name, description)
      if (err) {
        toast({
          title: copy('Cannot Activate Competency', 'Chưa thể kích hoạt Competency'),
          description: err,
          variant: 'destructive',
        })
        return false
      }
      const prevSnap = {
        id: nodeId,
        code: base?.code || canvasMatch?.code || code,
        name: base?.name || canvasMatch?.name || name,
        description: base?.description || canvasMatch?.definition || '',
        status: (base?.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE') as 'ACTIVE' | 'DRAFT',
        skillIds: base?.skillIds || [],
      }
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'update_competency',
          id: nodeId,
          prev: prevSnap,
          next: { ...prevSnap, code, name, description, status: 'ACTIVE' },
        },
      ])
      if (canvasMatch) {
        const updatedNode = buildCompetencyNode(
          { id: nodeId, code, name, description, status: 'ACTIVE', skillIds: base?.skillIds || [] },
          pos
        )
        nodesDataSetRef.current.update(updatedNode)
        setCanvasNodes((prev) => prev.map((n) => (n.id === nodeId ? updatedNode : n)))
        setSelectedNode((prev) => (prev?.id === nodeId ? updatedNode : prev))
      }
    } else {
      const base = effectiveCatalogRef.current.microSkills.find((s) => s.id === nodeId)
      const code = (overrides?.code ?? base?.code ?? canvasMatch?.code ?? '').trim().toUpperCase()
      const name = (overrides?.name ?? base?.name ?? canvasMatch?.name ?? '').trim()
      const description = (overrides?.description ?? base?.description ?? canvasMatch?.definition ?? '').trim()
      const prov = overrides?.provision ?? canvasMatch?.provision ?? provisionForm(skillDefinitionsRef.current[nodeId])
      const err = validateNodeForActivation('skill', nodeId, code, name, description, prov)
      if (err) {
        toast({
          title: copy('Cannot Activate Micro-skill', 'Chưa thể kích hoạt Micro-skill'),
          description: err,
          variant: 'destructive',
        })
        return false
      }
      const prevSnap = {
        id: nodeId,
        code: base?.code || canvasMatch?.code || code,
        name: base?.name || canvasMatch?.name || name,
        description: base?.description || canvasMatch?.definition || '',
        status: (base?.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE') as 'ACTIVE' | 'DRAFT',
        provision: prov,
      }
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'update_skill',
          id: nodeId,
          prev: prevSnap,
          next: { ...prevSnap, code, name, description, status: 'ACTIVE', provision: prov },
        },
      ])
      if (canvasMatch) {
        const updatedNode: PlaygroundCustomNode = {
          ...buildSkillNode({ id: nodeId, code, name, description, status: 'ACTIVE' }, pos),
          provision: prov,
        }
        nodesDataSetRef.current.update(updatedNode)
        setCanvasNodes((prev) => prev.map((n) => (n.id === nodeId ? updatedNode : n)))
        setSelectedNode((prev) => (prev?.id === nodeId ? updatedNode : prev))
      }
    }
    toast({
      title: copy('Activated (Staged)', 'Đã kích hoạt (tạm thời)'),
      description: copy('Save Changes to persist Active status.', 'Nhấn Lưu thay đổi để ghi trạng thái Active.'),
      variant: 'success',
    })
    return true
  }

  const handleRollbackChange = (changeId: string) => {
    const { nextChanges, cascadedCount } = computeRollbackChanges(
      stagedChangesRef.current,
      changeId
    )
    saveStagedChanges(organizationId, nextChanges)
    stagedChangesRef.current = nextChanges
    setStagedChanges(nextChanges)
    const nextCatalog = applyStagedChangesToCatalog(
      competencies,
      microSkills,
      prerequisites,
      learningModules,
      targetRoles,
      nextChanges
    )
    syncCanvasWithCatalog(nextCatalog)
    toast({
      title: copy('Change Rolled Back', 'Đã hoàn tác thay đổi'),
      description:
        cascadedCount > 0
          ? copy(
              `Reverted this change along with ${cascadedCount} dependent change(s) created after it.`,
              `Đã hoàn tác thay đổi này cùng ${cascadedCount} thay đổi phụ thuộc tạo sau đó.`
            )
          : copy('Reverted this staged change from the graph.', 'Đã hoàn tác thay đổi này khỏi đồ thị.'),
      variant: 'default',
    })
  }

  const handleDiscardAllChanges = () => {
    saveStagedChanges(organizationId, [])
    stagedChangesRef.current = []
    setStagedChanges([])
    const baseCatalog = applyStagedChangesToCatalog(
      competencies,
      microSkills,
      prerequisites,
      learningModules,
      targetRoles,
      []
    )
    syncCanvasWithCatalog(baseCatalog)
    toast({
      title: copy('All Changes Discarded', 'Đã hủy toàn bộ thay đổi'),
      description: copy('Graph restored to saved server state.', 'Đồ thị đã khôi phục về trạng thái đã lưu.'),
      variant: 'default',
    })
  }

  const handleCommitAllStagedChanges = async () => {
    const toCommit = stagedChangesRef.current.filter(
      (c) => (stagedConflictsMap.get(c.changeId) || []).length === 0
    )
    if (isCommittingChanges || toCommit.length === 0) return
    setIsCommittingChanges(true)
    const idMap = new Map<string, string>()
    const createdSkillVersions = new Map<string, string | null>()
    const workingCompSkillIds = new Map<string, string[]>()
    const resolveId = (id: string) => idMap.get(id) ?? id
    const committedChangeIds = new Set<string>()

    try {
      for (const ch of toCommit) {
        if (ch.kind === 'create_competency') {
          const existingComp = competenciesRef.current.find(
            (c) => (c.code || '').trim().toUpperCase() === ch.data.code.trim().toUpperCase()
          )
          if (existingComp?.id) {
            idMap.set(ch.tempId, existingComp.id)
          } else {
            const created = await createCompetency(organizationId, {
              code: ch.data.code,
              name: ch.data.name,
              description: ch.data.description || '--',
              status: ch.data.status,
              skillIds: (ch.data.skillIds || []).map(resolveId),
              departmentId: ch.data.departmentId || defaultDepartmentId || undefined,
              departmentName: ch.data.departmentName || defaultDepartmentName || undefined,
              jobPositionCode: ch.data.jobPositionCode || defaultJobPositionCode || undefined,
              jobPositionTitle: ch.data.jobPositionTitle || defaultJobPositionTitle || undefined,
            })
            if (created.id) idMap.set(ch.tempId, created.id)
          }
        } else if (ch.kind === 'update_competency') {
          const realId = resolveId(ch.id)
          await updateCompetency(organizationId, realId, {
            code: ch.next.code,
            name: ch.next.name,
            description: ch.next.description || '--',
            status: ch.next.status,
            skillIds: (ch.next.skillIds || []).map(resolveId),
            departmentId: ch.next.departmentId || defaultDepartmentId || undefined,
            departmentName: ch.next.departmentName || defaultDepartmentName || undefined,
            jobPositionCode: ch.next.jobPositionCode || defaultJobPositionCode || undefined,
            jobPositionTitle: ch.next.jobPositionTitle || defaultJobPositionTitle || undefined,
          })
        } else if (ch.kind === 'delete_competency') {
          let realId = resolveId(ch.id)
          if (realId.startsWith('local-')) {
            const byCode = competenciesRef.current.find(
              (c) => (c.code || '').trim().toUpperCase() === (ch.snapshot.code || '').trim().toUpperCase()
            )
            if (byCode?.id) realId = byCode.id
          }
          if (!realId.startsWith('local-')) {
            await deleteCompetency(organizationId, realId)
          }
        } else if (ch.kind === 'create_skill') {
          const existingSkill = microSkillsRef.current.find(
            (s) => (s.code || '').trim().toUpperCase() === ch.data.code.trim().toUpperCase()
          )
          if (existingSkill?.id) {
            idMap.set(ch.tempId, existingSkill.id)
          } else {
            const created = await createMicroSkill(organizationId, {
              code: ch.data.code,
              name: ch.data.name,
              description: ch.data.description || '--',
              departmentId: ch.data.departmentId || defaultDepartmentId || undefined,
              departmentName: ch.data.departmentName || defaultDepartmentName || undefined,
              jobPositionCode: ch.data.jobPositionCode || defaultJobPositionCode || undefined,
              jobPositionTitle: ch.data.jobPositionTitle || defaultJobPositionTitle || undefined,
              ...provisionPayload(ch.data.provision),
            })
            if (created.id) {
              idMap.set(ch.tempId, created.id)
              createdSkillVersions.set(created.id, created.version ?? null)
              onSkillDefinitionUpdatedRef.current?.(created)
            }
          }
        } else if (ch.kind === 'update_skill') {
          const realId = resolveId(ch.id)
          const liveSkill = skillDefinitionsRef.current[realId]
          const expectedVer =
            createdSkillVersions.get(realId) ??
            liveSkill?.version ??
            ch.next.expectedVersion ??
            null
          const updated = await updateMicroSkill(organizationId, realId, {
            code: ch.next.code,
            name: ch.next.name,
            description: ch.next.description || '--',
            status: ch.next.status,
            expectedVersion: expectedVer,
            departmentId: liveSkill?.departmentId || ch.next.departmentId || defaultDepartmentId || undefined,
            departmentName: liveSkill?.departmentName || ch.next.departmentName || defaultDepartmentName || undefined,
            jobPositionCode: liveSkill?.jobPositionCode || ch.next.jobPositionCode || defaultJobPositionCode || undefined,
            jobPositionTitle: liveSkill?.jobPositionTitle || ch.next.jobPositionTitle || defaultJobPositionTitle || undefined,
            ...provisionPayload(ch.next.provision),
          })
          createdSkillVersions.set(realId, updated.version ?? null)
          onSkillDefinitionUpdatedRef.current?.(updated)
        } else if (ch.kind === 'delete_skill') {
          let realId = resolveId(ch.id)
          if (realId.startsWith('local-')) {
            const byCode = microSkillsRef.current.find(
              (s) => (s.code || '').trim().toUpperCase() === (ch.snapshot.code || '').trim().toUpperCase()
            )
            if (byCode?.id) realId = byCode.id
          }
          if (!realId.startsWith('local-')) {
            await deleteMicroSkill(organizationId, realId)
          }
        } else if (ch.kind === 'add_has_skill') {
          const realCompId = resolveId(ch.compId)
          const realSkillId = resolveId(ch.skillId)
          const comp =
            competenciesRef.current.find((c) => c.id === realCompId || c.id === ch.compId) ??
            effectiveCatalogRef.current.competencies.find((c) => c.id === ch.compId || c.id === realCompId)
          if (comp) {
            const baseSkills = workingCompSkillIds.get(realCompId) ?? (comp.skillIds || []).map(resolveId)
            const nextSkills = Array.from(new Set([...baseSkills, realSkillId]))
            workingCompSkillIds.set(realCompId, nextSkills)
            await updateCompetency(organizationId, realCompId, {
              name: comp.name,
              description: comp.description || '--',
              skillIds: nextSkills,
              departmentId: comp.departmentId || defaultDepartmentId || undefined,
              departmentName: comp.departmentName || defaultDepartmentName || undefined,
              jobPositionCode: comp.jobPositionCode || defaultJobPositionCode || undefined,
              jobPositionTitle: comp.jobPositionTitle || defaultJobPositionTitle || undefined,
            })
          }
        } else if (ch.kind === 'remove_has_skill') {
          const realCompId = resolveId(ch.compId)
          const realSkillId = resolveId(ch.skillId)
          const comp =
            competenciesRef.current.find((c) => c.id === realCompId || c.id === ch.compId) ??
            effectiveCatalogRef.current.competencies.find((c) => c.id === ch.compId || c.id === realCompId)
          if (comp) {
            const baseSkills = workingCompSkillIds.get(realCompId) ?? (comp.skillIds || []).map(resolveId)
            const nextSkills = baseSkills.filter((id) => id !== realSkillId && id !== ch.skillCode)
            workingCompSkillIds.set(realCompId, nextSkills)
            await updateCompetency(organizationId, realCompId, {
              name: comp.name,
              description: comp.description || '--',
              skillIds: nextSkills,
              departmentId: comp.departmentId || defaultDepartmentId || undefined,
              departmentName: comp.departmentName || defaultDepartmentName || undefined,
              jobPositionCode: comp.jobPositionCode || defaultJobPositionCode || undefined,
              jobPositionTitle: comp.jobPositionTitle || defaultJobPositionTitle || undefined,
            })
          }
        } else if (ch.kind === 'add_prereq') {
          await createPrerequisite(organizationId, {
            sourceSkillId: resolveId(ch.sourceSkillId),
            targetSkillId: resolveId(ch.targetSkillId),
          })
        } else if (ch.kind === 'remove_prereq') {
          await deletePrerequisite(organizationId, resolveId(ch.sourceSkillId), resolveId(ch.targetSkillId))
        } else if (ch.kind === 'reverse_prereq') {
          await reversePrerequisite(organizationId, {
            sourceSkillId: resolveId(ch.sourceSkillId),
            targetSkillId: resolveId(ch.targetSkillId),
          })
        } else if (ch.kind === 'update_module') {
          const updatedMod = await updateLearningModule(organizationId, ch.id, {
            title: ch.next.title,
            durationMinutes: ch.next.durationMinutes,
            status: ch.next.status,
            teachesSkillIds: ch.next.teachesSkillIds.map(resolveId),
          })
          setLearningModules((prev) => prev.map((m) => (m.id === updatedMod.id ? updatedMod : m)))
        } else if (ch.kind === 'update_role') {
          const rawRole = ch.nextRole
          const resolvedLevelComps: Record<string, string[]> = {}
          Object.entries(rawRole.levelCompetencies || {}).forEach(([lvl, ids]) => {
            resolvedLevelComps[lvl] = Array.isArray(ids) ? ids.map(resolveId) : []
          })
          const updatedRole: TargetRoleModel = {
            ...rawRole,
            levelCompetencies: resolvedLevelComps,
            competencyIds: (rawRole.competencyIds || []).map(resolveId),
            skillTargets: (rawRole.skillTargets || []).map((st) => ({
              ...st,
              skillId: st.skillId ? resolveId(st.skillId) : st.skillId,
            })),
          }
          if (onUpdateTargetRoleRef.current) {
            await onUpdateTargetRoleRef.current(updatedRole)
          } else {
            const resp = await fetch(`/api/v1/organizations/${organizationId}/roles/${updatedRole.id}`, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                'X-User-Role': 'DOMAIN_EXPERT',
              },
              body: JSON.stringify({
                name: updatedRole.title,
                description: updatedRole.description,
                levels: updatedRole.levels || ['Senior', 'Middle', 'Junior'],
                levelCompetencies: updatedRole.levelCompetencies || {},
                competencyIds: updatedRole.competencyIds || [],
                skillTargets: updatedRole.skillTargets || [],
              }),
            })
            if (!resp.ok) {
              throw new Error(`Role update failed (${resp.status})`)
            }
          }
          updateActiveCompany((comp) => ({
            ...comp,
            targetRoles: (comp.targetRoles || []).map((r) => (r.id === updatedRole.id ? updatedRole : r)),
          }))
        }
        committedChangeIds.add(ch.changeId)
      }

      const remaining = stagedChangesRef.current.filter((c) => !committedChangeIds.has(c.changeId))
      saveStagedChanges(organizationId, remaining)
      stagedChangesRef.current = remaining
      setStagedChanges(remaining)
      setShowCommitConfirm(false)
      if (onRefreshData) await onRefreshData()
      toast({
        title: copy('Changes Saved to Knowledge Graph', 'Đã lưu thay đổi vào Đồ thị tri thức'),
        description:
          remaining.length > 0
            ? copy(
                `Saved ${committedChangeIds.size} change(s); ${remaining.length} excluded change(s) kept in Changes.`,
                `Đã lưu ${committedChangeIds.size} thay đổi; giữ lại ${remaining.length} thay đổi đã loại trừ.`
              )
            : copy('All staged ontology updates are now persisted.', 'Toàn bộ cập nhật ontology đã được lưu thành công.'),
        variant: 'success',
      })
    } catch (err) {
      if (committedChangeIds.size > 0) {
        const remaining = stagedChangesRef.current.filter((c) => !committedChangeIds.has(c.changeId))
        saveStagedChanges(organizationId, remaining)
        stagedChangesRef.current = remaining
        setStagedChanges(remaining)
        if (onRefreshData) await onRefreshData()
      }
      toast({
        title: copy('Save Failed', 'Lưu thất bại'),
        description: err instanceof Error ? err.message : copy('Unable to commit staged changes.', 'Không thể lưu các thay đổi.'),
        variant: 'destructive',
      })
    } finally {
      setIsCommittingChanges(false)
    }
  }

  const openNodeDetailsForNode = (node: PlaygroundCustomNode) => {
    const cat = effectiveCatalogRef.current
    if (node.nodeType === 'competency') {
      const compModel = cat.competencies.find((c) => c.id === node.id || c.code === node.code)
      const target: CompetencyModel = compModel || {
        id: node.id,
        code: node.code,
        name: node.name,
        description: node.definition || '',
        status: node.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
        skillIds: [],
      }
      onViewCompetencyDetails?.(target)
    } else if (node.nodeType === 'skill') {
      const skillModel = cat.microSkills.find((s) => s.id === node.id || s.code === node.code)
      const target: MicroSkillModel = skillModel || {
        id: node.id,
        code: node.code,
        name: node.name,
        description: node.definition || '',
        status: node.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
      }
      onViewSkillDetails?.(target)
    } else if (node.nodeType === 'module') {
      const m = cat.modules.find((mod) => mod.id === node.id || mod.code === node.code)
      setViewingModuleDetails({
        metadata: {
          id: m?.id || node.id,
          version: m?.version ?? '1',
          status: m?.status ?? node.status ?? 'ACTIVE',
          reviewStatus: m?.reviewStatus ?? 'APPROVED',
          reviewedBy: null,
          reviewedAt: null,
        },
        title: m?.title || node.name,
        moduleType: m?.moduleType ?? null,
        contentUri: m?.contentUri ?? node.definition ?? null,
        contentType: m?.contentType ?? null,
        contentVersion: m?.contentVersion ?? null,
        duration: m?.durationMinutes ?? node.durationMinutes ?? null,
        teachings: (m?.teachesSkillIds || node.teachesSkillIds || []).map((sid, idx) => ({
          metadata: {
            id: `${m?.id || node.id}-${sid}`,
            version: '1',
            status: 'ACTIVE',
            reviewStatus: 'APPROVED',
            reviewedBy: null,
            reviewedAt: null,
          },
          skillId: sid,
          skillName:
            m?.teachesSkillNames?.[idx] ??
            cat.microSkills.find((s) => s.id === sid || s.code === sid)?.name ??
            null,
        })),
        knowledgeLevel: null,
        skillVersion: null,
      })
    } else if (node.nodeType === 'targetRole' || node.nodeType === 'level') {
      const roleModel = cat.targetRoles.find(
        (r) => r.id === (node.nodeType === 'level' ? node.targetRoleId : node.id) || r.code === node.code
      )
      if (roleModel) setViewingRoleDetails(roleModel)
    }
  }

  const handleRemoveAllRelationsForStagedDelete = (ch: StagedGraphChange) => {
    if (ch.kind !== 'delete_competency' && ch.kind !== 'delete_skill') return
    const idx = stagedChangesRef.current.findIndex((c) => c.changeId === ch.changeId)
    if (idx === -1) return

    const catalogBeforeDelete = applyStagedChangesToCatalog(
      competenciesRef.current,
      microSkillsRef.current,
      prerequisitesRef.current,
      learningModulesRef.current,
      targetRolesRef.current,
      stagedChangesRef.current.slice(0, idx)
    )

    const unlinkChanges: StagedGraphChange[] = []
    const makeId = () => `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    const edgeIdsToRemove: string[] = []

    if (ch.kind === 'delete_competency') {
      const comp = catalogBeforeDelete.competencies.find((c) => c.id === ch.id)
      const compKeys = new Set([ch.id, ch.snapshot.code].filter(Boolean))

      ;(comp?.skillIds ?? ch.snapshot.skillIds ?? []).forEach((sid) => {
        const sk = catalogBeforeDelete.microSkills.find((s) => s.id === sid || s.code === sid)
        if (sk) {
          unlinkChanges.push({
            changeId: makeId(),
            kind: 'remove_has_skill',
            compId: ch.id,
            compCode: comp?.code || ch.snapshot.code,
            compName: comp?.name || ch.snapshot.name,
            skillId: sk.id,
            skillCode: sk.code,
            skillName: sk.name,
          })
          edgeIdsToRemove.push(`has-skill-${ch.id}-${sk.id}`)
        }
      })

      catalogBeforeDelete.targetRoles.forEach((r) => {
        const status = String(r.status || '').toLowerCase()
        if (status === 'published' || status === 'approved' || status === 'submitted') return
        const inDirect = (r.competencyIds || []).some((cid) => compKeys.has(cid))
        const inLevels = Object.values(r.levelCompetencies || {}).some((ids) =>
          (ids || []).some((cid) => compKeys.has(cid))
        )
        if (!inDirect && !inLevels) return
        const nextLevelComps: Record<string, string[]> = {}
        Object.entries(r.levelCompetencies || {}).forEach(([lvl, ids]) => {
          nextLevelComps[lvl] = (ids || []).filter((cid) => !compKeys.has(cid))
        })
        unlinkChanges.push({
          changeId: makeId(),
          kind: 'update_role',
          roleId: r.id,
          roleCode: r.code,
          roleTitle: r.title,
          summary: `Unlinked ${ch.snapshot.code}`,
          prevRole: r,
          nextRole: {
            ...r,
            competencyIds: (r.competencyIds || []).filter((cid) => !compKeys.has(cid)),
            levelCompetencies: nextLevelComps,
          },
        })
      })
    } else {
      const sk = catalogBeforeDelete.microSkills.find((s) => s.id === ch.id)
      const skillKeys = new Set([ch.id, ch.snapshot.code].filter(Boolean))

      catalogBeforeDelete.competencies.forEach((c) => {
        if ((c.skillIds || []).some((sid) => skillKeys.has(sid))) {
          unlinkChanges.push({
            changeId: makeId(),
            kind: 'remove_has_skill',
            compId: c.id,
            compCode: c.code,
            compName: c.name,
            skillId: ch.id,
            skillCode: sk?.code || ch.snapshot.code,
            skillName: sk?.name || ch.snapshot.name,
          })
          edgeIdsToRemove.push(`has-skill-${c.id}-${ch.id}`)
        }
      })

      catalogBeforeDelete.prerequisites.forEach((p) => {
        const matchesSource = skillKeys.has(p.sourceSkillId) || (p.sourceSkillCode ? skillKeys.has(p.sourceSkillCode) : false)
        const matchesTarget = skillKeys.has(p.targetSkillId) || (p.targetSkillCode ? skillKeys.has(p.targetSkillCode) : false)
        if (matchesSource || matchesTarget) {
          unlinkChanges.push({
            changeId: makeId(),
            kind: 'remove_prereq',
            sourceSkillId: p.sourceSkillId,
            sourceCode: p.sourceSkillCode || p.sourceSkillId,
            sourceName: p.sourceSkillName || p.sourceSkillId,
            targetSkillId: p.targetSkillId,
            targetCode: p.targetSkillCode || p.targetSkillId,
            targetName: p.targetSkillName || p.targetSkillId,
          })
          edgeIdsToRemove.push(`prereq-${p.sourceSkillId}-${p.targetSkillId}`)
        }
      })

      catalogBeforeDelete.targetRoles.forEach((r) => {
        const status = String(r.status || '').toLowerCase()
        if (status === 'published' || status === 'approved' || status === 'submitted') return
        const used = (r.skillTargets || []).some(
          (st) => skillKeys.has(st.skillId) || (st.skillCode ? skillKeys.has(st.skillCode) : false)
        )
        if (!used) return
        unlinkChanges.push({
          changeId: makeId(),
          kind: 'update_role',
          roleId: r.id,
          roleCode: r.code,
          roleTitle: r.title,
          summary: `Unlinked ${ch.snapshot.code}`,
          prevRole: r,
          nextRole: {
            ...r,
            skillTargets: (r.skillTargets || []).filter(
              (st) => !(skillKeys.has(st.skillId) || (st.skillCode ? skillKeys.has(st.skillCode) : false))
            ),
          },
        })
      })
    }

    if (unlinkChanges.length === 0) {
      const currentConflicts = stagedConflictsMap.get(ch.changeId) || []
      const refLabels = currentConflicts.flatMap((c) => c.references.map((r) => r.label))
      toast({
        title: copy('No Removable Relationships Found', 'Không có liên kết nào có thể tự gỡ'),
        description:
          refLabels.length > 0
            ? copy(
                `Blocked by locked/read-only reference(s): ${refLabels.join(', ')}`,
                `Bị chặn bởi liên kết đã khóa/chỉ đọc: ${refLabels.join(', ')}`
              )
            : copy(
                'Remaining references belong to locked/published roles or learning modules.',
                'Các liên kết còn lại thuộc về vai trò đã xuất bản hoặc học phần.'
              ),
        variant: 'default',
      })
      return
    }

    updateStagedChanges((prev) => {
      const targetIdx = prev.findIndex((c) => c.changeId === ch.changeId)
      if (targetIdx === -1) return prev
      return [...prev.slice(0, targetIdx), ...unlinkChanges, ...prev.slice(targetIdx)]
    })

    if (edgeIdsToRemove.length > 0 && edgesDataSetRef.current) {
      const existing = edgeIdsToRemove.filter((eid) => Boolean(edgesDataSetRef.current?.get(eid)))
      if (existing.length > 0) {
        edgesDataSetRef.current.remove(existing)
        setCanvasEdges((prev) => prev.filter((e) => !existing.includes(String(e.id || ''))))
      }
    }

    toast({
      title: copy('Relationships Removed (Staged)', 'Đã gỡ các liên kết (tạm thời)'),
      description: copy(
        `Staged ${unlinkChanges.length} unlink change(s) before deleting ${ch.snapshot.code}.`,
        `Đã thêm ${unlinkChanges.length} thao tác gỡ liên kết trước khi xóa ${ch.snapshot.code}.`
      ),
      variant: 'success',
    })
  }

  const requestDeleteSelectedNode = (node: PlaygroundCustomNode) => {
    if (node.nodeType !== 'competency' && node.nodeType !== 'skill') return
    if (isNodeCrossDept(node)) {
      toast({
        title: copy('Read-only Node', 'Nút chỉ đọc'),
        description: copy(
          'You can only delete competencies and micro-skills in your own department.',
          'Bạn chỉ có thể xóa Competency và Micro-skill thuộc phòng ban của mình.'
        ),
        variant: 'destructive',
      })
      return
    }
    const typeLabel = node.nodeType === 'competency' ? 'Competency' : 'Micro-skill'
    if (node.nodeType === 'competency') {
      const base = effectiveCatalogRef.current.competencies.find((c) => c.id === node.id)
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'delete_competency',
          id: node.id,
          snapshot: {
            id: node.id,
            code: base?.code || node.code,
            name: base?.name || node.name,
            description: base?.description || node.definition || '',
            status: base?.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
            skillIds: base?.skillIds || [],
          },
        },
      ])
    } else {
      const base = effectiveCatalogRef.current.microSkills.find((s) => s.id === node.id)
      updateStagedChanges((prev) => [
        ...prev,
        {
          changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: 'delete_skill',
          id: node.id,
          snapshot: {
            id: node.id,
            code: base?.code || node.code,
            name: base?.name || node.name,
            description: base?.description || node.definition || '',
            status: base?.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE',
            provision: node.provision || provisionForm(skillDefinitionsRef.current[node.id]),
          },
        },
      ])
    }
    handleRemoveNodeFromCanvas(node.id)
    toast({
      title: copy(`${typeLabel} Deleted (Staged)`, `Đã xóa ${typeLabel} (tạm thời)`),
      description: copy(`${node.code} — ${node.name}. Save Changes to persist.`, `${node.code} — ${node.name}. Nhấn Lưu thay đổi để ghi.`),
      variant: 'success',
    })
  }

  const handleRollbackChangeRef = React.useRef(handleRollbackChange)
  const handleDeleteEdgeRef = React.useRef(handleDeleteEdge)
  const requestDeleteSelectedNodeRef = React.useRef(requestDeleteSelectedNode)
  const duplicateNodeToCanvasRef = React.useRef(duplicateNodeToCanvas)
  const addDraftNodeToCanvasRef = React.useRef(addDraftNodeToCanvas)
  const requestClearCanvasRef = React.useRef(requestClearCanvas)
  const handleStartConnectRef = React.useRef(handleStartConnect)
  const handleActivateNodeRef = React.useRef(handleActivateNode)
  const handleRemoveNodeFromCanvasRef = React.useRef(handleRemoveNodeFromCanvas)
  const handleSwitchEdgeDirectionRef = React.useRef(handleSwitchEdgeDirection)
  const openNodeDetailsForNodeRef = React.useRef(openNodeDetailsForNode)
  const isNodeCrossDeptRef = React.useRef(isNodeCrossDept)
  const toastRef = React.useRef(toast)
  const copyRef = React.useRef(copy)
  React.useLayoutEffect(() => {
    handleRollbackChangeRef.current = handleRollbackChange
    handleDeleteEdgeRef.current = handleDeleteEdge
    requestDeleteSelectedNodeRef.current = requestDeleteSelectedNode
    duplicateNodeToCanvasRef.current = duplicateNodeToCanvas
    addDraftNodeToCanvasRef.current = addDraftNodeToCanvas
    requestClearCanvasRef.current = requestClearCanvas
    handleStartConnectRef.current = handleStartConnect
    handleActivateNodeRef.current = handleActivateNode
    handleRemoveNodeFromCanvasRef.current = handleRemoveNodeFromCanvas
    handleSwitchEdgeDirectionRef.current = handleSwitchEdgeDirection
    openNodeDetailsForNodeRef.current = openNodeDetailsForNode
    isNodeCrossDeptRef.current = isNodeCrossDept
    toastRef.current = toast
    copyRef.current = copy
  })

  // Keyboard shortcuts for graph actions
  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (activeTabRef.current !== 'graph') return
      const target = e.target as HTMLElement | null
      const hasMod = e.ctrlKey || e.metaKey
      const keyLower = e.key.toLowerCase()
      const code = e.code

      if (document.querySelector('[role="dialog"]')) return

      // Allow Alt+A even while focused inside Edit tab inputs
      if (e.altKey && !hasMod && !e.shiftKey && (code === 'KeyA' || keyLower === 'a')) {
        const selNode = selectedNodeRef.current
        if (
          selNode &&
          (selNode.nodeType === 'competency' || selNode.nodeType === 'skill') &&
          !isNodeCrossDeptRef.current(selNode)
        ) {
          const liveComp =
            selNode.nodeType === 'competency'
              ? effectiveCatalogRef.current.competencies.find((c) => c.id === selNode.id)
              : undefined
          const liveSkill =
            selNode.nodeType === 'skill'
              ? effectiveCatalogRef.current.microSkills.find((s) => s.id === selNode.id)
              : undefined
          const effStatus = String(
            liveComp?.status || liveSkill?.status || selNode.status || 'ACTIVE'
          ).toUpperCase()
          if (effStatus === 'DRAFT') {
            e.preventDefault()
            const draft =
              liveEditDraftRef.current?.nodeId === selNode.id ? liveEditDraftRef.current : undefined
            handleActivateNodeRef.current(
              selNode.nodeType,
              selNode.id,
              draft
                ? {
                    code: draft.code,
                    name: draft.name,
                    description: draft.description,
                    provision: draft.provision,
                  }
                : undefined
            )
          }
        }
        return
      }

      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      // Ctrl/Cmd + Z -> Undo last staged change
      if (hasMod && !e.shiftKey && !e.altKey && (code === 'KeyZ' || keyLower === 'z')) {
        if (stagedChangesRef.current.length === 0) return
        e.preventDefault()
        const lastChange = stagedChangesRef.current[stagedChangesRef.current.length - 1]
        handleRollbackChangeRef.current(lastChange.changeId)
        return
      }

      // Ctrl/Cmd + C -> Copy selected Competency or Micro-skill node
      if (hasMod && !e.shiftKey && !e.altKey && (code === 'KeyC' || keyLower === 'c')) {
        const node = selectedNodeRef.current
        if (node && (node.nodeType === 'competency' || node.nodeType === 'skill')) {
          e.preventDefault()
          copiedNodeRef.current = node
          toastRef.current({
            title: copyRef.current('Node Copied', 'Đã sao chép nút'),
            description: copyRef.current(
              `${node.code} copied. Press Ctrl+V to duplicate.`,
              `Đã sao chép ${node.code}. Nhấn Ctrl+V để nhân bản.`
            ),
            variant: 'default',
          })
        }
        return
      }

      // Ctrl/Cmd + V -> Duplicate copied node
      if (hasMod && !e.shiftKey && !e.altKey && (code === 'KeyV' || keyLower === 'v')) {
        if (copiedNodeRef.current) {
          e.preventDefault()
          duplicateNodeToCanvasRef.current(copiedNodeRef.current)
        }
        return
      }

      // Ctrl/Cmd + S -> Open Save Changes modal
      if (hasMod && !e.shiftKey && !e.altKey && (code === 'KeyS' || keyLower === 's')) {
        e.preventDefault()
        if (stagedChangesRef.current.length > 0 && !isCommittingChanges) {
          setShowCommitConfirm(true)
        }
        return
      }

      // Ctrl/Cmd + B -> Toggle left palette sidebar
      if (hasMod && !e.shiftKey && !e.altKey && (code === 'KeyB' || keyLower === 'b')) {
        e.preventDefault()
        setIsPaletteOpen((prev) => !prev)
        return
      }

      // Alt shortcuts for global, viewport, and selected node/edge actions (avoids Vimium/Surfingkeys single-key conflicts)
      if (e.altKey && !hasMod) {
        // Global toolbar actions
        if (!e.shiftKey && (code === 'KeyC' || keyLower === 'c')) {
          e.preventDefault()
          void addDraftNodeToCanvasRef.current('competency')
          return
        }
        if (!e.shiftKey && (code === 'KeyS' || keyLower === 's')) {
          e.preventDefault()
          void addDraftNodeToCanvasRef.current('skill')
          return
        }
        if (e.shiftKey && (code === 'KeyC' || keyLower === 'c')) {
          e.preventDefault()
          if (canvasNodesRef.current.length > 0) {
            requestClearCanvasRef.current()
          }
          return
        }
        if (!e.shiftKey && (code === 'KeyH' || keyLower === 'h')) {
          e.preventDefault()
          setSelectedNode(null)
          setSelectedEdge(null)
          clearNeighborDimmingRef.current()
          setIsChangesPanelOpen((prev) => !prev)
          setRightSidebarTab('changes')
          return
        }
        if (!e.shiftKey && (code === 'KeyK' || keyLower === 'k')) {
          e.preventDefault()
          setIsShortcutsModalOpen((prev) => !prev)
          return
        }

        // Viewport & Zoom
        if (e.key === '+' || e.key === '=' || code === 'Equal' || code === 'NumpadAdd') {
          e.preventDefault()
          const scale = networkRef.current?.getScale() || 1
          networkRef.current?.moveTo({
            scale: scale * 1.25,
            animation: { duration: 280, easingFunction: 'easeInOutCubic' },
          })
          return
        }
        if (e.key === '-' || code === 'Minus' || code === 'NumpadSubtract') {
          e.preventDefault()
          const scale = networkRef.current?.getScale() || 1
          networkRef.current?.moveTo({
            scale: scale * 0.8,
            animation: { duration: 280, easingFunction: 'easeInOutCubic' },
          })
          return
        }
        if (code === 'Digit0' || code === 'Numpad0' || e.key === '0') {
          e.preventDefault()
          networkRef.current?.fit({ animation: { duration: 480, easingFunction: 'easeInOutCubic' } })
          return
        }
        if (e.key === 'Enter' || code === 'Enter') {
          e.preventDefault()
          setIsFullscreen((prev) => !prev)
          setTimeout(() => {
            if (networkRef.current && containerRef.current) {
              networkRef.current.setSize(
                `${containerRef.current.clientWidth || 800}px`,
                `${containerRef.current.clientHeight || 650}px`
              )
              networkRef.current.redraw()
              networkRef.current.fit({ animation: { duration: 420, easingFunction: 'easeInOutCubic' } })
            }
          }, 120)
          return
        }

        // Selected Edge: Alt+X (Switch Direction)
        if (selectedEdgeRef.current && !e.shiftKey && (code === 'KeyX' || keyLower === 'x')) {
          const edgeIdStr = String(selectedEdgeRef.current.id || '')
          if (edgeIdStr.startsWith('prereq-')) {
            e.preventDefault()
            handleSwitchEdgeDirectionRef.current(selectedEdgeRef.current)
          }
          return
        }

        // Selected Node actions
        const selNode = selectedNodeRef.current
        if (!selNode) return

        if (!e.shiftKey && (code === 'KeyL' || keyLower === 'l')) {
          e.preventDefault()
          handleStartConnectRef.current(selNode)
        } else if (!e.shiftKey && (code === 'KeyN' || keyLower === 'n')) {
          e.preventDefault()
          handleExpandNeighborsRef.current(selNode.id)
        } else if (!e.shiftKey && (code === 'KeyV' || keyLower === 'v')) {
          e.preventDefault()
          openNodeDetailsForNodeRef.current(selNode)
        } else if (e.shiftKey && (code === 'KeyH' || keyLower === 'h')) {
          e.preventDefault()
          handleRemoveNodeFromCanvasRef.current(selNode.id)
        }
        return
      }

      if (hasMod) return

      // Escape -> Cancel connect mode or deselect
      if (e.key === 'Escape') {
        if (isConnectModeRef.current) {
          e.preventDefault()
          handleCancelConnect()
        } else if (selectedNodeRef.current || selectedEdgeRef.current) {
          e.preventDefault()
          setSelectedNode(null)
          setSelectedEdge(null)
          clearNeighborDimmingRef.current()
        }
        return
      }

      // Delete / Backspace -> Delete selected edge or selected Competency/Micro-skill node
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedEdgeRef.current) {
          e.preventDefault()
          const edgeToDelete = selectedEdgeRef.current
          handleDeleteEdgeRef.current(edgeToDelete)
          setSelectedEdge(null)
          return
        }
        if (selectedNodeRef.current) {
          e.preventDefault()
          const nodeToDelete = selectedNodeRef.current
          if (nodeToDelete.nodeType === 'competency' || nodeToDelete.nodeType === 'skill') {
            requestDeleteSelectedNodeRef.current(nodeToDelete)
          }
        }
      }
    }

    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [handleCancelConnect, isCommittingChanges])

  const availableDepartments = React.useMemo(() => {
    const deptSet = new Set<string>()
    competencies.forEach((c) => {
      if (c.departmentName?.trim()) deptSet.add(c.departmentName.trim())
    })
    microSkills.forEach((s) => {
      const ext = s as MicroSkillModel & { departmentName?: string }
      if (ext.departmentName?.trim()) deptSet.add(ext.departmentName.trim())
    })
    ;(targetRoles || []).forEach((r) => {
      if (r.department?.trim()) deptSet.add(r.department.trim())
    })
    return Array.from(deptSet).sort((a, b) => a.localeCompare(b))
  }, [competencies, microSkills, targetRoles])

  // Filter palette items
  const paletteItems = React.useMemo(() => {
    const q = searchQuery.toLowerCase().trim()
    const items: Array<{
      id: string
      type: 'targetRole' | 'competency' | 'skill' | 'module'
      code: string
      name: string
      description?: string
      status?: string
      departmentName?: string
    }> = []

    if (filterType === 'all' || filterType === 'targetRole') {
      const isRoleAllowedInPalette = (r: TargetRoleModel) => {
        if (!r) return false
        if (r.title?.toLowerCase() === 'testing1' || r.code?.toUpperCase() === 'ROLE-07TM') return false
        const raw = String(r.status || 'DRAFT').trim().toUpperCase()
        const isStaged = raw === 'STAGED' || (Boolean(r.isStaffingEnabled) && raw !== 'PUBLISHED' && raw !== 'ACTIVE' && raw !== 'REJECTED')
        const eff = isStaged ? 'STAGED' : (raw === 'REJECT' || raw === 'REJECTED') ? 'REJECTED' : raw
        return eff === 'DRAFT' || eff === 'STAGED' || eff === 'REJECTED'
      }

      const propRoles = effectiveCatalog.targetRoles.filter(isRoleAllowedInPalette)
      const activeRoles = (getActiveCompany()?.targetRoles || []).filter(isRoleAllowedInPalette)
      // Prefer authoritative live propRoles if passed, otherwise active company roles
      const sourceRoles = propRoles.length > 0 ? propRoles : activeRoles

      const compareRoleVersions = (vA: string = '1.0', vB: string = '1.0') => {
        const partsA = vA.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
        const partsB = vB.replace(/^v/i, '').split('.').map((n) => parseInt(n, 10) || 0)
        const maxLen = Math.max(partsA.length, partsB.length)
        for (let i = 0; i < maxLen; i++) {
          const a = partsA[i] || 0
          const b = partsB[i] || 0
          if (a !== b) return a - b
        }
        return 0
      }

      const roleMap = new Map<string, TargetRoleModel>()
      for (const r of sourceRoles) {
        if (r && (r.id || r.code)) {
          const key = (r.code || r.id || '').trim().toUpperCase()
          const existing = roleMap.get(key)
          if (!existing) {
            roleMap.set(key, r)
          } else {
            // Pick the later version
            const cmp = compareRoleVersions(r.version, existing.version)
            if (cmp > 0) {
              roleMap.set(key, r)
            }
          }
        }
      }

      roleMap.forEach((r) => {
        if (r.title?.toLowerCase() === 'testing1' || r.code?.toUpperCase() === 'ROLE-07TM') {
          return
        }
        const rawStatus = (r.status || 'DRAFT').trim().toUpperCase()
        const isStaged = rawStatus === 'STAGED' || (Boolean(r.isStaffingEnabled) && rawStatus !== 'PUBLISHED' && rawStatus !== 'ACTIVE')

        const displayStatus = isStaged
          ? 'STAGED'
          : (rawStatus === 'REJECT' || rawStatus === 'REJECTED')
            ? 'REJECTED'
            : (rawStatus === 'PUBLISHED' || rawStatus === 'ACTIVE')
              ? 'PUBLISHED'
              : rawStatus === 'SUBMITTED'
                ? 'SUBMITTED'
                : 'DRAFT'

        // Only draft, staged, and rejected roles can be authored/explored in the ontology palette
        if (displayStatus !== 'DRAFT' && displayStatus !== 'STAGED' && displayStatus !== 'REJECTED') {
          return
        }

        const roleCode = r.code || r.id || ''
        const roleTitle = r.title || ''
        if (!q || roleCode.toLowerCase().includes(q) || roleTitle.toLowerCase().includes(q)) {
          items.push({
            id: r.id,
            type: 'targetRole',
            code: roleCode,
            name: roleTitle,
            description: r.description,
            status: displayStatus,
            departmentName: r.department?.trim() || undefined,
          })
        }
      })
    }

    if (filterType === 'all' || filterType === 'competency') {
      effectiveCatalog.competencies.forEach((c) => {
        if (!q || c.code.toLowerCase().includes(q) || c.name.toLowerCase().includes(q)) {
          items.push({
            id: c.id,
            type: 'competency',
            code: c.code || c.id,
            name: c.name,
            description: c.description,
            status: (c.status || 'ACTIVE').toUpperCase(),
            departmentName: c.departmentName?.trim() || undefined,
          })
        }
      })
    }

    if (filterType === 'all' || filterType === 'skill') {
      effectiveCatalog.microSkills.forEach((s) => {
        const ext = s as MicroSkillModel & { departmentName?: string }
        if (!q || s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q)) {
          items.push({
            id: s.id,
            type: 'skill',
            code: s.code,
            name: s.name,
            description: s.description,
            status: (s.status || 'ACTIVE').toUpperCase(),
            departmentName: ext.departmentName?.trim() || undefined,
          })
        }
      })
    }

    if (filterType === 'all' || filterType === 'module') {
      effectiveCatalog.modules.forEach((m) => {
        if (!q || (m.code || '').toLowerCase().includes(q) || (m.title || '').toLowerCase().includes(q)) {
          items.push({
            id: m.id,
            type: 'module',
            code: m.code || m.id,
            name: m.title,
            description: m.contentUri || '',
            status: (m.status || 'ACTIVE').toUpperCase(),
          })
        }
      })
    }

    return items.filter((item) => {
      if (filterStatus !== 'all' && (item.status || 'ACTIVE').toUpperCase() !== filterStatus) {
        return false
      }
      if (
        filterDepartment !== 'all' &&
        (item.departmentName || '').trim().toLowerCase() !== filterDepartment.toLowerCase()
      ) {
        return false
      }
      return true
    })
  }, [effectiveCatalog, searchQuery, filterType, filterStatus, filterDepartment])

  const nodesOnCanvasIds = React.useMemo(() => {
    return new Set(canvasNodes.map((n) => n.id))
  }, [canvasNodes])

  return (
    <div
      className={cn(
        'rounded-xl border border-border bg-card overflow-hidden flex flex-col',
        isFullscreen
          ? 'fixed inset-0 z-50 rounded-none m-0 border-0 h-screen w-screen'
          : 'h-[750px] shadow-sm'
      )}
    >
      {/* PLAYGROUND TOP BAR */}
      <div className="px-4 py-3 border-b border-border bg-card shadow-xs z-20 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsPaletteOpen((prev) => !prev)}
            className="h-8 w-8 p-0 shrink-0"
            title={copy(
              isPaletteOpen ? 'Collapse sidebar (Ctrl+B)' : 'Expand sidebar (Ctrl+B)',
              isPaletteOpen ? 'Thu gọn thanh bên (Ctrl+B)' : 'Mở rộng thanh bên (Ctrl+B)'
            )}
            aria-label={isPaletteOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {isPaletteOpen ? <PanelLeftClose className="h-4 w-4 text-muted-foreground" /> : <PanelLeftOpen className="h-4 w-4 text-muted-foreground" />}
          </Button>

          <div className="hidden sm:flex items-center gap-2 border-l border-border pl-3">
            <span className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <Sparkles className="h-4 w-4 text-primary" />
              Interactive Ontology Playground
            </span>
            <Badge variant="outline" className="font-mono text-[10px] text-muted-foreground">
              {canvasNodes.length} nodes on canvas
            </Badge>
            {activeRoleLevelFilter?.levelName && (
              <Badge variant="warning" className="font-mono text-[10px] flex items-center gap-1 font-semibold">
                <Filter className="h-3 w-3" />
                Level: {activeRoleLevelFilter.levelName}
              </Badge>
            )}
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-1.5 flex-wrap">
          {isConnectMode && connectSourceNode && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-secondary/70 border border-primary/25 text-xs font-medium text-primary select-none">
              <LinkIcon className="h-3.5 w-3.5 shrink-0" />
              <span>
                {copy('Connecting from', 'Đang nối từ')} <strong>{connectSourceNode.code}</strong>
              </span>
              <button
                type="button"
                onClick={handleCancelConnect}
                className="ml-0.5 rounded p-0.5 text-primary/80 hover:text-primary hover:bg-primary/10 transition-colors cursor-pointer"
                aria-label="Cancel connect mode"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
          )}

          {/* Add Draft Competency / Micro-skill directly to canvas & Neo4j */}
          <Button
            variant="outline"
            size="sm"
            disabled={isCreatingDraftNode}
            onClick={() => void addDraftNodeToCanvas('competency')}
            className="gap-1 text-xs font-semibold"
            title={copy(
              'Create draft Competency in database and place on canvas (Alt+C)',
              'Tạo Competency nháp trong cơ sở dữ liệu và đặt lên đồ thị (Alt+C)'
            )}
          >
            {isCreatingDraftNode ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Competency</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={isCreatingDraftNode}
            onClick={() => void addDraftNodeToCanvas('skill')}
            className="gap-1 text-xs font-semibold"
            title={copy(
              'Create draft Micro-skill in database and place on canvas (Alt+S)',
              'Tạo Micro-skill nháp trong cơ sở dữ liệu và đặt lên đồ thị (Alt+S)'
            )}
          >
            {isCreatingDraftNode ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            <span>Micro-skill</span>
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={requestClearCanvas}
            disabled={canvasNodes.length === 0}
            className="gap-1.5 text-xs font-semibold border-primary/30 text-primary hover:bg-secondary disabled:opacity-45"
            title={copy('Clear all nodes from canvas (Alt+Shift+C)', 'Xóa toàn bộ nút khỏi đồ thị (Alt+Shift+C)')}
          >
            <Eraser className="h-3.5 w-3.5" />
            <span>{copy('Clear', 'Xóa sạch')}</span>
          </Button>
          <Button
            variant={stagedChanges.length > 0 ? 'primary' : 'outline'}
            size="sm"
            onClick={() => {
              setSelectedNode(null)
              setSelectedEdge(null)
              clearNeighborDimming()
              setIsChangesPanelOpen(true)
              setRightSidebarTab('changes')
            }}
            className="gap-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.98]"
            title={copy(
              'View staged local changes and save to Knowledge Graph (Alt+H)',
              'Xem các thay đổi tạm thời và lưu vào Đồ thị tri thức (Alt+H)'
            )}
          >
            {stagedChanges.length > 0 ? (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-white opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-white" />
              </span>
            ) : (
              <History className="h-3.5 w-3.5" />
            )}
            <span>{copy('Changes', 'Thay đổi')}</span>
            {stagedChanges.length > 0 && (
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full bg-white/20 text-[10px] font-bold">
                {stagedChanges.length}
              </span>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 px-2.5 text-xs font-semibold transition-all duration-150 active:scale-95"
            onClick={() => setIsShortcutsModalOpen(true)}
            title={copy('View all keyboard shortcuts (Alt+K)', 'Xem tất cả phím tắt (Alt+K)')}
          >
            <Keyboard className="h-3.5 w-3.5" />
            <span className="hidden md:inline">{copy('Shortcuts', 'Phím tắt')}</span>
          </Button>
        </div>
      </div>

      {/* PLAYGROUND MAIN WORKSPACE */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* PALETTE SIDEBAR (DRAGGABLE ENTITIES) */}
        {isPaletteOpen && (
          <aside className="w-80 border-r border-border bg-card shadow-[2px_0_10px_-3px_rgba(15,23,42,0.07)] flex flex-col shrink-0 z-10 transition-all duration-200">
            {/* Palette Search & Filter */}
            <div className="p-3 border-b border-border space-y-2 bg-muted/25">
              <div className="relative">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search code or name..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-8 pr-3 py-1.5 rounded-md bg-background border border-border text-foreground text-xs focus:outline-none focus:ring-1 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-1.5">
                <Combobox
                  size="sm"
                  clearable={false}
                  aria-label="Filter by type"
                  value={filterType}
                  onChange={(val) => setFilterType((val as 'all' | 'targetRole' | 'competency' | 'skill' | 'module') || 'all')}
                  searchPlaceholder={copy('Search type...', 'Tìm loại...')}
                  options={[
                    { value: 'all', label: copy('All Types', 'Tất cả loại') },
                    { value: 'targetRole', label: copy('Roles', 'Vai trò') },
                    { value: 'competency', label: copy('Competencies', 'Năng lực') },
                    { value: 'skill', label: copy('Micro-skills', 'Kỹ năng') },
                    { value: 'module', label: copy('Modules', 'Học phần') },
                  ]}
                />
                <Combobox
                  size="sm"
                  clearable={false}
                  aria-label="Filter by status"
                  value={filterStatus}
                  onChange={(val) => setFilterStatus(val || 'all')}
                  searchPlaceholder={copy('Search status...', 'Tìm trạng thái...')}
                  options={[
                    { value: 'all', label: copy('All Status', 'Tất cả trạng thái') },
                    { value: 'ACTIVE', label: copy('Active', 'Hoạt động') },
                    { value: 'DRAFT', label: copy('Draft', 'Bản nháp') },
                    { value: 'STAGED', label: copy('Staged', 'Đã lên lịch') },
                    { value: 'REJECTED', label: copy('Rejected', 'Từ chối') },
                  ]}
                />
              </div>

              <Combobox
                size="sm"
                clearable={false}
                aria-label="Filter by department"
                value={filterDepartment}
                onChange={(val) => setFilterDepartment(val || 'all')}
                searchPlaceholder={copy('Search department...', 'Tìm phòng ban...')}
                options={[
                  { value: 'all', label: copy('All Departments', 'Tất cả phòng ban') },
                  ...availableDepartments.map((dept) => ({ value: dept, label: dept })),
                ]}
              />
            </div>

            {/* Draggable Items List */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5">
              {isLoading ? (
                <div className="py-12 flex flex-col items-center justify-center text-center space-y-2.5 text-muted-foreground">
                  <Loader2 className="h-5 w-5 animate-spin text-primary" />
                  <p className="text-xs font-medium">Fetching catalog from database...</p>
                </div>
              ) : paletteItems.length === 0 ? (
                <div className="py-8 text-center text-xs text-muted-foreground">
                  No matching entities found.
                </div>
              ) : (
                paletteItems.map((item) => {
                  const isOnCanvas = nodesOnCanvasIds.has(item.id)
                  const isComp = item.type === 'competency'

                  return (
                    <div
                      key={item.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, item)}
                      onClick={() => {
                        if (isConnectMode && isOnCanvas) {
                          const n = canvasNodesRef.current.find((cn) => cn.id === item.id)
                          if (n) handleNodeClickForConnect(n)
                        } else if (isOnCanvas) {
                          networkRef.current?.selectNodes([item.id])
                          networkRef.current?.focus(item.id, {
                            scale: 1.25,
                            animation: { duration: 300, easingFunction: 'easeInOutQuad' },
                          })
                          const node = canvasNodesRef.current.find((n) => n.id === item.id)
                          if (node) {
                            setSelectedNode(node)
                            applyNeighborDimming(node.id)
                          }
                        } else {
                          handleAddItemToCanvas(item)
                        }
                      }}
                      className={cn(
                        'group p-2.5 rounded-lg border text-xs flex items-start gap-2 select-none cursor-pointer transition-all',
                        isOnCanvas
                          ? 'border-border bg-card/60 opacity-75 hover:opacity-100 hover:border-primary/40'
                          : 'border-border/80 bg-card hover:border-primary/50 hover:shadow-xs'
                      )}
                      title={isOnCanvas ? "Click to focus on canvas" : "Click or drag to add onto canvas"}
                    >
                      <GripVertical className="h-4 w-4 text-muted-foreground/60 shrink-0 mt-0.5 group-hover:text-primary transition-colors cursor-grab active:cursor-grabbing" />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={cn(
                              'font-mono text-[10px] font-bold px-1.5 py-0.5 rounded',
                              item.type === 'targetRole'
                                ? 'bg-orange-500/10 text-orange-600'
                                : isComp
                                ? 'bg-purple-500/10 text-purple-700'
                                : 'bg-emerald-500/10 text-emerald-600'
                            )}
                          >
                            {item.code.length > 24 && item.code.includes('-')
                              ? item.type === 'module'
                                ? 'MODULE'
                                : 'PRACTICE'
                              : item.code}
                          </span>
                          {item.status && item.type === 'targetRole' && (
                            <span
                              className={cn(
                                'text-[9px] font-bold px-1 py-0.5 rounded font-mono',
                                item.status === 'PUBLISHED' || item.status === 'ACTIVE'
                                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-400'
                                  : item.status === 'STAGED'
                                    ? 'bg-indigo-500/15 text-indigo-700 dark:text-indigo-400'
                                    : item.status === 'REJECTED'
                                      ? 'bg-destructive/15 text-destructive'
                                      : 'bg-warning/15 text-warning'
                              )}
                            >
                              {item.status}
                            </span>
                          )}
                          {isOnCanvas ? (
                            <span className="text-[10px] text-muted-foreground italic font-medium ml-auto flex items-center gap-1">
                              <Check className="h-3 w-3 text-emerald-600" />
                              On canvas
                            </span>
                          ) : (
                            <span className="text-[10px] text-primary font-semibold ml-auto flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
                              <Plus className="h-3 w-3" />
                              Add
                            </span>
                          )}
                        </div>
                        <p className="font-medium text-foreground text-xs mt-1 truncate">{item.name}</p>
                        {item.description && (
                          <p className="text-[11px] text-muted-foreground line-clamp-1 mt-0.5 leading-snug">
                            {item.description}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            <div className="p-2.5 border-t border-border bg-background text-[11px] text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Click or drag any item to place on the canvas.</span>
            </div>
          </aside>
        )}

        {/* VIS-NETWORK GRAPH CANVAS CONTAINER */}
        <div
          ref={canvasWrapperRef}
          onDragOver={(e) => e.preventDefault()}
          onDrop={handleDrop}
          className={cn(
            'flex-1 relative overflow-hidden bg-muted/30',
            isFullscreen ? 'h-full w-full' : 'm-2.5 rounded-lg border border-border/90 shadow-2xs'
          )}
        >
          {/* Dedicated canvas element with ZERO React children to prevent removeChild conflicts */}
          <div
            ref={containerRef}
            className="w-full h-full cursor-grab active:cursor-grabbing"
            style={{
              backgroundColor: 'hsl(var(--muted) / 0.55)',
              backgroundImage: 'radial-gradient(hsl(var(--muted-foreground) / 0.24) 1.25px, transparent 1.25px)',
              backgroundSize: '24px 24px',
            }}
          />

          {/* Quick-Connect Arrows on all 4 sides of hovered node (subtle draw.io-style) */}
          {quickConnectAnchor && !isConnectMode && (
            <>
              {(
                [
                  {
                    dir: 'top',
                    x: quickConnectAnchor.top.x,
                    y: quickConnectAnchor.top.y - 16,
                    Icon: ArrowUp,
                  },
                  {
                    dir: 'right',
                    x: quickConnectAnchor.right.x + 16,
                    y: quickConnectAnchor.right.y,
                    Icon: ArrowRight,
                  },
                  {
                    dir: 'bottom',
                    x: quickConnectAnchor.bottom.x,
                    y: quickConnectAnchor.bottom.y + 16,
                    Icon: ArrowDown,
                  },
                  {
                    dir: 'left',
                    x: quickConnectAnchor.left.x - 16,
                    y: quickConnectAnchor.left.y,
                    Icon: ArrowLeft,
                  },
                ] as const
              ).map(({ dir, x, y, Icon }) => (
                <button
                  key={dir}
                  type="button"
                  onMouseEnter={() => {
                    isHoveringQuickConnectRef.current = true
                    if (blurQuickConnectTimerRef.current !== null) {
                      window.clearTimeout(blurQuickConnectTimerRef.current)
                      blurQuickConnectTimerRef.current = null
                    }
                  }}
                  onMouseLeave={() => {
                    isHoveringQuickConnectRef.current = false
                    setQuickConnectAnchor(null)
                  }}
                  onClick={(e) => {
                    e.stopPropagation()
                    isHoveringQuickConnectRef.current = false
                    const source = quickConnectAnchor.node
                    setQuickConnectAnchor(null)
                    handleStartConnect(source)
                  }}
                  style={{
                    left: `${x}px`,
                    top: `${y}px`,
                  }}
                  title={copy(
                    `Connect from ${quickConnectAnchor.node.code}`,
                    `Kết nối từ ${quickConnectAnchor.node.code}`
                  )}
                  aria-label={copy(
                    `Connect from ${quickConnectAnchor.node.code}`,
                    `Kết nối từ ${quickConnectAnchor.node.code}`
                  )}
                  className="absolute z-20 -translate-x-1/2 -translate-y-1/2 h-8 w-8 rounded-full bg-transparent text-slate-500/85 hover:text-primary hover:bg-primary/15 flex items-center justify-center hover:scale-115 transition-all cursor-pointer drop-shadow-xs"
                >
                  <Icon className="h-5 w-5" />
                </button>
              ))}
            </>
          )}

          {/* Floating Connecting Mode Instructional Banner */}
          {isConnectMode && connectSourceNode && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-primary text-primary-foreground px-4 py-2 rounded-full shadow-lg flex items-center gap-3 text-xs font-semibold animate-in fade-in slide-in-from-top-2 border border-white/20 select-none">
              <div className="flex items-center gap-2">
                <LinkIcon className="h-4 w-4 animate-spin text-white" />
                <span>
                  {copy('Connecting from', 'Đang nối từ')} <strong>{connectSourceNode.code}</strong>.{' '}
                  {copy('Click target node to link!', 'Nhấn vào nút đích để liên kết!')}
                </span>
              </div>
              <button
                type="button"
                onClick={handleCancelConnect}
                className="ml-1 bg-white/20 hover:bg-white/30 text-white rounded-full px-2.5 py-0.5 text-[11px] font-bold cursor-pointer transition-colors"
              >
                {copy('Cancel', 'Hủy')}
              </button>
            </div>
          )}

          {/* Loading Indication Overlay */}
          {isLoading && (
            <div className="absolute inset-0 bg-background/85 backdrop-blur-xs flex flex-col items-center justify-center p-6 text-center space-y-3 z-30 animate-in fade-in duration-200">
              <div className="p-3.5 rounded-full bg-primary/10 border border-primary/20 text-primary shadow-xs">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
              <div className="space-y-1">
                <p className="text-sm font-bold text-foreground">Fetching Knowledge Ontology...</p>
                <p className="text-xs text-muted-foreground max-w-sm">
                  Loading competencies, micro-skills, and graph relationships from the database. Please wait a moment.
                </p>
              </div>
            </div>
          )}

          {/* Canvas Drag Hint Overlay (Interactive Starting Points) */}
          <div
            className={cn(
              "absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-4 transition-all duration-200",
              canvasNodes.length > 0 || isLoading ? "hidden opacity-0 pointer-events-none" : "flex opacity-100 pointer-events-auto"
            )}
          >
            <div className="p-4 rounded-full bg-primary/10 border border-primary/20 text-primary shadow-xs">
              <NetworkIcon className="h-10 w-10 animate-pulse" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold text-foreground">
                {copy('Playground Canvas is Ready', 'Bảng đồ thị đã sẵn sàng')}
              </p>
              <p className="text-xs text-muted-foreground max-w-md">
                {copy(
                  'Click or drag items from the catalog sidebar onto the canvas, or create a new draft Competency or Micro-skill above.',
                  'Nhấn hoặc kéo mục từ thanh danh mục vào bảng đồ thị, hoặc tạo mới Competency / Micro-skill nháp ở thanh trên.'
                )}
              </p>
            </div>
          </div>

          {/* Top Floating Role Level Filter Bar */}
          {activeRoleForFilter && activeRoleLevels.length > 0 && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-card/95 backdrop-blur-md border border-border px-3.5 py-1.5 rounded-full shadow-lg animate-in fade-in slide-in-from-top-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground border-r border-border pr-2.5">
                <Filter className="h-3.5 w-3.5 text-primary" />
                <span className="font-mono text-primary font-bold">{activeRoleForFilter.code}</span>
                <span className="text-muted-foreground hidden sm:inline">Level:</span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => handleApplyRoleLevelFilter(activeRoleForFilter.id, null)}
                  className={cn(
                    'px-2.5 py-0.5 rounded-full text-xs font-semibold transition-colors',
                    !activeRoleLevelFilter?.levelName
                      ? 'bg-primary text-primary-foreground shadow-2xs'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                  )}
                >
                  All Levels
                </button>
                {activeRoleLevels.map((lvl) => {
                  const isSelected = activeRoleLevelFilter?.levelName?.toLowerCase() === lvl.toLowerCase()
                  return (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => handleApplyRoleLevelFilter(activeRoleForFilter.id, lvl)}
                      className={cn(
                        'px-2.5 py-0.5 rounded-full text-xs font-semibold transition-colors',
                        isSelected
                          ? 'bg-primary text-primary-foreground shadow-2xs'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                      )}
                    >
                      {lvl}
                    </button>
                  )
                })}
              </div>
              {activeRoleLevelFilter && (
                <button
                  type="button"
                  onClick={handleClearRoleFilter}
                  className="ml-1 text-muted-foreground hover:text-foreground p-0.5 rounded-full transition-colors cursor-pointer"
                  title="Clear role filter (Show all canvas items)"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}

          {/* Floating Mini-Toolbar above Selected Node (FigJam / Miro style) */}
          {selectedNode && !isConnectMode && selectedNodeToolbarPos && (() => {
            const toolbarCrossDept =
              selectedNode.nodeType === 'competency'
                ? Boolean(
                    isCompetencyCrossDept?.(
                      effectiveCatalog.competencies.find(
                        (c) => c.id === selectedNode.id || c.code === selectedNode.code
                      )
                    )
                  )
                : selectedNode.nodeType === 'skill'
                ? Boolean(
                    isSkillCrossDept?.(
                      effectiveCatalog.microSkills.find(
                        (s) => s.id === selectedNode.id || s.code === selectedNode.code
                      ) as (MicroSkillModel & { departmentId?: string; departmentName?: string }) | undefined
                    )
                  )
                : false
            return (
            <div
              style={{
                left: `${selectedNodeToolbarPos.x}px`,
                top: `${Math.max(52, selectedNodeToolbarPos.y)}px`,
              }}
              className="absolute z-20 -translate-x-1/2 -translate-y-full flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-card/95 backdrop-blur-md border border-border shadow-lg animate-in fade-in zoom-in-95 duration-150"
            >
              {selectedNode.nodeType !== 'targetRole' && (
                <button
                  type="button"
                  onClick={() => handleStartConnect(selectedNode)}
                  title={copy('Connect (Alt+L)', 'Kết nối (Alt+L)')}
                  className="h-7 px-2 rounded-full text-[11px] font-semibold text-primary hover:bg-primary/10 flex items-center gap-1 cursor-pointer transition-colors"
                >
                  <LinkIcon className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">{copy('Connect', 'Nối')}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleExpandNeighbors(selectedNode.id)}
                title={copy('Expand / Hide Neighbors (Alt+N)', 'Mở rộng / Ẩn nút lân cận (Alt+N)')}
                className="h-7 w-7 rounded-full text-foreground/80 hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
              >
                <NetworkIcon className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => openNodeDetailsForNode(selectedNode)}
                title={copy('View Details (Alt+V)', 'Xem chi tiết (Alt+V)')}
                className="h-7 w-7 rounded-full text-foreground/80 hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
              {(selectedNode.nodeType === 'competency' || selectedNode.nodeType === 'skill') && (
                <button
                  type="button"
                  onClick={() => duplicateNodeToCanvas(selectedNode)}
                  title={copy('Duplicate (Ctrl+C, Ctrl+V)', 'Nhân bản (Ctrl+C, Ctrl+V)')}
                  className="h-7 w-7 rounded-full text-foreground/80 hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
                >
                  <Copy className="h-3.5 w-3.5" />
                </button>
              )}
              {(selectedNode.nodeType === 'competency' || selectedNode.nodeType === 'skill') &&
                !toolbarCrossDept &&
                String(selectedNode.status || '').toUpperCase() === 'DRAFT' && (
                  <button
                    type="button"
                    onClick={() =>
                      handleActivateNode(selectedNode.nodeType as 'competency' | 'skill', selectedNode.id)
                    }
                    title={copy('Activate Draft (Alt+A)', 'Kích hoạt nháp (Alt+A)')}
                    className="h-7 w-7 rounded-full text-emerald-600 hover:bg-emerald-50 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                  </button>
                )}
              <button
                type="button"
                onClick={() => handleRemoveNodeFromCanvas(selectedNode.id)}
                title={copy('Hide from canvas (Alt+Shift+H)', 'Ẩn khỏi đồ thị (Alt+Shift+H)')}
                className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
              >
                <EyeOff className="h-3.5 w-3.5" />
              </button>
              {(selectedNode.nodeType === 'competency' || selectedNode.nodeType === 'skill') &&
                !toolbarCrossDept && (
                  <button
                    type="button"
                    onClick={() => requestDeleteSelectedNode(selectedNode)}
                    title={copy('Delete (Del)', 'Xóa (Del)')}
                    className="h-7 w-7 rounded-full text-destructive hover:bg-destructive/10 flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
            </div>
            )
          })()}

          {/* Bottom Left Floating Viewport Dock (FigJam / Miro style) */}
          <div className="absolute bottom-4 left-4 z-20 flex items-center gap-0.5 px-1.5 py-1 rounded-full bg-card/95 backdrop-blur-md border border-border shadow-md select-none">
            <button
              type="button"
              onClick={() => {
                const scale = networkRef.current?.getScale() || 1
                networkRef.current?.moveTo({
                  scale: scale * 0.8,
                  animation: { duration: 240, easingFunction: 'easeInOutCubic' },
                })
              }}
              title={copy('Zoom Out (Alt+-)', 'Thu nhỏ (Alt+-)')}
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                networkRef.current?.moveTo({
                  scale: 1,
                  animation: { duration: 240, easingFunction: 'easeInOutCubic' },
                })
              }}
              title={copy('Reset zoom to 100%', 'Đặt thu phóng về 100%')}
              className="h-7 px-2 rounded-full font-mono text-[11px] font-semibold text-foreground hover:bg-muted cursor-pointer transition-colors min-w-[44px] text-center"
            >
              {zoomPercent}%
            </button>
            <button
              type="button"
              onClick={() => {
                const scale = networkRef.current?.getScale() || 1
                networkRef.current?.moveTo({
                  scale: scale * 1.25,
                  animation: { duration: 240, easingFunction: 'easeInOutCubic' },
                })
              }}
              title={copy('Zoom In (Alt+=)', 'Phóng to (Alt+=)')}
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
            <div className="h-4 w-px bg-border mx-0.5" />
            <button
              type="button"
              onClick={() => {
                networkRef.current?.fit({ animation: { duration: 420, easingFunction: 'easeInOutCubic' } })
              }}
              title={copy('Fit to Viewport (Alt+0)', 'Vừa khung nhìn (Alt+0)')}
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
            >
              <Crosshair className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                setIsFullscreen((prev) => !prev)
                setTimeout(() => {
                  if (networkRef.current && containerRef.current) {
                    networkRef.current.setSize(
                      `${containerRef.current.clientWidth || 800}px`,
                      `${containerRef.current.clientHeight || 650}px`
                    )
                    networkRef.current.redraw()
                    networkRef.current.fit({ animation: { duration: 420, easingFunction: 'easeInOutCubic' } })
                  }
                }, 120)
              }}
              title={copy(
                isFullscreen ? 'Exit Fullscreen (Alt+Enter)' : 'View Fullscreen (Alt+Enter)',
                isFullscreen ? 'Thoát toàn màn hình (Alt+Enter)' : 'Toàn màn hình (Alt+Enter)'
              )}
              className="h-7 w-7 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer transition-colors"
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>
          </div>

          {/* Bottom Right Legend */}
          <div className="absolute bottom-4 right-4 z-10 hidden md:flex items-center gap-3 px-3 py-1.5 rounded-lg bg-card/90 backdrop-blur-xs border border-border text-[11px] font-medium text-muted-foreground shadow-xs select-none pointer-events-none">
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
              <span>Target Role</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
              <span>Proficiency Level</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-purple-500" />
              <span>Competency</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <span>Micro-skill</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-full bg-cyan-500" />
              <span>Module</span>
            </span>
            <span className="flex items-center gap-1.5">
              <span className="h-0.5 w-3 bg-destructive border-t border-dashed border-destructive" />
              <span>Prerequisite</span>
            </span>
          </div>
        </div>

        {/* RIGHT DETAIL SIDEBAR */}
        {(selectedNode || selectedEdge || isChangesPanelOpen) && (
          <aside className="w-88 xl:w-96 border-l border-border bg-card shadow-[-2px_0_10px_-3px_rgba(15,23,42,0.07)] flex flex-col shrink-0 z-10 overflow-hidden animate-in slide-in-from-right-4 duration-200">
            {(() => {
              const renderChangesPanel = (
                items: StagedGraphChange[] = stagedChanges,
                scopedNode?: PlaygroundCustomNode | null
              ) => (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="flex-1 overflow-y-auto p-3.5 space-y-2.5">
                    {items.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-border bg-muted/20 p-5 text-center space-y-1.5">
                        <History className="h-6 w-6 text-muted-foreground mx-auto opacity-60" />
                        <p className="text-xs font-semibold text-foreground">
                          {scopedNode
                            ? copy(`No pending changes for ${scopedNode.code}`, `Không có thay đổi cho ${scopedNode.code}`)
                            : copy('No pending changes', 'Chưa có thay đổi tạm thời')}
                        </p>
                        <p className="text-[11px] text-muted-foreground leading-relaxed">
                          {copy(
                            'Create, edit, delete nodes, or modify relationships on the canvas. Changes stay in local storage until you save.',
                            'Tạo, sửa, xóa nút hoặc thay đổi liên kết trên đồ thị. Thay đổi được lưu tạm trên trình duyệt cho đến khi bạn xác nhận lưu.'
                          )}
                        </p>
                      </div>
                    ) : (
                      items.map((ch) => {
                        const info = describeStagedChange(ch)
                        const itemConflicts = stagedConflictsMap.get(ch.changeId) || []
                        const hasConflict = itemConflicts.length > 0
                        return (
                          <div
                            key={ch.changeId}
                            className={cn(
                              'rounded-xl border p-2.5 space-y-1.5 shadow-2xs transition-all duration-200 animate-in fade-in slide-in-from-bottom-1',
                              hasConflict
                                ? 'border-amber-300/80 bg-amber-50/40 hover:border-amber-400'
                                : 'border-border bg-background hover:border-primary/40'
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Badge variant={info.variant} className="text-[9px] px-1.5 py-0 shrink-0">
                                    {info.badge}
                                  </Badge>
                                  {hasConflict && (
                                    <span
                                      title={itemConflicts[0]?.reason}
                                      className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-700"
                                    >
                                      <AlertTriangle className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                                    </span>
                                  )}
                                  <span className="text-xs font-bold text-foreground truncate">{info.title}</span>
                                </div>
                                <div className="text-[11px] text-muted-foreground line-clamp-2 leading-snug mt-1">{info.subtitle}</div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setInspectingChangeTab('details')
                                    setInspectingChange(ch)
                                  }}
                                  className="h-7 w-7 p-0 text-muted-foreground hover:text-primary"
                                  aria-label={copy('View change details', 'Xem chi tiết thay đổi')}
                                  title={copy('View change details', 'Xem chi tiết thay đổi')}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRollbackChange(ch.changeId)}
                                  className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                                  aria-label={copy('Rollback this change', 'Hoàn tác thay đổi này')}
                                  title={copy('Rollback this change (Ctrl+Z for latest)', 'Hoàn tác thay đổi này (Ctrl+Z cho thay đổi gần nhất)')}
                                >
                                  <Undo2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </div>
                            {hasConflict && (ch.kind === 'delete_competency' || ch.kind === 'delete_skill') && (
                              <div className="pt-1 border-t border-amber-300/60 flex flex-col gap-1.5">
                                <span className="text-[10px] text-amber-900 leading-snug break-words">
                                  {itemConflicts[0]?.reason}
                                </span>
                                <div className="flex justify-end">
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleRemoveAllRelationsForStagedDelete(ch)}
                                    className="h-6 px-2 text-[10px] font-semibold border-amber-400 text-amber-900 bg-white hover:bg-amber-100 shrink-0"
                                  >
                                    {copy('Remove All Relations', 'Gỡ tất cả liên kết')}
                                  </Button>
                                </div>
                              </div>
                            )}
                          </div>
                        )
                      })
                    )}
                  </div>
                  {stagedChanges.length > 0 && (
                    <div className="p-3 border-t border-border bg-muted/20 flex items-center gap-2 shrink-0">
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={isCommittingChanges}
                        onClick={handleDiscardAllChanges}
                        className="flex-1 text-xs font-semibold"
                      >
                        {copy('Discard All', 'Hủy tất cả')}
                      </Button>
                      <Button
                        variant="primary"
                        size="sm"
                        disabled={isCommittingChanges}
                        onClick={() => setShowCommitConfirm(true)}
                        title={copy('Save all staged changes to Knowledge Graph (Ctrl+S)', 'Lưu toàn bộ thay đổi vào Đồ thị tri thức (Ctrl+S)')}
                        className="flex-1 text-xs font-semibold gap-1.5"
                      >
                        {isCommittingChanges ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        <span>{copy('Save Changes', 'Lưu thay đổi')}</span>
                      </Button>
                    </div>
                  )}
                </div>
              )

              if (selectedNode) {
                const isSkill = selectedNode.nodeType === 'skill'
                const isComp = selectedNode.nodeType === 'competency'
                const isModule = selectedNode.nodeType === 'module'
                const isRoleOrLevel = selectedNode.nodeType === 'targetRole' || selectedNode.nodeType === 'level'
                const skillModel = isSkill
                  ? (effectiveCatalog.microSkills.find((s) => s.id === selectedNode.id || s.code === selectedNode.code) as
                      | (MicroSkillModel & { departmentName?: string; jobPositionTitle?: string })
                      | undefined)
                  : undefined
                const compModel = isComp
                  ? effectiveCatalog.competencies.find((c) => c.id === selectedNode.id || c.code === selectedNode.code)
                  : undefined
                const modModel = isModule
                  ? effectiveCatalog.modules.find((m) => m.id === selectedNode.id || m.code === selectedNode.code)
                  : undefined
                const roleModel = isRoleOrLevel
                  ? effectiveCatalog.targetRoles.find(
                      (r) => r.id === (selectedNode.nodeType === 'level' ? selectedNode.targetRoleId : selectedNode.id) || r.code === selectedNode.code
                    )
                  : undefined

                const displayStatus = selectedNode.status || 'ACTIVE'
                const nodeChanges = stagedChanges.filter((ch) =>
                  doesChangeAffectNode(ch, selectedNode.id, selectedNode.targetRoleId, selectedNode.levelName)
                )
                const isSelectedNodeCrossDept = isComp
                  ? Boolean(isCompetencyCrossDept?.(compModel))
                  : isSkill
                  ? Boolean(isSkillCrossDept?.(skillModel))
                  : false

                const handleOpenNodeDetailsModal = () => {
                  if (isComp) {
                    const target: CompetencyModel = compModel || {
                      id: selectedNode.id,
                      code: selectedNode.code,
                      name: selectedNode.name,
                      description: selectedNode.definition || '',
                      status: (selectedNode.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE'),
                      skillIds: [],
                    }
                    onViewCompetencyDetails?.(target)
                  } else if (isSkill) {
                    const target: MicroSkillModel = skillModel || {
                      id: selectedNode.id,
                      code: selectedNode.code,
                      name: selectedNode.name,
                      description: selectedNode.definition || '',
                      status: (selectedNode.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE'),
                    }
                    onViewSkillDetails?.(target)
                  } else if (isModule) {
                    const m = modModel
                    setViewingModuleDetails({
                      metadata: {
                        id: m?.id || selectedNode.id,
                        version: m?.version ?? '1',
                        status: m?.status ?? selectedNode.status ?? 'ACTIVE',
                        reviewStatus: m?.reviewStatus ?? 'APPROVED',
                        reviewedBy: null,
                        reviewedAt: null,
                      },
                      title: m?.title || selectedNode.name,
                      moduleType: m?.moduleType ?? null,
                      contentUri: m?.contentUri ?? selectedNode.definition ?? null,
                      contentType: m?.contentType ?? null,
                      contentVersion: m?.contentVersion ?? null,
                      duration: m?.durationMinutes ?? selectedNode.durationMinutes ?? null,
                      teachings: (m?.teachesSkillIds || selectedNode.teachesSkillIds || []).map((sid, idx) => ({
                        metadata: {
                          id: `${m?.id || selectedNode.id}-${sid}`,
                          version: '1',
                          status: 'ACTIVE',
                          reviewStatus: 'APPROVED',
                          reviewedBy: null,
                          reviewedAt: null,
                        },
                        skillId: sid,
                        skillName:
                          m?.teachesSkillNames?.[idx] ??
                          effectiveCatalog.microSkills.find((s) => s.id === sid || s.code === sid)?.name ??
                          null,
                      })),
                      knowledgeLevel: null,
                      skillVersion: null,
                    })
                  } else if (isRoleOrLevel && roleModel) {
                    setViewingRoleDetails(roleModel)
                  }
                }

                return (
                  <Tabs
                    value={rightSidebarTab}
                    onValueChange={(val) => setRightSidebarTab(val as 'actions' | 'edit' | 'changes')}
                    className="flex-1 flex flex-col min-h-0"
                  >
                    <div className="px-3.5 pt-2.5 pb-2 border-b border-border bg-muted/20 flex items-center gap-2 shrink-0">
                      <TabsList className="grid grid-cols-3 flex-1">
                        <TabsTrigger value="actions" className="text-[11px] px-1">
                          {copy('Actions', 'Thao tác')}
                        </TabsTrigger>
                        <TabsTrigger value="edit" className="text-[11px] px-1" disabled={!isComp && !isSkill && !isModule}>
                          {copy('Edit', 'Sửa')}
                        </TabsTrigger>
                        <TabsTrigger value="changes" className="text-[11px] px-1">
                          {copy('Changes', 'Thay đổi')}{nodeChanges.length > 0 ? ` (${nodeChanges.length})` : ''}
                        </TabsTrigger>
                      </TabsList>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 w-7 p-0 shrink-0"
                        onClick={() => {
                          setSelectedNode(null)
                          setIsChangesPanelOpen(false)
                          clearNeighborDimming()
                        }}
                        aria-label="Close detail sidebar"
                      >
                        <X className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    <div className="px-3.5 py-2.5 border-b border-border/70 bg-card space-y-1.5 shrink-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span
                          className={cn(
                            'font-mono text-xs font-bold px-2 py-0.5 rounded-md',
                            selectedNode.nodeType === 'targetRole'
                              ? 'bg-orange-500/10 text-orange-600'
                              : selectedNode.nodeType === 'level'
                              ? 'bg-indigo-500/10 text-indigo-700'
                              : isComp
                              ? 'bg-purple-500/10 text-purple-700'
                              : isModule
                              ? 'bg-cyan-500/10 text-cyan-700'
                              : 'bg-emerald-500/10 text-emerald-600'
                          )}
                        >
                          {selectedNode.code}
                        </span>
                        <Badge variant="outline" className="text-[10px] capitalize">
                          {selectedNode.nodeType === 'targetRole'
                            ? 'Target Role'
                            : selectedNode.nodeType === 'level'
                            ? 'Level'
                            : isComp
                            ? 'Competency'
                            : isModule
                            ? 'Module'
                            : 'Micro-skill'}
                        </Badge>
                        <Badge
                          variant={displayStatus.toUpperCase() === 'DRAFT' ? 'warning' : 'success'}
                          className="font-mono text-[10px] font-bold"
                        >
                          {displayStatus}
                        </Badge>
                        {isSelectedNodeCrossDept && (
                          <Badge variant="secondary" className="text-[10px] font-semibold">
                            {copy('Read-only', 'Chỉ đọc')}
                          </Badge>
                        )}
                      </div>
                      <h3 className="font-bold text-foreground text-sm leading-snug">
                        {selectedNode.name || copy('Untitled Node', 'Chưa đặt tên')}
                      </h3>
                    </div>

                      <TabsContent value="actions" className="flex-1 overflow-y-auto p-3.5 space-y-3 mt-0">
                        <div className="rounded-xl border border-border bg-card p-3 space-y-2">
                          <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                            {copy('Graph Relationships', 'Liên kết đồ thị')}
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => handleStartConnect(selectedNode)}
                              title={copy('Connect to another node (Alt+L)', 'Kết nối với nút khác (Alt+L)')}
                              className="gap-1.5 text-xs font-semibold h-8 justify-center"
                            >
                              <LinkIcon className="h-3.5 w-3.5" />
                              <span>{copy('Connect', 'Kết nối')}</span>
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleExpandNeighbors(selectedNode.id)}
                              title={copy('Expand or hide neighbors (Alt+N)', 'Mở rộng hoặc ẩn nút lân cận (Alt+N)')}
                              className="text-xs font-semibold h-8 justify-center"
                            >
                              {copy('Neighbors', 'Lân cận')}
                            </Button>
                          </div>
                        </div>

                        {(isComp || isSkill) && !isSelectedNodeCrossDept && displayStatus.toUpperCase() === 'DRAFT' && (
                          <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 space-y-2">
                            <div className="text-[10px] uppercase font-bold tracking-wider text-emerald-800">
                              {copy('Draft Status', 'Trạng thái nháp')}
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleActivateNode(isComp ? 'competency' : 'skill', selectedNode.id)}
                              title={copy('Activate draft node (Alt+A)', 'Kích hoạt nút nháp (Alt+A)')}
                              className="w-full gap-1.5 text-xs font-semibold h-8 justify-center text-emerald-700 border-emerald-300 bg-card hover:bg-emerald-50"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>{copy('Activate', 'Kích hoạt')}</span>
                            </Button>
                          </div>
                        )}

                        <div className="rounded-xl border border-border bg-card p-3 space-y-2">
                          <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                            {copy('Inspect', 'Xem thông tin')}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            data-ontology-action="view-details"
                            disabled={isRoleOrLevel && !roleModel}
                            onClick={handleOpenNodeDetailsModal}
                            title={copy('View node details (Alt+V)', 'Xem chi tiết nút (Alt+V)')}
                            className="w-full gap-1.5 text-xs font-semibold h-8 justify-center"
                          >
                            <Eye className="h-3.5 w-3.5 text-primary" />
                            <span>{copy('View Details', 'Xem chi tiết')}</span>
                          </Button>
                        </div>

                        <div className="rounded-xl border border-border bg-card p-3 space-y-2">
                          <div className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground">
                            {copy('Canvas & Catalog', 'Hiển thị & Danh mục')}
                          </div>
                          <div className={cn('grid gap-2', (isComp || isSkill) && !isSelectedNodeCrossDept ? 'grid-cols-2' : 'grid-cols-1')}>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleRemoveNodeFromCanvas(selectedNode.id)}
                              title={copy('Hide from canvas (Alt+Shift+H)', 'Ẩn khỏi đồ thị (Alt+Shift+H)')}
                              className="gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground h-8 justify-center"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                              <span>{copy('Hide', 'Ẩn')}</span>
                            </Button>
                            {(isComp || isSkill) && !isSelectedNodeCrossDept && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => requestDeleteSelectedNode(selectedNode)}
                                title={copy('Delete node from catalog (Del)', 'Xóa nút khỏi danh mục (Del)')}
                                className="gap-1.5 text-xs font-medium text-destructive border-destructive/25 hover:bg-destructive/10 hover:text-destructive h-8 justify-center"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>{copy('Delete', 'Xóa')}</span>
                              </Button>
                            )}
                          </div>
                          {(isComp || isSkill) && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => duplicateNodeToCanvas(selectedNode)}
                              title={copy('Duplicate node (Ctrl+C, then Ctrl+V)', 'Nhân bản nút (Ctrl+C rồi Ctrl+V)')}
                              className="w-full gap-1.5 text-xs font-semibold h-8 justify-center"
                            >
                              <Copy className="h-3.5 w-3.5" />
                              <span>{copy('Duplicate', 'Nhân bản')}</span>
                            </Button>
                          )}
                        </div>
                      </TabsContent>

                      <TabsContent value="edit" className="flex-1 overflow-y-auto p-3.5 pb-28 mt-0">
                        {(isComp || isSkill || isModule) && (
                          <NodeEditTabForm
                            key={selectedNode.id}
                            node={selectedNode}
                            isCrossDept={isSelectedNodeCrossDept}
                            initialProvision={isSkill ? (selectedNode.provision || provisionForm(skillDefinitions[selectedNode.id])) : undefined}
                            initialModule={modModel}
                            copy={copy}
                            onDraftChange={(draft) => {
                              liveEditDraftRef.current = draft
                            }}
                            onActivate={
                              (isComp || isSkill)
                                ? (patch) =>
                                    handleActivateNode(isComp ? 'competency' : 'skill', selectedNode.id, {
                                      code: patch.code,
                                      name: patch.name,
                                      description: patch.description,
                                      provision: patch.provision,
                                    })
                                : undefined
                            }
                            onStageEdit={(patch) => {
                              const pos = networkRef.current?.getPosition(selectedNode.id) || {
                                x: selectedNode.x ?? 0,
                                y: selectedNode.y ?? 0,
                              }
                              if (isComp) {
                                const nextCode = (patch.code ?? selectedNode.code).trim().toUpperCase()
                                const nextName = (patch.name ?? selectedNode.name).trim()
                                const nextDesc = (patch.description ?? selectedNode.definition ?? '').trim()
                                const nextStatus = (patch.status ?? selectedNode.status ?? 'ACTIVE') as 'ACTIVE' | 'DRAFT'
                                const prevSnap = {
                                  id: selectedNode.id,
                                  code: compModel?.code || selectedNode.code,
                                  name: compModel?.name || selectedNode.name,
                                  description: compModel?.description || selectedNode.definition || '',
                                  status: (compModel?.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE') as 'ACTIVE' | 'DRAFT',
                                  skillIds: compModel?.skillIds || [],
                                }
                                updateStagedChanges((prev) => [
                                  ...prev,
                                  {
                                    changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                    kind: 'update_competency',
                                    id: selectedNode.id,
                                    prev: prevSnap,
                                    next: { ...prevSnap, code: nextCode, name: nextName, description: nextDesc, status: nextStatus },
                                  },
                                ])
                                const updatedNode = buildCompetencyNode(
                                  {
                                    id: selectedNode.id,
                                    code: nextCode,
                                    name: nextName,
                                    description: nextDesc,
                                    status: nextStatus,
                                    skillIds: compModel?.skillIds || [],
                                  },
                                  pos
                                )
                                nodesDataSetRef.current.update(updatedNode)
                                setCanvasNodes((prev) => prev.map((n) => (n.id === updatedNode.id ? updatedNode : n)))
                                setSelectedNode(updatedNode)
                              } else if (isSkill) {
                                const nextCode = (patch.code ?? selectedNode.code).trim().toUpperCase()
                                const nextName = (patch.name ?? selectedNode.name).trim()
                                const nextDesc = (patch.description ?? selectedNode.definition ?? '').trim()
                                const nextStatus = (patch.status ?? selectedNode.status ?? 'ACTIVE') as 'ACTIVE' | 'DRAFT'
                                const prevProv = selectedNode.provision || provisionForm(skillDefinitions[selectedNode.id])
                                const nextProv = patch.provision ?? prevProv
                                const prevSnap = {
                                  id: selectedNode.id,
                                  code: skillModel?.code || selectedNode.code,
                                  name: skillModel?.name || selectedNode.name,
                                  description: skillModel?.description || selectedNode.definition || '',
                                  status: (skillModel?.status === 'DRAFT' ? 'DRAFT' : 'ACTIVE') as 'ACTIVE' | 'DRAFT',
                                  provision: prevProv,
                                }
                                updateStagedChanges((prev) => [
                                  ...prev,
                                  {
                                    changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                    kind: 'update_skill',
                                    id: selectedNode.id,
                                    prev: prevSnap,
                                    next: { ...prevSnap, code: nextCode, name: nextName, description: nextDesc, status: nextStatus, provision: nextProv },
                                  },
                                ])
                                const updatedNode: PlaygroundCustomNode = {
                                  ...buildSkillNode(
                                    {
                                      id: selectedNode.id,
                                      code: nextCode,
                                      name: nextName,
                                      description: nextDesc,
                                      status: nextStatus,
                                    },
                                    pos
                                  ),
                                  provision: nextProv,
                                }
                                nodesDataSetRef.current.update(updatedNode)
                                setCanvasNodes((prev) => prev.map((n) => (n.id === updatedNode.id ? updatedNode : n)))
                                setSelectedNode(updatedNode)
                              } else if (isModule && modModel) {
                                const nextTitle = (patch.name ?? modModel.title).trim()
                                const nextDuration = patch.durationMinutes ?? modModel.durationMinutes
                                const nextStatus = patch.status ?? modModel.status ?? 'ACTIVE'
                                const prevSnap = {
                                  id: modModel.id,
                                  code: modModel.code,
                                  title: modModel.title,
                                  durationMinutes: modModel.durationMinutes,
                                  status: modModel.status,
                                  teachesSkillIds: modModel.teachesSkillIds || [],
                                }
                                updateStagedChanges((prev) => [
                                  ...prev,
                                  {
                                    changeId: `chg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                                    kind: 'update_module',
                                    id: modModel.id,
                                    prev: prevSnap,
                                    next: { ...prevSnap, title: nextTitle, durationMinutes: nextDuration, status: nextStatus },
                                  },
                                ])
                                const updatedNode = buildModuleNode(
                                  {
                                    ...modModel,
                                    title: nextTitle,
                                    durationMinutes: nextDuration,
                                    status: nextStatus,
                                  },
                                  pos
                                )
                                nodesDataSetRef.current.update(updatedNode)
                                setCanvasNodes((prev) => prev.map((n) => (n.id === updatedNode.id ? updatedNode : n)))
                                setSelectedNode(updatedNode)
                              }
                              toast({
                                title: copy('Edit Staged Locally', 'Đã ghi nhận chỉnh sửa tạm thời'),
                                description: copy(
                                  'Review in Changes tab and click Save Changes to persist.',
                                  'Xem lại ở tab Thay đổi và nhấn Lưu thay đổi để ghi vào Đồ thị tri thức.'
                                ),
                                variant: 'success',
                              })
                            }}
                          />
                        )}
                      </TabsContent>

                      <TabsContent value="changes" className="flex-1 flex flex-col min-h-0 mt-0">
                        {renderChangesPanel(nodeChanges, selectedNode)}
                      </TabsContent>
                    </Tabs>
                )
              }
              if (selectedEdge) {
                return (
              <Tabs
                value={rightSidebarTab === 'edit' ? 'actions' : rightSidebarTab}
                onValueChange={(val) => setRightSidebarTab(val as 'actions' | 'edit' | 'changes')}
                className="flex-1 flex flex-col min-h-0"
              >
                <div className="px-3.5 pt-2.5 pb-2 border-b border-border bg-muted/20 flex items-center gap-2 shrink-0">
                  <TabsList className="grid grid-cols-2 flex-1">
                    <TabsTrigger value="actions" className="text-xs">
                      {copy('Actions', 'Thao tác')}
                    </TabsTrigger>
                    <TabsTrigger value="changes" className="text-xs">
                      {copy('Changes', 'Thay đổi')}{stagedChanges.length > 0 ? ` (${stagedChanges.length})` : ''}
                    </TabsTrigger>
                  </TabsList>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-7 w-7 p-0 shrink-0"
                    onClick={() => {
                      setSelectedEdge(null)
                      setIsChangesPanelOpen(false)
                    }}
                  >
                    <X className="h-3.5 w-3.5" />
                  </Button>
                </div>

                {(() => {
                  const fromNode = canvasNodes.find((n) => n.id === String(selectedEdge.from || ''))
                  const toNode = canvasNodes.find((n) => n.id === String(selectedEdge.to || ''))
                  const relLabel = formatRelationshipLabel(String(selectedEdge.id || selectedEdge.label || ''))
                  return (
                    <div className="px-3.5 py-2.5 border-b border-border/70 bg-card shrink-0 space-y-1">
                      <Badge variant="outline" className="text-[10px] font-semibold">
                        {relLabel}
                      </Badge>
                      <h3 className="text-sm font-bold text-foreground leading-snug">
                        {(fromNode?.code || String(selectedEdge.from || ''))} → {(toNode?.code || String(selectedEdge.to || ''))}
                      </h3>
                      {(fromNode?.name || toNode?.name) && (
                        <p className="text-[11px] text-muted-foreground truncate">
                          {fromNode?.name || fromNode?.code} → {toNode?.name || toNode?.code}
                        </p>
                      )}
                    </div>
                  )
                })()}

                  <TabsContent value="actions" className="flex-1 overflow-y-auto p-3.5 space-y-2 mt-0">
                    {(() => {
                      const edgeIdStr = String(selectedEdge.id || '')
                      const isOntologyRel = edgeIdStr.startsWith('prereq-') || edgeIdStr.startsWith('has-skill-')
                      const fromId = String(selectedEdge.from || '')
                      const toId = String(selectedEdge.to || '')
                      const checkIdCrossDept = (nid: string) => {
                        const c = effectiveCatalog.competencies.find((x) => x.id === nid || x.code === nid)
                        if (c) return Boolean(isCompetencyCrossDept?.(c))
                        const s = effectiveCatalog.microSkills.find((x) => x.id === nid || x.code === nid) as
                          | (MicroSkillModel & { departmentId?: string; departmentName?: string })
                          | undefined
                        if (s) return Boolean(isSkillCrossDept?.(s))
                        return false
                      }
                      const edgeLocked = isOntologyRel && checkIdCrossDept(fromId) && checkIdCrossDept(toId)
                      return (
                        <>
                          {edgeLocked && (
                            <p className="text-[11px] text-muted-foreground rounded-lg border border-border bg-muted/30 p-2.5">
                              {copy(
                                'Read-only: relationships involving another department cannot be modified.',
                                'Chỉ đọc: không thể chỉnh sửa liên kết thuộc phòng ban khác.'
                              )}
                            </p>
                          )}
                          {edgeIdStr.startsWith('prereq-') && (
                            <Button
                              variant="outline"
                              size="sm"
                              disabled={edgeLocked}
                              onClick={() => requestSwitchEdgeDirection(selectedEdge)}
                              title={copy('Switch prerequisite direction (Alt+X)', 'Đảo chiều tiên quyết (Alt+X)')}
                              className="w-full gap-1.5 text-xs font-semibold justify-center"
                            >
                              <ArrowLeftRight className="h-3.5 w-3.5" />
                              <span>Switch Direction</span>
                            </Button>
                          )}
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={edgeLocked}
                            onClick={() => requestDeleteEdge(selectedEdge)}
                            title={copy('Delete relationship (Del)', 'Xóa quan hệ (Del)')}
                            className="w-full gap-1.5 text-xs font-semibold justify-center"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete Relationship</span>
                          </Button>
                        </>
                      )
                    })()}
                  </TabsContent>

                  <TabsContent value="details" className="flex-1 overflow-y-auto p-3.5 space-y-3 mt-0">
                    {selectedEdge.from && selectedEdge.to && (() => {
                      const fromId = String(selectedEdge.from)
                      const toId = String(selectedEdge.to)
                      const fromNode = canvasNodes.find((n) => n.id === fromId)
                      const toNode = canvasNodes.find((n) => n.id === toId)
                      return renderRelationshipPreview(
                        fromNode ? { code: fromNode.code, name: fromNode.name } : { code: fromId, name: fromId },
                        toNode ? { code: toNode.code, name: toNode.name } : { code: toId, name: toId },
                        formatRelationshipLabel(String(selectedEdge.id)),
                        'create'
                      )
                    })()}
                  </TabsContent>

                  <TabsContent value="changes" className="flex-1 flex flex-col min-h-0 mt-0">
                    {renderChangesPanel()}
                  </TabsContent>
                </Tabs>
                )
              }

              return (
                <div className="flex-1 flex flex-col min-h-0">
                  <div className="px-3.5 py-2.5 border-b border-border bg-muted/20 flex items-center justify-between gap-2 shrink-0">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
                      <History className="h-3.5 w-3.5 text-primary" />
                      <span>{copy('Staged Changes', 'Thay đổi tạm thời')} ({stagedChanges.length})</span>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0 shrink-0"
                      onClick={() => setIsChangesPanelOpen(false)}
                      aria-label="Close changes sidebar"
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                  {renderChangesPanel()}
                </div>
              )
            })()}
          </aside>
        )}
      </div>

      <Dialog
        open={showCommitConfirm}
        onOpenChange={(open) => {
          if (!open && !isCommittingChanges) {
            setShowCommitConfirm(false)
          }
        }}
        className="max-w-4xl w-full max-h-[90vh] flex flex-col"
      >
        {(() => {
          const conflictedChanges = stagedChanges.filter(
            (ch) => (stagedConflictsMap.get(ch.changeId) || []).length > 0
          )
          const readyChanges = stagedChanges.filter(
            (ch) => (stagedConflictsMap.get(ch.changeId) || []).length === 0
          )

          return (
            <>
              <DialogHeader>
                <DialogTitle>
                  {copy('Review & Save Changes', 'Kiểm tra & Lưu thay đổi')}
                </DialogTitle>
                <DialogDescription>
                  {conflictedChanges.length > 0
                    ? copy(
                        `${readyChanges.length} change(s) ready to save. ${conflictedChanges.length} conflicted change(s) are automatically excluded until their conflicts are resolved.`,
                        `${readyChanges.length} thay đổi sẵn sàng lưu. ${conflictedChanges.length} thay đổi có xung đột được tự động loại trừ cho đến khi xử lý xong.`
                      )
                    : copy(
                        `Commit ${stagedChanges.length} staged change(s) to your Knowledge Graph and synchronize related role configurations.`,
                        `Ghi ${stagedChanges.length} thay đổi tạm thời vào Đồ thị tri thức và đồng bộ các vai trò liên quan.`
                      )}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2 max-h-[68vh] overflow-y-auto">
                {conflictedChanges.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
                      <AlertTriangle className="h-4 w-4 text-amber-500" />
                      <span>
                        {copy(`Excluded Due to Conflicts (${conflictedChanges.length})`, `Tự động loại trừ do xung đột (${conflictedChanges.length})`)}
                      </span>
                    </div>

                    <div className="space-y-2">
                      {conflictedChanges.map((ch) => {
                        const info = describeStagedChange(ch)
                        const conflicts = stagedConflictsMap.get(ch.changeId) || []
                        return (
                          <div
                            key={ch.changeId}
                            className="rounded-xl border border-amber-300/80 bg-amber-50/40 p-3 text-xs space-y-2"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <Badge variant={info.variant} className="text-[9px] px-1.5 py-0">
                                    {info.badge}
                                  </Badge>
                                  <span className="font-bold text-foreground truncate">{info.title}</span>
                                  <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                                    {copy('Excluded', 'Đã loại trừ')}
                                  </Badge>
                                </div>
                                {conflicts.map((c, idx) => (
                                  <div key={idx} className="text-[11px] text-amber-900 leading-snug">
                                    {c.reason}
                                  </div>
                                ))}
                              </div>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setInspectingChangeTab('conflicts')
                                  setInspectingChange(ch)
                                }}
                                className="h-7 w-7 p-0 text-muted-foreground hover:text-primary shrink-0"
                                title={copy('Inspect conflict details', 'Xem chi tiết xung đột')}
                              >
                                <Eye className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                            {(ch.kind === 'delete_competency' || ch.kind === 'delete_skill') && (
                              <div className="pt-1 border-t border-amber-300/60 flex items-center justify-end">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleRemoveAllRelationsForStagedDelete(ch)}
                                  className="h-6 px-2 text-[10px] font-semibold border-amber-400 text-amber-900 bg-white hover:bg-amber-100 shrink-0"
                                >
                                  {copy('Remove All Relations', 'Gỡ tất cả liên kết')}
                                </Button>
                              </div>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}

                {readyChanges.length > 0 && (
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                      <span>
                        {copy(`Ready to Save (${readyChanges.length})`, `Sẵn sàng lưu (${readyChanges.length})`)}
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {readyChanges.map((ch) => {
                        const info = describeStagedChange(ch)
                        return (
                          <div
                            key={ch.changeId}
                            className="rounded-xl border border-border bg-card p-2.5 text-xs"
                          >
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <Badge variant={info.variant} className="text-[9px] px-1.5 py-0">
                                {info.badge}
                              </Badge>
                              <span className="font-semibold text-foreground truncate">{info.title}</span>
                            </div>
                            <div className="text-[11px] text-muted-foreground truncate mt-0.5">{info.subtitle}</div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={isCommittingChanges}
                  onClick={() => setShowCommitConfirm(false)}
                >
                  {copy('Cancel', 'Hủy')}
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={readyChanges.length === 0 || isCommittingChanges}
                  onClick={() => void handleCommitAllStagedChanges()}
                  className="gap-1.5"
                >
                  {isCommittingChanges && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  <span>
                    {copy(
                      `Save ${readyChanges.length} Change${readyChanges.length === 1 ? '' : 's'}`,
                      `Lưu ${readyChanges.length} thay đổi`
                    )}
                  </span>
                </Button>
              </DialogFooter>
            </>
          )
        })()}
      </Dialog>

      <Dialog
        open={Boolean(inspectingChange)}
        onOpenChange={(open) => {
          if (!open) setInspectingChange(null)
        }}
        className="max-w-4xl w-full max-h-[90vh] flex flex-col"
      >
        {inspectingChange && (() => {
          const info = describeStagedChange(inspectingChange)
          const rows = getStagedChangeDetails(inspectingChange)

          const formatReadableCode = (raw: string, type?: 'targetRole' | 'level' | 'competency' | 'skill' | 'module') =>
            raw.length > 24 && raw.includes('-') ? (type === 'module' ? 'MODULE' : 'PRACTICE') : raw

          const resolveVisualEntity = (
            idOrCode: string,
            hint?: 'targetRole' | 'level' | 'competency' | 'skill' | 'module'
          ): { code: string; name: string; type: 'targetRole' | 'level' | 'competency' | 'skill' | 'module' } => {
            if (!hint || hint === 'competency') {
              const c = effectiveCatalog.competencies.find((x) => x.id === idOrCode || x.code === idOrCode)
              if (c) {
                return {
                  code: formatReadableCode(c.code || c.id),
                  name: c.name,
                  type: 'competency',
                }
              }
            }
            if (!hint || hint === 'skill') {
              const s = effectiveCatalog.microSkills.find((x) => x.id === idOrCode || x.code === idOrCode)
              if (s) {
                return { code: s.code || s.id, name: s.name, type: 'skill' }
              }
            }
            if (!hint || hint === 'module') {
              const m = effectiveCatalog.modules.find((x) => x.id === idOrCode || x.code === idOrCode)
              if (m) {
                return { code: m.code || m.id, name: m.title, type: 'module' }
              }
            }
            if (!hint || hint === 'targetRole') {
              const r = effectiveCatalog.targetRoles.find((x) => x.id === idOrCode || x.code === idOrCode)
              if (r) {
                return { code: r.code || r.id, name: r.title, type: 'targetRole' }
              }
            }
            return {
              code: formatReadableCode(idOrCode),
              name: '',
              type: hint || 'competency',
            }
          }

          const pillTone: Record<'targetRole' | 'level' | 'competency' | 'skill' | 'module', string> = {
            targetRole: 'border-orange-300 bg-orange-50 text-orange-950',
            level: 'border-indigo-300 bg-indigo-50 text-indigo-950',
            competency: 'border-purple-300 bg-purple-50 text-purple-950',
            skill: 'border-emerald-300 bg-emerald-50 text-emerald-950',
            module: 'border-cyan-300 bg-cyan-50 text-cyan-950',
          }

          const pillBadgeTone: Record<'targetRole' | 'level' | 'competency' | 'skill' | 'module', string> = {
            targetRole: 'bg-orange-500/15 text-orange-700',
            level: 'bg-indigo-500/15 text-indigo-700',
            competency: 'bg-purple-500/15 text-purple-700',
            skill: 'bg-emerald-500/15 text-emerald-700',
            module: 'bg-cyan-500/15 text-cyan-700',
          }

          const visualFlows: Array<{
            from: { code: string; name: string; type: 'targetRole' | 'level' | 'competency' | 'skill' | 'module' }
            to: { code: string; name: string; type: 'targetRole' | 'level' | 'competency' | 'skill' | 'module' }
            label: string
            action: 'add' | 'remove' | 'reverse'
          }> = []

          if (inspectingChange.kind === 'add_has_skill') {
            visualFlows.push({
              from: { code: formatReadableCode(inspectingChange.compCode), name: inspectingChange.compName, type: 'competency' },
              to: { code: inspectingChange.skillCode, name: inspectingChange.skillName, type: 'skill' },
              label: copy('Has Skill', 'Bao gồm kỹ năng'),
              action: 'add',
            })
          } else if (inspectingChange.kind === 'remove_has_skill') {
            visualFlows.push({
              from: { code: formatReadableCode(inspectingChange.compCode), name: inspectingChange.compName, type: 'competency' },
              to: { code: inspectingChange.skillCode, name: inspectingChange.skillName, type: 'skill' },
              label: copy('Unlinked Skill', 'Gỡ liên kết'),
              action: 'remove',
            })
          } else if (inspectingChange.kind === 'add_prereq') {
            visualFlows.push({
              from: { code: inspectingChange.sourceCode, name: inspectingChange.sourceName, type: 'skill' },
              to: { code: inspectingChange.targetCode, name: inspectingChange.targetName, type: 'skill' },
              label: copy('Requires Prerequisite', 'Yêu cầu tiên quyết'),
              action: 'add',
            })
          } else if (inspectingChange.kind === 'remove_prereq') {
            visualFlows.push({
              from: { code: inspectingChange.sourceCode, name: inspectingChange.sourceName, type: 'skill' },
              to: { code: inspectingChange.targetCode, name: inspectingChange.targetName, type: 'skill' },
              label: copy('Removed Prerequisite', 'Gỡ tiên quyết'),
              action: 'remove',
            })
          } else if (inspectingChange.kind === 'reverse_prereq') {
            visualFlows.push({
              from: { code: inspectingChange.targetCode, name: inspectingChange.targetName, type: 'skill' },
              to: { code: inspectingChange.sourceCode, name: inspectingChange.sourceName, type: 'skill' },
              label: copy('Reversed Direction', 'Đảo chiều mới'),
              action: 'reverse',
            })
          } else if (inspectingChange.kind === 'update_role') {
            const prevLevels = inspectingChange.prevRole.levelCompetencies || {}
            const nextLevels = inspectingChange.nextRole.levelCompetencies || {}
            const allLvlNames = Array.from(new Set([...Object.keys(prevLevels), ...Object.keys(nextLevels)]))
            allLvlNames.forEach((lvl) => {
              const before = prevLevels[lvl] || []
              const after = nextLevels[lvl] || []
              after
                .filter((id) => !before.includes(id))
                .forEach((id) => {
                  visualFlows.push({
                    from: { code: `${inspectingChange.roleCode} · ${lvl}`, name: inspectingChange.roleTitle, type: 'level' },
                    to: resolveVisualEntity(id, 'competency'),
                    label: copy('Requires Competency', 'Yêu cầu Competency'),
                    action: 'add',
                  })
                })
              before
                .filter((id) => !after.includes(id))
                .forEach((id) => {
                  visualFlows.push({
                    from: { code: `${inspectingChange.roleCode} · ${lvl}`, name: inspectingChange.roleTitle, type: 'level' },
                    to: resolveVisualEntity(id, 'competency'),
                    label: copy('Removed Competency', 'Gỡ Competency'),
                    action: 'remove',
                  })
                })
            })
            const prevTargets = inspectingChange.prevRole.skillTargets || []
            const nextTargets = inspectingChange.nextRole.skillTargets || []
            nextTargets
              .filter((nt) => !prevTargets.some((pt) => pt.skillId === nt.skillId && pt.level === nt.level))
              .forEach((nt) => {
                visualFlows.push({
                  from: { code: `${inspectingChange.roleCode} · ${nt.level}`, name: inspectingChange.roleTitle, type: 'level' },
                  to: resolveVisualEntity(nt.skillId || nt.skillCode || '', 'skill'),
                  label: copy('Requires Skill', 'Yêu cầu kỹ năng'),
                  action: 'add',
                })
              })
            prevTargets
              .filter((pt) => !nextTargets.some((nt) => nt.skillId === pt.skillId && nt.level === pt.level))
              .forEach((pt) => {
                visualFlows.push({
                  from: { code: `${inspectingChange.roleCode} · ${pt.level}`, name: inspectingChange.roleTitle, type: 'level' },
                  to: resolveVisualEntity(pt.skillId || pt.skillCode || '', 'skill'),
                  label: copy('Removed Skill', 'Gỡ kỹ năng'),
                  action: 'remove',
                })
              })
          } else if (inspectingChange.kind === 'update_module') {
            const added = inspectingChange.next.teachesSkillIds.filter(
              (id) => !inspectingChange.prev.teachesSkillIds.includes(id)
            )
            const removed = inspectingChange.prev.teachesSkillIds.filter(
              (id) => !inspectingChange.next.teachesSkillIds.includes(id)
            )
            added.forEach((sid) => {
              visualFlows.push({
                from: { code: formatReadableCode(inspectingChange.next.code, 'module'), name: inspectingChange.next.title, type: 'module' },
                to: resolveVisualEntity(sid, 'skill'),
                label: copy('Teaches Skill', 'Giảng dạy kỹ năng'),
                action: 'add',
              })
            })
            removed.forEach((sid) => {
              visualFlows.push({
                from: { code: formatReadableCode(inspectingChange.next.code, 'module'), name: inspectingChange.next.title, type: 'module' },
                to: resolveVisualEntity(sid, 'skill'),
                label: copy('Removed Skill', 'Gỡ kỹ năng'),
                action: 'remove',
              })
            })
          }

          const getReadableModalHeader = (): { title: string; description: string } => {
            switch (inspectingChange.kind) {
              case 'create_competency':
                return {
                  title: copy('Created Draft Competency', 'Đã tạo Competency nháp'),
                  description: copy(
                    `Added "${inspectingChange.data.name}" (${formatReadableCode(inspectingChange.data.code)}) to the catalog.`,
                    `Đã thêm "${inspectingChange.data.name}" (${formatReadableCode(inspectingChange.data.code)}) vào danh mục.`
                  ),
                }
              case 'update_competency':
                if (inspectingChange.prev.status === 'DRAFT' && inspectingChange.next.status === 'ACTIVE') {
                  return {
                    title: copy('Activated Competency', 'Đã kích hoạt Competency'),
                    description: copy(
                      `Promoted "${inspectingChange.next.name}" (${formatReadableCode(inspectingChange.next.code)}) from Draft to Active.`,
                      `Đã chuyển "${inspectingChange.next.name}" (${formatReadableCode(inspectingChange.next.code)}) từ Nháp sang Hoạt động.`
                    ),
                  }
                }
                return {
                  title: copy('Updated Competency Details', 'Đã cập nhật Competency'),
                  description: copy(
                    `Modified fields on "${inspectingChange.next.name}" (${formatReadableCode(inspectingChange.next.code)}).`,
                    `Đã chỉnh sửa thông tin của "${inspectingChange.next.name}" (${formatReadableCode(inspectingChange.next.code)}).`
                  ),
                }
              case 'delete_competency':
                return {
                  title: copy('Deleted Competency', 'Đã xóa Competency'),
                  description: copy(
                    `Removed "${inspectingChange.snapshot.name}" (${formatReadableCode(inspectingChange.snapshot.code)}) from the catalog.`,
                    `Đã xóa "${inspectingChange.snapshot.name}" (${formatReadableCode(inspectingChange.snapshot.code)}) khỏi danh mục.`
                  ),
                }
              case 'create_skill':
                return {
                  title: copy('Created Draft Micro-skill', 'Đã tạo Micro-skill nháp'),
                  description: copy(
                    `Added "${inspectingChange.data.name}" (${inspectingChange.data.code}) to the catalog.`,
                    `Đã thêm "${inspectingChange.data.name}" (${inspectingChange.data.code}) vào danh mục.`
                  ),
                }
              case 'update_skill':
                if (inspectingChange.prev.status === 'DRAFT' && inspectingChange.next.status === 'ACTIVE') {
                  return {
                    title: copy('Activated Micro-skill', 'Đã kích hoạt Micro-skill'),
                    description: copy(
                      `Promoted "${inspectingChange.next.name}" (${inspectingChange.next.code}) from Draft to Active.`,
                      `Đã chuyển "${inspectingChange.next.name}" (${inspectingChange.next.code}) từ Nháp sang Hoạt động.`
                    ),
                  }
                }
                return {
                  title: copy('Updated Micro-skill Details', 'Đã cập nhật Micro-skill'),
                  description: copy(
                    `Modified fields on "${inspectingChange.next.name}" (${inspectingChange.next.code}).`,
                    `Đã chỉnh sửa thông tin của "${inspectingChange.next.name}" (${inspectingChange.next.code}).`
                  ),
                }
              case 'delete_skill':
                return {
                  title: copy('Deleted Micro-skill', 'Đã xóa Micro-skill'),
                  description: copy(
                    `Removed "${inspectingChange.snapshot.name}" (${inspectingChange.snapshot.code}) from the catalog.`,
                    `Đã xóa "${inspectingChange.snapshot.name}" (${inspectingChange.snapshot.code}) khỏi danh mục.`
                  ),
                }
              case 'update_module':
                return {
                  title: copy('Updated Learning Module', 'Đã cập nhật học phần'),
                  description: copy(
                    `Updated "${inspectingChange.next.title}" (${inspectingChange.next.code}).`,
                    `Đã cập nhật "${inspectingChange.next.title}" (${inspectingChange.next.code}).`
                  ),
                }
              case 'add_has_skill':
                return {
                  title: copy('Linked Micro-skill to Competency', 'Đã gắn Micro-skill vào Competency'),
                  description: copy(
                    `"${inspectingChange.compName}" now includes "${inspectingChange.skillName}".`,
                    `"${inspectingChange.compName}" hiện bao gồm "${inspectingChange.skillName}".`
                  ),
                }
              case 'remove_has_skill':
                return {
                  title: copy('Unlinked Micro-skill from Competency', 'Đã gỡ Micro-skill khỏi Competency'),
                  description: copy(
                    `Removed "${inspectingChange.skillName}" from "${inspectingChange.compName}".`,
                    `Đã gỡ "${inspectingChange.skillName}" khỏi "${inspectingChange.compName}".`
                  ),
                }
              case 'add_prereq':
                return {
                  title: copy('Added Skill Prerequisite', 'Đã thêm kỹ năng tiên quyết'),
                  description: copy(
                    `"${inspectingChange.sourceName}" now requires "${inspectingChange.targetName}" first.`,
                    `"${inspectingChange.sourceName}" hiện yêu cầu học "${inspectingChange.targetName}" trước.`
                  ),
                }
              case 'reverse_prereq':
                return {
                  title: copy('Reversed Prerequisite Direction', 'Đã đảo chiều tiên quyết'),
                  description: copy(
                    `Swapped direction so "${inspectingChange.targetName}" requires "${inspectingChange.sourceName}".`,
                    `Đã đảo chiều để "${inspectingChange.targetName}" yêu cầu "${inspectingChange.sourceName}".`
                  ),
                }
              case 'remove_prereq':
                return {
                  title: copy('Removed Skill Prerequisite', 'Đã gỡ kỹ năng tiên quyết'),
                  description: copy(
                    `Removed prerequisite link between "${inspectingChange.sourceName}" and "${inspectingChange.targetName}".`,
                    `Đã gỡ liên kết tiên quyết giữa "${inspectingChange.sourceName}" và "${inspectingChange.targetName}".`
                  ),
                }
              case 'update_role': {
                const firstFlow = visualFlows[0]
                if (firstFlow) {
                  const targetLabel = firstFlow.to.name || firstFlow.to.code
                  return {
                    title: copy('Updated Target Role Requirements', 'Đã cập nhật yêu cầu vai trò'),
                    description:
                      firstFlow.action === 'remove'
                        ? copy(
                            `Removed "${targetLabel}" from ${firstFlow.from.code} in ${inspectingChange.roleTitle}.`,
                            `Đã gỡ "${targetLabel}" khỏi ${firstFlow.from.code} trong ${inspectingChange.roleTitle}.`
                          )
                        : copy(
                            `Assigned "${targetLabel}" to ${firstFlow.from.code} in ${inspectingChange.roleTitle}.`,
                            `Đã gán "${targetLabel}" vào ${firstFlow.from.code} trong ${inspectingChange.roleTitle}.`
                          ),
                  }
                }
                return {
                  title: copy('Updated Target Role Requirements', 'Đã cập nhật yêu cầu vai trò'),
                  description: copy(
                    `Updated competency and skill requirements for ${inspectingChange.roleTitle} (${inspectingChange.roleCode}).`,
                    `Đã cập nhật yêu cầu Competency và kỹ năng cho ${inspectingChange.roleTitle} (${inspectingChange.roleCode}).`
                  ),
                }
              }
            }
          }

          const modalHeader = getReadableModalHeader()
          const detailConflicts = stagedConflictsMap.get(inspectingChange.changeId) || []

          return (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2">
                  <Badge variant={info.variant} className="text-[10px]">{info.badge}</Badge>
                  {detailConflicts.length > 0 && (
                    <Badge variant="warning" className="text-[10px] gap-1">
                      <AlertTriangle className="h-3 w-3" />
                      <span>{copy(`${detailConflicts.length} Conflict`, `${detailConflicts.length} Xung đột`)}</span>
                    </Badge>
                  )}
                </div>
                <DialogTitle className="mt-1">{modalHeader.title}</DialogTitle>
                <DialogDescription>{modalHeader.description}</DialogDescription>
              </DialogHeader>
              <Tabs
                value={inspectingChangeTab}
                onValueChange={(v) => setInspectingChangeTab(v as 'details' | 'conflicts')}
                className="w-full"
              >
                <TabsList className="grid grid-cols-2 w-full">
                  <TabsTrigger value="details" className="text-xs">
                    {copy('Details', 'Chi tiết')}
                  </TabsTrigger>
                  <TabsTrigger value="conflicts" className="text-xs gap-1.5">
                    {detailConflicts.length > 0 && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                    <span>
                      {copy('Conflicts', 'Xung đột')}
                      {detailConflicts.length > 0 ? ` (${detailConflicts.length})` : ''}
                    </span>
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="details" className="space-y-3 py-2 max-h-[68vh] overflow-y-auto mt-2">
                  {visualFlows.length > 0 && (
                    <div className="space-y-2">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                        {copy('Relationship Diagram', 'Sơ đồ liên kết')}
                      </div>
                      {visualFlows.map((flow, idx) => (
                        <div
                          key={`flow-${idx}`}
                          className="rounded-xl border border-border bg-muted/20 p-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
                        >
                          <div className={cn('flex-1 min-w-0 rounded-lg border px-3 py-2.5 space-y-1', pillTone[flow.from.type])}>
                            <span className={cn('inline-block font-mono text-[10px] font-bold px-1.5 py-0.5 rounded break-all', pillBadgeTone[flow.from.type])}>
                              {flow.from.code}
                            </span>
                            {flow.from.name && (
                              <div className="text-xs font-semibold break-words leading-snug">{flow.from.name}</div>
                            )}
                          </div>

                          <div className="flex flex-col items-center justify-center shrink-0 px-1 gap-0.5">
                            <span
                              className={cn(
                                'text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap',
                                flow.action === 'remove'
                                  ? 'bg-destructive/10 text-destructive border-destructive/30'
                                  : flow.action === 'reverse'
                                  ? 'bg-amber-50 text-amber-700 border-amber-300'
                                  : 'bg-emerald-50 text-emerald-700 border-emerald-300'
                              )}
                            >
                              {flow.label}
                            </span>
                            <div className="flex items-center gap-1 text-muted-foreground">
                              {flow.action === 'remove' ? (
                                <X className="h-4 w-4 text-destructive" />
                              ) : flow.action === 'reverse' ? (
                                <ArrowLeftRight className="h-4 w-4 text-amber-600" />
                              ) : (
                                <ArrowRight className="h-4 w-4 text-emerald-600" />
                              )}
                            </div>
                          </div>

                          <div className={cn('flex-1 min-w-0 rounded-lg border px-3 py-2.5 space-y-1', pillTone[flow.to.type])}>
                            <span className={cn('inline-block font-mono text-[10px] font-bold px-1.5 py-0.5 rounded break-all', pillBadgeTone[flow.to.type])}>
                              {flow.to.code}
                            </span>
                            {flow.to.name && (
                              <div className="text-xs font-semibold break-words leading-snug">{flow.to.name}</div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {rows.length === 0 && visualFlows.length === 0 ? (
                    <p className="text-xs text-muted-foreground">{copy('No field differences recorded.', 'Không có khác biệt trường nào.')}</p>
                  ) : (
                    rows
                      .filter((row) => !(visualFlows.length > 0 && inspectingChange.kind === 'update_role' && row.field !== 'Target Role'))
                      .map((row, idx) => (
                        <div key={`${row.field}-${idx}`} className="rounded-xl border border-border bg-card p-3 text-xs space-y-1.5 shadow-2xs">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">{row.field}</div>
                          {row.before !== undefined && row.after !== undefined ? (
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1.5">
                              <div className="flex-1 rounded-md bg-destructive/10 border border-destructive/20 px-2 py-1 text-destructive line-through break-words">
                                {row.before}
                              </div>
                              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 hidden sm:block" />
                              <div className="flex-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-1 text-emerald-800 font-semibold break-words">
                                {row.after}
                              </div>
                            </div>
                          ) : row.after !== undefined ? (
                            <div className="rounded-md bg-muted/40 border border-border/60 px-2.5 py-1.5 text-foreground font-medium break-words">
                              {row.after}
                            </div>
                          ) : (
                            <div className="rounded-md bg-destructive/10 border border-destructive/20 px-2.5 py-1.5 text-destructive break-words">
                              {row.before}
                            </div>
                          )}
                        </div>
                      ))
                  )}
                </TabsContent>

                <TabsContent value="conflicts" className="space-y-2.5 py-2 max-h-[52vh] overflow-y-auto mt-2">
                  {detailConflicts.length === 0 ? (
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 flex items-center gap-2.5 text-xs text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>{copy('No conflicts detected. This change is ready to save.', 'Không phát hiện xung đột. Thay đổi này đã sẵn sàng lưu.')}</span>
                    </div>
                  ) : (
                    <>
                      {detailConflicts.map((c, idx) => (
                        <div key={idx} className="rounded-xl border border-amber-300 bg-amber-50/50 p-3 space-y-2 text-xs">
                          <div className="flex items-start gap-2">
                            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            <p className="font-semibold text-amber-950 leading-snug">{c.reason}</p>
                          </div>
                          {c.references.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pl-6">
                              {c.references.map((ref, rIdx) => (
                                <Badge key={rIdx} variant="outline" className="text-[10px] bg-card border-amber-300 text-amber-900">
                                  {ref.label}
                                </Badge>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                      {(inspectingChange.kind === 'delete_competency' || inspectingChange.kind === 'delete_skill') && (
                        <div className="flex justify-end pt-1">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleRemoveAllRelationsForStagedDelete(inspectingChange)}
                            className="gap-1.5"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{copy('Remove All Relationships', 'Gỡ tất cả liên kết')}</span>
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </TabsContent>
              </Tabs>
              <DialogFooter>
                {detailConflicts.length > 0 &&
                  (inspectingChange.kind === 'delete_competency' || inspectingChange.kind === 'delete_skill') && (
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => handleRemoveAllRelationsForStagedDelete(inspectingChange)}
                      className="gap-1.5 mr-auto"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>{copy('Remove All Relationships', 'Gỡ tất cả liên kết')}</span>
                    </Button>
                  )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    const id = inspectingChange.changeId
                    setInspectingChange(null)
                    handleRollbackChange(id)
                  }}
                  className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
                >
                  <Undo2 className="h-3.5 w-3.5" />
                  <span>{copy('Rollback', 'Hoàn tác')}</span>
                </Button>
                <Button variant="primary" size="sm" onClick={() => setInspectingChange(null)}>
                  {copy('Close', 'Đóng')}
                </Button>
              </DialogFooter>
            </>
          )
        })()}
      </Dialog>

      <CatalogModuleDetails
        module={viewingModuleDetails}
        hasHistory={false}
        onClose={() => setViewingModuleDetails(null)}
      />

      <TargetRoleDetailsDialog
        role={viewingRoleDetails}
        competencies={effectiveCatalog.competencies}
        microSkills={effectiveCatalog.microSkills}
        onClose={() => setViewingRoleDetails(null)}
      />

      <Dialog open={pendingRoleRequirement !== null} onOpenChange={open => { if (!open && !savingRequirement) setPendingRoleRequirement(null) }} className="max-w-xl w-full">
        <DialogHeader><DialogTitle>{copy('Required knowledge levels', 'Mức kiến thức bắt buộc')}</DialogTitle><DialogDescription>{pendingRoleRequirement?.role.title} · {pendingRoleRequirement?.level.levelName} · {pendingRoleRequirement?.skill.name}</DialogDescription></DialogHeader>
        <RequiredKnowledgePicker value={requiredKnowledge} onChange={setRequiredKnowledge} />
        <DialogFooter><Button variant="outline" size="sm" disabled={savingRequirement} onClick={() => setPendingRoleRequirement(null)}>{copy('Cancel', 'Hủy')}</Button><Button size="sm" disabled={!requiredKnowledge.length || savingRequirement} onClick={() => void confirmRoleRequirement()}>{copy('Save requirement', 'Lưu yêu cầu')}</Button></DialogFooter>
      </Dialog>

      <Dialog open={isShortcutsModalOpen} onOpenChange={setIsShortcutsModalOpen} className="max-w-4xl w-full max-h-[88vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Keyboard className="h-4 w-4 text-primary" />
            <span>{copy('Keyboard Shortcuts', 'Phím tắt đồ thị')}</span>
          </DialogTitle>
          <DialogDescription>
            {copy(
              'Use these shortcuts when the graph canvas is focused (ignored while typing in form inputs).',
              'Sử dụng các phím tắt này khi đang thao tác trên đồ thị (tự động tắt khi nhập liệu trong ô văn bản).'
            )}
          </DialogDescription>
        </DialogHeader>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-2 max-h-[60vh] overflow-y-auto text-xs">
          {[
            {
              group: copy('Global & Canvas', 'Chung & Đồ thị'),
              items: [
                ['Ctrl / Cmd + Z', copy('Undo latest staged change', 'Hoàn tác thay đổi gần nhất')],
                ['Ctrl / Cmd + S', copy('Save staged changes', 'Lưu các thay đổi')],
                ['Ctrl / Cmd + B', copy('Toggle palette sidebar', 'Ẩn/hiện thanh danh mục')],
                ['Alt + C', copy('Create draft Competency', 'Tạo Competency nháp')],
                ['Alt + S', copy('Create draft Micro-skill', 'Tạo Micro-skill nháp')],
                ['Alt + Shift + C', copy('Clear canvas', 'Xóa sạch đồ thị')],
                ['Alt + H', copy('Toggle Changes panel', 'Mở/đóng bảng Thay đổi')],
                ['Alt + K', copy('Open this shortcuts guide', 'Mở bảng phím tắt này')],
                ['Esc', copy('Cancel Connect Mode / Deselect', 'Hủy nối / Bỏ chọn')],
              ],
            },
            {
              group: copy('Selected Node & Relationship', 'Nút & Quan hệ đang chọn'),
              items: [
                ['Ctrl / Cmd + C', copy('Copy selected node', 'Sao chép nút đang chọn')],
                ['Ctrl / Cmd + V', copy('Duplicate copied node (... - Copy)', 'Nhân bản nút đã sao chép (... - Copy)')],
                ['Alt + L', copy('Connect selected node', 'Nối từ nút đang chọn')],
                ['Alt + N', copy('Expand / Hide neighbors', 'Mở rộng / Ẩn nút lân cận')],
                ['Alt + V', copy('View node details', 'Xem chi tiết nút')],
                ['Alt + A', copy('Activate draft node', 'Kích hoạt nút nháp')],
                ['Alt + Shift + H', copy('Hide node from canvas', 'Ẩn nút khỏi đồ thị')],
                ['Alt + X', copy('Switch prerequisite direction', 'Đảo chiều quan hệ tiên quyết')],
                ['Del / Backspace', copy('Delete selected node or relationship', 'Xóa nút hoặc quan hệ đang chọn')],
              ],
            },
            {
              group: copy('Viewport & Zoom', 'Khung nhìn & Thu phóng'),
              items: [
                ['Alt + =', copy('Zoom in', 'Phóng to')],
                ['Alt + -', copy('Zoom out', 'Thu nhỏ')],
                ['Alt + 0', copy('Fit graph to viewport', 'Vừa khung nhìn')],
                ['Alt + Enter', copy('Toggle fullscreen', 'Bật/tắt toàn màn hình')],
              ],
            },
          ].map((section) => (
            <div key={section.group} className="rounded-lg border border-border bg-muted/20 p-3 space-y-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                {section.group}
              </div>
              <div className="space-y-1.5">
                {section.items.map(([keys, desc]) => (
                  <div key={keys} className="flex items-center justify-between gap-2">
                    <span className="text-foreground/90">{desc}</span>
                    <kbd className="px-1.5 py-0.5 rounded border border-border bg-card font-mono text-[10px] font-semibold text-foreground shrink-0">
                      {keys}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <DialogFooter>
          <Button variant="primary" size="sm" onClick={() => setIsShortcutsModalOpen(false)}>
            {copy('Close', 'Đóng')}
          </Button>
        </DialogFooter>
      </Dialog>
    </div>
  )
}

function NodeEditTabForm({
  node,
  isCrossDept,
  initialProvision,
  initialModule,
  copy,
  onDraftChange,
  onStageEdit,
  onActivate,
}: {
  node: PlaygroundCustomNode
  isCrossDept: boolean
  initialProvision?: ProvisionForm
  initialModule?: LearningModuleDto
  copy: (en: string, vi: string) => string
  onDraftChange?: (
    draft: {
      nodeId: string
      code: string
      name: string
      description: string
      provision?: ProvisionForm
    } | null
  ) => void
  onStageEdit: (patch: {
    code?: string
    name?: string
    description?: string
    status?: string
    durationMinutes?: number
    provision?: ProvisionForm
  }) => void
  onActivate?: (patch: {
    code?: string
    name?: string
    description?: string
    provision?: ProvisionForm
  }) => boolean
}) {
  const initialCode = node.code || ''
  const initialName = node.name || ''
  const initialDescription = node.definition || ''
  const initialDuration = initialModule?.durationMinutes ?? node.durationMinutes ?? 30
  const initialProv = React.useMemo(() => initialProvision || provisionForm(), [initialProvision])

  const [code, setCode] = React.useState(initialCode)
  const [name, setName] = React.useState(initialName)
  const [description, setDescription] = React.useState(initialDescription)
  const [durationMinutes, setDurationMinutes] = React.useState(initialDuration)
  const [provision, setProvision] = React.useState<ProvisionForm>(initialProv)

  React.useEffect(() => {
    onDraftChange?.({
      nodeId: node.id,
      code,
      name,
      description,
      provision: node.nodeType === 'skill' ? provision : undefined,
    })
    return () => onDraftChange?.(null)
  }, [node.id, node.nodeType, code, name, description, provision, onDraftChange])

  const hasChanges =
    node.nodeType === 'module'
      ? name !== initialName || durationMinutes !== initialDuration
      : code !== initialCode ||
        name !== initialName ||
        description !== initialDescription ||
        (node.nodeType === 'skill' &&
          (provision.FOUNDATION.mode !== initialProv.FOUNDATION.mode ||
            provision.INTERMEDIATE.mode !== initialProv.INTERMEDIATE.mode ||
            provision.ADVANCED.mode !== initialProv.ADVANCED.mode))

  if (isCrossDept) {
    return (
      <p className="text-xs text-muted-foreground rounded-xl border border-border bg-muted/30 p-3">
        {copy(
          'Read-only: you can only edit competencies and micro-skills in your own department.',
          'Chỉ đọc: bạn chỉ có thể chỉnh sửa Competency và Micro-skill thuộc phòng ban của mình.'
        )}
      </p>
    )
  }

  return (
    <div className="space-y-3 text-xs">
      {node.nodeType !== 'module' && (
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-foreground">{copy('Code', 'Mã')}</label>
          <Input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            className="h-8 font-mono text-xs"
          />
        </div>
      )}
      <div className="space-y-1">
        <label className="text-[11px] font-semibold text-foreground">
          {node.nodeType === 'module' ? copy('Title', 'Tiêu đề') : copy('Name', 'Tên')}
        </label>
        <Input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="h-8 text-xs"
        />
      </div>
      {node.nodeType !== 'module' && (
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-foreground">{copy('Description', 'Mô tả')}</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg border border-border bg-background text-xs focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary resize-none transition-all"
          />
        </div>
      )}
      {node.nodeType === 'module' && (
        <div className="space-y-1">
          <label className="text-[11px] font-semibold text-foreground">{copy('Duration (minutes)', 'Thời lượng (phút)')}</label>
          <Input
            type="number"
            min={5}
            max={600}
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(Number(e.target.value) || 0)}
            className="h-8 text-xs"
          />
        </div>
      )}
      {node.nodeType === 'skill' && (
        <div className="space-y-2 pt-1 border-t border-border/70">
          <div className="text-[11px] font-semibold text-foreground">{copy('Knowledge Levels', 'Mức kiến thức')}</div>
          {(['FOUNDATION', 'INTERMEDIATE', 'ADVANCED'] as const).map((lvl) => (
            <div key={lvl} className="space-y-1">
              <div className="text-[10px] font-bold uppercase text-muted-foreground">{lvl}</div>
              <Combobox
                size="sm"
                clearable={false}
                placement="bottom"
                value={provision[lvl].mode}
                onChange={(val) =>
                  setProvision((prev) => ({
                    ...prev,
                    [lvl]: { mode: val || '' },
                  }))
                }
                options={[
                  { value: 'MODULE_ONLY', label: copy('Learning Module', 'Học phần đào tạo') },
                  { value: 'CERTIFICATE_ONLY', label: copy('Certificate', 'Chứng chỉ') },
                ]}
              />
            </div>
          ))}
        </div>
      )}
      <div className="flex items-center gap-2">
        <Button
          variant="primary"
          size="sm"
          disabled={!hasChanges}
          onClick={() =>
            onStageEdit({
              code,
              name,
              description,
              durationMinutes,
              provision: node.nodeType === 'skill' ? provision : undefined,
            })
          }
          className="flex-1 text-xs font-semibold"
        >
          {copy('Save', 'Lưu')}
        </Button>
        {onActivate && (node.status || 'ACTIVE').toUpperCase() === 'DRAFT' && (
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              onActivate({
                code,
                name,
                description,
                provision: node.nodeType === 'skill' ? provision : undefined,
              })
            }
            className="flex-1 gap-1.5 text-xs font-semibold text-emerald-700 border-emerald-300 hover:bg-emerald-50"
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>{copy('Activate', 'Kích hoạt')}</span>
          </Button>
        )}
      </div>
    </div>
  )
}
