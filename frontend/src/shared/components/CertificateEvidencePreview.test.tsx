import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { CertificateEvidencePreview, LocalFileEvidencePreview } from './CertificateEvidencePreview'
import { workspaceFetch } from '../api/workspaceFetch'

vi.mock('../i18n/LanguageContext', () => ({ useTranslation: () => ({ language: 'en', t: (key: string) => key }) }))
vi.mock('../api/workspaceFetch', () => ({ workspaceFetch: vi.fn() }))

const create = vi.fn(() => 'blob:evidence-1'), revoke = vi.fn()
beforeEach(() => { create.mockClear(); revoke.mockClear(); vi.mocked(workspaceFetch).mockReset(); Object.assign(URL, { createObjectURL: create, revokeObjectURL: revoke }) })
afterEach(cleanup)

const base = { id: 'sub-1', link: null, filename: 'aws-cert.pdf', byteSize: 2_621_440 }
function mount(evidence: Parameters<typeof CertificateEvidencePreview>[0]['evidence'], expert = true) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } })
  return render(<QueryClientProvider client={client}><CertificateEvidencePreview evidence={evidence} expert={expert} scope="org" /></QueryClientProvider>)
}

it('renders a PDF inline from the expert file endpoint, supports fullscreen & blob download, and revokes the object URL on close', async () => {
  vi.mocked(workspaceFetch).mockResolvedValue(new Response(new Uint8Array([37, 80, 68, 70]), { headers: { 'Content-Type': 'application/pdf' } }))
  const view = mount({ ...base, evidenceKind: 'PDF', mediaType: 'application/pdf' })
  const frame = await waitFor(() => { const node = view.container.querySelector('iframe'); expect(node).toBeTruthy(); return node! })
  expect(frame.getAttribute('title')).toBe('aws-cert.pdf')
  await waitFor(() => expect(frame.getAttribute('src')).toBe('blob:evidence-1#toolbar=0&navpanes=0&view=FitH'))
  expect(vi.mocked(workspaceFetch).mock.calls[0][0]).toBe('/api/v1/expert/certificate-submissions/sub-1/file')
  expect(screen.getByText('PDF · 2.5 MB')).toBeTruthy()
  const download = screen.getByText('Download').closest('a')!
  expect(download.getAttribute('href')).toBe('blob:evidence-1')
  expect(download.getAttribute('download')).toBe('aws-cert.pdf')
  fireEvent.click(screen.getByRole('button', { name: /Expand/i }))
  expect(screen.getByRole('dialog', { name: 'aws-cert.pdf' })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: /Close/i }))
  expect(screen.queryByRole('dialog', { name: 'aws-cert.pdf' })).toBeNull()
  view.unmount()
  expect(revoke).toHaveBeenCalledWith('blob:evidence-1')
})

it('renders an image inline for the employee endpoint with zoom and rotate controls', async () => {
  vi.mocked(workspaceFetch).mockResolvedValue(new Response(new Uint8Array([137, 80, 78, 71]), { headers: { 'Content-Type': 'image/png' } }))
  mount({ ...base, filename: 'badge.png', byteSize: 2048, evidenceKind: 'IMAGE', mediaType: 'image/png' }, false)
  const image = await screen.findByAltText('badge.png')
  await waitFor(() => expect(image.getAttribute('src')).toBe('blob:evidence-1'))
  expect(vi.mocked(workspaceFetch).mock.calls[0][0]).toBe('/api/v1/employee/certificate-submissions/sub-1/file')
  expect(screen.getByText('PNG · 2 KB')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
  expect(screen.getByText('125%')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Rotate 90°' }))
  expect(image.style.transform).toContain('rotate(90deg)')
})

it('previews a locally selected File inline without network requests', async () => {
  const localFile = new File([new Uint8Array([137, 80, 78, 71])], 'local-cert.png', { type: 'image/png' })
  render(<LocalFileEvidencePreview file={localFile} />)
  const image = await screen.findByAltText('local-cert.png')
  await waitFor(() => expect(image.getAttribute('src')).toBe('blob:evidence-1'))
  expect(workspaceFetch).not.toHaveBeenCalled()
})

it('shows an error with retry and never renders unexpected content types', async () => {
  vi.mocked(workspaceFetch).mockResolvedValueOnce(new Response('<html>', { headers: { 'Content-Type': 'text/html' } }))
  const view = mount({ ...base, evidenceKind: 'PDF', mediaType: 'application/pdf' })
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(view.container.querySelector('iframe')).toBeNull()
  expect(create).not.toHaveBeenCalled()
  expect(screen.queryByRole('button', { name: /Expand/i })).toBeNull()
})

it('shows external links as a card with open and copy buttons without fetching', () => {
  mount({ ...base, link: 'https://www.credly.com/badges/abc', filename: null, byteSize: null, evidenceKind: 'LINK', mediaType: null })
  expect(screen.getByText('www.credly.com')).toBeTruthy()
  expect(screen.getByText('External link')).toBeTruthy()
  const open = screen.getByText('Open link').closest('a')!
  expect(open.getAttribute('href')).toBe('https://www.credly.com/badges/abc'); expect(open.getAttribute('rel')).toContain('noopener')
  expect(screen.getByRole('button', { name: /Copy link/i })).toBeTruthy()
  expect(workspaceFetch).not.toHaveBeenCalled()
})
