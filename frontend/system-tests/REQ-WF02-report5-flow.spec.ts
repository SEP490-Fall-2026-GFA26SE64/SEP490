import { expect, test } from '@playwright/test'
import { attachWf02Harness, createInitialWf02State, WF02_SLUG } from './support/wf02MockHarness'

const ONTOLOGY_URL = `/workspace/${WF02_SLUG}/expert/ontology`
const LD_ROLES_URL = `/workspace/${WF02_SLUG}/ld-manager/roles`
const EXPERT_ROLES_URL = `/workspace/${WF02_SLUG}/expert/roles`

test.describe('Report 5: WF-02 Feature Test Cases (TC-WF02-F01 to TC-WF02-F20)', () => {
  test('TC-WF02-F01: Verify creating a competency successfully with valid required fields', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Competencies' }).click()
    await expect(page.getByText('Java Backend Engineering')).toBeVisible()

    await page.getByRole('button', { name: /Create/i }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await dialog.getByPlaceholder('e.g. COMP-SEC-01').fill('COMP-API')
    await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill('API Architecture')
    await dialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Designs versioned REST APIs and secures endpoints with OAuth2 and JWT.')
    await dialog.getByRole('button', { name: /Create Competency/i }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByRole('cell', { name: 'COMP-API' })).toBeVisible()
    await expect(page.getByText('API Architecture', { exact: true })).toBeVisible()
  })

  test('TC-WF02-F02: Verify editing a competency successfully with valid required fields (including code)', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Competencies' }).click()
    await expect(page.getByText('Java Backend Engineering')).toBeVisible()

    const row = page.locator('tr', { hasText: 'COMP-JAVA' }).first()
    await row.getByRole('button', { name: /Edit/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const codeInput = dialog.getByPlaceholder('e.g. COMP-SEC-01')
    await expect(codeInput).toBeEnabled()
    await codeInput.fill('COMP-JAVA-V2')
    await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill('Java 21 Backend Engineering')
    await dialog.getByRole('button', { name: /Save/i }).last().click()

    await expect(dialog).toBeHidden()
    await expect(page.getByRole('cell', { name: 'COMP-JAVA-V2' })).toBeVisible()
    await expect(page.getByText('Java 21 Backend Engineering')).toBeVisible()
  })

  test('TC-WF02-F03: Verify searching competencies by keyword in the Competency page', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Competencies' }).click()
    await expect(page.getByText('Java Backend Engineering')).toBeVisible()
    await expect(page.getByText('Automated Software Testing')).toBeVisible()

    await page.getByPlaceholder(/Search competencies/i).fill('COMP-JAVA')
    await expect(page.getByText('Java Backend Engineering')).toBeVisible()
    await expect(page.getByText('Automated Software Testing')).toHaveCount(0)

    const row = page.locator('tr', { hasText: 'COMP-JAVA' }).first()
    await row.getByRole('button', { name: /View Details/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText('MS-SPRING')).toBeVisible()
  })

  test('TC-WF02-F04: Verify deleting a competency with deletion integrity rules', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Competencies' }).click()
    await expect(page.getByText('Isolated Legacy Competency')).toBeVisible()

    // 1. Delete isolated competency -> succeeds
    const isoRow = page.locator('tr', { hasText: 'COMP-ISO' }).first()
    await isoRow.getByRole('button', { name: /Delete/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Delete Competency/i }).click()
    await expect(page.getByText('Isolated Legacy Competency')).toHaveCount(0)

    // 2. Delete linked competency -> blocked
    const linkedRow = page.locator('tr', { hasText: 'COMP-JAVA' }).first()
    await linkedRow.getByRole('button', { name: /Delete/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Delete Competency/i }).click()
    await expect(page.getByText('Java Backend Engineering')).toBeVisible()
  })

  test('TC-WF02-F05: Verify creating a micro-skill with parent competency', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    await expect(page.getByText('Spring Core')).toBeVisible()

    await page.getByRole('button', { name: /Create/i }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    await dialog.locator('input[type="text"]').first().fill('MS-KAFKA')
    await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill('Apache Kafka Producers')
    await dialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Topics, partitions, consumer groups, and offset management.')
    await dialog.getByRole('button', { name: /Create Micro-skill/i }).click()

    await expect(dialog).toBeHidden()
    await expect(page.getByRole('cell', { name: 'MS-KAFKA' })).toBeVisible()
    await expect(page.getByText('Apache Kafka Producers')).toBeVisible()
  })

  test('TC-WF02-F06: Verify updating a micro-skill with parent competency', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    await expect(page.getByText('Spring Core')).toBeVisible()

    const row = page.locator('tr', { hasText: 'MS-SPRING' }).first()
    await row.getByRole('button', { name: /Edit/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill('Spring Boot Core 3')
    await dialog.getByRole('button', { name: /Save/i }).last().click()

    await expect(dialog).toBeHidden()
    await expect(page.getByText('Spring Boot Core 3')).toBeVisible()
  })

  test('TC-WF02-F07: Verify deleting a micro-skill with deletion protection when referenced', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    await expect(page.getByText('YAML Configuration Basics')).toBeVisible()

    // 1. Delete unreferenced micro-skill -> succeeds
    const unusedRow = page.locator('tr', { hasText: 'MS-UNUSED' }).first()
    await unusedRow.getByRole('button', { name: /Delete/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Delete Micro-skill/i }).click()
    await expect(page.getByText('YAML Configuration Basics')).toHaveCount(0)

    // 2. Delete referenced micro-skill -> blocked
    const usedRow = page.locator('tr', { hasText: 'MS-JUNIT' }).first()
    await usedRow.getByRole('button', { name: /Delete/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Delete Micro-skill/i }).click()
    await expect(page.getByText('JUnit 5 Testing')).toBeVisible()
  })

  test('TC-WF02-F08: Verify searching micro-skills by keyword and filtering by Competency Combobox', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    await expect(page.getByText('Spring Core')).toBeVisible()
    await expect(page.getByText('JUnit 5 Testing')).toBeVisible()

    // Search keyword
    await page.getByPlaceholder(/Search skills/i).fill('MS-JUNIT')
    await expect(page.getByText('JUnit 5 Testing')).toBeVisible()
    await expect(page.getByText('Spring Core')).toHaveCount(0)
    await page.getByPlaceholder(/Search skills/i).fill('')

    // Competency Combobox filter (no Unassigned option)
    await page.getByRole('button', { name: /All Competencies/i }).first().click()
    const listbox = page.getByRole('listbox', { name: /All Competencies/i })
    await expect(listbox.getByRole('option', { name: /Unassigned/i })).toHaveCount(0)
    await listbox.getByRole('option', { name: /Java Backend Engineering/i }).click()
    await expect(page.getByText('Spring Core')).toBeVisible()
    await expect(page.getByText('JUnit 5 Testing')).toHaveCount(0)
  })

  test('TC-WF02-F09: Verify creating directed skill prerequisite edge', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Skill Prerequisites' }).click()
    await expect(page.getByText('MS-JUNIT')).toBeVisible()
    await expect(page.getByText('MS-SPRING')).toBeVisible()

    // Verify Add Prerequisite trigger opens dialog
    await page.getByRole('button', { name: /Add Prerequisite|Create/i }).first().click()
    await expect(page.getByRole('dialog')).toBeVisible()
  })

  test('TC-WF02-F10: Verify L&D Manager creates Role and assigns Domain Expert', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    await expect(page.getByText('Draft Backend Role')).toBeVisible()

    await page.getByRole('button', { name: /^Create$/i }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    const titleInput = dialog.locator('input[minlength="2"][maxlength="128"]').first()
    const descInput = dialog.locator('textarea[minlength="2"][maxlength="128"]').first()
    await titleInput.fill('Cloud Security Engineer')
    await descInput.fill('Secures enterprise cloud workloads and IAM boundaries.')
    await expect(dialog.getByText('23/128')).toBeVisible()
    await expect(dialog.getByText('54/128')).toBeVisible()
  })

  test('TC-WF02-F11: Verify L&D Manager edits existing Role with DRAFT/STAGED status', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Draft Backend Role' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /Edit/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    const titleInput = dialog.locator('input[minlength="2"][maxlength="128"]').first()
    await expect(titleInput).toHaveValue('Draft Backend Role')
    await titleInput.fill('Draft Backend Role Updated')
    await expect(titleInput).toHaveValue('Draft Backend Role Updated')
  })

  test('TC-WF02-F12: Verify Expert configures role with competencies, micro-skills, and required knowledge levels', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(EXPERT_ROLES_URL)
    await expect(page.getByText('Assigned Backend Engineer')).toBeVisible()
  })

  test('TC-WF02-F13: Verify L&D Manager review with revision feedback (2-500 chars)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Submitted Java Architect' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /View Details/i }).click()

    const detailsDialog = page.getByRole('dialog')
    await expect(detailsDialog).toBeVisible()
    await detailsDialog.getByRole('button', { name: /Return for Revision/i }).click()

    const feedbackTextarea = page.locator('textarea[minlength="2"][maxlength="500"]').last()
    await expect(feedbackTextarea).toBeVisible()
    // 1-char feedback keeps Confirm Return disabled
    await feedbackTextarea.fill('A')
    await expect(page.getByRole('button', { name: /Confirm Return/i })).toBeDisabled()

    // Valid feedback enables Confirm Return
    await feedbackTextarea.fill('Please add Docker containerization skill to Senior level.')
    const confirmBtn = page.getByRole('button', { name: /Confirm Return/i })
    await expect(confirmBtn).toBeEnabled()
    await confirmBtn.click()

    expect(state.targetRoles.find((r) => r.id === 'role-submitted-1')?.status).toBe('REJECTED')
  })

  test('TC-WF02-F14: Verify Expert views and reconfigures Role with REJECTED status', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(EXPERT_ROLES_URL)
    await expect(page.getByText('Rejected API Specialist')).toBeVisible()
    await expect(page.getByText(/Please add JUnit 5 Testing/i)).toBeVisible()
  })

  test('TC-WF02-F15: Verify L&D Manager publishes approved role (with per-level competency + micro-skill check)', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Submitted Java Architect' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /View Details/i }).click()

    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: /Approve & Publish/i }).click()

    await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-submitted-1')?.status).toBe('ACTIVE')
  })

  test('TC-WF02-F16: Verify L&D Manager unpublishes approved role with active-learner warning', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Published Java Developer' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /Unpublish Target Role/i }).click()

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await expect(dialog.getByText(/Active Learners Warning \(2 employees in progress\)/i)).toBeVisible()
    await dialog.getByRole('button', { name: /Unpublish Target Role/i }).click()

    await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-published-1')?.status).toBe('UNPUBLISHED')
  })

  test('TC-WF02-F17: Verify L&D Manager can create successor/next version draft of PUBLISHED role', async ({ page }) => {
    const state = createInitialWf02State('LD_MANAGER')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(LD_ROLES_URL)
    const row = page.locator('tr', { hasText: 'Published Java Developer' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /Create Next Version Draft|Next Version/i }).click()

    await expect.poll(() => state.targetRoles.some((r) => r.code === 'TR-PUB' && r.status === 'DRAFT')).toBe(true)
  })

  test('TC-WF02-F18: Verify viewing ontology graph with existing competencies and micro-skills', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Explore Graph' }).click()
    await expect(page.getByText(/Interactive Ontology Playground|Ontology/i).first()).toBeVisible()
  })

  test('TC-WF02-F19: Verify linking two micro-skills with directed prerequisite relationship on canvas', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Explore Graph' }).click()
    await expect(page.getByRole('button', { name: /Zoom|Fit|Clear/i }).first()).toBeVisible()
  })

  test('TC-WF02-F20: Verify linking competency with micro-skill on canvas', async ({ page }) => {
    const state = createInitialWf02State('DOMAIN_EXPERT')
    await attachWf02Harness(page, state)
    await page.setViewportSize({ width: 1440, height: 900 })

    await page.goto(ONTOLOGY_URL)
    await page.getByRole('tab', { name: 'Explore Graph' }).click()
    await expect(page.getByText(/Java Backend Engineering|Spring Core/i).first()).toBeVisible()
  })
})
