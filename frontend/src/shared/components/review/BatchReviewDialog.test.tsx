import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { useCallback, useState } from 'react'
import { afterEach, expect, it, vi } from 'vitest'
import { BatchReviewDialog, type BatchReviewLabels } from './BatchReviewDialog'

afterEach(cleanup)

type Item = { id: string; title: string; skill: string }
const items: Item[] = [
  { id: 'a', title: 'Alpha', skill: 'SQL' },
  { id: 'b', title: 'Beta', skill: 'SQL' },
  { id: 'c', title: 'Gamma', skill: 'React' },
]
const labels: BatchReviewLabels = {
  list: 'Pending items', view: 'View', hide: 'Hide', selectAll: 'Select all shown', selectGroup: g => `Select all in ${g}`, selectItem: t => `Select ${t}`,
  viewed: 'Reviewed', notViewed: 'Not reviewed', summary: (s, v) => `${s} selected · ${v}/${s} reviewed`,
  unviewedHint: n => `${n} not opened`, nextUnviewed: 'Open next unreviewed', empty: 'Nothing pending', loading: 'Loading', cancel: 'Close',
  confirmTitle: 'Not all reviewed', confirmUnviewed: (n, t) => `${n} of ${t} unopened`, confirmAcknowledge: 'I take responsibility',
  confirmOnlyViewed: (r, n) => `${n} unopened; only ${r} approved`, backToReview: 'Review remaining',
}

function Harness({ onApprove, grouped = false, allowUnviewed = false }: { onApprove: (ids: string[]) => void; grouped?: boolean; allowUnviewed?: boolean }) {
  const [selected, setSelected] = useState(items.map(i => i.id))
  const [viewed, setViewed] = useState<ReadonlySet<string>>(new Set())
  const onView = useCallback((id: string) => setViewed(prev => prev.has(id) ? prev : new Set(prev).add(id)), [])
  return <BatchReviewDialog<Item> open onOpenChange={() => {}} title="Batch review" items={items} getId={i => i.id}
    renderRow={i => ({ title: i.title, meta: i.skill })} renderPreview={i => <p>Preview of {i.title}</p>}
    groupBy={grouped ? i => ({ key: i.skill, label: i.skill }) : undefined}
    selectedIds={selected} onSelectedChange={setSelected} viewedIds={viewed} onView={onView}
    approveLabel="Approve" allowUnviewed={allowUnviewed} onApprove={onApprove} labels={labels} />
}

it('marks opened items as reviewed and approves only selected reviewed items', () => {
  const onApprove = vi.fn()
  render(<Harness onApprove={onApprove} />)
  fireEvent.click(screen.getByRole('button', { name: 'View Alpha' }))
  expect(within(screen.getByTestId('batch-review-preview')).getByText('Preview of Alpha')).toBeTruthy()
  expect(screen.getByText('3 selected · 1/3 reviewed')).toBeTruthy()
  expect(screen.getByText('2 not opened')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: /^Gamma/ }))
  expect(within(screen.getByTestId('batch-review-preview')).getByText('Preview of Gamma')).toBeTruthy()
  expect(screen.getByText('3 selected · 2/3 reviewed')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
  const confirm = screen.getByRole('dialog', { name: 'Not all reviewed' })
  expect(within(confirm).getByText('1 unopened; only 2 approved')).toBeTruthy()
  expect(onApprove).not.toHaveBeenCalled()
  fireEvent.click(within(confirm).getByRole('button', { name: 'Approve' }))
  expect(onApprove).toHaveBeenCalledWith(['a', 'c'])
})

it('approves straight away when every selected item was opened', () => {
  const onApprove = vi.fn()
  render(<Harness onApprove={onApprove} />)
  fireEvent.click(screen.getByRole('button', { name: 'View Alpha' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Beta' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Gamma' }))
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
  expect(screen.queryByRole('dialog', { name: 'Not all reviewed' })).toBeNull()
  expect(onApprove).toHaveBeenCalledWith(['a'])
})

it('with allowUnviewed, approving unopened items needs an explicit acknowledgement', () => {
  const onApprove = vi.fn()
  render(<Harness onApprove={onApprove} allowUnviewed />)
  fireEvent.click(screen.getByRole('button', { name: 'View Alpha' }))
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
  const confirm = screen.getByRole('dialog', { name: 'Not all reviewed' })
  expect(within(confirm).getByText('2 of 3 unopened')).toBeTruthy()
  const ok = within(confirm).getByRole('button', { name: 'Approve' }) as HTMLButtonElement
  expect(ok.disabled).toBe(true)
  fireEvent.click(within(confirm).getByRole('checkbox', { name: 'I take responsibility' }))
  fireEvent.click(ok)
  expect(onApprove).toHaveBeenCalledWith(['a', 'b', 'c'])
})

it('review remaining closes the confirmation and opens the first unopened item', () => {
  render(<Harness onApprove={vi.fn()} allowUnviewed />)
  fireEvent.click(screen.getByRole('button', { name: 'View Alpha' }))
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
  fireEvent.click(screen.getByRole('button', { name: 'Review remaining' }))
  expect(screen.queryByRole('dialog', { name: 'Not all reviewed' })).toBeNull()
  expect(within(screen.getByTestId('batch-review-preview')).getByText('Preview of Beta')).toBeTruthy()
})

it('keeps only the preview pane content for the focused item instead of expanding rows inline', () => {
  render(<Harness onApprove={vi.fn()} />)
  fireEvent.click(screen.getByRole('button', { name: 'View Alpha' }))
  expect(screen.getAllByTestId('batch-review-row')).toHaveLength(3)
  expect(screen.queryByText('Preview of Beta')).toBeNull()
  fireEvent.keyDown(screen.getByRole('button', { name: /^Alpha/ }), { key: 'ArrowDown' })
  expect(screen.getByText('Preview of Beta')).toBeTruthy()
  expect(screen.queryByText('Preview of Alpha')).toBeNull()
})

it('unselecting a reviewed item removes it from the approval and the next-unreviewed shortcut opens pending ones', () => {
  const onApprove = vi.fn()
  render(<Harness onApprove={onApprove} />)
  fireEvent.click(screen.getByRole('button', { name: 'View Alpha' }))
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Alpha' }))
  expect(screen.getByText('2 selected · 0/2 reviewed')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Open next unreviewed' }))
  expect(screen.getByText('Preview of Beta')).toBeTruthy()
  fireEvent.click(screen.getByRole('checkbox', { name: 'Select Gamma' }))
  fireEvent.click(screen.getByRole('button', { name: 'Approve' }))
  expect(onApprove).toHaveBeenCalledWith(['b'])
})

it('groups rows with a group-level select toggle', () => {
  render(<Harness onApprove={vi.fn()} grouped />)
  const sql = screen.getByRole('checkbox', { name: 'Select all in SQL' }) as HTMLInputElement
  expect(sql.checked).toBe(true)
  fireEvent.click(sql)
  expect(screen.getByText('1 selected · 0/1 reviewed')).toBeTruthy()
  expect((screen.getByRole('checkbox', { name: 'Select all shown' }) as HTMLInputElement).indeterminate).toBe(true)
})

it('shows only the list until View is pressed and returns to it on Hide', () => {
  render(<Harness onApprove={vi.fn()} />)
  expect(screen.queryByTestId('batch-review-preview')).toBeNull()
  expect(screen.getByText('3 selected · 0/3 reviewed')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'View Beta' }))
  expect(within(screen.getByTestId('batch-review-preview')).getByText('Preview of Beta')).toBeTruthy()
  expect(screen.getByText('3 selected · 1/3 reviewed')).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Hide Beta' }))
  expect(screen.queryByTestId('batch-review-preview')).toBeNull()
  expect(screen.getByText('3 selected · 1/3 reviewed')).toBeTruthy()
})
