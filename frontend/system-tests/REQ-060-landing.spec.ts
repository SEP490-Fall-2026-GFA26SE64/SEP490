import { expect, test, type Page } from '@playwright/test'

test.use({ trace: 'off', video: 'off', screenshot: 'off' })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('app_language', 'en'))
  if (process.env.LANDING_SIGNED_OUT_FIXTURE === '1') {
    await page.route(/\/api\/v1\/(?:registration|workspace-auth)\/current$/, r => r.fulfill({ status: 401 }))
  }
})

async function landing(page: Page, path = '/') {
  await page.goto(path)
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Why this lesson?')
  await readableBrand(page)
}

async function readableBrand(page: Page) {
  const foreground = await page.locator('[data-motion]').evaluate(element => getComputedStyle(element).color)
  await expect(page.locator('header').getByText('Adapt-Learn-Graph', { exact: true })).toHaveCSS('color', foreground)
}

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
}

test('desktop landing routes all guest actions correctly without altering enterprise sign-in', async ({ page }, testInfo) => {
  const errors: string[] = []
  const requests: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('requestfailed', request => {
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') requests.push(request.url())
  })
  await page.setViewportSize({ width: 1440, height: 1000 })
  for (const path of ['/', '/home', '/guest']) {
    await landing(page, path)
    await expect(page).toHaveURL(/\/$/)
  }
  const active = page.locator('.kg-branch[data-active="true"] .kg-verb')
  await page.evaluate(() => document.fonts.ready)
  const graphTop = () => page.locator('.kg-map').evaluate(el => el.getBoundingClientRect().top + scrollY)
  const initialTop = await graphTop()
  await expect(active).toHaveText(['requires', 'develops', 'assesses'])
  await page.getByRole('button', { name: /What does this role require/ }).click()
  await expect(active).toHaveText(['requires'])
  await page.getByRole('button', { name: /What counts as evidence/ }).press('Enter')
  await expect(active).toHaveText(['confirms'])
  await expect(page.locator('.kg-intro p [aria-hidden="false"]')).toContainText('follow-up assessment')
  expect(await graphTop()).toBe(initialTop)
  await page.getByRole('button', { name: /Why this lesson/ }).click()
  await noOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('landing-desktop.png'), fullPage: true })
  await page.getByRole('link', { name: 'Register your organization', exact: true }).first().click()
  await expect(page).toHaveURL(/\/guest\/register$/)
  await expect(page.getByRole('heading', { name: 'Let’s set up your business' })).toBeVisible()
  await expect(page.getByLabel('Business name', { exact: false })).toBeVisible()
  await landing(page)
  await page.getByRole('link', { name: 'Resume registration', exact: true }).first().click()
  await expect(page).toHaveURL(/\/guest\/resume$/)
  await expect(page.getByRole('heading', { name: 'Resume your registration' })).toBeVisible()
  await landing(page)
  await page.getByRole('link', { name: 'Workspace sign in', exact: true }).first().click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.getByRole('heading', { name: 'Enterprise Sign In' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Sign Up as Guest', exact: true })).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Resume organization registration securely' })).toHaveCount(0)
  await expect(page.getByLabel('Email', {exact:true})).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('enterprise-signin-no-guest-links.png'), fullPage: true, mask: [page.locator('input[type="password"]')] })
  await page.getByRole('link', { name: 'Adapt-Learn-Graph', exact: true }).click()
  await expect(page).toHaveURL(/\/$/)
  expect(errors).toEqual([])
  expect(requests).toEqual([])
})

test('mobile and landscape navigation, FAQ and Vietnamese content remain usable', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await landing(page)
  const menu = page.getByRole('button', { name: 'Toggle navigation' })
  await menu.click()
  await expect(menu).toHaveAttribute('aria-expanded', 'true')
  await page.locator('#landing-mobile-navigation').getByRole('link', { name: 'Questions', exact: true }).focus()
  await page.keyboard.press('Escape')
  await expect(menu).toBeFocused()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  await menu.click()
  await page.locator('#landing-mobile-navigation').getByRole('link', { name: 'Questions', exact: true }).click()
  await expect(menu).toHaveAttribute('aria-expanded', 'false')
  const question = page.getByRole('button', { name: 'Does registration activate a workspace?' })
  await question.focus()
  await page.keyboard.press('Enter')
  await expect(question).toHaveAttribute('aria-expanded', 'true')
  await expect(page.getByRole('region', { name: 'Does registration activate a workspace?' })).toContainText('not activated by this step')
  const box = await question.boundingBox()
  const header = await page.locator('header').boundingBox()
  expect(box && header && box.y >= header.y + header.height).toBe(true)
  await page.getByRole('button', {name:/What counts as evidence/}).click()
  await expect(page.getByRole('heading', {level:1})).toHaveAccessibleName('What counts as evidence?')
  await noOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('landing-mobile.png'), fullPage: true })
  await menu.click()
  await page.getByRole('button', { name: 'VI', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Điều gì chứng minh đã đạt?')
  await page.getByRole('button', { name: 'Mở hoặc đóng điều hướng' }).click()
  await noOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('landing-mobile-vi.png'), fullPage: true })
  await page.setViewportSize({ width: 812, height: 375 })
  await page.getByRole('button', { name: 'Mở hoặc đóng điều hướng' }).click()
  await expect(page.getByRole('navigation').getByRole('link', { name: 'Bắt đầu ngay' })).toBeVisible()
  await noOverflow(page)
  await page.getByRole('navigation').getByRole('link', { name: 'Bắt đầu ngay' }).click()
  await expect(page).toHaveURL(/\/guest\/register$/)
})

test('reduced motion keeps all content visible and keyboard entry accessible', async ({ page }, testInfo) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.setViewportSize({ width: 1440, height: 1000 })
  await landing(page)
  await expect(page.locator('[data-motion]')).toHaveAttribute('data-motion', 'reduced')
  await expect(page.locator('.kg-verb')).toHaveCount(4)
  await expect(page.locator('.kg-trace').first()).toHaveCSS('animation-name','none')
  async function checkPalette() {
    const trace = page.locator('.kg-trace').first()
    const cta = page.getByRole('link',{name:'Register your organization',exact:true}).first()
    const color = (token: string) => page.evaluate(token => {
      const el = document.createElement('span')
      el.style.color = `hsl(var(--${token}))`
      document.body.append(el)
      const color = getComputedStyle(el).color
      el.remove()
      return color
    },token)
    await expect(trace).toHaveCSS('stroke', await color('primary'))
    await expect(cta).toHaveCSS('background-color', await color('primary-hover'))
  }
  await checkPalette()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()
  await page.evaluate(() => document.documentElement.classList.add('dark'))
  await checkPalette()
  await readableBrand(page)
  await noOverflow(page)
  await page.screenshot({ path: testInfo.outputPath('landing-dark-reduced-motion.png'), fullPage: true })
})

test('footer navigation uses real destinations and stacks on mobile', async ({ page }) => {
  await landing(page)
  const footer = page.getByRole('contentinfo')
  const explore = footer.getByRole('navigation', {name:'Explore'})
  const workspace = footer.getByRole('navigation', {name:'Workspace'})
  const hrefs = (nav: typeof explore) => nav.getByRole('link').evaluateAll(links => links.map(a => a.getAttribute('href')))
  expect(await hrefs(explore)).toEqual(['#platform','#getting-started','#questions'])
  expect(await hrefs(workspace)).toEqual(['/guest/register','/guest/resume','/login'])
  await page.setViewportSize({width:320,height:680})
  const first = await explore.boundingBox()
  const second = await workspace.boundingBox()
  expect(first && second && second.y >= first.y + first.height).toBe(true)
  await noOverflow(page)
  await explore.getByRole('link', {name:'Knowledge graph'}).click()
  await expect(page).toHaveURL(/#platform$/)
})

test('the first registration action fits the initial Vietnamese viewport', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await landing(page)
  await page.getByRole('button', { name: 'VI', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveAccessibleName('Vì sao nên học bài này?')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[390, 844], [1024, 768], [1440, 820]]) {
    await page.setViewportSize({ width, height })
    await expect(page.locator('.kg-intro a')).toBeInViewport({ ratio: 1 })
    await noOverflow(page)
  }
})
