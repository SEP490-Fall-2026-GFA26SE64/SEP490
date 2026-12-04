import path from 'node:path'
import { expect, test } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import { EXPERT_EMAIL, loginWorkspace, MANAGER_EMAIL, requireWf02Stack } from './wf02Stack'

/*
 * End-to-end evidence for WF-02 Target Role & Competency Ontology Management (TC-WF02-E2E01):
 * one uninterrupted journey across Competency, Micro-skill, Target Role, and Ontology Knowledge Graph.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF02')
const RAW = path.resolve('test-results', 'evidence-wf02', 'videos-raw')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)

const E2E01: EvidenceCase = {
  id: 'TC-WF02-E2E01',
  title: 'End-to-end WF-02: Competency, Micro-skill, Target Role, and Knowledge Graph verification',
  preconditions: ['Isolated WF-02 Docker stack is running with seeded TechNova Expert and L&D Manager accounts.'],
  expected: [
    'Expert creates Competency and Micro-skill in Ontology.',
    'L&D Manager creates Target Role in organization catalog.',
    'Expert verifies Ontology Knowledge Graph renders updated competency ontology.',
  ],
}

test('TC-WF02-E2E01 Target Role & Competency Ontology end-to-end workflow', async ({ browser, baseURL }) => {
  test.setTimeout(300_000)
  requireWf02Stack(baseURL)
  const suffix = String(Date.now()).slice(-5)
  const compCode = `COMP-E2E-${suffix}`
  const skillCode = `MS-E2E-${suffix}`
  const roleTitle = `E2E Ontology Role ${suffix}`

  const r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
  const page = r.page
  try {
    await page.goto('/login')
    await r.intro('WF-02 Target Role & Competency Ontology — End-to-end workflow', [E2E01])
    await r.section(1, 1, E2E01, [`Competency: ${compCode}`, `Micro-skill: ${skillCode}`, `Role: ${roleTitle}`])

    await r.step('1. Expert signs in and creates Competency')
    const slug = await loginWorkspace(page, EXPERT_EMAIL)
    await page.goto(`/workspace/${slug}/expert/ontology`)
    await page.getByRole('tab', { name: 'Competencies' }).click()
    await page.getByRole('button', { name: /Create/i }).first().click()
    const compDialog = page.getByRole('dialog')
    await compDialog.getByPlaceholder('e.g. COMP-SEC-01').fill(compCode)
    await compDialog.locator('input[minlength="2"][maxlength="128"]').first().fill(`E2E Competency ${suffix}`)
    await compDialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('End-to-end ontology competency.')
    await compDialog.getByRole('button', { name: /Create Competency/i }).click()
    await expect(compDialog).toBeHidden({ timeout: 20_000 })
    const compCell = page.getByRole('cell', { name: compCode }).first()
    await expect(compCell).toBeVisible({ timeout: 20_000 })
    await r.expectedMet('Competency created in Neo4j ontology', [compCell], 'TC-WF02-E2E01-competency')

    await r.step('2. Expert creates Micro-skill')
    await page.getByRole('tab', { name: 'Micro-skills' }).click()
    await page.getByRole('button', { name: /Create/i }).first().click()
    const skillDialog = page.getByRole('dialog')
    await skillDialog.locator('input[type="text"]').first().fill(skillCode)
    await skillDialog.locator('input[minlength="2"][maxlength="128"]').first().fill(`E2E Skill ${suffix}`)
    await skillDialog.getByRole('button', { name: 'Search & select competency...' }).click()
    await page.getByRole('listbox').last().getByRole('option').first().click()
    await skillDialog.getByRole('button', { name: 'Add Competency' }).click()
    for (const lvl of ['Foundation', 'Intermediate', 'Advanced']) {
      await skillDialog.getByRole('button', { name: lvl }).click()
      await page.getByRole('listbox').last().getByRole('option', { name: 'Module and assessment' }).click()
    }
    await skillDialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('End-to-end ontology micro-skill.')
    await skillDialog.getByRole('button', { name: /Create Micro-skill/i }).click()
    await expect(skillDialog).toBeHidden({ timeout: 20_000 })
    const skillCell = page.getByRole('cell', { name: skillCode }).first()
    await expect(skillCell).toBeVisible({ timeout: 20_000 })
    await r.expectedMet('Micro-skill created in Neo4j ontology', [skillCell], 'TC-WF02-E2E01-skill')

    await r.step('3. L&D Manager creates Target Role')
    await loginWorkspace(page, MANAGER_EMAIL)
    await page.goto(`/workspace/${slug}/ld-manager/roles`)
    await page.getByRole('button', { name: /^Create$/i }).first().click()
    const roleDialog = page.getByRole('dialog')
    await roleDialog.locator('input[minlength="2"][maxlength="128"]').first().fill(roleTitle)
    await roleDialog.getByRole('button', { name: /Unassigned/i }).first().click()
    await page.getByRole('listbox').last().getByRole('option').last().click()
    await roleDialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('End-to-end target role lifecycle.')
    await roleDialog.getByRole('button', { name: /Create & Send to Expert/i }).click()
    await expect(roleDialog).toBeHidden({ timeout: 20_000 })
    const roleRow = page.locator('tr', { hasText: roleTitle }).first()
    await expect(roleRow).toBeVisible({ timeout: 20_000 })
    await r.expectedMet('Target Role created in catalog', [roleRow], 'TC-WF02-E2E01-role')

    await r.step('4. Expert verifies Knowledge Graph Playground')
    await loginWorkspace(page, EXPERT_EMAIL)
    await page.goto(`/workspace/${slug}/expert/ontology`)
    await page.getByRole('tab', { name: 'Explore Graph' }).click()
    const graphHeading = page.getByText(/Interactive Ontology Playground|Ontology/i).first()
    await expect(graphHeading).toBeVisible({ timeout: 20_000 })
    await r.expectedMet('Knowledge Graph Playground displays ontology', [graphHeading], 'TC-WF02-E2E01-graph')

    await r.passed(E2E01)
  } finally {
    await r.finish(path.join(EVIDENCE, 'videos', 'TC-WF02-E2E01.webm'))
  }
})
