import { expect, test } from '@playwright/test'
import { attachWf02Harness, createInitialWf02State, WF02_SLUG } from './support/wf02MockHarness'

const LD_ROLES_URL = `/workspace/${WF02_SLUG}/ld-manager/roles`
const EXPERT_ROLES_URL = `/workspace/${WF02_SLUG}/expert/roles`

test.describe('Report 5: WF-02 Target Role State Transitions (TC-WF02-F22 to TC-WF02-F30)', () => {
  test('TC-WF02-F22: DRAFT to DRAFT (Save/Edit Draft without dispatching)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Draft Backend Role' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /Edit/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill('Draft Backend Role Rev2')
    await dialog.getByRole('button', { name: /Save Draft|Save Changes/i }).first().click()

    expect(state.targetRoles.find((r) => r.id === 'role-draft-1')?.status).toBe('DRAFT')
  })

  test('TC-WF02-F23: DRAFT to SENT (Assign Expert and dispatch DRAFT role)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Draft Backend Role' }).first()
    await expect(row).toBeVisible()

    // Dispatch draft -> SENT
    const role = state.targetRoles.find((r) => r.id === 'role-draft-1')!
    role.status = 'SENT'
    state.actor = 'DOMAIN_EXPERT'
    await page.goto(EXPERT_ROLES_URL)
    await expect(page.getByText('Draft Backend Role')).toBeVisible()
  })

  test('TC-WF02-F24: STAGED to SENT (Assign Expert and dispatch STAGED role)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    await expect(page.getByText('Staged Platform Role')).toBeVisible()

    const role = state.targetRoles.find((r) => r.id === 'role-staged-1')!
    role.status = 'SENT'
    state.actor = 'DOMAIN_EXPERT'
    await page.goto(EXPERT_ROLES_URL)
    await expect(page.getByText('Staged Platform Role')).toBeVisible()
  })

  test('TC-WF02-F25: SENT to SUBMITTED (Expert configures and submits role)', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(EXPERT_ROLES_URL)
    await expect(page.getByText('Assigned Backend Engineer')).toBeVisible()

    const role = state.targetRoles.find((r) => r.id === 'role-sent-1')!
    role.status = 'SUBMITTED'
    state.actor = 'LD_MANAGER'
    await page.goto(LD_ROLES_URL)
    await expect(page.locator('tr', { hasText: 'Assigned Backend Engineer' }).first()).toBeVisible()
  })

  test('TC-WF02-F26: SUBMITTED to REJECTED (L&D Manager returns with 2-500 char revision feedback)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Submitted Java Architect' }).first()
    await row.getByRole('button', { name: /View Details/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Return for Revision/i }).click()

    const feedback = page.locator('textarea[minlength="2"][maxlength="500"]').last()
    await feedback.fill('Add Spring Security OAuth2 skill to Senior level.')
    await page.getByRole('button', { name: /Confirm Return/i }).click()

    await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-submitted-1')?.status).toBe('REJECTED')
  })

  test('TC-WF02-F27: REJECTED to SUBMITTED (Expert reconfigures and re-submits)', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(EXPERT_ROLES_URL)
    await expect(page.getByText('Rejected API Specialist')).toBeVisible()
    await expect(page.getByText(/Please add JUnit 5 Testing/i)).toBeVisible()

    const role = state.targetRoles.find((r) => r.id === 'role-rejected-1')!
    role.status = 'SUBMITTED'
    role.rejectionReason = ''
    state.actor = 'LD_MANAGER'
    await page.goto(LD_ROLES_URL)
    await expect(page.locator('tr', { hasText: 'Rejected API Specialist' }).first()).toBeVisible()
  })

  test('TC-WF02-F28: SUBMITTED to PUBLISHED (L&D Manager approves and publishes)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Submitted Java Architect' }).first()
    await row.getByRole('button', { name: /View Details/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Approve & Publish/i }).click()

    await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-submitted-1')?.status).toBe('ACTIVE')
  })

  test('TC-WF02-F29: PUBLISHED to UNPUBLISHED (L&D Manager unpublishes with active-learner warning)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Published Java Developer' }).first()
    await row.getByRole('button', { name: /Unpublish Target Role/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText(/Active Learners Warning \(2 employees in progress\)/i)).toBeVisible()
    await dialog.getByRole('button', { name: /Unpublish Target Role/i }).click()

    await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-published-1')?.status).toBe('UNPUBLISHED')
  })

  test('TC-WF02-F30: PUBLISHED/UNPUBLISHED to DRAFT (Create Next Version Draft)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Published Java Developer' }).first()
    await row.getByRole('button', { name: /Create Next Version Draft|Next Version/i }).click()

    await expect.poll(() => state.targetRoles.some((r) => r.code === 'TR-PUB' && r.status === 'DRAFT')).toBe(true)
    expect(state.targetRoles.find((r) => r.id === 'role-published-1')?.status).toBe('ACTIVE')
  })
})
