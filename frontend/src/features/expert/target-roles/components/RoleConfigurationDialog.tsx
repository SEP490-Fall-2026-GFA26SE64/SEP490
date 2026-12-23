import * as React from 'react'
import { AlertCircle, CheckCircle2, FileCheck, FileSpreadsheet, Send, Sliders } from 'lucide-react'
import type { CompetencyDto } from '../../../../shared/api/competencyApi'
import type { DepartmentDto } from '../../../../shared/api/departmentApi'
import type { JobPositionDto } from '../../../../shared/api/jobPositionApi'
import type { LearningModuleDto } from '../../../../shared/api/learningModuleApi'
import type { BankQuestion } from '../../../../shared/api/questionBankApi'
import { Badge } from '../../../../shared/components/ui/Badge'
import { Button } from '../../../../shared/components/ui/Button'
import { Dialog, DialogBody, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../../../../shared/components/ui/Dialog'
import { useTranslation } from '../../../../shared/i18n/LanguageContext'
import type { MicroSkillModel, TargetRoleModel } from '../../../manager/data/ldManagerMockData'
import { RolePublicationReadinessView } from '../../../manager/target-roles/components/RolePublicationReadinessView'
import { checkRoleReadiness } from '../../../manager/target-roles/roleReadiness'
import { getExpertEffectiveStatus, formatRoleVersion } from '../ExpertAssignedRolesPage.helpers'
import { RoleConfigExcelImportTab } from './RoleConfigExcelImportTab'
import { RoleConfigurationEditor } from './RoleConfigurationEditor'
import { configurationLevels } from './roleConfigurationModel'
import './roleConfiguration.css'

interface Props {
  open: boolean
  role: TargetRoleModel
  organizationId: string
  competencies: CompetencyDto[]
  skills: MicroSkillModel[]
  departments: DepartmentDto[]
  jobPositions: JobPositionDto[]
  modules: LearningModuleDto[]
  bankQuestions: BankQuestion[]
  validationLoading: boolean
  catalogLoading: boolean
  catalogError: boolean
  saving: boolean
  submitting: boolean
  expertName: string
  onRetryCatalog: () => void
  onChange: (role: TargetRoleModel) => void
  onClose: () => void
  onSave: () => void
  onSubmit: () => void
}

type ConfigurationTab = 'manual' | 'readiness' | 'excel'

// Only authored configuration participates in dirty-close; server metadata does not.
const fingerprint = (role: TargetRoleModel) => JSON.stringify({ levelCompetencies: role.levelCompetencies, competencyIds: role.competencyIds, skillTargets: role.skillTargets })

export function RoleConfigurationDialog(props: Props) {
  const { open, role, organizationId, competencies, skills, departments, jobPositions, modules, bankQuestions, validationLoading, catalogLoading, catalogError, saving, submitting, expertName, onRetryCatalog, onChange, onClose, onSave, onSubmit } = props
  const { language } = useTranslation()
  const vi = language === 'vi'
  const [tab, setTab] = React.useState<ConfigurationTab>('manual')
  const bodyScroll = React.useRef<HTMLDivElement>(null)
  const configurationStart = React.useRef<HTMLDivElement>(null)
  const [confirmClose, setConfirmClose] = React.useState(false)
  const [original] = React.useState(() => fingerprint(role))
  const dirty = fingerprint(role) !== original
  const busy = saving || submitting
  const status = getExpertEffectiveStatus(role)
  const feedback = status === 'feedback' || status === 'rejected'
  const reason = (role.rejectionReason || '').replace(/^\[(EXPERT|LD_MANAGER)\]:\s*/, '')
  const readiness = React.useMemo(() => checkRoleReadiness(role, modules, bankQuestions), [role, modules, bankQuestions])
  const levels = configurationLevels(role)
  const requestClose = () => { if (!busy) { if (dirty) setConfirmClose(true); else onClose() } }
  const scrollToOverview = () => bodyScroll.current?.scrollTo({ top: 0 })
  const openTab = (next: ConfigurationTab) => {
    setTab(next)
    const body = bodyScroll.current
    const start = configurationStart.current
    if (body && start) {
      body.scrollTo({ top: body.scrollTop + start.getBoundingClientRect().top - body.getBoundingClientRect().top })
    }
  }
  const tabs = [
    { id: 'manual' as const, name: 'Quick Match', icon: <Sliders size={15} /> },
    { id: 'readiness' as const, name: vi ? 'Kiểm tra phát hành' : 'Readiness & validation', icon: <FileCheck size={15} /> },
    { id: 'excel' as const, name: vi ? 'Nhập Excel' : 'Import Excel', icon: <FileSpreadsheet size={15} /> },
  ]
  return <>
    <Dialog open={open} onOpenChange={value => { if (!value) requestClose() }} size="wide" className="role-config-dialog" ariaLabel={`${vi ? 'Cấu hình vị trí' : 'Configure Role'}: ${role.title}`} closeLabel={vi ? 'Đóng cấu hình' : 'Close configuration'}>
      <DialogHeader className="mb-3">
        <DialogTitle><Sliders size={20} className="shrink-0 text-primary" /><span className="min-w-0 break-words">{vi ? 'Cấu hình vị trí' : 'Configure Role'}: {role.title}</span></DialogTitle>
        <DialogDescription className="flex flex-wrap items-center gap-2"><Badge variant={status === 'published' ? 'success' : feedback ? 'destructive' : 'secondary'}>v{formatRoleVersion(role.version)} · {status.toUpperCase()}</Badge><span>{role.code}</span><span aria-live="polite">{dirty ? (vi ? 'Có thay đổi chưa lưu' : 'Unsaved changes') : (vi ? 'Bản cấu hình hiện tại' : 'Current configuration')}</span></DialogDescription>
      </DialogHeader>
      <div className="mb-3 flex shrink-0 flex-wrap items-center gap-1 border-b border-border pb-2" role="group" aria-label={vi ? 'Chế độ cấu hình' : 'Configuration mode'}>
        {tabs.map(item => <Button key={item.id} variant={tab === item.id ? 'secondary' : 'ghost'} size="sm" aria-pressed={tab === item.id} onClick={() => openTab(item.id)} leftIcon={item.icon}>{item.name}</Button>)}
      </div>
      <DialogBody className="flex flex-col overflow-hidden p-0" tabIndex={-1}>
      <div ref={bodyScroll} className="role-config-scroll" tabIndex={0} aria-label={vi ? 'Nội dung cấu hình vị trí' : 'Role configuration content'}>
      {feedback && reason && <div role="status" className="mb-3 rounded-lg border border-destructive/25 bg-destructive/10 p-3 text-sm"><strong>{vi ? 'Phản hồi từ L&D Manager' : 'L&D Manager revision feedback'}</strong><p>{reason}</p></div>}
      <section aria-label={vi ? 'Thông tin vị trí chỉ đọc' : 'Read-only Role overview'} className="role-match-overview mb-3 space-y-3 rounded-xl border border-border p-3 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-semibold text-foreground">{vi ? 'Thông tin vị trí' : 'Role overview'}</h3>
          <Badge variant="outline">{vi ? 'Chỉ đọc' : 'Read only'}</Badge>
        </div>
        <dl className="role-match-overview-facts grid grid-cols-1 gap-x-4 gap-y-2 rounded-lg bg-muted/40 p-3 sm:grid-cols-3 lg:grid-cols-5">
          <div><dt>{vi ? 'Mã vị trí' : 'Role code'}</dt><dd><span className="role-match-chip" data-kind="role">{role.code} · v{role.version}</span></dd></div>
          <div><dt>{vi ? 'Chuyên gia phụ trách' : 'Assigned Domain Expert'}</dt><dd>{role.assignedExpertName || expertName}</dd></div>
          <div><dt>{vi ? 'Chức danh công việc' : 'Job Position'}</dt><dd>{role.jobPositionTitle || '—'} {role.jobPositionCode}</dd></div>
          {role.department && <div><dt>{vi ? 'Phòng ban' : 'Department'}</dt><dd>{role.department}</dd></div>}
          {role.track && <div><dt>{vi ? 'Lộ trình nghề nghiệp' : 'Track'}</dt><dd>{role.track}</dd></div>}
        </dl>
        {!!levels.length && <div className="flex flex-wrap items-center gap-2">
          <strong>{vi ? 'Cấp bậc nghề nghiệp' : 'Career Levels'}</strong>
          {levels.map(level => <span className="role-match-chip" data-kind="level" key={level}>{level}{role.levelDurations?.[level] ? ` · ${role.levelDurations[level]}` : ''}</span>)}
        </div>}
        {role.description && <div className="border-t border-border pt-2">
          <h4 className="font-semibold">{vi ? 'Mô tả vị trí' : 'Role description'}</h4>
          <p className="whitespace-pre-wrap">{role.description}</p>
        </div>}
        {!!role.responsibilities?.length && <div>
          <h4 className="font-semibold">{vi ? 'Trách nhiệm chính' : 'Core responsibilities'}</h4>
          <ul className="list-inside list-disc">{role.responsibilities.map((item, index) => <li key={index}>{item}</li>)}</ul>
        </div>}
      </section>
        <div ref={configurationStart} aria-hidden="true" />
        <RoleConfigurationEditor organizationId={organizationId} role={role} competencies={competencies} skills={skills} departments={departments} jobPositions={jobPositions} catalogLoading={catalogLoading} catalogError={catalogError} busy={busy} hidden={tab !== 'manual'} onRetryCatalog={onRetryCatalog} onChange={onChange} onOverview={scrollToOverview} />
        {tab === 'readiness' && <div className="min-h-full"><RolePublicationReadinessView role={role} modules={modules} bankQuestions={bankQuestions} isLoading={validationLoading} actor="expert" layout="flow" /></div>}
        {tab === 'excel' && <div className="min-h-full">
          {!levels.length ? <p className="p-3 text-sm text-muted-foreground">{vi ? 'Vị trí chưa có Level thực tế để nhập cấu hình.' : 'This Role has no career Levels to import configuration into.'}</p> : busy || catalogLoading || catalogError ? <p className="p-3 text-sm text-muted-foreground">{vi ? 'Chờ danh mục tải xong trước khi nhập Excel.' : 'Wait for the catalog to load before importing Excel.'}</p> : <RoleConfigExcelImportTab role={role} roleLevels={levels} availableCompetencies={competencies} availableMicroSkills={skills} onApplyConfig={(levelCompetencies, competencyIds, skillTargets) => {
            onChange({ ...role, levelCompetencies, competencyIds, skillTargets, updatedAt: new Date().toISOString() })
            openTab('manual')
          }} onCancel={() => openTab('manual')} />}
        </div>}
      </div>
      </DialogBody>
      <DialogFooter className="mt-3 gap-2 pt-3 sm:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={busy} onClick={requestClose}>{vi ? 'Đóng' : 'Close'}</Button>
          <Button variant="ghost" size="sm" onClick={() => openTab('readiness')}
            className={validationLoading ? 'text-muted-foreground' : readiness.isOverallReady ? 'text-success' : 'border border-warning/40 bg-warning/15 text-foreground hover:bg-warning/25'}
            leftIcon={readiness.isOverallReady ? <CheckCircle2 size={15} /> : <AlertCircle size={15} />}>
            {validationLoading ? (vi ? 'Đang kiểm tra…' : 'Checking…') : readiness.isOverallReady ? (vi ? 'Đủ điều kiện gửi' : 'Ready to submit') : `${vi ? 'Cần kiểm tra' : 'Validation required'} (${readiness.missingSummary.length})`}
          </Button>
        </div>
        {role.status !== 'published' && <div className="flex flex-wrap items-center gap-2"><Button variant="outline" size="sm" disabled={busy} onClick={onSave}>{saving ? (vi ? 'Đang lưu…' : 'Saving…') : (vi ? 'Lưu nháp' : 'Save Draft')}</Button><Button size="sm" disabled={!role.skillTargets.length || busy} onClick={onSubmit} leftIcon={<Send size={15} />}>{submitting ? (vi ? 'Đang gửi…' : 'Submitting…') : feedback ? (vi ? 'Gửi lại L&D' : 'Re-submit to L&D') : (vi ? 'Gửi L&D' : 'Submit to L&D')}</Button></div>}
      </DialogFooter>
    </Dialog>
    <Dialog open={confirmClose} onOpenChange={setConfirmClose} ariaLabel={vi ? 'Thay đổi chưa lưu' : 'Unsaved changes'} closeLabel={vi ? 'Tiếp tục chỉnh sửa' : 'Continue editing'} className="role-config-child">
      <DialogHeader><DialogTitle>{vi ? 'Thay đổi chưa lưu' : 'Unsaved changes'}</DialogTitle><DialogDescription>{vi ? 'Lưu nháp trước khi đóng, hoặc bỏ các thay đổi trong phiên cấu hình này.' : 'Save the draft before closing, or discard this configuration session’s changes.'}</DialogDescription></DialogHeader>
      <DialogFooter><Button size="sm" variant="ghost" onClick={() => setConfirmClose(false)}>{vi ? 'Tiếp tục chỉnh sửa' : 'Continue editing'}</Button><Button size="sm" variant="outline" onClick={() => { setConfirmClose(false); onClose() }}>{vi ? 'Bỏ thay đổi và đóng' : 'Discard and close'}</Button>{role.status !== 'published' && <Button size="sm" disabled={busy} onClick={() => { setConfirmClose(false); onSave() }}>{vi ? 'Lưu nháp' : 'Save Draft'}</Button>}</DialogFooter>
    </Dialog>
  </>
}
