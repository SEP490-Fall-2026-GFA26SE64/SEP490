import os from 'node:os'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test'
import { PASSWORD, requireStack, sql } from './wf0304Stack'

/*
 * TC-WF03-NFR01 (NFR-P03 Performance — concurrent learning). On the isolated alg-report5-an stack, one Lotus Digital
 * learner runs two workloads through the public API — each alone first, then both at the same time:
 *   P — concurrent module-progress saves (PUT /module-management/learning/{module}/lessons/{lesson}/progress);
 *   A — concurrent assessment-answer submissions (POST /employee/baseline-attempts/{attempt}/answers): per question
 *       3 duplicate retries sharing one Idempotency-Key + 2 competing answers with other keys, then 3 concurrent
 *       duplicate submits.
 * It reports timings and failures and reconciles accepted writes with PostgreSQL (no duplicate business records).
 * No latency threshold is committed, so timings are reported as observed; the test fails on 5xx/network errors,
 * on more than one accepted write per question, or on duplicate rows.
 */

const OUT = path.resolve('..', 'documents', 'testing', 'report_5', 'An', 'NFRs')
/** Seeded Lotus Digital learner with a finalized baseline (a retake has a cooldown, so each run may use another learner). */
const EMPLOYEE = process.env.NFR_LEARNER ?? 'bao.ho@lotus-digital.example.com'
const PROGRESS_ROUNDS = 20
const POOL = 12
const DUPLICATES = 3
const COMPETITORS = 2

type Sample = { op: string; status: number; ms: number; code?: string }
type Item = { position: number; itemVersionId: string; options: { id: string }[]; selectedOptionId: string | null }
type Attempt = { attemptId: string; revision: number; state: string; questions: Item[]; target: { selectionId: string; selectionRevision: number }; previousAttemptId: string | null }

const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.max(0, Math.ceil(p * sorted.length) - 1))]
const round = (value: number) => Math.round(value * 10) / 10
const version = (command: string, args: string[]) => { try { return execFileSync(command, args, { encoding: 'utf8' }).trim().split('\n')[0] } catch { return 'unknown' } }
const quote = (value: string) => `'${value.replace(/'/g, "''")}'`

async function timed(samples: Sample[], op: string, send: () => Promise<APIResponse>) {
  const start = performance.now()
  let response: APIResponse | undefined
  try { response = await send() } catch { samples.push({ op, status: 0, ms: performance.now() - start }); return { status: 0, body: null as unknown } }
  const ms = performance.now() - start
  const text = await response.text()
  let body: unknown = null
  try { body = JSON.parse(text) } catch { body = text }
  samples.push({ op, status: response.status(), ms, code: (body as { code?: string } | null)?.code })
  return { status: response.status(), body }
}

/** Runs the tasks with at most `size` requests in flight. */
async function pool<T>(size: number, tasks: (() => Promise<T>)[]) {
  const results: T[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(size, tasks.length) }, async () => {
    while (next < tasks.length) { const i = next++; results[i] = await tasks[i]() }
  }))
  return results
}

function summarize(samples: Sample[], op: string) {
  const rows = samples.filter(s => s.op === op)
  const sorted = rows.map(s => s.ms).sort((a, b) => a - b)
  return {
    operation: op, samples: rows.length,
    ok2xx: rows.filter(s => s.status >= 200 && s.status < 300).length,
    conflict409: rows.filter(s => s.status === 409).length,
    other4xx: rows.filter(s => s.status >= 400 && s.status < 500 && s.status !== 409).length,
    errors5xxOrNetwork: rows.filter(s => s.status === 0 || s.status >= 500).length,
    minMs: round(sorted[0] ?? 0), medianMs: round(percentile(sorted, 0.5) ?? 0), p95Ms: round(percentile(sorted, 0.95) ?? 0), maxMs: round(sorted.at(-1) ?? 0),
  }
}

async function signInLearner(request: APIRequestContext) {
  const csrf = await (await request.get('/api/v1/workspace-auth/csrf')).json() as { headerName: string; token: string }
  const headers = { [csrf.headerName]: csrf.token }
  const signed = await request.post('/api/v1/workspace-auth/sign-in', { headers, data: { email: EMPLOYEE, password: PASSWORD } })
  expect(signed.status()).toBe(200)
  const fresh = await (await request.get('/api/v1/workspace-auth/csrf')).json() as { headerName: string; token: string }
  return { [fresh.headerName]: fresh.token }
}

test('TC-WF03-NFR01 Concurrent module progress and assessment answers (NFR-P03)', async ({ request, baseURL }) => {
  requireStack(baseURL)
  test.setTimeout(300_000)
  const headers = await signInLearner(request)
  const samples: Sample[] = []
  const startedAt = new Date().toISOString()

  // ---- Preconditions (not timed): three learnable modules with one lesson each, and an in-progress baseline attempt.
  const catalog = await (await request.get('/api/v1/module-management/skills/modules')).json() as Record<string, { skillId: string; module: { moduleId: string; unavailableReason: string | null } }[]>
  const candidates = Object.values(catalog).flat().filter(entry => entry.module && !entry.module.unavailableReason)
  const lessons: { moduleId: string; lessonId: string; revision: number; duration: number }[] = []
  for (const entry of candidates) {
    if (lessons.length === 3) break
    await request.post(`/api/v1/module-management/skills/${entry.skillId}/modules/${entry.module.moduleId}/learning`, { headers })
    const view = await request.post(`/api/v1/module-management/learning/${entry.module.moduleId}/begin`, { headers })
    if (view.status() !== 200) continue
    const body = await view.json() as { revision: { number: number; payload: { content: { lessons: { id: string; durationSeconds: number }[] } } } }
    const lesson = body.revision.payload.content.lessons[0]
    if (lesson) lessons.push({ moduleId: entry.module.moduleId, lessonId: lesson.id, revision: body.revision.number, duration: lesson.durationSeconds })
  }
  expect(lessons.length, 'learnable modules for the learner').toBe(3)

  const history = await (await request.get('/api/v1/employee/baseline-attempts/history?page=0&size=20&purpose=BASELINE')).json() as Attempt[]
  const latest = [...history].sort((a, b) => String((b as unknown as { startedAt: string }).startedAt).localeCompare(String((a as unknown as { startedAt: string }).startedAt)))[0]
  expect(latest, 'a previous baseline attempt of the learner').toBeTruthy()
  const context = `/api/v1/employee/baseline-attempts/context?selectionId=${latest.target.selectionId}&selectionRevision=${latest.target.selectionRevision}&purpose=BASELINE`
  let attempt = await (await request.get(context)).json() as Attempt | null
  if (!attempt || attempt.state !== 'IN_PROGRESS') {
    const started = await request.post('/api/v1/employee/baseline-attempts', { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: {
      purpose: 'BASELINE', expectedSelectionId: latest.target.selectionId, expectedSelectionRevision: latest.target.selectionRevision,
      previousAttemptId: latest.state === 'FINALIZED' ? latest.attemptId : latest.previousAttemptId, stepId: null, moduleId: null, moduleRevision: null } })
    expect(started.status(), await started.text()).toBe(200)
    attempt = await started.json() as Attempt
  }
  const attemptId = attempt.attemptId
  const open = attempt.questions.filter(q => q.selectedOptionId === null)
  const answeredBefore = attempt.questions.length - open.length
  const revisionBefore = attempt.revision

  // Fresh read of the attempt: by id, falling back to the selection context (the by-id read can itself fail under load).
  const readAttempt = async (): Promise<Attempt> => {
    for (let i = 0; i < 5; i++) {
      for (const url of [`/api/v1/employee/baseline-attempts/${attemptId}`, context]) {
        const res = await request.get(url)
        const body = res.ok() ? await res.json().catch(() => null) as Attempt | null : null
        if (body && Array.isArray(body.questions) && body.attemptId === attemptId) return body
      }
      await new Promise(r => setTimeout(r, 500))
    }
    throw new Error(`attempt ${attemptId} could not be read`)
  }

  // ---- Workload P: concurrent progress saves (at most POOL in flight), `rounds` × 3 lessons. Op name carries the phase.
  const progressWorkload = async (phase: string, roundsCount: number) => {
    const tasks = Array.from({ length: roundsCount * lessons.length }, (_, i) => {
      const lesson = lessons[i % lessons.length]
      const position = Math.min(lesson.duration, 1 + Math.floor(i / lessons.length) * 2)
      return () => timed(samples, `${phase} · PUT lesson progress`, () => request.put(
        `/api/v1/module-management/learning/${lesson.moduleId}/lessons/${lesson.lessonId}/progress`,
        { headers, data: { revision: lesson.revision, positionSeconds: position, segmentStart: null, segmentEnd: null, reachedEnd: false, complete: false } }))
    })
    await pool(POOL, tasks)
  }

  // ---- Workload A: per open question, DUPLICATES retries (one key) + COMPETITORS answers (other keys) fired together.
  // A round in which no request is accepted is recorded and the question is then answered by one sequential request,
  // so the attempt stays consistent for the next rounds and the final submit.
  type Round = { phase: string; position: number; acceptedStates: number; ok: number; conflicts: number; failures: number; codes: string[]; recovered: boolean }
  const rounds: Round[] = []
  let revision = revisionBefore
  let cursor = 0
  const answerWorkload = async (phase: string, count: number) => {
    for (const item of open.slice(cursor, cursor + count)) {
      const key = randomUUID()
      const body = { expectedRevision: revision, position: item.position, itemVersionId: item.itemVersionId }
      const sends = [
        ...Array.from({ length: DUPLICATES }, () => () => timed(samples, `${phase} · POST answer`, () => request.post(`/api/v1/employee/baseline-attempts/${attemptId}/answers`,
          { headers: { ...headers, 'Idempotency-Key': key }, data: { ...body, selectedOptionId: item.options[0].id } }))),
        ...Array.from({ length: COMPETITORS }, (_, c) => () => timed(samples, `${phase} · POST answer`, () => request.post(`/api/v1/employee/baseline-attempts/${attemptId}/answers`,
          { headers: { ...headers, 'Idempotency-Key': randomUUID() }, data: { ...body, selectedOptionId: item.options[(c + 1) % item.options.length].id } }))),
      ]
      const results = await Promise.all(sends.map(send => send()))
      const accepted = new Set(results.filter(r => r.status === 200).map(r => (r.body as Attempt).revision))
      const round: Round = { phase, position: item.position, acceptedStates: accepted.size, ok: results.filter(r => r.status === 200).length,
        conflicts: results.filter(r => r.status === 409).length, failures: results.filter(r => r.status === 0 || r.status >= 500).length,
        codes: results.map(r => `${r.status}${(r.body as { code?: string } | null)?.code ? ' ' + (r.body as { code: string }).code : ''}`), recovered: false }
      if (accepted.size === 1) revision = [...accepted][0]
      else {
        const current = await readAttempt()
        revision = current.revision
        if (current.questions.find(q => q.position === item.position)?.selectedOptionId === null) {
          const retry = await request.post(`/api/v1/employee/baseline-attempts/${attemptId}/answers`, { headers: { ...headers, 'Idempotency-Key': randomUUID() },
            data: { expectedRevision: revision, position: item.position, itemVersionId: item.itemVersionId, selectedOptionId: item.options[0].id } })
          expect(retry.status(), `sequential retry of position ${item.position}`).toBe(200)
          revision = (await retry.json() as Attempt).revision
          round.recovered = true
        }
      }
      rounds.push(round)
    }
    cursor += count
  }

  // Phase 1 — progress only; Phase 2 — answers only; Phase 3 — both workloads at the same time.
  const isolated = Math.min(8, Math.floor(open.length / 3))
  await progressWorkload('P1 progress only', PROGRESS_ROUNDS)
  await answerWorkload('P2 answers only', isolated)
  await Promise.all([progressWorkload('P3 mixed', PROGRESS_ROUNDS), answerWorkload('P3 mixed', open.length - isolated)])
  const finalRevision = revision

  // ---- Concurrent duplicate submits (one key).
  const submitKey = randomUUID()
  const submits = await Promise.all(Array.from({ length: 3 }, () => timed(samples, 'Submit · POST submit', () =>
    request.post(`/api/v1/employee/baseline-attempts/${attemptId}/submit`, { headers: { ...headers, 'Idempotency-Key': submitKey }, data: { expectedRevision: finalRevision } }))))

  // ---- Reconciliation with PostgreSQL.
  const moduleList = lessons.map(l => quote(l.moduleId)).join(',')
  const learner = sql(`select learner_id from platform.learning_lesson_progress where module_id in (${moduleList}) and updated_at >= ${quote(startedAt)}::timestamptz group by learner_id`)
  expect(learner.split('\n').filter(Boolean)).toHaveLength(1)
  const progressRows = Number(sql(`select count(*) from platform.learning_lesson_progress where learner_id = ${quote(learner)} and module_id in (${moduleList})`))
  const progressDuplicates = Number(sql(`select count(*) from (select 1 from platform.learning_lesson_progress where learner_id = ${quote(learner)} group by organization_id, learner_id, module_id, revision, lesson_id having count(*) > 1) d`))
  const final = await readAttempt()
  const answeredAfter = final.questions.filter(q => q.selectedOptionId !== null).length
  const answerRows = Number(sql(`select count(*) from platform.rule_assessment_answer where attempt_id = ${quote(attemptId)}`))
  const answerDuplicates = Number(sql(`select count(*) from (select 1 from platform.rule_assessment_answer where attempt_id = ${quote(attemptId)} group by item_position having count(*) > 1) d`))
  const finalizedRows = Number(sql(`select count(*) from platform.rule_assessment_attempt where id = ${quote(attemptId)} and state = 'FINALIZED'`))
  const groupResults = Number(sql(`select count(*) from platform.rule_assessment_group_result where attempt_id = ${quote(attemptId)}`))
  const groups = (final as unknown as { groups: unknown[] }).groups.length
  const reconciliation = {
    learnerProgressRowsForModules: progressRows, expectedProgressRows: lessons.length, progressDuplicateKeys: progressDuplicates,
    answeredQuestionsAfter: answeredAfter, expectedAnsweredQuestions: answeredBefore + open.length,
    roundsWithMoreThanOneAcceptedState: rounds.filter(r => r.acceptedStates > 1).length,
    attemptRevisionBefore: revisionBefore, attemptRevisionAfterAnswers: finalRevision, expectedRevisionAfterAnswers: revisionBefore + open.length,
    answerRows, answerDuplicatePositions: answerDuplicates, finalState: final.state, finalizedRows, groupResults, expectedGroupResults: groups,
  }

  const ops = [...new Set(samples.map(s => s.op))]
  const results = ops.map(op => summarize(samples, op))
  const failedRounds = rounds.filter(r => r.acceptedStates !== 1)
  const environment = {
    measuredAt: new Date().toISOString(), baseURL, client: `Playwright APIRequestContext, 1 learner (${EMPLOYEE})`,
    os: `${os.type()} ${os.release()} ${os.arch()}`, cpu: `${os.cpus()[0]?.model ?? 'unknown'} × ${os.cpus().length}`,
    ramGb: round(os.totalmem() / 1024 ** 3), node: process.version, docker: version('docker', ['--version']),
    stack: 'docker compose -p alg-report5-an (compose.dev.yml; API with PATHWAY_INITIAL_WORKER_ENABLED=false, WORKSPACE_DEVSEED_ENABLED=false)',
  }
  const workload = { progress: { modules: lessons, roundsPerPhase: PROGRESS_ROUNDS, inFlight: POOL }, answers: { attemptId, openQuestions: open.length,
    isolatedQuestions: isolated, mixedQuestions: open.length - isolated, duplicatesPerQuestion: DUPLICATES, competitorsPerQuestion: COMPETITORS },
    submits: { concurrent: 3, sharedKey: true, statuses: submits.map(s => s.status) } }
  mkdirSync(OUT, { recursive: true })
  writeFileSync(path.join(OUT, 'TC-WF03-NFR01-results.json'), JSON.stringify({ testCase: 'TC-WF03-NFR01', requirement: 'NFR-P03',
    environment, workload, results, rounds, reconciliation }, null, 2) + '\n')
  const rows = results.map(r => `| ${r.operation} | ${r.samples} | ${r.ok2xx} | ${r.conflict409} | ${r.other4xx} | ${r.errors5xxOrNetwork} | ${r.minMs} | ${r.medianMs} | ${r.p95Ms} | ${r.maxMs} |`)
  const phaseRounds = (phase: string) => rounds.filter(r => r.phase === phase)
  const roundLine = (phase: string) => { const list = phaseRounds(phase); return `| ${phase} | ${list.length} | ${list.filter(r => r.acceptedStates === 1).length} | ${list.filter(r => r.acceptedStates !== 1).length} | ${list.reduce((n, r) => n + r.failures, 0)} |` }
  const verdict = failedRounds.length === 0 && results.every(r => r.errors5xxOrNetwork === 0) ? 'Passed' : 'Failed'
  writeFileSync(path.join(OUT, 'TC-WF03-NFR01-concurrent-learning.md'), [
    '# TC-WF03-NFR01 — Concurrent module progress and assessment submissions (NFR-P03)', '',
    `Measured: ${environment.measuredAt} · Automated test: \`frontend/system-tests/EVIDENCE-WF03-nfr-concurrent-learning.spec.ts\` · **Result: ${verdict}**`, '',
    '## Workload', '',
    `- **Progress (P):** ${PROGRESS_ROUNDS} rounds × ${lessons.length} lessons of 3 different released modules = ${PROGRESS_ROUNDS * lessons.length} \`PUT …/progress\` per phase, at most ${POOL} in flight.`,
    `- **Answers (A):** baseline attempt \`${attemptId}\`, ${open.length} open questions. Per question ${DUPLICATES} duplicate retries share one \`Idempotency-Key\` and ${COMPETITORS} competing answers use other keys; all ${DUPLICATES + COMPETITORS} are sent at the same time with the same \`expectedRevision\`.`,
    `- **Phases:** P1 progress only · P2 answers only (${isolated} questions) · P3 progress and answers at the same time (${open.length - isolated} questions) · Submit: 3 concurrent \`POST …/submit\` with one shared key.`,
    `- One learner (${EMPLOYEE}); every request targets the same learner rows — the strictest case for duplicate records.`, '',
    '## Timings (client-side round trip, ms)', '',
    'No fixed latency threshold is committed for NFR-P03; timings are the observed result. `409` is the expected rejection of a stale or competing write.', '',
    '| Operation | Requests | 2xx | 409 | Other 4xx | 5xx / network | Min | Median | p95 | Max |', '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|', ...rows, '',
    '## Answer rounds', '',
    '| Phase | Rounds | Exactly one accepted | No answer accepted | 5xx responses |', '|---|---:|---:|---:|---:|', roundLine('P2 answers only'), roundLine('P3 mixed'), '',
    ...(failedRounds.length ? ['Rounds without an accepted answer (status of the 5 concurrent requests; the question was then answered by one sequential request):', '',
      ...failedRounds.map(r => `- ${r.phase}, position ${r.position}: ${r.codes.join(', ')}`), ''] : []),
    '## Accepted-write reconciliation (PostgreSQL / API)', '',
    '| Check | Observed | Expected |', '|---|---:|---:|',
    `| \`learning_lesson_progress\` rows for the 3 lessons | ${progressRows} | ${lessons.length} |`,
    `| Duplicate progress keys (org, learner, module, revision, lesson) | ${progressDuplicates} | 0 |`,
    `| Rounds with more than one accepted state | ${reconciliation.roundsWithMoreThanOneAcceptedState} | 0 |`,
    `| Answered questions after the run | ${answeredAfter} | ${answeredBefore + open.length} |`,
    `| \`rule_assessment_answer\` rows of the attempt | ${answerRows} | ${answeredBefore + open.length} |`,
    `| Duplicate answer positions | ${answerDuplicates} | 0 |`,
    `| Attempt revision after answers | ${finalRevision} | ${revisionBefore + open.length} |`,
    `| Attempt state after 3 concurrent submits (${submits.map(s => s.status).join(', ')}) | ${final.state} | FINALIZED |`,
    `| Finalized \`rule_assessment_attempt\` rows / group results | ${finalizedRows} / ${groupResults} | 1 / ${groups} |`, '',
    '## Environment', '', `- OS: ${environment.os}`, `- CPU: ${environment.cpu}`, `- RAM: ${environment.ramGb} GB`,
    `- Node.js: ${environment.node}`, `- Docker: ${environment.docker}`, `- Stack: ${environment.stack} at ${baseURL}`, '',
  ].join('\n'))

  expect(reconciliation).toMatchObject({ learnerProgressRowsForModules: lessons.length, progressDuplicateKeys: 0, roundsWithMoreThanOneAcceptedState: 0,
    answeredQuestionsAfter: answeredBefore + open.length, answerRows: answeredBefore + open.length, answerDuplicatePositions: 0, finalState: 'FINALIZED',
    finalizedRows: 1, groupResults: groups })
  for (const r of results) expect(r.errors5xxOrNetwork, `${r.operation}: 5xx/network errors`).toBe(0)
  expect(failedRounds.map(r => `${r.phase} #${r.position}: ${r.codes.join(',')}`), 'answer rounds without exactly one accepted write').toEqual([])
})
