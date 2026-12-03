import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, expect, it, vi } from 'vitest'
import { CompletePathwayButton } from './CompletePathwayButton'
import { workspaceFetch } from '../../../shared/api/workspaceFetch'

vi.mock('../../../shared/hooks/useAutoFillAccess', () => ({ useAutoFillAccess: () => true }))
vi.mock('../../../shared/i18n/LanguageContext', () => ({ useTranslation: () => ({ language: 'en' }) }))
vi.mock('../../../shared/api/workspaceFetch', () => ({ workspaceFetch: vi.fn() }))
afterEach(cleanup)
function mount() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } } })
  const view = render(<QueryClientProvider client={client}><CompletePathwayButton requestId="path" disabled={false} /></QueryClientProvider>)
  return { ...view, client }
}
function response(phase: string, detail = '') { return new Response(JSON.stringify({ phase, detail })) }

it('starts once, restores the running job after remount without another POST, then refreshes completion', async () => {
  let phase = 'IDLE'
  vi.mocked(workspaceFetch).mockImplementation(async (_url, init) => {
    if (init?.method === 'POST') { expect(init.signal).toBeUndefined(); phase = 'RUNNING' }
    return response(phase)
  })
  const first = mount()
  const button = await screen.findByRole('button', { name: 'Complete remaining requirements' })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button); fireEvent.click(button)
  await screen.findByRole('status')
  first.unmount(); first.client.clear()
  const next = mount()
  await screen.findByText('Running in the background. You can reload or leave this page.')
  expect(vi.mocked(workspaceFetch).mock.calls.filter(([, init]) => init?.method === 'POST')).toHaveLength(1)
  const invalidate = vi.spyOn(next.client, 'invalidateQueries')
  phase = 'COMPLETED'
  await act(() => next.client.invalidateQueries({ queryKey: ['pathway-completion'] }))
  await screen.findByRole('button', { name: 'Completed' })
  expect(invalidate).toHaveBeenCalledWith({ queryKey: ['initialPathway'] })
})

it('recovers accepted work when the POST response is lost', async () => {
  let phase = 'IDLE'
  vi.mocked(workspaceFetch).mockImplementation(async (_url, init) => {
    if (init?.method === 'POST') { phase = 'RUNNING'; throw Error('Network disconnected') }
    return response(phase)
  })
  mount()
  const button = await screen.findByRole('button', { name: 'Complete remaining requirements' })
  await waitFor(() => expect((button as HTMLButtonElement).disabled).toBe(false))
  fireEvent.click(button)
  await screen.findByRole('status')
  expect(screen.queryByRole('alert')).toBeNull()
})

it('shows a persisted failure and lets the user retry without erasing saved progress', async () => {
  vi.mocked(workspaceFetch).mockImplementation(async (_url, init) => response(init?.method === 'POST' ? 'RUNNING' : 'FAILED', init?.method === 'POST' ? '' : 'CERTIFICATE_APPROVAL_REQUIRED'))
  mount()
  expect(await screen.findByRole('alert')).toHaveProperty('textContent', expect.stringContaining('CERTIFICATE_APPROVAL_REQUIRED'))
  fireEvent.click(screen.getByRole('button', { name: 'Complete remaining requirements' }))
  await screen.findByRole('status')
  expect(screen.queryByRole('alert')).toBeNull()
})
