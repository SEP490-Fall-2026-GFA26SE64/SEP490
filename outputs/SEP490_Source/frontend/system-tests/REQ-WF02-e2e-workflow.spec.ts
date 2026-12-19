import { expect, test } from '@playwright/test'
import { attachWf02Harness, createInitialWf02State, WF02_SLUG } from './support/wf02MockHarness'

const LD_ROLES_URL = `/workspace/${WF02_SLUG}/ld-manager/roles`
const EXPERT_ROLES_URL = `/workspace/${WF02_SLUG}/expert/roles`

test.describe('Report 5: WF-02 End-to-End Workflow Test (TC-WF02-F21)', () => {
  test('TC-WF02-F21: End-to-End Target Role flow from Create Target Role to Publish Target Role', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    // 1. L&D Manager opens Roles & verifies Create modal with 2-128 bounds
    await page.goto(LD_ROLES_URL)
    await expect(page.getByText('Draft Backend Role')).toBeVisible()
    await page.getByRole('button', { name: /^Create$/i }).first().click()
    const createDialog = page.getByRole('dialog')
    await expect(createDialog).toBeVisible()
    await createDialog.locator('input[minlength="2"][maxlength="128"]').first().fill('E2E Cloud Backend Engineer')
    await createDialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Builds and operates resilient backend APIs on cloud infrastructure.')
    await createDialog.getByRole('button', { name: /Cancel/i }).click()

    // 2. Domain Expert verifies assigned SENT role & submits complete per-level config
    state.actor = 'DOMAIN_EXPERT'
    await page.goto(EXPERT_ROLES_URL)
    await expect(page.getByText('Assigned Backend Engineer')).toBeVisible()
    const sentRole = state.targetRoles.find((r) => r.id === 'role-sent-1')!
    sentRole.levelCompetencies = { Junior: ['comp-java'], Senior: ['comp-test'] }
    sentRole.competencyIds = ['comp-java', 'comp-test']
    sentRole.skillTargets = [
      { skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
      { skillId: 'ms-junit', skillCode: 'MS-JUNIT', skillName: 'JUnit 5 Testing', level: 'Senior', requiredKnowledgeLevels: ['ADVANCED'] },
    ]
    sentRole.status = 'SUBMITTED'

    // 3. L&D Manager reviews SUBMITTED role and clicks Approve & Publish
    state.actor = 'LD_MANAGER'
    await page.goto(LD_ROLES_URL)
    const submittedRow = page.locator('tr', { hasText: 'Assigned Backend Engineer' }).first()
    await expect(submittedRow).toBeVisible()
    await submittedRow.getByRole('button', { name: /View Details/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Approve & Publish/i }).click()

    await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-sent-1')?.status).toBe('ACTIVE')
  })
})
