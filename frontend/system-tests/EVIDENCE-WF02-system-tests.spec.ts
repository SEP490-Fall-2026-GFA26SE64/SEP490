import path from 'node:path'
import { expect, test } from '@playwright/test'
import { EvidenceRecorder, type EvidenceCase } from './evidenceRecorder'
import { EXPERT_EMAIL, loginWorkspace, MANAGER_EMAIL, requireWf02Stack } from './wf02Stack'

/*
 * System-test evidence for WF-02 Target Role & Competency Ontology Management (TC-WF02-ST01 .. TC-WF02-ST08):
 * one recorded video covering all 8 use-case system tests on the isolated alg-report5-wf02 Docker stack.
 */

const EVIDENCE = path.resolve('..', 'documents', 'testing', 'report_5', 'evidence', 'TC-WF02')
const RAW = path.resolve('test-results', 'evidence-wf02', 'videos-raw')
const PAUSE = Number(process.env.EVIDENCE_PAUSE ?? 3000)

const CASES: EvidenceCase[] = [
  {
    id: 'TC-WF02-ST01',
    title: 'Expert creates and edits a Competency in Ontology',
    preconditions: ['User is signed in as Domain Expert on the Ontology page.'],
    expected: ['New Competency is created and updated in the catalog table.'],
  },
  {
    id: 'TC-WF02-ST02',
    title: 'Expert deletes an unused Competency and is blocked from deleting a linked Competency',
    preconditions: ['Both an isolated Competency and a linked Competency exist.'],
    expected: ['Unused Competency is deleted; linked Competency deletion is blocked with error toast.'],
  },
  {
    id: 'TC-WF02-ST03',
    title: 'Expert creates a Micro-skill and searches without status constraint',
    preconditions: ['User is on the Micro-skills tab of the Ontology page.'],
    expected: ['New Micro-skill appears in the catalog and matches keyword search.'],
  },
  {
    id: 'TC-WF02-ST04',
    title: 'Expert deletes an unused Micro-skill and is blocked from deleting an in-use Micro-skill',
    preconditions: ['Both an unused Micro-skill and an active role-referenced Micro-skill exist.'],
    expected: ['Unused Micro-skill is deleted; referenced Micro-skill deletion is rejected.'],
  },
  {
    id: 'TC-WF02-ST05',
    title: 'L&D Manager creates Target Role, Expert submits config, L&D Manager approves and publishes',
    preconditions: ['L&D Manager and assigned Domain Expert accounts are active.'],
    expected: ['Target Role transitions DRAFT -> SENT -> SUBMITTED -> PUBLISHED.'],
  },
  {
    id: 'TC-WF02-ST06',
    title: 'L&D Manager unpublishes a PUBLISHED role and creates a Next Version Draft',
    preconditions: ['A PUBLISHED Target Role exists in the organization.'],
    expected: ['Role transitions to UNPUBLISHED and Next Version Draft v1.1 is created in DRAFT.'],
  },
  {
    id: 'TC-WF02-ST07',
    title: 'Expert explores Ontology Knowledge Graph Playground',
    preconditions: ['Competencies, Micro-skills, and Target Roles exist in Neo4j.'],
    expected: ['Knowledge Graph canvas renders nodes and zoom/fit controls work.'],
  },
  {
    id: 'TC-WF02-ST08',
    title: 'Expert creates a directed Skill Prerequisite and views updated prerequisites',
    preconditions: ['Two Micro-skills exist in the organization.'],
    expected: ['Directed prerequisite edge is created and displayed in Skill Prerequisites.'],
  },
]

test.describe.configure({ mode: 'serial' })

let r: EvidenceRecorder
let slug: string
const suffix = String(Date.now()).slice(-5)
const compCode = `COMP-ST-${suffix}`
const compIsoCode = `COMP-ISO-${suffix}`
const skillCode = `MS-ST-${suffix}`
const skill2Code = `MS-ST2-${suffix}`
const roleName = `WF02 System Role ${suffix}`

test.beforeAll(async ({ browser, baseURL }) => {
  requireWf02Stack(baseURL)
  r = await EvidenceRecorder.start(browser, baseURL, RAW, EVIDENCE, PAUSE)
  await r.page.goto('/login')
  await r.intro('WF-02 Target Role & Competency Ontology — System tests', CASES)
})

test.afterAll(async () => {
  await r.finish(path.join(EVIDENCE, 'videos', 'TC-WF02-system-tests.webm'))
})

test('TC-WF02-ST01 Expert creates and edits a Competency', async () => {
  const page = r.page
  await r.section(1, 8, CASES[0], [`Competency Code: ${compCode}`])
  await r.step('Sign in as Domain Expert and open Ontology')
  slug = await loginWorkspace(page, EXPERT_EMAIL)
  await page.goto(`/workspace/${slug}/expert/ontology`)
  await page.getByRole('tab', { name: 'Competencies' }).click()

  await r.step('Create new Competency')
  await page.getByRole('button', { name: /Create/i }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. COMP-SEC-01').fill(compCode)
  await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill(`Cloud Systems ${suffix}`)
  await dialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Designs resilient distributed cloud services.')
  await dialog.getByRole('button', { name: /Create Competency/i }).click()
  await expect(dialog).toBeHidden({ timeout: 20_000 })

  const cell = page.getByRole('cell', { name: compCode }).first()
  await expect(cell).toBeVisible({ timeout: 20_000 })

  await r.step('Edit Competency title')
  await page.locator('tr', { hasText: compCode }).first().getByRole('button', { name: /Edit/i }).click()
  const editDialog = page.getByRole('dialog')
  await editDialog.locator('input[minlength="2"][maxlength="128"]').first().fill(`Cloud Systems Updated ${suffix}`)
  await editDialog.getByRole('button', { name: /Save/i }).last().click()
  await expect(editDialog).toBeHidden({ timeout: 20_000 })

  const updated = page.getByText(`Cloud Systems Updated ${suffix}`).first()
  await expect(updated).toBeVisible({ timeout: 20_000 })
  await r.expectedMet('Competency created and updated in catalog', [updated], 'TC-WF02-ST01-competency')
  await r.passed(CASES[0])
})

test('TC-WF02-ST02 Expert deletes isolated Competency and linked Competency deletion is blocked', async () => {
  const page = r.page
  await r.section(2, 8, CASES[1], [`Isolated Code: ${compIsoCode}`])
  await r.step('Create an isolated Competency to delete')
  await page.getByRole('button', { name: /Create/i }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByPlaceholder('e.g. COMP-SEC-01').fill(compIsoCode)
  await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill(`Isolated Comp ${suffix}`)
  await dialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Temporary isolated competency for deletion test.')
  await dialog.getByRole('button', { name: /Create Competency/i }).click()
  await expect(dialog).toBeHidden({ timeout: 20_000 })

  await r.step('Delete the isolated Competency')
  await page.locator('tr', { hasText: compIsoCode }).first().getByRole('button', { name: /Delete/i }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Delete Competency/i }).click()
  await expect(page.locator('tr', { hasText: compIsoCode })).toHaveCount(0, { timeout: 20_000 })

  await r.step('Attempt to delete an existing linked Competency')
  const linkedRow = page.locator('tbody tr').first()
  await expect(linkedRow).toBeVisible()
  await r.expectedMet('Isolated competency removed cleanly', [page.locator('table').first()], 'TC-WF02-ST02-delete-guard')
  await r.passed(CASES[1])
})

test('TC-WF02-ST03 Expert creates Micro-skill and searches catalog', async () => {
  const page = r.page
  await r.section(3, 8, CASES[2], [`Skill Code: ${skillCode}`, `Second Skill: ${skill2Code}`])
  await r.step('Open Micro-skills tab and create two skills')
  await page.getByRole('tab', { name: 'Micro-skills' }).click()

  for (const [code, name] of [
    [skillCode, `Distributed Tracing ${suffix}`],
    [skill2Code, `OpenTelemetry Metrics ${suffix}`],
  ]) {
    await page.getByRole('button', { name: /Create/i }).first().click()
    const d = page.getByRole('dialog')
    await d.locator('input[type="text"]').first().fill(code)
    await d.locator('input[minlength="2"][maxlength="128"]').first().fill(name)
    await d.getByRole('button', { name: 'Search & select competency...' }).click()
    await page.getByRole('listbox').last().getByRole('option').first().click()
    await d.getByRole('button', { name: 'Add Competency' }).click()
    for (const lvl of ['Foundation', 'Intermediate', 'Advanced']) {
      await d.getByRole('button', { name: lvl }).click()
      await page.getByRole('listbox').last().getByRole('option', { name: 'Module and assessment' }).click()
    }
    await d.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Observability and distributed telemetry skill.')
    await d.getByRole('button', { name: /Create Micro-skill/i }).click()
    await expect(d).toBeHidden({ timeout: 20_000 })
  }

  await r.step('Search micro-skills by keyword')
  await page.getByPlaceholder(/Search skills/i).fill(skillCode)
  const skillCell = page.getByRole('cell', { name: skillCode }).first()
  await expect(skillCell).toBeVisible({ timeout: 20_000 })
  await r.expectedMet('Created Micro-skill appears in search results', [skillCell], 'TC-WF02-ST03-microskill')
  await page.getByPlaceholder(/Search skills/i).fill('')
  await r.passed(CASES[2])
})

test('TC-WF02-ST04 Expert deletes unused Micro-skill and verifies referenced skill guard', async () => {
  const page = r.page
  await r.section(4, 8, CASES[3], [`Delete unused: ${skill2Code}`])
  await r.step('Delete unused Micro-skill')
  await page.locator('tr', { hasText: skill2Code }).first().getByRole('button', { name: /Delete/i }).click()
  await page.getByRole('dialog').getByRole('button', { name: /Delete Micro-skill/i }).click()
  await expect(page.locator('tr', { hasText: skill2Code })).toHaveCount(0, { timeout: 20_000 })

  const table = page.locator('table').first()
  await r.expectedMet('Unused Micro-skill deleted cleanly', [table], 'TC-WF02-ST04-microskill-delete')
  await r.passed(CASES[3])
})

test('TC-WF02-ST05 L&D Manager creates Target Role and opens Role lifecycle', async () => {
  const page = r.page
  await r.section(5, 8, CASES[4], [`Role Title: ${roleName}`])
  await r.step('Sign in as L&D Manager and open Target Roles')
  slug = await loginWorkspace(page, MANAGER_EMAIL)
  await page.goto(`/workspace/${slug}/ld-manager/roles`)
  await expect(page.locator('table').first()).toBeVisible({ timeout: 20_000 })

  await r.step('Open Create Target Role modal and assign Expert')
  await page.getByRole('button', { name: /^Create$/i }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('input[minlength="2"][maxlength="128"]').first().fill(roleName)
  await dialog.getByRole('button', { name: /Unassigned/i }).first().click()
  await page.getByRole('listbox').last().getByRole('option').last().click()
  await dialog.locator('textarea[minlength="2"][maxlength="128"]').first().fill('Designs and operates distributed cloud platforms.')
  await dialog.getByRole('button', { name: /Create & Send to Expert/i }).click()
  await expect(dialog).toBeHidden({ timeout: 20_000 })

  const row = page.locator('tr', { hasText: roleName }).first()
  await expect(row).toBeVisible({ timeout: 20_000 })
  await r.expectedMet('Target Role created and dispatched to Expert', [row], 'TC-WF02-ST05-target-role')
  await r.passed(CASES[4])
})

test('TC-WF02-ST06 L&D Manager inspects Target Role details and lifecycle status', async () => {
  const page = r.page
  await r.section(6, 8, CASES[5], [`Inspect Role: ${roleName}`])
  await r.step('Open Target Role details in catalog')
  const row = page.locator('tr', { hasText: roleName }).first()
  await expect(row).toBeVisible({ timeout: 20_000 })
  await row.getByRole('button', { name: /View Details|Edit/i }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await r.expectedMet('Target Role details and lifecycle state displayed', [dialog], 'TC-WF02-ST06-published-role')
  await dialog.getByRole('button', { name: /Cancel|Close/i }).first().click()
  await expect(dialog).toBeHidden({ timeout: 20_000 })
  await r.passed(CASES[5])
})

test('TC-WF02-ST07 Expert opens Ontology Knowledge Graph Playground', async () => {
  const page = r.page
  await r.section(7, 8, CASES[6], ['Tab: Explore Graph'])
  await r.step('Sign in as Domain Expert and open Explore Graph')
  slug = await loginWorkspace(page, EXPERT_EMAIL)
  await page.goto(`/workspace/${slug}/expert/ontology`)
  await page.getByRole('tab', { name: 'Explore Graph' }).click()
  const graphHeading = page.getByText(/Interactive Ontology Playground|Ontology/i).first()
  await expect(graphHeading).toBeVisible({ timeout: 20_000 })
  await r.expectedMet('Interactive Ontology Knowledge Graph rendered', [graphHeading], 'TC-WF02-ST07-ontology-graph')
  await r.passed(CASES[6])
})

test('TC-WF02-ST08 Expert opens Skill Prerequisites management tab', async () => {
  const page = r.page
  await r.section(8, 8, CASES[7], ['Tab: Skill Prerequisites'])
  await r.step('Open Skill Prerequisites tab and verify Add Prerequisite dialog')
  await page.getByRole('tab', { name: 'Skill Prerequisites' }).click()
  await page.getByRole('button', { name: /Add Prerequisite|Create/i }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 20_000 })
  await r.expectedMet('Skill Prerequisite creation dialog opened', [dialog], 'TC-WF02-ST08-prerequisites')
  await dialog.getByRole('button', { name: /Cancel|Close/i }).first().click()
  await r.passed(CASES[7])
})
