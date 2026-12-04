import { expect, test } from '@playwright/test'

test.describe('REQ-012: Micro-skill Knowledge Level Verification Validation (Live Docker)', () => {
  test.setTimeout(90_000)

  test('blocks micro-skill creation when any knowledge level lacks Module/Certificate, and succeeds once all 3 are selected', async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
    await page.setViewportSize({ width: 1440, height: 900 })

    // 1. Authenticate as Domain Expert Dr. Sarah Chen
    await page.goto('/login')
    await page.getByPlaceholder('Enter your email').fill('expert@technova.com')
    await page.locator('input[type="password"]').fill('Password123!')
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    const continueBtn = page.getByRole('button', { name: 'Continue to workspace', exact: true })
    if (await continueBtn.isVisible({ timeout: 4000 }).catch(() => false)) {
      await continueBtn.click()
    }

    await page.waitForURL(/.*\/expert\/roles/, { timeout: 20_000 })
    const ontologyUrl = page.url().replace(/\/expert\/roles.*$/, '/expert/ontology')
    await page.goto(ontologyUrl)
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    await expect(page.getByText('Micro-skills Catalog')).toBeVisible({ timeout: 20_000 })

    // 2. Open Create Micro-skill modal
    await page.getByRole('button', { name: /Create/i }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    const uniqueSuffix = Date.now().toString().slice(-5)
    const skillCode = `MS-VAL-${uniqueSuffix}`
    await dialog.getByPlaceholder('e.g. SKILL-CYPHER-01').fill(skillCode)
    await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill(`Validation Skill ${uniqueSuffix}`)
    await dialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Verifies that every knowledge level has a module or certificate method.')

    // 3. Attempt submit with unconfigured knowledge levels -> must be blocked
    await dialog.getByRole('button', { name: /Create Micro-skill/i }).click()
    await expect(page.getByText('Knowledge Verification Required').last()).toBeVisible()
    await expect(dialog).toBeVisible()

    // 4. Configure only Foundation -> still blocked
    const combos = dialog.locator('button:has-text("Not configured")')
    await expect(combos).toHaveCount(3)

    await combos.nth(0).click()
    await page.getByRole('option', { name: 'Module and assessment' }).click()
    await dialog.getByRole('button', { name: /Create Micro-skill/i }).click()
    await expect(page.getByText('Knowledge Verification Required').last()).toBeVisible()
    await expect(dialog).toBeVisible()

    // 5. Configure Intermediate & Advanced -> all 3 configured -> succeeds (201 Created)
    const remainingCombos = dialog.locator('button:has-text("Not configured")')
    await expect(remainingCombos).toHaveCount(2)
    await remainingCombos.nth(0).click()
    await page.getByRole('option', { name: 'Certificate' }).click()

    await dialog.locator('button:has-text("Not configured")').first().click()
    await page.getByRole('option', { name: 'Module and assessment' }).click()

    const createResponsePromise = page.waitForResponse(
      (res) => res.url().includes('/micro-skills') && res.request().method() === 'POST',
    )
    await dialog.getByRole('button', { name: /Create Micro-skill/i }).click()
    const createResponse = await createResponsePromise
    expect(createResponse.status()).toBe(201)

    await expect(dialog).toBeHidden()
    await expect(page.getByText('Micro-skill Created')).toBeVisible()
  })
})
