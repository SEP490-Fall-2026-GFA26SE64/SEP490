import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { StatusBadge } from './StatusBadge'
import { statusTone } from './StatusBadge.helpers'

afterEach(cleanup)

it.each([
  ['RELEASED', 'published'], ['PUBLISHED', 'published'], ['APPROVED', 'published'],
  ['SUBMITTED', 'pending'], ['NEEDS_EXPERT_REVIEW', 'pending'], ['PUBLISHING', 'pending'], ['PUBLISH_PENDING', 'pending'],
  ['RETURNED', 'returned'], ['REJECTED', 'returned'], ['PUBLISH_FAILED', 'returned'],
  ['ARCHIVED', 'archived'], ['ARCHIVE_REQUESTED', 'archived'], ['RETIRED', 'archived'], ['SUPERSEDED', 'archived'],
  ['DRAFT', 'draft'], [null, 'draft'],
])('maps %s to the %s tone', (state, tone) => {
  expect(statusTone(state)).toBe(tone)
})

it('renders localized default labels and keeps draft visually distinct from pending', () => {
  render(<><StatusBadge tone="pending" vi /><StatusBadge tone="draft" vi /><StatusBadge tone="published">Live</StatusBadge></>)
  const pending = screen.getByText('Chờ duyệt').closest('[data-tone]')!
  const draft = screen.getByText('Bản nháp').closest('[data-tone]')!
  expect(pending.getAttribute('data-tone')).toBe('pending')
  expect(draft.className).not.toBe(pending.className)
  expect(screen.getByText('Live').closest('[data-tone]')!.getAttribute('data-tone')).toBe('published')
})
