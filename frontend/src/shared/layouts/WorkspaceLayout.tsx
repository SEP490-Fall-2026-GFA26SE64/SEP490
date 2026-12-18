import * as React from 'react'
import type { ReactNode } from 'react'
import {
  Award,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Building,
  Building2,
  ChevronDown,
  Compass,
  Cpu,
  CreditCard,
  FileQuestion,
  FolderTree,
  FlaskConical,
  GitFork,
  HelpCircle,
  LayoutDashboard,
  LogOut,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Sliders,
  Sparkles,
  Target,
  User,
  Users,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { GlobalSearchbar } from '../components/ui/GlobalSearchbar'
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher'
import { NotificationDropdown } from '../components/ui/NotificationDropdown'
import { useToast } from "../hooks/useToast";
import { useTranslation } from "../i18n/LanguageContext";
import { Badge } from '../components/ui/Badge'
import {
  getActiveCompany,
  loadCompanies,
  setActiveCompanyId,
  type CompanyRecord,
} from '../stores/companyStore'
import { getUserProfile } from '../stores/userProfileStore'
import './WorkspaceLayout.css'
import { WorkspaceSessionContext, type WorkspaceLayoutIdentity } from '../auth/workspaceSession'

interface NavTabItem {
  section?: string
  label: string
  href: string
  icon: React.ReactNode
}

export type ActorRole = 'learner' | 'employee' | 'expert' | 'ld-manager' | 'admin' | 'platform-admin'

const TRUSTED_ACTOR: Record<string, ActorRole | undefined> = {
  PLATFORM_ADMINISTRATOR: 'platform-admin', ORGANIZATION_ADMINISTRATOR: 'admin', DOMAIN_EXPERT: 'expert',
  LD_MANAGER: 'ld-manager', EMPLOYEE: 'employee',
}

export function WorkspaceLayout({ children, identity: suppliedIdentity, onSignOut: suppliedSignOut, variant = 'workspace' }: {
  children: ReactNode
  variant?: 'workspace' | 'lesson'
  identity?: WorkspaceLayoutIdentity
  onSignOut?: () => Promise<unknown>
}) {
  const isLessonLayout = variant === 'lesson'
  const session = React.useContext(WorkspaceSessionContext)
  const identity = suppliedIdentity ?? session?.identity
  const onSignOut = suppliedSignOut ?? session?.onSignOut
  const location = useLocation()
  const navigate = useNavigate()
  const { toast } = useToast()
  const { t, language } = useTranslation()
  const isVi = language === 'vi'
  const path = location.pathname
  const trusted = identity !== undefined
  const [signingOut, setSigningOut] = React.useState(false)

  // Active Company tracking
  const [activeCompany, setActiveCompanyState] = React.useState<CompanyRecord | null>(() => trusted ? null : getActiveCompany())

  React.useEffect(() => {
    if (trusted) return
    const handleUpdate = () => {
      setActiveCompanyState(getActiveCompany())
    }
    window.addEventListener('active_company_changed', handleUpdate)
    window.addEventListener('companies_updated', handleUpdate)
    return () => {
      window.removeEventListener('active_company_changed', handleUpdate)
      window.removeEventListener('companies_updated', handleUpdate)
    }
  }, [trusted])

  // User menu state & profile update listener
  const [isUserMenuOpen, setIsUserMenuOpen] = React.useState(false)
  const [, setProfileRevision] = React.useState(0)
  const userMenuRef = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    const handleProfileUpdate = () => {
      setProfileRevision((prev) => prev + 1)
    }
    window.addEventListener('user_profile_updated', handleProfileUpdate)
    return () => window.removeEventListener('user_profile_updated', handleProfileUpdate)
  }, [])

  // Close user menu when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setIsUserMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // Persist active actor context across route changes in useEffect
  React.useEffect(() => {
    if (trusted) return
    if (path.startsWith('/platform-admin')) {
      localStorage.setItem('active_actor', 'platform-admin')
    } else if (path.startsWith('/expert')) {
      localStorage.setItem('active_actor', 'expert')
    } else if (path.startsWith('/ld-manager') || path.startsWith('/manager')) {
      localStorage.setItem('active_actor', 'ld-manager')
    } else if (
      path.startsWith('/admin') ||
      path.startsWith('/knowledge-graph') ||
      path.startsWith('/design-system')
    ) {
      localStorage.setItem('active_actor', 'admin')
    } else if (
      path.startsWith('/employee') ||
      path.startsWith('/learner') ||
      path === '/assessment'
    ) {
      localStorage.setItem('active_actor', 'employee')
    }
  }, [path, trusted])

  // Pure resolver for active actor context
  const getActiveActor = (): ActorRole => {
    if (path.startsWith('/platform-admin')) return 'platform-admin'
    if (path.startsWith('/expert')) return 'expert'
    if (path.startsWith('/ld-manager') || path.startsWith('/manager')) return 'ld-manager'
    if (
      path.startsWith('/admin') ||
      path.startsWith('/knowledge-graph') ||
      path.startsWith('/design-system')
    ) {
      return 'admin'
    }
    if (
      path.startsWith('/employee') ||
      path.startsWith('/learner') ||
      path === '/assessment'
    ) {
      return 'employee'
    }

    const savedActor = localStorage.getItem('active_actor') as ActorRole | null
    // A real session decides the portal of shared pages from its single role, not from demo state.
    const sessionActor = trusted ? TRUSTED_ACTOR[identity?.roles?.length === 1 ? identity.roles[0] : ''] : undefined
    if (sessionActor) return sessionActor
    if (savedActor === 'platform-admin' || savedActor === 'expert' || savedActor === 'ld-manager' || savedActor === 'admin') {
      return savedActor
    }
    return 'employee'
  }

  const activeActor = getActiveActor()
  const isEmployee = activeActor === 'employee' || activeActor === 'learner'
  const isExpert = activeActor === 'expert'
  const isLdManager = activeActor === 'ld-manager'
  const isAdmin = activeActor === 'admin'
  const isPlatformAdmin = activeActor === 'platform-admin'

  // Actor-specific navigation tabs for the navbar
  let actorTabs: NavTabItem[] = []

  if (isEmployee) {
    actorTabs = [
      {
        label: t('nav.overview'),
        section: isVi ? 'Học tập cá nhân' : 'Personal learning',
        href: '/employee/overview',
        icon: <LayoutDashboard size={15} />,
      },
      {
        label: t('nav.upskilling'),
        href: '/employee/upskilling',
        icon: <Target size={15} />,
      },
      {
        label: t('nav.pathway'),
        href: '/employee/pathway',
        icon: <GitFork size={15} />,
      },
      { label: 'RIASEC', href: '/employee/riasec', icon: <Sparkles size={15} /> },
      { label: t('nav.mySkills'), href: '/employee/my-skills', icon: <Award size={15} /> },
    ]
  } else if (isExpert) {
    actorTabs = [
      {
        label: t('nav.targetRoles'),
        section: isVi ? 'Công việc được giao' : 'Assigned work',
        href: '/expert/roles',
        icon: <Briefcase size={15} />,
      },
      {
        label: t('nav.pathwayReview', 'Pathway Review'),
        href: '/expert/pathway-review',
        icon: <Compass size={15} />,
      },
      {
        label: t('nav.ontology'),
        section: isVi ? 'Nội dung & đánh giá' : 'Content & assessment',
        href: '/expert/ontology',
        icon: <Network size={15} />,
      },
      {
        label: t('nav.modules'),
        href: '/expert/modules',
        icon: <BookOpen size={15} />,
      },
      {
        label: t('certificates.title'),
        href: '/expert/certificates',
        icon: <Award size={15} />,
      },
      {
        label: t('nav.assessmentBank'),
        href: '/expert/assessment-bank',
        icon: <FileQuestion size={15} />,
      },
        {
          label: language === 'vi' ? 'Đánh giá kỹ năng' : 'Skill Assessment',
          href: '/expert/skill-assessment-config',
          icon: <Sliders size={15} />,
        },
    ]
  } else if (isLdManager) {
    actorTabs = [
      {
        label: t('nav.learningOutcomes'),
        section: isVi ? 'Phát triển đội ngũ' : 'Team development',
        href: '/ld-manager/dashboard',
        icon: <BarChart3 size={15} />,
      },
      {
        label: t('nav.employees', 'Employees'),
        href: '/ld-manager/employees',
        icon: <Users size={15} />,
      },
      {
        label: t('nav.jobPositions', 'Job Positions'),
        section: isVi ? 'Thiết kế đào tạo' : 'Learning design',
        href: '/ld-manager/job-positions',
        icon: <FolderTree size={15} />,
      },
      {
        label: t('nav.targetRoles'),
        href: '/ld-manager/roles',
        icon: <Briefcase size={15} />,
      },
      {
        label: t('nav.baselineConfig', 'Baseline Config'),
        href: '/ld-manager/baseline-config',
        icon: <Sliders size={15} />,
      },
      {
        label: t('nav.assessmentBank'),
        href: '/ld-manager/question-bank',
        icon: <FileQuestion size={15} />,
      },
      {
        label: t('nav.modules'),
        href: '/ld-manager/modules',
        icon: <BookOpen size={15} />,
      },
      { label: t('certificates.title'), href: '/ld-manager/certificates', icon: <Award size={15} /> },
    ]
  } else if (isAdmin) {
    actorTabs = [
      {
        label: t('nav.adminConsole', 'Dashboard'),
        section: isVi ? 'Tổ chức' : 'Organization',
        href: '/admin/dashboard',
        icon: <LayoutDashboard size={15} />,
      },
      {
        label: t('nav.departments', 'Departments'),
        href: '/admin/departments',
        icon: <Building2 size={15} />,
      },
      {
        label: t('nav.userDirectory', 'User Accounts'),
        href: '/admin/users',
        icon: <Users size={15} />,
      },
      {
        label: t('nav.subscription', 'Subscription'),
        section: isVi ? 'Quản trị' : 'Administration',
        href: '/admin/subscription',
        icon: <CreditCard size={15} />,
      },
      {
        label: t('nav.knowledgeGraph'),
        href: '/admin/knowledge-graph',
        icon: <Network size={15} />,
      },
    ]
  } else if (isPlatformAdmin) {
    actorTabs = [
      {
        label: t('nav.platformDashboard', 'Dashboard'),
        section: isVi ? 'Vận hành nền tảng' : 'Platform operations',
        href: '/platform-admin/dashboard',
        icon: <LayoutDashboard size={15} />,
      },
      {
        label: t('nav.platformOrgs', 'Organizations'),
        href: '/platform-admin/organizations',
        icon: <Building size={15} />,
      },
      {
        label: t('nav.platformSubs', 'Subscriptions'),
        href: '/platform-admin/subscriptions',
        icon: <CreditCard size={15} />,
      },
      { label: t('nav.learningUploadLimits', 'Learning upload limits'), href: '/platform-admin/learning-upload-settings', icon: <Sliders size={15} /> },
      // Research benchmarks, in research-question order with one naming pattern: "RQn · short topic".
      {
        label: isVi ? 'RQ1 · Độ phù hợp gợi ý' : 'RQ1 · Relevance',
        section: isVi ? 'Nghiên cứu' : 'Research',
        href: '/platform-admin/rq1-benchmark',
        icon: <Target size={15} />,
      },
      {
        label: isVi ? 'RQ2 · Độ trễ đồ thị' : 'RQ2 · Graph Latency',
        href: '/platform-admin/graph-benchmark',
        icon: <Cpu size={15} />,
      },
      {
        label: isVi ? 'RQ3 · Hiệu quả lộ trình' : 'RQ3 · Pathway Efficiency',
        href: '/platform-admin/rq3-benchmark',
        icon: <FlaskConical size={15} />,
      },
    ]
  }

  // Active user profile metadata based on active actor
  const userProfile = identity ? {
    name: identity.fullName || identity.email,
    email: identity.email,
    initials: (identity.fullName || identity.email).trim().split(/\s+/).slice(0, 2).map(part => part.charAt(0)).join('').toUpperCase(),
    portal: activeActor === 'expert' ? t('roles.expert', 'Expert')
      : activeActor === 'ld-manager' ? t('roles.ldManager', 'L&D Manager')
        : activeActor === 'employee' || activeActor === 'learner' ? t('roles.employee', 'Employee')
          : activeActor === 'platform-admin' ? t('roles.platformAdmin', 'Platform Admin') : t('roles.admin', 'System Admin'),
  } : getUserProfile(activeActor)

  // Helper for determining whether a nav tab is active
  const isTabActive = (itemHref: string) => {
    if (itemHref.startsWith('/system-status')) {
      return (
        path.startsWith('/system-status') &&
        ((isEmployee && (!location.search || location.search.includes('portal=employee') || location.search.includes('portal=learner'))) ||
          (isExpert && location.search.includes('portal=expert')) ||
          (isLdManager && (location.search.includes('portal=ld-manager') || location.search.includes('portal=manager'))) ||
          (isAdmin && location.search.includes('portal=admin')) ||
          (isPlatformAdmin && location.search.includes('portal=platform-admin')))
      )
    }
    if (itemHref === '/employee/overview' || itemHref === '/learner/overview') {
      return (
        path === '/employee/overview' ||
        path === '/employee' ||
        path === '/learner/overview' ||
        path === '/learner' ||
        path === '/'
      )
    }
    if (
      itemHref === '/employee/upskilling' ||
      itemHref === '/employee/target-roles' ||
      itemHref === '/learner/target-roles' ||
      itemHref === '/learner/upskilling'
    ) {
      return (
        path === '/employee/upskilling' ||
        path === '/employee/target-roles' ||
        path === '/learner/target-roles' ||
        path === '/learner/upskilling'
      )
    }
    if (itemHref === '/employee/riasec') {
      return path === '/employee/riasec' || path.startsWith('/employee/riasec/') || path === '/learner/riasec'
    }
    if (itemHref === '/employee/guidance') {
      return path === '/employee/guidance'
    }
    if (itemHref === '/employee/pathway' || itemHref === '/learner/pathway') {
      return (
        path === '/employee/pathway' ||
        path === '/learner/pathway' ||
        path.startsWith('/employee/modules') ||
        path.startsWith('/learner/modules')
      )
    }
    if (itemHref === '/employee/skills-catalog') {
      return (
        path === '/employee/skills-catalog' ||
        path === '/employee/skills' ||
        path === '/learner/skills-catalog'
      )
    }
    if (itemHref === '/employee/gap-analysis' || itemHref === '/learner/gap-analysis') {
      return path === '/employee/gap-analysis' || path === '/learner/gap-analysis'
    }
    if (itemHref === '/employee/assessment' || itemHref === '/learner/assessment') {
      return path === '/employee/assessment' || path === '/learner/assessment' || path === '/assessment'
    }
    if (itemHref === '/expert/roles' || itemHref === '/expert/target-roles' || itemHref === '/expert/assigned-roles') {
      return path === '/expert/roles' || path === '/expert/target-roles' || path === '/expert/assigned-roles'
    }
    if (itemHref === '/expert/pathway-review' || itemHref === '/expert/guidance-review') {
      return path === '/expert/pathway-review' || path === '/expert/guidance-review'
    }
    if (itemHref === '/expert/ontology') {
      return path === '/expert/ontology' || path === '/ld-manager/ontology' || path === '/manager/ontology'
    }
    if (itemHref === '/expert/modules') {
      return path === '/expert/modules' || path === '/ld-manager/modules' || path === '/manager/modules'
    }
    if (itemHref === '/expert/assessment-bank') {
      return path === '/expert/assessment-bank' || path === '/ld-manager/assessment-bank' || path === '/manager/assessment-bank'
    }
    if (itemHref === '/ld-manager/dashboard') {
      return (
        path === '/ld-manager/dashboard' ||
        path === '/ld-manager/learning-outcomes' ||
        path === '/ld-manager' ||
        path === '/manager/learning-outcomes' ||
        path === '/manager'
      )
    }
    if (itemHref === '/ld-manager/job-positions') {
      return path === '/ld-manager/job-positions' || path === '/ld-manager/disciplines'
    }
    if (itemHref === '/ld-manager/modules') {
      return ['/ld-manager/approvals', '/ld-manager/modules', '/ld-manager/learning-content'].includes(path)
    }
    if (itemHref === '/ld-manager/roles' || itemHref === '/ld-manager/target-roles') {
      return (
        path === '/ld-manager/roles' ||
        path === '/ld-manager/target-roles' ||
        path === '/manager/target-roles' ||
        path === '/manager/roles'
      )
    }
    if (itemHref === '/ld-manager/baseline-config') {
      return path === '/ld-manager/baseline-config' || path === '/manager/baseline-config' || path.startsWith('/ld-manager/baseline-assessments')
    }
    if (itemHref === '/ld-manager/users') {
      return path === '/ld-manager/users' || path === '/admin/users'
    }
    if (itemHref === '/ld-manager/employees') {
      return path === '/ld-manager/employees' || path.startsWith('/ld-manager/employees/') || path === '/ld-manager/team-matrix' || path === '/manager/team-matrix'
    }
    if (itemHref === '/admin/dashboard') {
      return path === '/admin/dashboard' || path === '/admin'
    }
    if (itemHref === '/admin/departments') {
      return path === '/admin/departments'
    }
    if (itemHref === '/admin/organization-settings') {
      return path === '/admin/organization-settings'
    }
    if (itemHref === '/admin/subscription') {
      return path === '/admin/subscription' || path === '/admin/billing'
    }
    if (itemHref === '/admin/knowledge-graph') {
      return path === '/admin/knowledge-graph' || path === '/knowledge-graph'
    }
    if (itemHref === '/admin/design-system') {
      return path === '/admin/design-system' || path === '/design-system'
    }
    if (itemHref === '/platform-admin/dashboard') {
      return path === '/platform-admin/dashboard' || path === '/platform-admin'
    }
    if (itemHref === '/platform-admin/organizations') {
      return path === '/platform-admin/organizations'
    }
    if (itemHref === '/platform-admin/subscriptions') {
      return path === '/platform-admin/subscriptions'
    }
    if (itemHref === '/platform-admin/activity') {
      return path === '/platform-admin/activity'
    }
    if (itemHref === '/platform-admin/graph-benchmark') {
      return path === '/platform-admin/graph-benchmark'
    }
    return path === itemHref
  }

  // Collapsible sidebar state (persisted per actor; default: collapsed for employee, expanded for other actors)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = React.useState<boolean>(() => {
    if (trusted && window.matchMedia('(max-width: 768px)').matches) return true
    const saved = localStorage.getItem(`sidebar_collapsed_${activeActor}`)
    if (saved !== null) {
      return saved === 'true'
    }
    return isEmployee || (trusted && window.matchMedia('(max-width: 768px)').matches)
  })

  // Synchronize state when switching actor roles
  React.useEffect(() => {
    const saved = localStorage.getItem(`sidebar_collapsed_${activeActor}`)
    if (trusted && window.matchMedia('(max-width: 768px)').matches) {
      // oxlint-disable-next-line react/set-state-in-effect -- Restore the sidebar preference from localStorage and the current media query.
      setIsSidebarCollapsed(true)
    } else if (saved !== null) {
      setIsSidebarCollapsed(saved === 'true')
    } else {
      setIsSidebarCollapsed(isEmployee || (trusted && window.matchMedia('(max-width: 768px)').matches))
    }
  }, [activeActor, isEmployee, trusted])

  React.useEffect(() => {
    if (!trusted) return
    const viewport = window.matchMedia('(max-width: 768px)')
    const syncViewport = (event: MediaQueryListEvent) => {
      const saved = localStorage.getItem(`sidebar_collapsed_${activeActor}`)
      setIsSidebarCollapsed(trusted && event.matches || (saved === null ? isEmployee : saved === 'true'))
    }
    viewport.addEventListener('change', syncViewport)
    return () => viewport.removeEventListener('change', syncViewport)
  }, [activeActor, isEmployee, trusted])

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev
      if (!trusted || !window.matchMedia('(max-width: 768px)').matches) {
        localStorage.setItem(`sidebar_collapsed_${activeActor}`, String(next))
      }

      return next
    })
  }

  const isTabLanding = actorTabs.some(item => item.href === path) || path === '/ld-manager/baseline-assessments'
  const sidebarToggle = React.useRef<HTMLButtonElement>(null)
  const sidebar = React.useRef<HTMLElement>(null)
  React.useEffect(() => {
    if (isLessonLayout || isSidebarCollapsed || !window.matchMedia('(max-width: 768px)').matches) return
    const panel = sidebar.current
    const currentLink = panel?.querySelector<HTMLAnchorElement>('a[aria-current="page"]') ?? panel?.querySelector('a')
    currentLink?.focus({ preventScroll: true })
    const dismissOutside = (event: Event) => {
      if (event.target instanceof Node && !panel?.contains(event.target) && !sidebarToggle.current?.contains(event.target)) {
        setIsSidebarCollapsed(true)
      }
    }
    document.addEventListener('pointerdown', dismissOutside)
    document.addEventListener('focusin', dismissOutside)
    return () => {
      document.removeEventListener('pointerdown', dismissOutside)
      document.removeEventListener('focusin', dismissOutside)
    }
  }, [isLessonLayout, isSidebarCollapsed])
  const brandHomeUrl = isPlatformAdmin
    ? '/platform-admin/dashboard'
    : isEmployee
    ? '/employee/upskilling'
    : isExpert
    ? '/expert/assigned-roles'
    : isLdManager
    ? '/ld-manager/dashboard'
    : '/admin/dashboard'

  return (
    <div className={`workspace${!isLessonLayout ? ' workspace--portal' : ''}${trusted ? ' workspace--authenticated-admin' : ''}${isEmployee ? ' workspace--employee' : ''}`}>
      {/* Top Header */}
      <header className="workspace-header">
        <div className="workspace-topbar">
          {/* Left: Sidebar Collapse/Expand Toggle + Brand + My Learning link */}
          <div className="flex items-center justify-start gap-2.5 sm:gap-3 shrink-0">
            {!isLessonLayout && <button
              type="button"
              ref={sidebarToggle}
              aria-controls="workspace-navigation"
              onClick={toggleSidebar}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              title={isSidebarCollapsed ? t('Expand sidebar') : t('Collapse sidebar')}
              aria-label={isSidebarCollapsed ? t('Expand sidebar') : t('Collapse sidebar')}
              aria-expanded={!isSidebarCollapsed}
            >
              {isSidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>}
            <Link className="brand shrink-0" to={brandHomeUrl} aria-label="Adapt-Learn-Graph">
              <Network size={22} className="text-primary shrink-0" aria-hidden="true" />
              <span className="font-bold text-sm sm:text-base tracking-tight text-foreground truncate hidden md:inline">
                Adapt-Learn-Graph
              </span>
            </Link>

            {/* Home + My Learning links (Coursera style - Employee only) */}
            {isEmployee && (
              <>
                <Link
                  to="/employee/upskilling"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors shrink-0 ${
                    path === '/employee/upskilling' || path === '/employee/target-roles'
                      ? 'bg-secondary text-primary font-bold shadow-2xs border border-primary/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                  title="Home (Upskilling)"
                >
                  {isVi && !isLessonLayout ? 'Trang chủ' : 'Home'}
                </Link>
                <Link
                  to="/employee/pathway"
                  className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors shrink-0 ${
                    path === '/employee/pathway'
                      ? 'bg-secondary text-primary font-bold shadow-2xs border border-primary/20'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                  }`}
                  title="My Learning (Adaptive Pathway)"
                >
                  {isVi && !isLessonLayout ? 'Việc học của tôi' : 'My Learning'}
                </Link>
              </>
            )}
          </div>

          {/* Center: Coursera-style Global Searchbar (Employee only) */}
          {isEmployee && (
            <div className="workspace-header-search flex-1 max-w-xl mx-2 sm:mx-4 min-w-0">
              <GlobalSearchbar />
            </div>
          )}

          {/* Far-Right: Help, Language Switcher, Notifications & User Account Card */}
          <div className="flex items-center justify-end gap-1.5 sm:gap-2 shrink-0">
            {/* Help / Support Icon Button */}
            <button
              type="button"
              onClick={() => {
                toast({
                  title: 'Help & Knowledge Center',
                  description: isEmployee
                    ? 'Search skills or target roles to set milestones, or navigate to My Learning for your adaptive pathway.'
                    : 'Access system documentation, manage competency ontologies, or consult role catalogs.',
                })
              }}
              className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              title="Help & Support"
              aria-label="Help & Support"
            >
              <HelpCircle size={18} />
            </button>

            {/* Language Switcher (EN / VI) */}
            <LanguageSwitcher />

            {/* Real-time Notification Bell & Dropdown */}
            {trusted && !identity?.roles?.some(role => ['EMPLOYEE', 'DOMAIN_EXPERT', 'LD_MANAGER'].includes(role)) ? <button type="button" disabled className="p-2 text-muted-foreground opacity-50"
              aria-label={t('Notifications unavailable')} title={t('Notifications unavailable')}>
              <Bell size={18} aria-hidden="true" />
            </button> : <NotificationDropdown key={`${identity?.organizationId}:${identity?.accountId}`} /> }

            {/* Account Menu Button */}
            <div ref={userMenuRef} className="workspace-account relative shrink-0">
              <button
                type="button"
                onClick={() => setIsUserMenuOpen((prev) => !prev)}
                className={`workspace-account-btn ${isUserMenuOpen ? 'active' : ''}`}
                title="Account actions and profile"
                aria-label={t('User actions menu')}
                aria-expanded={isUserMenuOpen}
              >
                <div className="h-8 w-8 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                  {userProfile.initials}
                </div>
                <div className="hidden sm:flex flex-col items-start text-left min-w-0">
                  <span className="text-sm font-bold text-foreground leading-tight truncate max-w-[130px]">
                    {userProfile.name}
                  </span>
                  <span className="text-xs text-muted-foreground leading-tight truncate">
                    {userProfile.portal}
                  </span>
                </div>
                <ChevronDown
                  size={14}
                  className={`text-muted-foreground transition-transform duration-150 ${
                    isUserMenuOpen ? 'rotate-180 text-primary' : ''
                  }`}
                />
              </button>

              {/* Dropdown Menu */}
              {isUserMenuOpen && (
                <div className="workspace-account-dropdown">
                  {/* Header with enlarged name and email */}
                  <div className="px-4 py-3 border-b border-border bg-muted/25">
                    <p className="text-sm font-bold text-foreground leading-snug truncate">{userProfile.name}</p>
                    <p className="text-xs text-muted-foreground truncate font-mono mt-0.5">{userProfile.email}</p>
                    {identity?.organizationName && (
                      <p className="text-xs text-primary font-medium mt-1 flex items-center gap-1.5">
                        <Building size={12} className="shrink-0" />
                        <span className="truncate">{identity.organizationName}</span>
                      </p>
                    )}
                  </div>

                  {/* Active Organization Switcher for Multi-Tenant Testing */}
                  {!trusted && activeCompany && <div className="px-3.5 py-2.5 border-b border-border bg-muted/15">
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
                        <Building size={11} className="text-primary" /> Active Workspace
                      </span>
                      <Badge variant="outline" className="text-[9px] py-0 px-1 font-mono">
                        {activeCompany.packageTier}
                      </Badge>
                    </div>
                    <select
                      value={activeCompany.id}
                      onChange={(e) => {
                        const newId = e.target.value
                        setActiveCompanyId(newId)
                        const target = loadCompanies().find((c) => c.id === newId)
                        toast({
                          title: 'Workspace Switched',
                          description: `Switched active organization to ${target?.name || newId}.`,
                          variant: 'info',
                        })
                      }}
                      className="w-full text-xs font-semibold py-1.5 px-2 rounded-lg bg-card border border-border text-foreground focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer transition-all"
                    >
                      {loadCompanies().map((comp) => (
                        <option key={comp.id} value={comp.id}>
                          {comp.name} ({comp.packageTier})
                        </option>
                      ))}
                    </select>
                  </div>}

                  <div className="py-1">

                    <Link
                      to="/profile"
                      onClick={() => setIsUserMenuOpen(false)}
                      className="w-full text-left px-3.5 py-1.5 text-xs text-foreground hover:bg-muted transition-colors flex items-center gap-2 font-medium cursor-pointer"
                    >
                      <User size={13} className="text-primary" />
                      <span>{t('common.profile')}</span>
                    </Link>

                    <button
                      type="button"
                      disabled={signingOut}
                      onClick={async () => {
                        setSigningOut(true)
                        try {
                          if (trusted) {
                            if (!onSignOut) throw new Error(t('Sign out is unavailable. Refresh and retry.'))
                            await onSignOut()
                          }
                          setIsUserMenuOpen(false)
                          toast({
                            title: t('Signed Out'),
                            description: t('You have been signed out of Adapt-Learn-Graph.'),
                            variant: 'info',
                          })
                          navigate('/login')
                        } catch (error) {
                          toast({ title: t('Sign out failed'), description: error instanceof Error ? error.message : t('Please try again.'), variant: 'destructive' })
                        } finally {
                          setSigningOut(false)
                        }
                      }}
                      className="w-full text-left px-3.5 py-2 text-xs text-destructive hover:bg-destructive/10 transition-colors flex items-center gap-2 font-medium cursor-pointer"
                    >
                      <LogOut size={14} />
                      <span>{t('common.logout')}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Workspace Body: Sidebar + Main Content */}
      <div className={`workspace-body${isLessonLayout ? ' module-reading-mode' : ''}`}>
        {/* Collapsible Left Sidebar */}
        {!isLessonLayout && <aside
          id="workspace-navigation"
          ref={sidebar}
          className={`workspace-sidebar ${isSidebarCollapsed ? 'collapsed' : 'expanded'}`}
          aria-label="Sidebar navigation"
          onKeyDown={event => {
            if (event.key === 'Escape' && !isSidebarCollapsed) {
              toggleSidebar()
              sidebarToggle.current?.focus()
            }
          }}
        >
          <div className="workspace-portal-id" title={userProfile.portal}>
            <span className="workspace-portal-mark" aria-hidden="true">
              {isEmployee ? <BookOpen /> : isExpert ? <Network /> : isLdManager ? <BarChart3 /> : isPlatformAdmin ? <Building /> : <Building2 />}
            </span>
            {!isSidebarCollapsed && <strong>{userProfile.portal}</strong>}
          </div>
          {/* Actor-specific feature navigation items */}
          <nav className="workspace-sidebar-nav" aria-label="Portal feature tabs">
            {actorTabs.map((item) => {
              const active = isTabActive(item.href)
              return (
                <React.Fragment key={item.href}>
                {item.section && <div className="workspace-nav-section" aria-hidden={isSidebarCollapsed}>{!isSidebarCollapsed && item.section}</div>}
                <Link
                  to={item.href}
                  onClick={() => { if (trusted && window.matchMedia('(max-width: 768px)').matches) setIsSidebarCollapsed(true) }}
                  className={`workspace-sidebar-link ${active ? 'active' : ''}`}
                  title={isSidebarCollapsed ? item.label : undefined}
                  aria-label={item.label}
                  aria-current={active ? 'page' : undefined}
                >
                  <span className="sidebar-link-icon" aria-hidden="true">{item.icon}</span>
                  {!isSidebarCollapsed && (
                    <span className="sidebar-link-label">{item.label}</span>
                  )}
                </Link>
                </React.Fragment>
              )
            })}
          </nav>
        </aside>}

        {/* Main Content Area */}
        <main className={`workspace-main${isLessonLayout ? ' module-reading-main' : isTabLanding ? ' workspace-tab-page' : ''}`}>{children}</main>
      </div>
    </div>
  )
}
