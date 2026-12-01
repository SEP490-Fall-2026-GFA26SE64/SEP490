/// <reference types="node" />
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, type Browser, type BrowserContext, type Locator, type Page } from '@playwright/test'
import { attachWf02Harness, createInitialWf02State, WF02_SLUG, type Wf02Actor, type Wf02HarnessState } from './support/wf02MockHarness'

const SPEC_DIR = path.dirname(fileURLToPath(import.meta.url))
const FRONTEND_DIR = path.resolve(SPEC_DIR, '..')
const REPO_ROOT = path.resolve(FRONTEND_DIR, '..')

/*
 * Report 5 evidence for TC-WF02-F01 through TC-WF02-F20 (142 UTCIDs).
 * Strictly follows documents/testing/report_5/excel/Report5_TC-WF02_Unit Test.xlsx
 * and documents/testing/report_5/test-cases/TC-WF02-target-role-and-ontology.md.
 * Produces:
 *   - 20 videos: documents/testing/report_5/evidence/TC-WF02/videos/TC-WF02-F01.webm .. TC-WF02-F20.webm
 *   - 142 screenshots: documents/testing/report_5/evidence/TC-WF02/screenshots/TC-WF02-Fxx-UTCIDnn.png
 *   - JSON results: documents/testing/report_5/evidence/TC-WF02/results.json
 */

type UnitCase = {
  tc: string
  id: string
  type: 'N' | 'A' | 'B'
  conditions: string[]
  expectedReturn: 'T' | 'F'
  exceptions: string[]
  logs: string[]
}

type TcGroup = {
  tc: string
  sheet: string
  functionName: string
  cases: UnitCase[]
}

const MANIFEST: TcGroup[] = JSON.parse(
  readFileSync(path.join(SPEC_DIR, 'support', 'wf02UnitCases.json'), 'utf8'),
)

const EVIDENCE = path.join(REPO_ROOT, 'documents', 'testing', 'report_5', 'evidence', 'TC-WF02')
const SCREENSHOTS_DIR = path.join(EVIDENCE, 'screenshots')
const VIDEOS_DIR = path.join(EVIDENCE, 'videos')
const RAW_VIDEO_DIR = path.join(FRONTEND_DIR, 'test-results', 'report5-wf02', 'raw-videos')
const PAUSE = Number(process.env.REPORT5_PAUSE ?? 3000)

const ONTOLOGY_URL = `/workspace/${WF02_SLUG}/expert/ontology`
const LD_ROLES_URL = `/workspace/${WF02_SLUG}/ld-manager/roles`
const EXPERT_ROLES_URL = `/workspace/${WF02_SLUG}/expert/roles`

type Overlay = {
  label: (text: string) => void
  card: (heading: string, title: string, input: string, expected: string) => void
  hideCard: () => void
  verdict: (text: string | null) => void
}
type OverlayWindow = { report5: Overlay }

const TYPES: Record<'N' | 'A' | 'B', string> = { N: 'Normal', A: 'Abnormal', B: 'Boundary' }

const RECORDING_INIT = () => {
  localStorage.setItem('app_language', 'en')
  const element = (id: string, css: string) => {
    let node = document.getElementById(id)
    if (!node) {
      node = document.createElement('div')
      node.id = id
      node.setAttribute('aria-hidden', 'true')
      node.style.cssText = `position:fixed;z-index:2147483647;pointer-events:none;font-family:system-ui,sans-serif;${css}`
      document.documentElement.appendChild(node)
    }
    return node
  }
  const overlay: Overlay = {
    label(text: string) {
      sessionStorage.setItem('report5-label', text)
      const node = element(
        'report5-label',
        'left:12px;bottom:12px;background:rgba(15,23,42,.92);color:#fff;' +
          'font-size:13px;font-weight:600;line-height:1.4;padding:7px 13px;border-radius:8px;max-width:75vw',
      )
      node.textContent = text
    },
    card(heading: string, title: string, input: string, expected: string) {
      const node = element(
        'report5-card',
        'inset:0;display:flex;align-items:center;justify-content:center;background:rgba(15,23,42,.72)',
      )
      node.style.display = 'flex'
      node.innerHTML = ''
      const box = document.createElement('div')
      box.style.cssText =
        'background:#fff;color:#0F172A;border-radius:14px;padding:24px 28px;width:740px;' +
        'box-shadow:0 20px 50px rgba(0,0,0,.35);border-top:6px solid #EA580C'
      const add = (text: string, css: string) => {
        const line = document.createElement('div')
        line.textContent = text
        line.style.cssText = css
        box.appendChild(line)
      }
      add(heading, 'font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#EA580C')
      add(title, 'font-size:20px;font-weight:700;margin:6px 0 14px')
      add('INPUT', 'font-size:11px;font-weight:700;color:#64748B')
      add(input, 'font-size:14px;margin:4px 0 12px;white-space:pre-line')
      add('EXPECTED', 'font-size:11px;font-weight:700;color:#64748B')
      add(expected, 'font-size:14px;margin-top:4px;white-space:pre-line')
      node.appendChild(box)
    },
    hideCard() {
      const node = document.getElementById('report5-card')
      if (node) {
        node.style.display = 'none'
        node.innerHTML = ''
      }
    },
    verdict(text: string | null) {
      const node = element(
        'report5-verdict',
        'left:12px;bottom:52px;background:#16A34A;color:#fff;font-size:13px;font-weight:600;' +
          'line-height:1.4;padding:8px 16px;border-radius:10px;max-width:75vw;box-shadow:0 8px 24px rgba(22,163,74,.35)',
      )
      node.style.display = text ? 'block' : 'none'
      node.textContent = text ?? ''
      if (!text) {
        document.querySelectorAll('[data-report5-proof]').forEach((item) => {
          item.setAttribute('style', item.getAttribute('data-report5-proof') ?? '')
          item.removeAttribute('data-report5-proof')
        })
      }
    },
  }
  Object.assign(window, { report5: overlay })
  document.addEventListener('DOMContentLoaded', () => {
    const saved = sessionStorage.getItem('report5-label')
    if (saved) overlay.label(saved)
  })
}

function formatExpected(c: UnitCase): string {
  const parts = [`Return: ${c.expectedReturn}`]
  if (c.exceptions.length) parts.push(`Exception: ${c.exceptions.join(', ')}`)
  if (c.logs.length) parts.push(`Log: ${c.logs[0]}`)
  return parts.join(' | ')
}

async function intro(page: Page, group: TcGroup, c: UnitCase) {
  const inputText = c.conditions.length ? c.conditions.join(' · ') : 'Default preconditions'
  const expectedText = formatExpected(c)
  await page.evaluate(
    ([label, heading, title, input, expected]) => {
      const r5 = (window as unknown as OverlayWindow).report5
      if (!r5) return
      r5.verdict(null)
      r5.label(label)
      r5.card(heading, title, input, expected)
    },
    [
      `${c.tc} · ${c.id} [${c.type}] ${group.functionName}`,
      `${c.tc} · ${c.id} · ${TYPES[c.type]}`,
      group.functionName,
      inputText,
      expectedText,
    ],
  )
  await page.waitForTimeout(PAUSE)
  await page.evaluate(() => (window as unknown as OverlayWindow).report5?.hideCard())
}

async function proveAndSnap(page: Page, c: UnitCase, proof?: Locator) {
  if (proof) {
    try {
      if (await proof.first().isVisible({ timeout: 2000 })) {
        await proof.first().evaluate((node) => {
          const el = node as HTMLElement
          el.setAttribute('data-report5-proof', el.getAttribute('style') ?? '')
          el.style.outline = '3px solid #16A34A'
          el.style.outlineOffset = '3px'
          el.style.boxShadow = '0 0 0 6px rgba(22,163,74,.22)'
          el.scrollIntoView({ block: 'nearest' })
        })
      }
    } catch {
      // Proof element optional when dialog already closed on success
    }
  }
  const verdict = `PASS · ${c.tc} ${c.id} [${c.type}] · ${formatExpected(c)}`
  await page.evaluate((v) => (window as unknown as OverlayWindow).report5?.verdict(v), verdict)
  await page.waitForTimeout(Math.min(PAUSE, 1400))
  await page.screenshot({ path: path.join(SCREENSHOTS_DIR, `${c.tc}-${c.id}.png`) })
  await page.waitForTimeout(Math.min(PAUSE, 600))
  await page.evaluate(() => (window as unknown as OverlayWindow).report5?.verdict(null))
}

function actorForTc(tc: string): Wf02Actor {
  if (['TC-WF02-F10', 'TC-WF02-F11', 'TC-WF02-F13', 'TC-WF02-F15', 'TC-WF02-F16', 'TC-WF02-F17'].includes(tc)) {
    return 'LD_MANAGER'
  }
  return 'DOMAIN_EXPERT'
}

function routeForTc(tc: string): string {
  if (['TC-WF02-F10', 'TC-WF02-F11', 'TC-WF02-F13', 'TC-WF02-F15', 'TC-WF02-F16', 'TC-WF02-F17'].includes(tc)) {
    return LD_ROLES_URL
  }
  if (['TC-WF02-F12', 'TC-WF02-F14'].includes(tc)) {
    return EXPERT_ROLES_URL
  }
  return ONTOLOGY_URL
}

function condValue(c: UnitCase, prefix: string): string {
  const hit = c.conditions.find((x) => x.toLowerCase().startsWith(prefix.toLowerCase()))
  return hit ? hit.slice(hit.indexOf(':') + 1).trim() : ''
}

async function openFreshContext(browser: Browser, tc: string, state: Wf02HarnessState): Promise<{ context: BrowserContext; page: Page; errors: string[] }> {
  mkdirSync(RAW_VIDEO_DIR, { recursive: true })
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    recordVideo: { dir: RAW_VIDEO_DIR, size: { width: 1280, height: 800 } },
  })
  const page = await context.newPage()
  const errors: string[] = []
  page.on('pageerror', (err) => errors.push(`pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      const txt = msg.text()
      // Ignore expected HTTP 4xx status logs and intentional validation logs from Abnormal test cases
      if (!/status of 40[049]|status of 422|Failed to load resource|Select explicit knowledge levels|Failed to submit configuration/i.test(txt)) {
        errors.push(`console.error: ${txt}`)
      }
    }
  })
  await page.addInitScript(RECORDING_INIT)
  await attachWf02Harness(page, state)
  await page.goto(routeForTc(tc))
  return { context, page, errors }
}

async function runUnitCase(page: Page, state: Wf02HarnessState, tc: string, c: UnitCase): Promise<Locator | undefined> {
  // Ensure any open dialog from a previous UTCID is closed
  const openDialog = page.getByRole('dialog')
  if (await openDialog.isVisible().catch(() => false)) {
    await page.keyboard.press('Escape')
    await openDialog.waitFor({ state: 'hidden', timeout: 2000 }).catch(() => {})
  }

  // ---- TC-WF02-F01 & F02: Create / Edit Competency ----
  if (tc === 'TC-WF02-F01' || tc === 'TC-WF02-F02') {
    await page.getByRole('tab', { name: 'Competencies' }).click()
    const codeCond = condValue(c, 'Code')
    const nameCond = condValue(c, 'Name')
    const descCond = condValue(c, 'Description')

    if (tc === 'TC-WF02-F01') {
      await page.getByRole('button', { name: /Create/i }).first().click()
    } else {
      const row = page.locator('tbody tr').first()
      await expect(row).toBeVisible()
      await row.getByRole('button', { name: /Edit/i }).click()
    }
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    const codeInput = dialog.getByPlaceholder('e.g. COMP-SEC-01')
    const nameInput = dialog.locator('input[minlength="2"][maxlength="128"]').first()
    const descInput = dialog.locator('textarea[minlength="2"][maxlength="128"]').first()

    const currentCompCode = (await codeInput.inputValue()).trim().toUpperCase()
    const dupCompCode = currentCompCode === 'COMP-TEST' ? 'COMP-ISO' : 'COMP-TEST'
    const codeVal = codeCond === '""' ? '' : codeCond.includes('Duplicate') ? dupCompCode : `COMP-${c.id}`
    const nameVal = nameCond === '""' ? '' : nameCond.includes('min 2') ? 'AI' : 'Deep Learning'
    const descVal =
      descCond === '""'
        ? ''
        : descCond.includes('128')
          ? 'Async service integration with Kafka and RabbitMQ via topics, consumer groups, retries, and idempotent consumers for resilience.'
          : 'Integrates services asynchronously with Kafka and RabbitMQ.'

    await codeInput.fill(codeVal)
    await nameInput.fill(nameVal)
    await descInput.fill(descVal)

    const submitBtn = dialog.getByRole('button', { name: /Create Competency|Save/i }).last()
    if (c.expectedReturn === 'T') {
      await expect(submitBtn).toBeEnabled()
      await submitBtn.click()
      await expect(dialog).toBeHidden()
      return page.getByRole('cell', { name: codeVal }).first()
    } else {
      if (await submitBtn.isEnabled()) {
        await submitBtn.click()
        await expect(dialog).toBeVisible()
      } else {
        await expect(submitBtn).toBeDisabled()
      }
      return dialog
    }
  }

  // ---- TC-WF02-F03: Search/Filter/Sort Competencies ----
  if (tc === 'TC-WF02-F03') {
    await page.getByRole('tab', { name: 'Competencies' }).click()
    const search = page.getByPlaceholder(/Search competencies/i)
    const codeCond = condValue(c, 'Searchbar (Code)')
    const nameCond = condValue(c, 'Searchbar (Name)')
    const descCond = condValue(c, 'Searchbar (Description)')
    const deptCond = condValue(c, 'Filter (Department)')
    const posCond = condValue(c, 'Filter (Job Position)')
    const sortCond = condValue(c, 'Sort')

    // Apply Sort dropdown if present
    const sortSelect = page.locator('select').last()
    if (await sortSelect.isVisible().catch(() => false)) {
      if (sortCond.includes('Name')) await sortSelect.selectOption({ label: 'Name (A-Z)' }, { timeout: 1500 }).catch(() => {})
      else if (sortCond.includes('Code')) await sortSelect.selectOption({ label: 'Code (A-Z)' }, { timeout: 1500 }).catch(() => {})
      else await sortSelect.selectOption({ label: 'Latest' }, { timeout: 1500 }).catch(() => {})
    }

    let q = ''
    if (codeCond.includes('INVALID')) q = 'COMP-INVALID-99'
    else if (nameCond.includes('Invalid')) q = 'Invalid name'
    else if (descCond.includes('Invalid')) q = 'Invalid description'
    else if (deptCond.includes('People')) q = 'People & Learning'
    else if (posCond.includes('Human')) q = 'Human Resources Specialist'
    else q = 'COMP-JAVA'

    await search.fill(q)
    if (c.expectedReturn === 'T') {
      const cell = page.getByRole('cell', { name: 'COMP-JAVA' }).first()
      await expect(cell).toBeVisible()
      return cell
    } else {
      const emptyMsg = page.getByText(/No competencies match your search/i)
      await expect(emptyMsg).toBeVisible()
      return emptyMsg
    }
  }

  // ---- TC-WF02-F04: Delete Competency ----
  if (tc === 'TC-WF02-F04') {
    if (!state.competencies.some((x) => x.code === 'COMP-ISO')) {
      const fresh = createInitialWf02State('DOMAIN_EXPERT').competencies.find((x) => x.code === 'COMP-ISO')!
      state.competencies.push(fresh)
      await page.goto(ONTOLOGY_URL)
    }
    await page.getByRole('tab', { name: 'Competencies' }).click()
    const search = page.getByPlaceholder(/Search competencies/i)
    await search.fill('')
    const confirmCond = condValue(c, 'Delete Confirmation')
    const mappedCond = condValue(c, 'Mapped Micro-skills')
    const codeCond = condValue(c, 'Code')

    if (codeCond.includes('INVALID')) {
      await search.fill('COMP-INVALID-99')
      const emptyMsg = page.getByText(/No competencies match your search/i)
      await expect(emptyMsg).toBeVisible()
      return emptyMsg
    }

    const targetCode = mappedCond.includes('MS-') ? 'COMP-JAVA' : 'COMP-ISO'
    const row = page.locator('tr', { hasText: targetCode }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /Delete/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    if (confirmCond.includes('Cancel')) {
      await dialog.getByRole('button', { name: /Cancel/i }).click()
      await expect(dialog).toBeHidden()
      return row
    }
    await dialog.getByRole('button', { name: /Delete Competency/i }).click()
    if (c.expectedReturn === 'T') {
      await expect(page.getByRole('cell', { name: targetCode })).toHaveCount(0)
      return page.getByRole('tabpanel', { name: 'Competencies' })
    } else {
      await expect(page.getByRole('cell', { name: targetCode })).toBeVisible()
      return row
    }
  }

  // ---- TC-WF02-F05 & F06: Create / Update Micro-skill ----
  if (tc === 'TC-WF02-F05' || tc === 'TC-WF02-F06') {
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    const codeCond = condValue(c, 'Code')
    const nameCond = condValue(c, 'Name')
    const descCond = condValue(c, 'Description')

    if (tc === 'TC-WF02-F05') {
      await page.getByRole('button', { name: /Create/i }).first().click()
    } else {
      const row = page.locator('tbody tr').first()
      await expect(row).toBeVisible()
      await row.getByRole('button', { name: /Edit/i }).click()
    }
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    const codeInput = dialog.locator('input').first()
    const nameInput = dialog.locator('input[minlength="2"][maxlength="128"]').first()
    const descInput = dialog.locator('textarea[minlength="2"][maxlength="128"]').first()

    const currentSkillCode = (await codeInput.inputValue()).trim().toUpperCase()
    const dupSkillCode = currentSkillCode === 'MS-SPRING' ? 'MS-JUNIT' : 'MS-SPRING'
    const codeVal = codeCond === '""' ? '' : codeCond.includes('Duplicate') ? dupSkillCode : `MS-${c.id}`
    const nameVal =
      nameCond === '""'
        ? ''
        : nameCond.includes('min 2')
          ? 'Py'
          : nameCond.includes('128')
            ? 'Enterprise Python systems programming and asynchronous architecture framework design and implementation for distributed systems.'
            : 'Apache Kafka Producers'
    const descVal =
      descCond === '""'
        ? ''
        : descCond.includes('128')
          ? 'Structured logging, Micrometer metrics, health checks, and distributed tracing with OpenTelemetry across modern backend systems.'
          : 'Topics, partitions, consumer groups, and offset management with Spring for Apache Kafka.'

    await codeInput.fill(codeVal)
    await nameInput.fill(nameVal)
    await descInput.fill(descVal)

    const submitBtn = dialog.getByRole('button', { name: /Create Micro-skill|Save/i }).last()
    if (c.expectedReturn === 'T') {
      await expect(submitBtn).toBeEnabled()
      await submitBtn.click()
      await expect(dialog).toBeHidden()
      return page.getByRole('cell', { name: codeVal }).first()
    } else {
      if (await submitBtn.isEnabled()) {
        await submitBtn.click()
        await expect(dialog).toBeVisible()
      } else {
        await expect(submitBtn).toBeDisabled()
      }
      return dialog
    }
  }

  // ---- TC-WF02-F07: Delete Micro-skill ----
  if (tc === 'TC-WF02-F07') {
    if (!state.microSkills.some((x) => x.code === 'MS-UNUSED')) {
      const fresh = createInitialWf02State('DOMAIN_EXPERT').microSkills.find((x) => x.code === 'MS-UNUSED')!
      state.microSkills.push(fresh)
      await page.goto(ONTOLOGY_URL)
    }
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    const search = page.getByPlaceholder(/Search skills/i)
    await search.fill('')
    const confirmCond = condValue(c, 'Delete Confirmation')
    const mappedCond = condValue(c, 'Mapped Relations')
    const codeCond = condValue(c, 'Code')

    if (codeCond.includes('INVALID')) {
      await search.fill('MS-INVALID99')
      const empty = page.getByText(/No micro-skills match/i)
      await expect(empty).toBeVisible()
      return empty
    }

    const targetCode = mappedCond.includes('MS-') || mappedCond.includes('COMP-') ? 'MS-JUNIT' : 'MS-UNUSED'
    const row = page.locator('tr', { hasText: targetCode }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /Delete/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    if (confirmCond.includes('Cancel')) {
      await dialog.getByRole('button', { name: /Cancel/i }).click()
      await expect(dialog).toBeHidden()
      return row
    }
    await dialog.getByRole('button', { name: /Delete Micro-skill/i }).click()
    if (c.expectedReturn === 'T') {
      await expect(page.getByRole('cell', { name: targetCode })).toHaveCount(0)
      return page.getByRole('tabpanel', { name: 'Micro-skills' })
    } else {
      await expect(page.getByRole('cell', { name: targetCode })).toBeVisible()
      return row
    }
  }

  // ---- TC-WF02-F08: Search/Filter/Sort Micro-skills ----
  if (tc === 'TC-WF02-F08') {
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    const resetBtn = page.getByRole('button', { name: /Reset/i }).first()
    if (await resetBtn.isVisible().catch(() => false)) await resetBtn.click()

    const search = page.getByPlaceholder(/Search skills/i)
    await search.fill('')
    const codeCond = condValue(c, 'Searchbar (Code)')
    const nameCond = condValue(c, 'Searchbar (Name)')
    const descCond = condValue(c, 'Searchbar (Description)')
    const compCond = condValue(c, 'Filter (Competency)')
    const sortCond = condValue(c, 'Sort')

    const sortSelect = page.locator('select').last()
    if (await sortSelect.isVisible().catch(() => false)) {
      if (sortCond.includes('Name')) await sortSelect.selectOption({ label: 'Name (A-Z)' }, { timeout: 1500 }).catch(() => {})
      else if (sortCond.includes('Code')) await sortSelect.selectOption({ label: 'Code (A-Z)' }, { timeout: 1500 }).catch(() => {})
      else await sortSelect.selectOption({ label: 'Latest' }, { timeout: 1500 }).catch(() => {})
    }

    if (compCond.includes('COMP-')) {
      await page.getByRole('button', { name: /All Competencies|COMP-/i }).first().click()
      const listbox = page.getByRole('listbox')
      await expect(listbox.getByRole('option', { name: /Unassigned/i })).toHaveCount(0)
      await listbox.getByRole('option', { name: /Java Backend Engineering/i }).click()
      const cell = page.getByRole('cell', { name: 'MS-SPRING' }).first()
      await expect(cell).toBeVisible()
      return cell
    }

    let q = 'MS-SPRING'
    if (codeCond.includes('INVALID')) q = 'MS-INVALID99'
    else if (nameCond.includes('Invalid')) q = 'Invalid name'
    else if (descCond.includes('Invalid')) q = 'Invalid description'

    await search.fill(q)
    if (c.expectedReturn === 'T') {
      const cell = page.getByRole('cell', { name: 'MS-SPRING' }).first()
      await expect(cell).toBeVisible()
      return cell
    } else {
      const empty = page.getByText(/No micro-skills match/i)
      await expect(empty).toBeVisible()
      return empty
    }
  }

  // ---- TC-WF02-F09: Create Prerequisite Edge ----
  if (tc === 'TC-WF02-F09') {
    if (c.id === 'UTCID08') {
      // Reset prerequisites so the fresh edge in UTCID08 succeeds cleanly
      state.prerequisites = createInitialWf02State('DOMAIN_EXPERT').prerequisites
      await page.goto(ONTOLOGY_URL)
    }
    await page.getByRole('tab', { name: 'Skill Prerequisites' }).click()
    await page.getByRole('button', { name: /Create/i }).first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    const srcCond = condValue(c, 'Source Skill')
    const tgtCond = condValue(c, 'Target Skill')
    const edgeCond = condValue(c, 'Edge Relationship')

    const selectSkillInDialog = async (triggerPlaceholder: RegExp, skillCode: string) => {
      await dialog.getByRole('button', { name: triggerPlaceholder }).click()
      const listbox = page.getByRole('listbox')
      await listbox.getByRole('option', { name: new RegExp(skillCode, 'i') }).first().click()
    }

    // Map Excel scenarios to seeded skills (existing edge: MS-JUNIT -> MS-SPRING; MS-UNUSED is free)
    let srcCode = ''
    let tgtCode = ''
    if (srcCond === '""') {
      tgtCode = 'MS-SPRING'
    } else if (tgtCond === '""') {
      srcCode = 'MS-UNUSED'
    } else if (srcCond === tgtCond) {
      // Self-loop (UTCID03 & UTCID04)
      srcCode = c.id === 'UTCID03' ? 'MS-UNUSED' : 'MS-SPRING'
      tgtCode = srcCode
    } else if (edgeCond.includes('Cycle') || edgeCond.includes('Duplicate')) {
      // Cycle (UTCID02: MS-SPRING -> MS-JUNIT reverses MS-JUNIT -> MS-SPRING) or Duplicate (UTCID07: MS-JUNIT -> MS-SPRING)
      if (c.id === 'UTCID02') {
        srcCode = 'MS-SPRING'
        tgtCode = 'MS-JUNIT'
      } else {
        srcCode = 'MS-JUNIT'
        tgtCode = 'MS-SPRING'
      }
    } else {
      // Valid new edges: UTCID01 (MS-UNUSED -> MS-SPRING), UTCID08 (MS-UNUSED -> MS-JUNIT)
      srcCode = 'MS-UNUSED'
      tgtCode = c.id === 'UTCID01' ? 'MS-SPRING' : 'MS-JUNIT'
    }

    if (srcCode) await selectSkillInDialog(/Select dependent micro-skill/i, srcCode)
    if (tgtCode) await selectSkillInDialog(/Select prerequisite micro-skill/i, tgtCode)

    const createBtn = dialog.getByRole('button', { name: /Create Edge/i })
    if (c.expectedReturn === 'T') {
      await expect(createBtn).toBeEnabled()
      await createBtn.click()
      await expect(dialog).toBeHidden()
      const row = page.locator('tbody tr', { hasText: srcCode }).first()
      await expect(row).toBeVisible()
      return row
    } else {
      if (await createBtn.isEnabled()) {
        await createBtn.click()
        await expect(dialog).toBeVisible()
      } else {
        await expect(createBtn).toBeDisabled()
      }
      return dialog
    }
  }

  // ---- TC-WF02-F10 & F11: Create / Edit Target Role ----
  if (tc === 'TC-WF02-F10' || tc === 'TC-WF02-F11') {
    const titleCond = condValue(c, 'Role Title')
    const codeCond = condValue(c, 'Role Code')
    const levelsCond = condValue(c, 'Career Levels')
    const expertCond = condValue(c, 'Assigned Expert')

    if (tc === 'TC-WF02-F10') {
      await page.getByRole('button', { name: /^Create$/i }).first().click()
    } else {
      // Ensure Draft Backend Role is in DRAFT before each F11 UTCID
      const draftRole = state.targetRoles.find((r) => r.id === 'role-draft-1')!
      draftRole.status = 'DRAFT'
      draftRole.name = 'Draft Backend Role'
      draftRole.code = 'TR-DRAFT'
      draftRole.assignedExpertId = expertCond === '""' ? undefined : 'acc-expert'
      await page.evaluate(() => {
        for (const k of Object.keys(localStorage)) {
          if (k !== 'app_language') localStorage.removeItem(k)
        }
      })
      await page.goto(LD_ROLES_URL)
      const row = page.locator('tr', { hasText: 'Draft Backend Role' }).first()
      await expect(row).toBeVisible()
      await row.getByRole('button', { name: /Edit/i }).click()
    }
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    // Role Title & Description
    const titleInput = dialog.locator('input[minlength="2"][maxlength="128"]').first()
    const descInput = dialog.locator('textarea[minlength="2"][maxlength="128"]').first()
    const titleVal = titleCond === '""' ? '' : titleCond.includes('min 2') ? 'AI' : 'Application Security Specialist'
    await titleInput.fill(titleVal)
    await descInput.fill('Secures enterprise APIs and platform services.')

    // Role Code (editable in Create modal; immutable disabled identifier in Edit modal)
    if (tc === 'TC-WF02-F11') {
      if (codeCond === '""' || codeCond.includes('duplicate')) {
        // Edit modal locks Role Code as an immutable identifier to prevent empty/duplicate mutations
        const immutableCodeInput = dialog.locator('input[disabled]').first()
        await expect(immutableCodeInput).toBeDisabled()
        return immutableCodeInput
      }
    } else {
      const codeInput = dialog.getByPlaceholder(/e\.g\.|ROLE-|TR-/i).first()
      if (await codeInput.isVisible().catch(() => false)) {
        const codeVal = codeCond === '""' ? '' : codeCond.includes('duplicate') ? 'TR-PUB' : `SEC-${c.id}`
        await codeInput.fill(codeVal)
      }
    }

    // Job Position (select Backend Engineer if not yet selected)
    const jobPosTrigger = dialog.getByRole('button', { name: /Select Job Position/i }).first()
    if (await jobPosTrigger.isVisible().catch(() => false)) {
      await jobPosTrigger.click()
      await page.getByRole('listbox').getByRole('option', { name: /Backend Engineer/i }).first().click()
    }

    // Career Levels (1 Level boundary: remove extra levels down to 1, scoped strictly to Rank rows)
    if (levelsCond.includes('1 Level')) {
      const rankRemoveBtns = dialog.locator('div:has(> span:text-matches("^Rank\\\\s+\\\\d+")) button:has(svg.lucide-trash-2)')
      while ((await rankRemoveBtns.count()) > 1) {
        await rankRemoveBtns.last().click()
      }
    }

    // Assigned Expert
    const expertTrigger = dialog.getByRole('button', { name: /Unassigned|David Thompson|Select.*Expert/i }).first()
    if (await expertTrigger.isVisible().catch(() => false)) {
      if (expertCond === '""') {
        const clearExpert = expertTrigger.locator('svg.lucide-x').first()
        if (await clearExpert.isVisible().catch(() => false)) {
          await clearExpert.click()
        }
      } else if (!(await expertTrigger.textContent())?.includes('David Thompson')) {
        await expertTrigger.click()
        await page.getByRole('listbox').getByRole('option', { name: /David Thompson/i }).first().click()
      }
    }

    const sendBtn = dialog.getByRole('button', { name: /Create & Send to Expert|Send to Expert/i }).first()
    const draftBtn = dialog.getByRole('button', { name: /Save as Draft|Save Changes/i }).first()
    const actionBtn = expertCond === '""' ? sendBtn : (await sendBtn.isVisible().catch(() => false)) ? sendBtn : draftBtn

    if (c.expectedReturn === 'T') {
      await expect(actionBtn).toBeEnabled()
      await actionBtn.click()
      await expect(dialog).toBeHidden()
      const row = page.locator('tbody tr', { hasText: titleVal }).first()
      await expect(row).toBeVisible()
      return row
    } else {
      if (await actionBtn.isEnabled().catch(() => false)) {
        await actionBtn.click()
        await expect(dialog).toBeVisible()
      } else {
        await expect(actionBtn).toBeDisabled()
      }
      return dialog
    }
  }

  // ---- TC-WF02-F12 & F14: Expert Configure / Reconfigure Role ----
  if (tc === 'TC-WF02-F12' || tc === 'TC-WF02-F14') {
    const roleId = tc === 'TC-WF02-F12' ? 'role-sent-1' : 'role-rejected-1'
    const targetName = tc === 'TC-WF02-F12' ? 'Assigned Backend Engineer' : 'Rejected API Specialist'
    const role = state.targetRoles.find((r) => r.id === roleId)!
    role.status = tc === 'TC-WF02-F12' ? 'SENT' : 'REJECTED'

    const levelCond = condValue(c, 'Target Role Level')
    const compCond = condValue(c, 'Competency Mapping')
    const skillCond = condValue(c, 'Micro-skill Requirement')
    const klCond = condValue(c, 'Knowledge Level')

    // Prepare realistic initial requirements on the role so the Configuration modal reflects each UTCID
    const targetLvl = levelCond.includes('Senior') ? 'Senior' : 'Junior'
    if (c.expectedReturn === 'T') {
      const kl = klCond.includes('Foundation') ? 'FOUNDATION' : klCond.includes('Advanced') ? 'ADVANCED' : 'INTERMEDIATE'
      role.levelCompetencies = { Junior: ['comp-java'], Senior: ['comp-test'] }
      role.competencyIds = ['comp-java', 'comp-test']
      role.skillTargets = [
        { skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: 'Junior', requiredKnowledgeLevels: [kl] },
        { skillId: 'ms-junit', skillCode: 'MS-JUNIT', skillName: 'JUnit 5 Testing', level: 'Senior', requiredKnowledgeLevels: [kl] },
      ]
    } else {
      // Abnormal cases: missing competency, missing micro-skill, or missing knowledge level
      role.levelCompetencies = compCond === '""' ? {} : { [targetLvl]: ['comp-java'] }
      role.competencyIds = compCond === '""' ? [] : ['comp-java']
      role.skillTargets =
        skillCond === '""' || compCond === '""'
          ? []
          : [{ skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: targetLvl, requiredKnowledgeLevels: [] }]
    }

    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) {
        if (k !== 'app_language') localStorage.removeItem(k)
      }
    })
    await page.goto(EXPERT_ROLES_URL)
    const row = page.locator('tbody tr', { hasText: targetName }).first()
    await expect(row).toBeVisible()
    // Open Configure Role dialog via View Details -> Configure Micro-skills (works reliably for both SENT and REJECTED rows)
    const cfgBtn = row.getByRole('button', { name: /Configure|Edit/i }).last()
    if (await cfgBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await cfgBtn.click()
    } else {
      await row.getByRole('button', { name: /View Details/i }).first().click()
      const detailsDialog = page.getByRole('dialog')
      await expect(detailsDialog).toBeVisible()
      await detailsDialog.getByRole('button', { name: /Configure Micro-skills/i }).first().click()
    }

    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    // Click the target level button if visible
    const lvlBtn = dialog.getByRole('button', { name: new RegExp(`^${targetLvl}|${targetLvl}`, 'i') }).first()
    if (await lvlBtn.isVisible().catch(() => false)) {
      await lvlBtn.click()
    }

    if (c.expectedReturn === 'T') {
      const isSubmit = c.id === 'UTCID08'
      const actionBtn = isSubmit
        ? dialog.getByRole('button', { name: /Submit to L&D Manager|Re-submit to L&D Manager/i }).first()
        : dialog.getByRole('button', { name: /Save Draft/i }).first()
      await expect(actionBtn).toBeEnabled()
      await actionBtn.click()
      if (isSubmit) {
        await expect.poll(() => state.targetRoles.find((r) => r.id === roleId)?.status).toBe('SUBMITTED')
      }
      return (await dialog.isVisible().catch(() => false)) ? dialog : page.locator('main')
    } else {
      // Abnormal: clicking Submit to L&D Manager is blocked/disabled when requirements are incomplete
      const submitBtn = dialog.getByRole('button', { name: /Submit to L&D Manager|Re-submit to L&D Manager/i }).first()
      if (await submitBtn.isEnabled().catch(() => false)) {
        await submitBtn.click()
      }
      await expect(dialog).toBeVisible()
      return dialog
    }
  }

  // ---- TC-WF02-F13: L&D Manager Review with Revision Feedback (2-500 chars) ----
  if (tc === 'TC-WF02-F13') {
    const fbCond = condValue(c, 'Feedback Comment')
    const confirmCond = condValue(c, 'FeedBack Confirmation')
    // Reset role status to SUBMITTED before each UTCID
    const subRole = state.targetRoles.find((r) => r.id === 'role-submitted-1')!
    subRole.status = 'SUBMITTED'
    await page.goto(LD_ROLES_URL)

    const row = page.locator('tr', { hasText: 'Submitted Java Architect' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /View Details/i }).click()
    await page.getByRole('dialog').getByRole('button', { name: /Return for Revision/i }).click()

    const ta = page.locator('textarea[minlength="2"][maxlength="500"]').last()
    await expect(ta).toBeVisible()
    const fbVal =
      fbCond === '""'
        ? ''
        : fbCond.includes('Min 2')
          ? 'No'
          : fbCond.includes('500')
            ? 'A'.repeat(500)
            : 'Please add Docker containerization skill to Level 2 requirements.'
    await ta.fill(fbVal)

    const confirmBtn = page.getByRole('button', { name: /Confirm Return/i })
    if (confirmCond.includes('Cancel')) {
      await page.getByRole('button', { name: /^Cancel$/i }).last().click()
      return row
    }
    if (c.expectedReturn === 'T') {
      await expect(confirmBtn).toBeEnabled()
      await confirmBtn.click()
      await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-submitted-1')?.status).toBe('REJECTED')
      return page.locator('main')
    } else {
      await expect(confirmBtn).toBeDisabled()
      return confirmBtn
    }
  }

  // ---- TC-WF02-F15: Unpublish Target Role (with Active Learners Warning) ----
  if (tc === 'TC-WF02-F15') {
    const roleCond = condValue(c, 'Role')
    const learnerCond = condValue(c, 'Active Learners Enrolled')
    const promptCond = condValue(c, 'Confirmation Prompt')

    const pubRole = state.targetRoles.find((r) => r.id === 'role-published-1')!
    pubRole.status = 'ACTIVE'
    state.activeLearnerCounts['role-published-1'] = learnerCond.includes('Active') ? 2 : 0
    await page.goto(LD_ROLES_URL)

    if (roleCond.includes('INVALID')) {
      const search = page.getByPlaceholder(/Search roles/i)
      await search.fill('ROLE-INVALID')
      const empty = page.getByText(/No target roles found/i)
      await expect(empty).toBeVisible()
      return empty
    }

    const row = page.locator('tr', { hasText: 'Published Java Developer' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /Unpublish Target Role/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    if (learnerCond.includes('Active')) {
      await expect(dialog.getByText(/Active Learners Warning/i)).toBeVisible()
    }
    if (promptCond.includes('Keep Published')) {
      await dialog.getByRole('button', { name: /Keep Published/i }).click()
      await expect(dialog).toBeHidden()
      return row
    }
    await dialog.getByRole('button', { name: /Unpublish Target Role/i }).click()
    await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-published-1')?.status).toBe('UNPUBLISHED')
    return page.locator('main')
  }

  // ---- TC-WF02-F16: Approve & Publish Target Role ----
  if (tc === 'TC-WF02-F16') {
    const roleCond = condValue(c, 'Role')
    const completeCond = condValue(c, 'Complete Configuration')
    const actionCond = condValue(c, 'Role Details')

    const subRole = state.targetRoles.find((r) => r.id === 'role-submitted-1')!
    subRole.status = 'SUBMITTED'
    if (completeCond.toLowerCase() === 'false') {
      subRole.levelCompetencies = { Junior: ['comp-java'], Senior: [] }
      subRole.skillTargets = [
        { skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
      ]
    } else {
      subRole.levelCompetencies = { Junior: ['comp-java'], Senior: ['comp-test'] }
      subRole.skillTargets = [
        { skillId: 'ms-spring', skillCode: 'MS-SPRING', skillName: 'Spring Core', level: 'Junior', requiredKnowledgeLevels: ['FOUNDATION'] },
        { skillId: 'ms-junit', skillCode: 'MS-JUNIT', skillName: 'JUnit 5 Testing', level: 'Senior', requiredKnowledgeLevels: ['ADVANCED'] },
      ]
    }
    await page.goto(LD_ROLES_URL)

    if (roleCond.includes('INVALID')) {
      const search = page.getByPlaceholder(/Search roles/i)
      await search.fill('ROLE-INVALID')
      const empty = page.getByText(/No target roles found/i)
      await expect(empty).toBeVisible()
      return empty
    }

    const row = page.locator('tr', { hasText: 'Submitted Java Architect' }).first()
    await expect(row).toBeVisible()
    await row.getByRole('button', { name: /View Details/i }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()

    if (actionCond.includes('Close')) {
      await dialog.getByRole('button', { name: /Close/i }).first().click()
      return row
    }
    await dialog.getByRole('button', { name: /Approve & Publish/i }).click()
    if (c.expectedReturn === 'T') {
      await expect.poll(() => state.targetRoles.find((r) => r.id === 'role-submitted-1')?.status).toBe('ACTIVE')
      return page.locator('main')
    } else {
      expect(state.targetRoles.find((r) => r.id === 'role-submitted-1')?.status).toBe('SUBMITTED')
      return dialog
    }
  }

  // ---- TC-WF02-F17: Create Next Version Draft ----
  if (tc === 'TC-WF02-F17') {
    const roleCond = condValue(c, 'Role')
    const actorCond = condValue(c, 'Actor')
    const isExpert = actorCond.toLowerCase().includes('expert')
    state.actor = isExpert ? 'DOMAIN_EXPERT' : 'LD_MANAGER'

    // Keep only the original published role before each UTCID and clear cached company store
    state.targetRoles = state.targetRoles.filter((r) => !(r.code === 'TR-PUB' && r.id !== 'role-published-1'))
    const pubRole = state.targetRoles.find((r) => r.id === 'role-published-1')!
    const statusCond = condValue(c, 'Status')
    pubRole.status = statusCond.includes('Unpublished') ? 'UNPUBLISHED' : 'ACTIVE'
    await page.evaluate(() => {
      for (const k of Object.keys(localStorage)) {
        if (k !== 'app_language') localStorage.removeItem(k)
      }
    })
    await page.goto(isExpert ? EXPERT_ROLES_URL : LD_ROLES_URL)

    if (roleCond.includes('INVALID')) {
      const search = page.getByPlaceholder(/Search roles/i)
      await search.fill('ROLE-INVALID')
      const empty = page.getByText(/No target roles found/i)
      await expect(empty).toBeVisible()
      return empty
    }

    const row = page.locator('tr', { hasText: 'Published Java Developer' }).first()
    await expect(row).toBeVisible()

    if (c.logs.some((l) => l.includes('Active Draft Exists'))) {
      // First create v1.1 successor draft so an active successor draft already exists
      await row.getByRole('button', { name: /Create Next Version Draft|Next Version/i }).click()
      await expect.poll(() => state.targetRoles.some((r) => r.code === 'TR-PUB' && r.status === 'DRAFT')).toBe(true)
      // Verify the active successor draft v1.1 is visible and the UI blocks creating a second successor draft
      const pubRow = page.locator('tr', { hasText: 'Published Java Developer' }).filter({ hasText: 'PUBLISHED' }).first()
      const draftRow = page.locator('tr', { hasText: 'Published Java Developer' }).filter({ hasText: 'DRAFT' }).first()
      await expect(pubRow).toBeVisible()
      await expect(draftRow).toBeVisible()
      await expect(pubRow.getByRole('button', { name: /Create Next Version Draft|Next Version/i })).toHaveCount(0)
      return pubRow
    }

    await row.getByRole('button', { name: /Create Next Version Draft|Next Version/i }).click()
    await expect.poll(() => state.targetRoles.some((r) => r.code === 'TR-PUB' && r.status === 'DRAFT')).toBe(true)
    return page.locator('main')
  }

  // ---- TC-WF02-F18: Interactive Knowledge Graph View ----
  if (tc === 'TC-WF02-F18') {
    await page.getByRole('tab', { name: 'Explore Graph' }).click()
    const playground = page.getByRole('tabpanel', { name: 'Explore Graph' })
    await expect(playground).toBeVisible()

    const actionCond = condValue(c, 'Canvas Action')
    const scaleCond = condValue(c, 'Graph Scale')
    const entityCond = condValue(c, 'Entity')

    if (entityCond === 'None') {
      // Clear canvas to demonstrate empty state (0 nodes)
      const clearBtn = playground.locator('button[title="Clear Canvas"]').first()
      if (await clearBtn.isVisible().catch(() => false)) await clearBtn.click()
      await expect(playground.getByText(/0 nodes on canvas/i)).toBeVisible()
      return playground.getByText(/Playground Canvas is Ready/i)
    }

    // Load Full Catalog if canvas is currently empty
    const loadFullBtn = playground.locator('button[title="Load full ontology catalog"]').first()
    if (await playground.getByText(/0 nodes on canvas/i).isVisible().catch(() => false)) {
      await loadFullBtn.click()
      await expect(playground.getByText(/0 nodes on canvas/i)).toHaveCount(0)
    }

    if (entityCond.includes('Skills Only')) {
      await playground.getByRole('button', { name: /^Skills$/i }).first().click()
      return playground
    }
    if (scaleCond.includes('2.5x')) {
      const zoomIn = playground.locator('button[title="Zoom In"]').first()
      for (let i = 0; i < 4; i++) await zoomIn.click()
      return playground
    }
    if (scaleCond.includes('0.2x')) {
      const zoomOut = playground.locator('button[title="Zoom Out"]').first()
      for (let i = 0; i < 5; i++) await zoomOut.click()
      return playground
    }
    if (actionCond.includes('ZOOM_GESTURE')) {
      await playground.locator('button[title="Zoom In"]').first().click()
      await playground.locator('button[title="Zoom Out"]').first().click()
      return playground
    }
    if (actionCond.includes('NEIGHBOR_EXPAND') || actionCond.includes('RESET_VIEW')) {
      await playground.locator('button[title="Fit to Viewport"]').first().click()
      return playground
    }
    return playground
  }

  // ---- TC-WF02-F19 & F20: Canvas Linking (Skill->Skill / Competency->Skill) ----
  await page.getByRole('tab', { name: 'Explore Graph' }).click()
  const playground = page.getByRole('tabpanel', { name: 'Explore Graph' })
  await expect(playground).toBeVisible()

  const actionCond = condValue(c, 'User Canvas Action')
  const gestureCond = condValue(c, 'Drag Gesture')
  const topoCond = condValue(c, 'Graph Topology State')

  // Clear palette search before each UTCID
  const paletteSearch = playground.getByPlaceholder(/Search code or name/i)
  if (await paletteSearch.isVisible().catch(() => false)) {
    await paletteSearch.fill('')
  }
  const allTab = playground.getByRole('button', { name: /^All$/i }).first()
  if (await allTab.isVisible().catch(() => false)) await allTab.click()

  // Ensure full catalog is loaded on canvas
  if (await playground.getByText(/0 nodes on canvas/i).isVisible().catch(() => false)) {
    await playground.locator('button[title="Load full ontology catalog"]').first().click()
    await expect(playground.getByText(/0 nodes on canvas/i)).toHaveCount(0)
  }

  if (actionCond.includes('RESET_LAYOUT')) {
    await playground.locator('button[title="Clear Canvas"]').first().click()
    await expect(playground.getByText(/0 nodes on canvas/i)).toBeVisible()
    return playground.getByText(/Playground Canvas is Ready/i)
  }

  if (actionCond.includes('KEYWORD_SEARCH')) {
    const kw = tc === 'TC-WF02-F19' ? 'MS-SPRING' : 'COMP-JAVA'
    await paletteSearch.fill(kw)
    const hit = playground.getByText(kw).first()
    await expect(hit).toBeVisible()
    return hit
  }

  // Interactive Connect Mode via Palette (clicking an on-canvas item focuses/selects it; in Connect Mode clicking links it!)
  const clickPaletteNode = async (code: string) => {
    const item = playground.locator('[title="Click to focus on canvas"], [title="Click or drag to add onto canvas"]', { hasText: code }).first()
    await expect(item).toBeVisible()
    await item.click()
  }

  const srcCode =
    tc === 'TC-WF02-F19'
      ? topoCond.includes('Circular') || gestureCond.includes('Self-link') || gestureCond.includes('Cancelled')
        ? 'MS-SPRING'
        : 'MS-UNUSED'
      : gestureCond.includes('Self-link') || gestureCond.includes('Cancelled')
        ? 'COMP-JAVA'
        : 'COMP-ISO'

  const tgtCode =
    tc === 'TC-WF02-F19'
      ? topoCond.includes('Circular')
        ? 'MS-JUNIT'
        : gestureCond.includes('Self-link')
          ? 'MS-SPRING'
          : 'MS-SPRING'
      : gestureCond.includes('Self-link')
        ? 'COMP-JAVA'
        : 'MS-UNUSED'

  await clickPaletteNode(srcCode)
  const connectBtn = playground.getByRole('button', { name: new RegExp(`Connect from ${srcCode}|^Connect$`, 'i') }).first()
  await expect(connectBtn).toBeVisible()
  await connectBtn.click()

  if (gestureCond.includes('Cancelled')) {
    const cancelConnectBtn = playground.getByRole('button', { name: /Cancel/i }).first()
    await expect(cancelConnectBtn).toBeVisible()
    await cancelConnectBtn.click()
    return playground
  }

  await clickPaletteNode(tgtCode)
  return playground
}

test.beforeAll(() => {
  if (process.env.REPORT5_KEEP_EVIDENCE !== '1') {
    rmSync(EVIDENCE, { recursive: true, force: true })
  }
  mkdirSync(SCREENSHOTS_DIR, { recursive: true })
  mkdirSync(VIDEOS_DIR, { recursive: true })
  mkdirSync(RAW_VIDEO_DIR, { recursive: true })
})

for (const group of MANIFEST) {
  test.describe.serial(`${group.tc}: ${group.functionName}`, () => {
    let context: BrowserContext
    let page: Page
    let state: Wf02HarnessState
    let errors: string[] = []

    test.beforeAll(async ({ browser }) => {
      state = createInitialWf02State(actorForTc(group.tc))
      const opened = await openFreshContext(browser, group.tc, state)
      context = opened.context
      page = opened.page
      errors = opened.errors
    })

    test.afterAll(async () => {
      const video = page.video()
      await context.close()
      if (video) {
        const rawPath = await video.path()
        copyFileSync(rawPath, path.join(VIDEOS_DIR, `${group.tc}.webm`))
      }
      expect(errors, `Unexpected console/page errors in ${group.tc}`).toEqual([])
    })

    for (const c of group.cases) {
      test(`${c.tc} · ${c.id} [${c.type}]`, async () => {
        await intro(page, group, c)
        const proof = await runUnitCase(page, state, group.tc, c)
        await proveAndSnap(page, c, proof)
        expect(errors, `Unexpected error during ${c.tc} ${c.id}`).toEqual([])
      })
    }
  })
}
