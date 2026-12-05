import { test, expect, type Locator } from '@playwright/test'

const order = ['Seconds per question', 'Maximum attempts', 'Wait before retake (minutes)']
const labelsIn = (root: Locator) => root.locator('input[type="number"][aria-label]').evaluateAll(inputs => inputs.map(i => i.getAttribute('aria-label')))

for (const width of [1440, 390]) test(`Skill and Baseline time & retake steps share one layout and field order at ${width}px`, async ({ page }, info) => {
  test.setTimeout(120000)
  await page.setViewportSize({ width, height: 900 })
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  const boxes: Record<string, { x: number; y: number }[]> = {}
  for (const form of ['baseline', 'skill']) {
    await page.goto(`/system-tests/support/assessment-timing.html?form=${form}`)
    const root = form === 'skill' ? page.getByRole('region', { name: 'Skill Assessment timing' }) : page.getByRole('dialog', { name: 'Baseline Assessment configuration' })
    await expect(root.getByRole('group', { name: 'Duration' })).toBeVisible({ timeout: 45000 })
    await expect(root.getByRole('group', { name: 'Retakes' })).toBeVisible()
    expect(await labelsIn(root)).toEqual(order)
    await expect(root.getByRole('group', { name: 'Retakes' }).getByLabel('Maximum attempts')).toBeVisible()
    await expect(root.getByRole('group', { name: 'Retakes' }).getByLabel('Wait before retake (minutes)')).toBeVisible()
    if (form === 'baseline') await expect(root.getByLabel('Wait before retake (minutes)')).toHaveValue('10')
    boxes[form] = await Promise.all(order.map(async label => { const b = (await root.getByLabel(label).boundingBox())!; return { x: Math.round(b.x), y: Math.round(b.y) } }))
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath(`${form}-timing.png`), fullPage: true })
  }
  // Same relative arrangement: wide = attempts and wait side by side to the right of the duration; narrow = one column.
  for (const b of Object.values(boxes)) {
    if (width >= 768) { expect(b[1].x).toBeGreaterThan(b[0].x); expect(b[2].x).toBeGreaterThan(b[1].x); expect(b[1].y).toBe(b[2].y); expect(b[0].y).toBe(b[1].y) }
    else { expect(b[1].y).toBeGreaterThan(b[0].y); expect(b[2].y).toBeGreaterThan(b[1].y) }
  }
})
