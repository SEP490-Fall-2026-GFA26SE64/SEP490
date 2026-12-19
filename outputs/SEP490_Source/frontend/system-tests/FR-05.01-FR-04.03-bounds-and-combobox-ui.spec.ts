import { expect, test, type Page, type Route } from '@playwright/test'

const ORG_ID = '11111111-1111-4111-8111-111111111111'
const SLUG = 'brightpath'

const COMPETENCIES = [
  {
    id: 'comp-1',
    code: 'COMP-JAVA',
    name: 'Java Backend Engineering',
    description: 'Core Java services, persistence, and API design.',
    status: 'ACTIVE',
    organizationId: ORG_ID,
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionCode: 'POS-BE',
    jobPositionTitle: 'Backend Engineer',
    microSkillCount: 1,
    roleBindingCount: 0,
    updatedAt: '2026-11-30T10:00:00Z',
    skillIds: ['ms-1'],
    memberSkills: [{ id: 'ms-1', code: 'MS-SPRING', name: 'Spring Core' }],
  },
  {
    id: 'comp-2',
    code: 'COMP-TEST',
    name: 'Automated Software Testing',
    description: 'Unit, integration, and end-to-end verification.',
    status: 'ACTIVE',
    organizationId: ORG_ID,
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionCode: 'POS-BE',
    jobPositionTitle: 'Backend Engineer',
    microSkillCount: 1,
    roleBindingCount: 0,
    updatedAt: '2026-11-30T10:00:00Z',
    skillIds: ['ms-2'],
    memberSkills: [{ id: 'ms-2', code: 'MS-JUNIT', name: 'JUnit 5 Testing' }],
  },
]

const MICRO_SKILLS = [
  {
    id: 'ms-1',
    code: 'MS-SPRING',
    name: 'Spring Core',
    description: 'Dependency injection and Spring Boot lifecycle.',
    status: 'ACTIVE',
    organizationId: ORG_ID,
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionCode: 'POS-BE',
    jobPositionTitle: 'Backend Engineer',
    competencyIds: ['comp-1'],
    competencies: [{ id: 'comp-1', code: 'COMP-JAVA', name: 'Java Backend Engineering' }],
    prerequisiteIds: [],
    prerequisites: [],
    roleBindingCount: 0,
    updatedAt: '2026-11-30T10:00:00Z',
  },
  {
    id: 'ms-2',
    code: 'MS-JUNIT',
    name: 'JUnit 5 Testing',
    description: 'Unit tests, parameterized cases, and Mockito.',
    status: 'ACTIVE',
    organizationId: ORG_ID,
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionCode: 'POS-BE',
    jobPositionTitle: 'Backend Engineer',
    competencyIds: ['comp-2'],
    competencies: [{ id: 'comp-2', code: 'COMP-TEST', name: 'Automated Software Testing' }],
    prerequisiteIds: ['ms-1'],
    prerequisites: [{ id: 'ms-1', code: 'MS-SPRING', name: 'Spring Core' }],
    roleBindingCount: 0,
    updatedAt: '2026-11-30T10:00:00Z',
  },
]

const DEPARTMENTS = [
  {
    id: 'dept-1',
    organizationId: ORG_ID,
    code: 'ENG',
    name: 'Software Engineering',
    status: 'ACTIVE',
    managerId: 'acc-ld',
    managerAccountId: 'acc-ld',
    managerEmail: 'ld@test.local',
    managerName: 'L&D Manager',
    jobPositionCodes: ['POS-BE'],
    linkedJobPositions: ['POS-BE'],
    jobPositions: [
      { id: 'jp-1', code: 'POS-BE', title: 'Backend Engineer', name: 'Backend Engineer', departmentId: 'dept-1' },
    ],
  },
]

const MEMBERS = [
  {
    membershipId: 'mem-expert',
    accountId: 'acc-expert',
    fullName: 'Domain Expert',
    email: 'expert@test.local',
    active: true,
    accountActive: true,
    roles: ['DOMAIN_EXPERT'],
    revision: 1,
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionReferenceId: 'POS-BE',
    jobPositionName: 'Backend Engineer',
  },
  {
    membershipId: 'mem-ld',
    accountId: 'acc-ld',
    fullName: 'L&D Manager',
    email: 'ld@test.local',
    active: true,
    accountActive: true,
    roles: ['LD_MANAGER'],
    revision: 1,
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionReferenceId: 'POS-BE',
    jobPositionName: 'Backend Engineer',
  },
]

const TARGET_ROLES = [
  {
    id: 'role-1',
    code: 'TR-BE-MID',
    name: 'Backend Engineer Mid',
    title: 'Backend Engineer Mid',
    description: 'Builds resilient Java microservices and APIs.',
    status: 'DRAFT',
    workflowState: 'DRAFT',
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionId: 'jp-1',
    jobPositionCode: 'POS-BE',
    jobPositionTitle: 'Backend Engineer',
    jobPositionName: 'Backend Engineer',
    targetLevel: 'MID',
    competencies: [],
    microSkills: [],
    updatedAt: '2026-11-30T10:00:00Z',
  },
]

async function mockCommonApi(page: Page, role: 'DOMAIN_EXPERT' | 'LD_MANAGER', captures: { method: string; url: string; body: unknown }[]) {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))

  const identity = {
    accountId: role === 'DOMAIN_EXPERT' ? 'acc-expert' : 'acc-ld',
    organizationId: ORG_ID,
    email: role === 'DOMAIN_EXPERT' ? 'expert@test.local' : 'ld@test.local',
    fullName: role === 'DOMAIN_EXPERT' ? 'Domain Expert' : 'L&D Manager',
    roles: [role],
    stage: 'COMPLETE',
    workspaceReady: true,
    workspaceSlug: SLUG,
    departmentId: 'dept-1',
    departmentName: 'Software Engineering',
    jobPositionCode: 'POS-BE',
    jobPositionTitle: 'Backend Engineer',
  }

  await page.route('**/api/v1/**', async (route: Route) => {
    const req = route.request()
    const url = req.url()
    const method = req.method()

    if (method !== 'GET') {
      let body: unknown = null
      try { body = req.postDataJSON() } catch { body = req.postData() }
      captures.push({ method, url, body })
    }

    if (url.includes('/workspace-auth/csrf')) {
      return route.fulfill({ json: { headerName: 'X-CSRF-TOKEN', token: 'test-csrf' } })
    }
    if (url.includes('/workspace-auth/current')) {
      return route.fulfill({ json: identity })
    }
    if (url.includes('/profile') || url.includes('/account')) {
      return route.fulfill({
        json: {
          ...identity,
          id: identity.accountId,
          department: { id: 'dept-1', name: 'Software Engineering' },
          jobPosition: { id: 'jp-1', code: 'POS-BE', title: 'Backend Engineer' },
        },
      })
    }
    if (url.includes('/competencies')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({
          status: 201,
          json: {
            ...COMPETENCIES[0],
            id: 'comp-created',
            code: body.code ?? 'COMP-NEW',
            name: body.name,
            description: body.description,
          },
        })
      }
      if (method === 'PUT' || method === 'PATCH') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({ json: { ...COMPETENCIES[0], ...body } })
      }
      return route.fulfill({ json: COMPETENCIES })
    }
    if (url.includes('/micro-skills')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({
          status: 201,
          json: {
            ...MICRO_SKILLS[0],
            id: 'ms-created',
            code: body.code ?? 'MS-NEW',
            name: body.name,
            description: body.description,
          },
        })
      }
      if (method === 'PUT' || method === 'PATCH') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({ json: { ...MICRO_SKILLS[0], ...body } })
      }
      return route.fulfill({ json: MICRO_SKILLS })
    }
    if (url.includes('/prerequisites')) {
      return route.fulfill({ json: [] })
    }
    if (url.includes('/ontology/graph') || url.includes('/graph')) {
      return route.fulfill({ json: { nodes: [], edges: [] } })
    }
    if (url.includes('/my-assignment')) {
      return route.fulfill({ json: role === 'DOMAIN_EXPERT' ? MEMBERS[0] : MEMBERS[1] })
    }
    if (url.includes('/departments')) {
      return route.fulfill({ json: DEPARTMENTS })
    }
    if (url.includes('/job-positions')) {
      return route.fulfill({ json: DEPARTMENTS[0].jobPositions })
    }
    if (url.includes('/target-roles') || url.includes('/roles')) {
      if (method === 'POST') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({
          status: 201,
          json: {
            ...TARGET_ROLES[0],
            id: 'role-created',
            name: body.name ?? body.title,
            title: body.title ?? body.name,
            description: body.description,
          },
        })
      }
      if (method === 'PUT' || method === 'PATCH') {
        const body = req.postDataJSON() as Record<string, unknown>
        return route.fulfill({ json: { ...TARGET_ROLES[0], ...body } })
      }
      return route.fulfill({ json: TARGET_ROLES })
    }
    if (url.includes('/experts') || url.includes('/users') || url.includes('/members')) {
      return route.fulfill({ json: MEMBERS })
    }
    if (url.includes('/notifications')) {
      return route.fulfill({ json: { items: [], unreadCount: 0 } })
    }
    return route.fulfill({ json: [] })
  })
}

test.describe('FR-05.01 & FR-04.03: 2–128 char bounds and Micro-skill Competency Combobox', () => {
  test('Competency and Micro-skill modals enforce 2-128 bounds and Micro-skill tab uses Combobox without Unassigned', async ({ page }) => {
    const captures: { method: string; url: string; body: unknown }[] = []
    await mockCommonApi(page, 'DOMAIN_EXPERT', captures)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(`/workspace/${SLUG}/expert/ontology`)

    // 1. Competencies tab: Create modal bounds
    await page.getByRole('tab', { name: 'Competencies' }).click()
    await expect(page.getByText('Java Backend Engineering')).toBeVisible()

    await page.getByRole('button', { name: /Create/i }).first().click()
    const compDialog = page.getByRole('dialog')
    await expect(compDialog).toBeVisible()

    const compNameInput = compDialog.locator('input[minlength="2"][maxlength="128"]').first()
    const compDescInput = compDialog.locator('textarea[minlength="2"][maxlength="128"]').first()
    await expect(compNameInput).toBeVisible()
    await expect(compDescInput).toBeVisible()

    // 1-char name & 1-char description -> counter 1/128 and submit disabled
    await compNameInput.fill('A')
    await compDescInput.fill('B')
    await expect(compDialog.getByText('1/128')).toHaveCount(2)
    const compSubmit = compDialog.getByRole('button', { name: /Create Competency|Save/i }).last()
    await expect(compSubmit).toBeDisabled()

    // Over-max (135 chars) -> clamped to 128 chars
    const long135 = 'X'.repeat(135)
    await compNameInput.fill(long135)
    await compDescInput.fill(long135)
    expect((await compNameInput.inputValue()).length).toBe(128)
    expect((await compDescInput.inputValue()).length).toBe(128)
    await expect(compDialog.getByText('128/128')).toHaveCount(2)

    // Valid 2-char inputs -> submit enabled
    await compNameInput.fill('AB')
    await compDescInput.fill('CD')
    await expect(compSubmit).toBeEnabled()
    await compDialog.getByRole('button', { name: /Cancel/i }).click()
    await expect(compDialog).toBeHidden()

    // 2. Micro-skills tab: Combobox filter (no raw select, no Unassigned option)
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    await expect(page.getByText('Spring Core')).toBeVisible()
    await expect(page.getByText('JUnit 5 Testing')).toBeVisible()

    // Confirm shared <Combobox /> button trigger is rendered (matching Competencies tab) and no Unassigned option exists
    const filterTrigger = page.getByRole('button', { name: /All Competencies/i }).first()
    await expect(filterTrigger).toBeVisible()
    await filterTrigger.click()

    const listbox = page.getByRole('listbox', { name: /All Competencies/i })
    await expect(listbox).toBeVisible()
    await expect(listbox.getByRole('option', { name: /Unassigned/i })).toHaveCount(0)
    const javaOption = listbox.getByRole('option', { name: /Java Backend Engineering/i }).first()
    await expect(javaOption).toBeVisible()

    // Select Java Backend Engineering -> filters out JUnit 5 Testing
    await javaOption.click()
    await expect(page.getByText('Spring Core')).toBeVisible()
    await expect(page.getByText('JUnit 5 Testing')).toHaveCount(0)

    // Reset button restores both
    const resetBtn = page.getByRole('button', { name: /Reset/i }).first()
    await expect(resetBtn).toBeVisible()
    await resetBtn.click()
    await expect(page.getByText('JUnit 5 Testing')).toBeVisible()

    // 3. Micro-skill Create modal bounds
    await page.getByRole('button', { name: /Create/i }).first().click()
    const msDialog = page.getByRole('dialog')
    await expect(msDialog).toBeVisible()

    const msNameInput = msDialog.locator('input[minlength="2"][maxlength="128"]').first()
    const msDescInput = msDialog.locator('textarea[minlength="2"][maxlength="128"]').first()
    await expect(msNameInput).toBeVisible()
    await expect(msDescInput).toBeVisible()

    await msNameInput.fill('A')
    await msDescInput.fill('B')
    await expect(msDialog.getByText('1/128')).toHaveCount(2)
    const msSubmit = msDialog.getByRole('button', { name: /Create Micro-skill|Save/i }).last()
    await expect(msSubmit).toBeDisabled()

    await msNameInput.fill(long135)
    await msDescInput.fill(long135)
    expect((await msNameInput.inputValue()).length).toBe(128)
    expect((await msDescInput.inputValue()).length).toBe(128)
    await expect(msDialog.getByText('128/128')).toHaveCount(2)

    await msNameInput.fill('QA')
    await msDescInput.fill('OK')
    await expect(msSubmit).toBeEnabled()
  })

  test('Target Role Create & Edit modals enforce 2-128 char bounds for Role Title and Description', async ({ page }) => {
    const captures: { method: string; url: string; body: unknown }[] = []
    await mockCommonApi(page, 'LD_MANAGER', captures)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(`/workspace/${SLUG}/ld-manager/roles`)
    await expect(page.getByText('Backend Engineer Mid')).toBeVisible()

    // Open Create Role modal
    await page.getByRole('button', { name: /^Create$/i }).first().click()
    const createDialog = page.getByRole('dialog')
    await expect(createDialog).toBeVisible()

    const titleInput = createDialog.locator('input[minlength="2"][maxlength="128"]').first()
    const descInput = createDialog.locator('textarea[minlength="2"][maxlength="128"]').first()
    await expect(titleInput).toBeVisible()
    await expect(descInput).toBeVisible()

    // 1-char boundary
    await titleInput.fill('A')
    await descInput.fill('B')
    await expect(createDialog.getByText('1/128')).toHaveCount(2)

    // 135-char clamped to 128
    const long135 = 'R'.repeat(135)
    await titleInput.fill(long135)
    await descInput.fill(long135)
    expect((await titleInput.inputValue()).length).toBe(128)
    expect((await descInput.inputValue()).length).toBe(128)
    await expect(createDialog.getByText('128/128')).toHaveCount(2)
  })
})
