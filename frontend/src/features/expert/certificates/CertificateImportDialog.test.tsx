import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { certificatePreview, submitCertificateImport, type CertificateImportRow } from '../../../shared/api/certificateAuthoringApi'
import { CertificateImportDialog } from './CertificateImportDialog'
vi.mock('../../../shared/i18n/LanguageContext', () => ({ useTranslation: () => ({ language: 'en', t: (key: string) => key }) }))
vi.mock('../../../shared/api/certificateAuthoringApi', () => ({ certificatePreview: vi.fn(), submitCertificateImport: vi.fn() }))
afterEach(() => { cleanup(); vi.resetAllMocks() })
const input = (name: string, skillId: string) => ({ name, skillId, knowledgeLevel: 'FOUNDATION', description: name, referenceUrl: 'https://example.test/' + skillId })
const row = (n: number, name: string, extra: object = {}) => ({ row: n, alreadyExists: false, input: input(name, 's' + n), skillName: 'Skill ' + n, error: null, existing: null, openDraft: null, ...extra }) as unknown as CertificateImportRow

it('requires a choice for each issue, then submits only the included rows', async () => {
  vi.mocked(certificatePreview).mockResolvedValue([row(2, 'Changed', { existing: { ...input('Original', 's2'), version: 'v1' } }), row(3, 'Broken', { input: null, error: 'Unknown skill / Không có kỹ năng' }), row(4, 'Fresh'), row(5, 'Left out'), row(6, 'Same', { alreadyExists: true })])
  vi.mocked(submitCertificateImport).mockResolvedValue(['a', 'b'])
  render(<CertificateImportDialog onClose={vi.fn()} onSubmitted={vi.fn()} />)
  fireEvent.change(screen.getByLabelText('Certificate Excel file'), { target: { files: [new File(['x'], 'c.xlsx')] } })
  await screen.findByRole('radio', { name: 'Keep existing' })
  const next = () => screen.getByRole('button', { name: /^Review \d+ certificates$/ }) as HTMLButtonElement
  expect(next().disabled).toBe(true)
  fireEvent.click(screen.getByRole('radio', { name: 'Use imported and submit for review' }))
  expect(screen.getByRole('alert').textContent).toBe('Unknown skill')
  expect(next().disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Skip invalid row' }))
  fireEvent.click(screen.getAllByRole('button', { name: 'Exclude' })[1])
  expect(next().disabled).toBe(false)
  fireEvent.click(next())
  fireEvent.click(screen.getByRole('checkbox'))
  fireEvent.click(screen.getByRole('button', { name: 'Confirm & Submit (2)' }))
  await waitFor(() => expect(submitCertificateImport).toHaveBeenCalledOnce())
  expect(vi.mocked(submitCertificateImport).mock.calls[0][0].map(item => item.row)).toEqual([2, 4])
})
