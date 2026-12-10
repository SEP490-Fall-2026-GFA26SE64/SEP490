import { expect, test } from '@playwright/test'

const portals = [
  ['employee', 'EMPLOYEE', 'overview upskilling pathway my-skills'],
  ['expert', 'DOMAIN_EXPERT', 'roles pathway-review ontology modules certificates assessment-bank skill-assessment-config'],
  ['ld-manager', 'LD_MANAGER', 'dashboard employees job-positions roles baseline-config question-bank modules certificates'],
  ['admin', 'ORGANIZATION_ADMINISTRATOR', 'dashboard departments users subscription knowledge-graph'],
  ['platform-admin', 'PLATFORM_ADMINISTRATOR', 'dashboard organizations subscriptions learning-upload-settings rq1-benchmark graph-benchmark rq3-benchmark'],
] as const

// Browser presentation coverage. The service error is intentional; this is not API acceptance.
for (const [portal, role, destinations] of portals) {
  test(`${portal}: sidebar destinations retain selection and fit the viewport`, async ({ page }, testInfo) => {
    test.setTimeout(150_000)
    const root = portal === 'platform-admin' ? `/${portal}` : `/workspace/preview/${portal}`
    await page.route(/\/api\/v1\//, async route => {
      const path = new URL(route.request().url()).pathname
      if (path.endsWith('/workspace-auth/current')) return route.fulfill({ json: {
        roles: [role], accountId: 'fixture', organizationId: 'fixture', email: 'preview@example.test',
        fullName: 'Workspace preview', stage: 'COMPLETE', workspaceReady: true, workspaceSlug: 'preview',
      } })
      if (path.endsWith('/subscription/access')) return route.fulfill({ json: {} })
      if (path.endsWith('/organizations/fixture/subscription')) return route.fulfill({ json: {
        organizationId: 'fixture', organizationName: 'Preview', workspaceStatus: 'ACTIVE', subscriptionStatus: 'ACTIVE',
        current: null, scheduled: null, usedSeats: 0, allocatedSeats: 0, admissionLimit: 0, paymentHistory: [],
      } })
      return route.fulfill({ status: 503, json: { message: 'Fixture service unavailable' } })
    })
    const errors: string[] = []
    page.on('pageerror', error => errors.push(error.message))
    await page.addInitScript(() => localStorage.setItem('app_language', innerWidth === 375 ? 'vi' : 'en'))
    for (const width of [1440, 768, 375]) {
      await page.setViewportSize({ width, height: 900 })
      await page.emulateMedia({ reducedMotion: width === 375 ? 'reduce' : 'no-preference' })
      const tabs = destinations.split(' ')
      await page.goto(`${root}/${tabs[0]}`)
      const nav = page.locator('.workspace-sidebar-nav')
      const toggle = page.locator('[aria-controls="workspace-navigation"]')
      if (width <= 768) {
        await toggle.click()
        const selected = nav.locator('[aria-current="page"]')
        await expect(selected).toBeFocused()
        await expect(selected).toBeInViewport()
        if (width === 375) {
          expect(await selected.evaluate(node => getComputedStyle(node).transitionDuration)).toBe('0s')
          await page.screenshot({path: testInfo.outputPath('mobile-nav.png')})
        }
        await selected.press('Escape')
        await expect(toggle).toBeFocused()
        await expect(nav).toBeHidden()
      }
      for (const tab of tabs) {
        if (width <= 768) await toggle.click()
        await expect(nav.getByRole('link')).toHaveCount(tabs.length)
        const link = nav.locator(`[href="${root}/${tab}"]`)
        await link.focus()
        await expect(link).toBeFocused()
        await link.click()
        await expect(link).toHaveAttribute('aria-current', 'page')
        await expect(page.getByRole('main')).toBeVisible()
        await expect.soft.poll(() => page.evaluate(() => document.documentElement.scrollWidth),
          { message: `${portal}/${tab} at ${width}px`, timeout: 800 }).toBeLessThanOrEqual(width + 1)
        if (tab === tabs[0]) {
          await page.screenshot({path: testInfo.outputPath(`${width}.png`)})
        }
      }
    }
    expect(errors).toEqual([])
  })
}
