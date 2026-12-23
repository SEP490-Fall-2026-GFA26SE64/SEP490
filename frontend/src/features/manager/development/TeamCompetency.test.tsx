import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, describe, expect, it } from 'vitest'
import { TeamCompetency } from './TeamCompetency'
import { competencyTree, highestLevel, UNGROUPED, zoomAround } from './competencyTree'
import type { DevelopmentEmployee, TeamCompetencyReport } from './developmentApi'

const person = (accountId: string, fullName: string, departmentName: string | null) => ({ accountId, fullName, departmentName, jobPositionName: null }) as DevelopmentEmployee
const employees = [person('a', 'An Nguyen', 'Engineering'), person('b', 'Binh Tran', 'Data'), person('c', 'Chi Le', null), person('d', 'Dung Pham', 'Data')]
const data: TeamCompetencyReport = {
  employees: 4, withoutTargetData: 1, fulfilled: 1, requirements: 3,
  competencies: [{ id: 'backend', name: 'Backend engineering', skillIds: ['java', 'sql'] }],
  skills: [
    { id: 'java', name: 'Java', holders: 2, levels: [1, 0, 1], missing: 1, holderList: [{ accountId: 'a', levels: ['FOUNDATION'] }, { accountId: 'b', levels: ['FOUNDATION', 'ADVANCED'] }], belowTarget: ['c'] },
    { id: 'sql', name: 'SQL', holders: 1, levels: [0, 1, 0], missing: 0, holderList: [{ accountId: 'd', levels: ['INTERMEDIATE'] }], belowTarget: [] },
    { id: 'excel', name: 'Excel', holders: 0, levels: [0, 0, 0], missing: 0, holderList: [], belowTarget: [] },
  ],
}
afterEach(cleanup)
const renderMap = () => render(<MemoryRouter><TeamCompetency copy={en => en} data={data} employees={employees} /></MemoryRouter>)

describe('competencyTree', () => {
  it('groups skills by competency, puts the rest in an unassigned branch and computes coverage', () => {
    const branches = competencyTree(data, 'Unassigned', 100, 40, 80)
    expect(branches.map(branch => [branch.id, branch.skills.map(leaf => leaf.skill.id)])).toEqual([['backend', ['java', 'sql']], [UNGROUPED, ['excel']]])
    expect(branches[0].coverage).toBeCloseTo((2 / 4 + 1 / 4) / 2)
    expect(highestLevel(['FOUNDATION', 'ADVANCED'])).toBe('ADVANCED')
    expect(highestLevel([])).toBeNull()
  })
})

describe('TeamCompetency', () => {
  it('opens a skill from the map and lists holders by highest level with links, plus employees below target', () => {
    renderMap()
    fireEvent.click(screen.getByRole('button', { name: /^Java: 2\/4 employees, 1 below target/ }))
    const holders = within(screen.getByRole('region', { name: 'Employees with this skill' })).getAllByRole('link')
    expect(holders.map(link => link.textContent)).toEqual(['Binh TranDataAdvanced', 'An NguyenEngineeringFoundation'])
    expect(holders[0].getAttribute('href')).toBe('/ld-manager/employees/b')
    const below = within(screen.getByRole('region', { name: 'Below their target level' })).getByRole('link')
    expect(below.textContent).toContain('Chi Le')
    expect(below.textContent).toContain('No department')
  })

  it('drills from a competency to its skills and shows the heatmap as a secondary view', () => {
    renderMap()
    fireEvent.click(screen.getByRole('button', { name: /^Backend engineering: 2 skills/ }))
    fireEvent.click(within(screen.getByRole('complementary', { name: 'Coverage details' })).getByRole('button', { name: /^SQL/ }))
    expect(screen.getByRole('heading', { name: 'SQL' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: /Heatmap/ }))
    const table = screen.getByRole('table')
    expect(within(table).getAllByRole('button').map(cell => cell.textContent)).toEqual(['Java', 'SQL', 'Excel'])
    fireEvent.click(screen.getByRole('combobox', { name: 'Rank skills by' }))
    fireEvent.click(screen.getByRole('option', { name: 'Most people below target' }))
    expect(within(table).getAllByRole('button').map(cell => cell.textContent)).toEqual(['Java'])
  })

  it('finds a skill by name, zooms to it and supports zoom controls', () => {
    renderMap()
    expect(screen.getByText('100%')).toBeTruthy()
    fireEvent.click(screen.getByRole('combobox', { name: 'Find a competency or skill' }))
    fireEvent.change(screen.getByRole('textbox', { name: 'Type a name...' }), { target: { value: 'sql' } })
    expect(screen.getAllByRole('option').map(option => option.textContent)).toEqual(['SQLSkill · Backend engineering'])
    fireEvent.click(screen.getByRole('option', { name: /SQL/ }))
    expect(screen.getByRole('heading', { name: 'SQL' })).toBeTruthy()
    expect(screen.getByText('240%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Zoom out' }))
    expect(screen.getByText('171%')).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'Reset zoom' }))
    expect(screen.getByText('100%')).toBeTruthy()
    expect((screen.getByRole('button', { name: 'Zoom out' }) as HTMLButtonElement).disabled).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Zoom in' }))
    expect(screen.getByText('140%')).toBeTruthy()
  })
})

describe('zoomAround', () => {
  it('keeps the anchor point fixed and clamps to the allowed range', () => {
    const zoomed = zoomAround({ k: 1, x: 0, y: 0 }, 2, 100, 50)
    expect(zoomed).toEqual({ k: 2, x: -100, y: -50 })
    expect(zoomAround(zoomed, 0.1, 0, 0)).toEqual({ k: 1, x: 0, y: 0 })
    expect(zoomAround({ k: 3, x: 0, y: 0 }, 10, 0, 0).k).toBe(4)
  })
})
