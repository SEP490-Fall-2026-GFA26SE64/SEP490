import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { expect, test, type APIRequestContext, type APIResponse } from '@playwright/test'
import { fixture, record, registrationSession, text } from './subscriptionHelpers'
import { requireWf01Stack } from './wf01Stack'

/*
 * TC-WF01-NFR01 (NFR-P01): measures the response time of representative ordinary WF-01 requests on the isolated
 * subscription-test stack and writes the result to documents/testing/report_5/Hoang/NFRs. No fixed latency threshold
 * is asserted (none is committed); the test fails only on request errors.
 */

const OUT = path.resolve('..', 'documents', 'testing', 'report_5', 'Hoang', 'NFRs')
const WARMUP = 5
const SAMPLES = 30

const workbook = {
  departments: [{ row: 2, code: 'ENG', name: 'Engineering', description: 'Builds products' }],
  jobPositions: [{ row: 2, departmentCode: 'ENG', code: 'JP-DEV', name: 'Developer' }],
  targetRoles: [{ row: 2, jobPositionCode: 'JP-DEV', code: 'TR-BE', name: 'Backend', scope: 'Server code' }],
  levels: [{ row: 2, targetRoleCode: 'TR-BE', name: 'Junior', rank: '1' }, { row: 3, targetRoleCode: 'TR-BE', name: 'Senior', rank: '2' }],
}

type Probe = { name: string, send: () => Promise<APIResponse> }
const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]
const round = (value: number) => Math.round(value * 10) / 10
const version = (command: string, args: string[]) => { try { return execFileSync(command, args, { encoding: 'utf8' }).trim().split('\n')[0] } catch { return 'unknown' } }

async function measure(probe: Probe) {
  for (let i = 0; i < WARMUP; i++) {
    const response = await probe.send()
    expect(response.status(), `${probe.name} warm-up: ${await response.text()}`).toBe(200)
  }
  const times: number[] = []
  let errors = 0
  for (let i = 0; i < SAMPLES; i++) {
    const start = performance.now()
    const response = await probe.send()
    times.push(performance.now() - start)
    if (response.status() !== 200) errors++
  }
  const sorted = [...times].sort((a, b) => a - b)
  return { endpoint: probe.name, samples: SAMPLES, errors, minMs: round(sorted[0]), medianMs: round(percentile(sorted, 0.5)),
    p95Ms: round(percentile(sorted, 0.95)), maxMs: round(sorted[sorted.length - 1]) }
}

async function csrf(request: APIRequestContext) {
  const token = record(await (await request.get('/api/v1/registration/csrf')).json())
  return { [text(token.headerName)]: text(token.token) }
}

test('TC-WF01-NFR01 Response time of ordinary WF-01 requests', async ({ page, baseURL }) => {
  test.setTimeout(240_000)
  requireWf01Stack(baseURL)
  await registrationSession(page, await fixture(page.request))
  const request = page.request
  const headers = await csrf(request)
  const probes: Probe[] = [
    { name: 'GET /api/v1/registration/subscription/plans', send: () => request.get('/api/v1/registration/subscription/plans') },
    { name: 'GET /api/v1/registration/current', send: () => request.get('/api/v1/registration/current') },
    { name: 'POST /api/v1/registration/org-structure/validate', send: () =>
      request.post('/api/v1/registration/org-structure/validate', { headers, data: workbook }) },
  ]
  const results = []
  for (const probe of probes) results.push(await measure(probe))
  const environment = {
    measuredAt: new Date().toISOString(), baseURL, client: 'Playwright APIRequestContext, 1 user, sequential',
    os: `${os.type()} ${os.release()} ${os.arch()}`, cpu: `${os.cpus()[0]?.model ?? 'unknown'} × ${os.cpus().length}`,
    ramGb: round(os.totalmem() / 1024 ** 3), node: process.version, docker: version('docker', ['--version']),
    stack: 'docker compose -p alg-report5-wf01 (compose.dev.yml + compose.subscription-test.yml)',
  }
  mkdirSync(OUT, { recursive: true })
  writeFileSync(path.join(OUT, 'TC-WF01-NFR01-results.json'), JSON.stringify({ testCase: 'TC-WF01-NFR01', requirement: 'NFR-P01',
    warmup: WARMUP, environment, results }, null, 2) + '\n')
  const rows = results.map(item => `| \`${item.endpoint}\` | ${item.samples} | ${item.errors} | ${item.minMs} | ${item.medianMs} | ${item.p95Ms} | ${item.maxMs} |`)
  writeFileSync(path.join(OUT, 'TC-WF01-NFR01-response-time.md'), [
    '# TC-WF01-NFR01 — Response time of ordinary WF-01 requests (NFR-P01)', '',
    `Measured: ${environment.measuredAt} · Automated test: \`frontend/system-tests/EVIDENCE-WF01-nfr-response-time.spec.ts\``, '',
    `Method: ${WARMUP} warm-up requests, then ${SAMPLES} sequential requests per endpoint from one user. Times are client-side round trips in milliseconds.`,
    'No fixed latency threshold is committed; the result is reported. Payment, email and AI calls are excluded.', '',
    '| Endpoint | Samples | Errors | Min | Median | p95 | Max |', '|---|---:|---:|---:|---:|---:|---:|', ...rows, '',
    '## Environment', '', `- OS: ${environment.os}`, `- CPU: ${environment.cpu}`, `- RAM: ${environment.ramGb} GB`,
    `- Node.js: ${environment.node}`, `- Docker: ${environment.docker}`, `- Stack: ${environment.stack} at ${baseURL}`, '',
  ].join('\n'))
  for (const item of results) expect(item.errors, `${item.endpoint} errors`).toBe(0)
})
