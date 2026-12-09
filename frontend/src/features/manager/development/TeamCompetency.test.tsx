import { fireEvent, render, screen, within } from '@testing-library/react'
import { expect, it } from 'vitest'
import { TeamCompetency } from './TeamCompetency'

it('distinguishes rare skills from unmet targets and paginates the filtered ranking', () => {
  const skills = [0, 1, 2, 3, 4].map(n => ({ id: `${n}`, name: `Skill ${n}`, holders: n, levels: [n, 0, 0], missing: n === 2 ? 1 : 0 }))
  render(<TeamCompetency copy={en => en} data={{ employees: 4, skills, withoutTargetData: 2, fulfilled: 1, requirements: 2 }} />)
  expect(screen.getAllByRole('rowheader')[0].textContent).toBe('Skill 4')
  fireEvent.click(screen.getByText('Next'))
  expect(screen.getAllByRole('rowheader')).toHaveLength(1)
  const sort = screen.getByRole('combobox')
  fireEvent.change(sort, { target: { value: 'rare' } })
  expect(screen.getAllByRole('rowheader')[0].textContent).toBe('Skill 0')
  fireEvent.change(sort, { target: { value: 'gap' } })
  expect(screen.getAllByRole('rowheader')).toHaveLength(1)
  expect(within(screen.getByRole('table')).getByText('2/4 · 50%')).toBeTruthy()
  expect(screen.getByRole('rowheader').textContent).toBe('Skill 2')
})
