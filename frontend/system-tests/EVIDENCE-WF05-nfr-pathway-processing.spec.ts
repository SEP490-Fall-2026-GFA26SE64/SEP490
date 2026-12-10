import { expect, test, type Page } from '@playwright/test'
import {
  base, command, expert, fixture, read, readRole, requests, review, savedPathway, selection, signIn,
  type Attempt, type Learner,
} from './support/report5Wf05'

function summary(values: number[]) {
  if (values.length === 0) return { count: 0, medianMs: null, p95Ms: null }
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return { count: sorted.length, medianMs: sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
    p95Ms: sorted[Math.ceil(0.95 * sorted.length) - 1] }
}

async function prepareRequest(page: Page, learner: Learner) {
  await signIn(page, learner)
  const role = await readRole(page, learner.role)
  const level = role.levels.find(item => item.name === learner.level)
  expect(level, 'published level for the timing run').toBeDefined()
  const before = await read<{ selection: { selectionId: string } | null }>(page, selection)
  const chosen = await command(page, 'PUT', selection, {
    roleId: role.id, levelId: level!.id, expectedCurrentSelectionId: before.selection?.selectionId ?? null,
  })
  expect(chosen.status(), await chosen.text()).toBe(200)
  const target = await chosen.json() as { selectionId: string; revision: number }
  const query = new URLSearchParams({ roleId: role.id, levelId: level!.id })
  const preview = '/api/v1/employee/role-gaps?' + query
  const current = await read<{ baselineRequired: boolean; inputHash: string }>(page, preview)
  if (current.baselineRequired) {
    const response = await command(page, 'POST', base, { purpose: 'BASELINE', expectedSelectionId: target.selectionId,
      expectedSelectionRevision: target.revision })
    expect(response.status(), await response.text()).toBe(200)
    let paper = await response.json() as Attempt
    const targetGroup = paper.groups.find(group => group.requirement.skillId === fixture.certificateTarget!.skillId &&
      group.requirement.knowledgeLevel === fixture.certificateTarget!.knowledgeLevel)
    expect(targetGroup, 'certificate scope on the Baseline').toBeDefined()
    for (const question of paper.questions.filter(item => item.groupId !== targetGroup!.id)) {
      const correct = fixture.answers![question.itemVersionId]
      expect(correct, 'answer in the synthetic question bank').toBeDefined()
      const answered = await command(page, 'POST', base + '/' + paper.attemptId + '/answers', {
        expectedRevision: paper.revision, position: question.position, itemVersionId: question.itemVersionId,
        selectedOptionId: correct,
      })
      expect(answered.status(), await answered.text()).toBe(200)
      paper = await answered.json() as Attempt
    }
    const submitted = await command(page, 'POST', base + '/' + paper.attemptId + '/submit', { expectedRevision: paper.revision })
    expect(submitted.status(), await submitted.text()).toBe(200)
  }
  const gaps = await read<{ baselineRequired: boolean; inputHash: string }>(page, preview)
  expect(gaps.baselineRequired).toBe(false)
  return { roleId: role.id, levelId: level!.id, expectedSelectionId: target.selectionId,
    expectedSelectionRevision: target.revision, expectedInputHash: gaps.inputHash }
}

test('TC-WF05-NFR01 Measure acceptance to persisted generation and evidence update', async ({ page, context, baseURL }, info) => {
  test.setTimeout(720_000)
  const learners = Array.from({ length: 6 }, (_, index) => fixture.learners['nfr-' + index])
  test.skip(learners.some(learner => !learner) || !fixture.answers || !fixture.certificateTarget,
    'Needs six independent learners, synthetic answers and a certificate scope (one practice run, five samples)')
  expect(new Set(learners.map(learner => learner.email.trim().toLowerCase())).size, 'six independent learners').toBe(6)
  const expertPage = await (await context.browser()!.newContext({ baseURL })).newPage()
  expertPage.setDefaultTimeout(30_000)
  const rows: { sample: number; warmup: boolean; requestId?: string; generationMs?: number; generatedRevision?: number;
    generatedHash?: string; submissionId?: string; evidenceId?: string | null; updateMs?: number; updateUpperBoundMs?: number;
    savedRevision?: number; savedHash?: string; error?: string }[] = []
  try {
    await signIn(expertPage, expert)
    for (const [index, learner] of learners.entries()) {
      const row: (typeof rows)[number] = { sample: index, warmup: index === 0 }
      rows.push(row)
      try {
        const input = await prepareRequest(page, learner)
        const response = await command(page, 'POST', requests, input)
        const acceptedAt = performance.now()
        expect(response.status(), await response.text()).toBe(202)
        const { requestId } = await response.json() as { requestId: string }
        row.requestId = requestId
        const pending = await savedPathway(page, requestId, view => view.generationStatus === 'SUCCEEDED' && view.reviewStatus === 'AWAITING_EXPERT_REVIEW')
        row.generationMs = performance.now() - acceptedAt
        row.generatedRevision = pending.revision
        row.generatedHash = pending.contentHash
        const confirmation = await command(expertPage, 'POST', review + '/' + requestId + '/confirmation', {
          revision: pending.revision, contentHash: pending.contentHash,
        })
        expect(confirmation.status(), await confirmation.text()).toBe(200)
        const approved = await savedPathway(page, pending.requestId, view => view.reviewStatus === 'APPROVED')
        const step = approved.steps.find(item => item.certificate && item.state !== 'FULFILLED' &&
          item.requirement.skillId === fixture.certificateTarget!.skillId &&
          item.requirement.knowledgeLevel === fixture.certificateTarget!.knowledgeLevel)
        expect(step, 'valid unresolved certificate requirement').toBeDefined()
        const submitted = await command(page, 'POST', '/api/v1/employee/pathways/' + requestId + '/certificate-submissions', {
          expected: { revision: approved.revision, contentHash: approved.contentHash, stepId: step!.id },
          link: 'https://example.test/wf05/nfr/' + index,
        })
        expect(submitted.status(), await submitted.text()).toBe(201)
        const submission = await submitted.json() as { id: string; revision: number; status: string }
        expect(submission.status).toBe('PENDING')
        row.submissionId = submission.id
        const sentAt = performance.now()
        const accepted = await command(expertPage, 'POST', '/api/v1/expert/certificate-submissions/' + submission.id + '/decision', {
          expectedRevision: submission.revision, decision: 'APPROVED', reason: '',
        })
        const decisionAcceptedAt = performance.now()
        expect(accepted.status(), await accepted.text()).toBe(200)
        const updated = await savedPathway(page, pending.requestId, view =>
          view.steps.some(item => item.id === step!.id && item.state === 'FULFILLED' && item.fulfilledEvidenceId !== null))
        const observedAt = performance.now()
        row.updateMs = observedAt - decisionAcceptedAt
        row.updateUpperBoundMs = observedAt - sentAt
        row.savedRevision = updated.revision
        row.savedHash = updated.contentHash
        row.evidenceId = updated.steps.find(item => item.id === step!.id)!.fulfilledEvidenceId
      } catch (error) {
        row.error = error instanceof Error ? error.message : String(error)
      }
    }
    expect(rows.filter(row => row.error).map(row => ({ sample: row.sample, error: row.error }))).toEqual([])
    expect(rows.filter(row => !row.warmup && row.updateMs !== undefined)).toHaveLength(5)
  } finally {
    const measured = rows.filter(row => !row.warmup)
    await info.attach('pathway-processing-measurements', { contentType: 'application/json', body: JSON.stringify({
      baseURL, date: new Date().toISOString(), pollIntervalMs: 250, workerQueueIncluded: true, rows,
      generation: summary(measured.flatMap(row => row.generationMs ?? [])),
      evidenceUpdate: summary(measured.flatMap(row => row.updateMs ?? [])),
      evidenceUpdateIncludingDecisionRequest: summary(measured.flatMap(row => row.updateUpperBoundMs ?? [])),
      failures: measured.filter(row => row.error).length,
    }, null, 2) })
    await expertPage.context().close()
  }
})
