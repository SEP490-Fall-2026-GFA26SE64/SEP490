import { Link } from 'react-router-dom'
import { useContext } from 'react'
import { useQuery } from '@tanstack/react-query'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { History } from 'lucide-react'
import { Button, buttonVariants } from '../../../shared/components/ui/Button'
import { Badge } from '../../../shared/components/ui/Badge'
import { Text } from '../../../shared/components/typography/Text'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { startCommand, attemptPath, readContextAttempt } from '../baseline-assessment/baselineApi'
import { useBaselineAttempt } from '../baseline-assessment/useBaselineAttempt'
import type { RoleFlowView } from './currentRoleFlowApi'
import { RolePathwayRequest } from './RolePathwayRequest'
import type { RulePathway } from '../../../shared/api/requirementPathway'

export function RoleBaselineGate({ view }: { view: RoleFlowView }) {
  const identity = useContext(WorkspaceSessionContext)?.identity
  return <OwnedRoleBaselineGate key={(identity?.organizationId ?? '') + ':' + (identity?.accountId ?? '') + ':' + (view.selection?.selectionId ?? '')} view={view} />
}
function OwnedRoleBaselineGate({ view }: { view: RoleFlowView }) {
  const { t, language } = useTranslation(), tr = (key: string) => t(`roleFlow.${key}`)
  const state = useBaselineAttempt()
  const progress = view.progress
  const identity = useContext(WorkspaceSessionContext)?.identity
  const selected = view.selection
  const scope = `${identity?.organizationId ?? ''}:${identity?.accountId ?? ''}:${identity?.roles?.join(',') ?? ''}`
  // Observe the request component's existing query; it remains the owner of fetching/polling.
  const pathway = useQuery<RulePathway | null>({ queryKey: ['initialPathway', scope, 'ruleEmployee', null], enabled: false, gcTime: 60_000 })
  const saved = pathway.isError ? undefined : pathway.data
  const approved = Boolean(selected?.available && saved && !saved.archived && saved.reviewStatus === 'APPROVED' &&
    saved.selectionId === selected.selectionId && saved.selectionRevision === selected.revision &&
    saved.roleId === selected.role.id && saved.levelId === selected.levelId)
  const ownedAttempt = useQuery({queryKey:['baselineRetakeContext',identity?.organizationId,identity?.accountId,selected?.selectionId,selected?.revision],
    queryFn:({signal})=>readContextAttempt({selectionId:selected!.selectionId,selectionRevision:selected!.revision},'BASELINE',signal),
    enabled:Boolean(selected && ['BASELINE_REQUIRED','COMPLETE'].includes(progress.state)),retry:false,staleTime:0})
  const stateKey = !view.selection && progress.state !== 'RESUME' ? 'SELECT_ROLE' : progress.state
  return <section aria-label={t('upskillingUi.roleSelection')} className="space-y-3 border-t border-border bg-muted/20 px-5 py-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="min-w-0 flex-1 space-y-2">
        {!approved && <Text variant="body-sm" role="status">{tr(`states.${stateKey}`)}</Text>}
        <div className="flex flex-wrap gap-2">
          {progress.requiredCount > 0 && <Badge variant="outline">{tr('coverage')}: {progress.coveredCount}/{progress.requiredCount}</Badge>}
          {progress.baselineVersion !== null && <Text variant="caption">{tr('baselineVersion')}: {progress.baselineVersion}</Text>}
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <RolePathwayRequest view={view} disabled={state.locked} compactApproved />
        {['BASELINE_REQUIRED','COMPLETE'].includes(progress.state) && selected && <Button size="sm" disabled={state.locked || ownedAttempt.isPending || ownedAttempt.isError} onClick={() => void state.run(startCommand({ selectionId:selected.selectionId,selectionRevision:selected.revision }, 'BASELINE', ownedAttempt.data?.state==='FINALIZED'?ownedAttempt.data.id:undefined))}>{progress.state==='COMPLETE' ? language==='vi'?'Làm lại Baseline':'Retake Baseline' : tr('start')}</Button>}
        {progress.state === 'RESUME' && progress.attemptId && <Link className={buttonVariants({ size: 'sm' })} to={attemptPath(progress.attemptId)}>{tr('resume')}</Link>}
        <Link className={buttonVariants({ size: 'sm', variant: 'outline' })} to="/employee/baseline-assessment?purpose=BASELINE"><History size={14} aria-hidden="true" />{t('employeeBaseline.baselineHistory')}</Link>
      </div>
    </div>
    {state.error && <Text variant="body-sm" className="text-destructive" role="alert">{t(`employeeBaseline.errors.${state.error.code}`, tr('requestError'))}</Text>}
    {ownedAttempt.isError && <div className="flex items-center gap-2"><Text variant="caption" role="alert">{tr('statusError')}</Text><Button size="sm" variant="outline" onClick={()=>void ownedAttempt.refetch()}>{tr('retry')}</Button></div>}
    {state.pending && <div className="flex flex-wrap items-center gap-3"><Text variant="body-sm">{tr('retryNotice')}</Text><Button size="sm" variant="outline" disabled={state.busy} onClick={() => void state.run(state.pending!)}>{tr('retry')}</Button></div>}
  </section>
}
