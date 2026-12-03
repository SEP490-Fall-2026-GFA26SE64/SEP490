import { useContext, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { WorkspaceSessionContext } from '../../../shared/auth/workspaceSession'
import { useAutoFillAccess } from '../../../shared/hooks/useAutoFillAccess'
import { useToast } from '../../../shared/hooks/useToast'
import { useTranslation } from '../../../shared/i18n/LanguageContext'
import { workspaceFetch } from '../../../shared/api/workspaceFetch'
import { Button } from '../../../shared/components/ui/Button'
import { Text } from '../../../shared/components/typography/Text'

type Progress = { phase: 'IDLE' | 'RUNNING' | 'COMPLETED' | 'FAILED'; detail: string }
async function progress(requestId: string, method: 'GET' | 'POST', signal?: AbortSignal): Promise<Progress> {
  const response = await workspaceFetch(`/api/v1/employee/pathways/${encodeURIComponent(requestId)}/complete-remaining`, { method, signal })
  const value = await response.json()
  if (!response.ok) throw new Error(typeof value?.code === 'string' ? value.code : 'COMPLETION_FAILED')
  if (!['IDLE', 'RUNNING', 'COMPLETED', 'FAILED'].includes(value?.phase) || typeof value?.detail !== 'string') throw new Error('INVALID_RESPONSE')
  return value
}

export function CompletePathwayButton({ requestId, disabled }: { requestId: string; disabled: boolean }) {
  const allowed = useAutoFillAccess(), client = useQueryClient(), { toast } = useToast()
  const identity = useContext(WorkspaceSessionContext)?.identity
  const { language } = useTranslation(), vi = language === 'vi'
  const [startError, setStartError] = useState('')
  const queryKey = ['pathway-completion', identity?.organizationId, identity?.accountId, requestId]
  const status = useQuery({
    queryKey, queryFn: ({ signal }) => progress(requestId, 'GET', signal), enabled: allowed,
    refetchInterval: query => query.state.error || query.state.data?.phase === 'RUNNING' ? 1500 : false,
    refetchIntervalInBackground: true, staleTime: 0,
  })
  const start = useMutation({
    // Accepted work belongs to the server; unmount only cancels status GETs.
    mutationFn: () => progress(requestId, 'POST'),
    onMutate: () => setStartError(''),
    onSuccess: value => client.setQueryData(queryKey, value),
    onError: cause => {
      setStartError(cause instanceof Error ? cause.message : 'COMPLETION_FAILED')
      // A lost response may still have started work. Recover its persisted server status.
      void client.invalidateQueries({ queryKey })
    },
  })
  const completed = useRef('')
  const phase = status.data?.phase
  useEffect(() => {
    if (!allowed || phase !== 'COMPLETED' || completed.current === requestId) return
    completed.current = requestId
    void client.invalidateQueries({ queryKey: ['initialPathway'] })
    void client.invalidateQueries({ queryKey: ['employee-role-overview'] })
    toast({ variant: 'success', description: vi ? 'Lộ trình đã hoàn thành.' : 'Your pathway is completed.' })
  }, [allowed, phase, requestId, client, toast, vi])
  if (!allowed) return null
  const running = start.isPending || phase === 'RUNNING'
  const error = phase === 'FAILED' ? status.data?.detail : phase === 'RUNNING' || phase === 'COMPLETED' ? '' : startError || (status.error instanceof Error ? status.error.message : '')
  return <div className="space-y-2">
    <Button variant="outline" size="sm" disabled={disabled || running || status.isPending || phase === 'COMPLETED'} onClick={() => start.mutate()}>
      {running ? (vi ? 'Đang hoàn thành yêu cầu…' : 'Completing requirements…') : phase === 'COMPLETED' ? (vi ? 'Đã hoàn thành' : 'Completed') : (vi ? 'Hoàn thành yêu cầu còn lại' : 'Complete remaining requirements')}
    </Button>
    {running && <Text role="status" variant="caption">{vi ? 'Đang chạy nền. Bạn có thể tải lại hoặc rời trang.' : 'Running in the background. You can reload or leave this page.'}</Text>}
    {error && <Text role="alert" variant="caption" tone="destructive">{vi ? 'Chưa thể hoàn thành. Tiến độ đã lưu được giữ nguyên.' : 'Unable to finish. Saved progress is retained.'} ({error})</Text>}
  </div>
}
