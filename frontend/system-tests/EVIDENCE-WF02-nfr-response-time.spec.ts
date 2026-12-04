import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { expect, test, type APIResponse } from '@playwright/test'
import { loginWorkspace, MANAGER_EMAIL, requireWf02Stack } from './wf02Stack'

/*
 * TC-WF02-NFR01 (NFR-P02): measures Neo4j-backed query execution latency of representative WF-02
 * Role, Skill, Competency, and Knowledge Graph queries on the isolated WF-02 stack and writes the result
 * to documents/testing/report_5/Khoi/NFRs. No fixed latency threshold is asserted (none is committed);
 * the test fails only on request errors.
 */

const OUT = path.resolve('..', 'documents', 'testing', 'report_5', 'Khoi', 'NFRs')
const WARMUP = 5
const SAMPLES = 30

type Probe = { name: string; send: () => Promise<APIResponse> }
const percentile = (sorted: number[], p: number) => sorted[Math.min(sorted.length - 1, Math.ceil(p * sorted.length) - 1)]
const round = (value: number) => Math.round(value * 10) / 10
const version = (command: string, args: string[]) => {
  try {
    return execFileSync(command, args, { encoding: 'utf8' }).trim().split('\n')[0]
  } catch {
    return 'unknown'
  }
}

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
  return {
    endpoint: probe.name,
    samples: SAMPLES,
    errors,
    minMs: round(sorted[0]),
    medianMs: round(percentile(sorted, 0.5)),
    p95Ms: round(percentile(sorted, 0.95)),
    maxMs: round(sorted[sorted.length - 1]),
  }
}

test('TC-WF02-NFR01 Graph query latency for Role, Competency, MicroSkill and Graph endpoints', async ({ page, baseURL }) => {
  test.setTimeout(240_000)
  requireWf02Stack(baseURL)
  await loginWorkspace(page, MANAGER_EMAIL)
  const sessionRes = await page.request.get('/api/v1/workspace-auth/current')
  expect(sessionRes.status()).toBe(200)
  const session = await sessionRes.json()
  const orgId = session.organizationId

  const rolesRes = await page.request.get(`/api/v1/organizations/${orgId}/target-roles`)
  expect(rolesRes.status()).toBe(200)
  const rolesBody = await rolesRes.json()
  let roles = Array.isArray(rolesBody) ? rolesBody : (rolesBody.roles ?? rolesBody.items ?? rolesBody.content ?? [])
  if (roles.length === 0) {
    const csrf = await (await page.request.get('/api/v1/workspace-auth/csrf')).json()
    const created = await page.request.post(`/api/v1/organizations/${orgId}/target-roles`, {
      data: { code: `ROLE-NFR-${Date.now()}`, name: 'NFR Benchmark Role', description: 'Benchmark target role', levels: ['Junior'] },
      headers: { [csrf.headerName]: csrf.token },
    })
    expect(created.status()).toBe(201)
    roles = [await created.json()]
  }
  const roleId = roles[0].id

  const results = [
    await measure({ name: 'GET /api/v1/organizations/{orgId}/competencies', send: () => page.request.get(`/api/v1/organizations/${orgId}/competencies`) }),
    await measure({ name: 'GET /api/v1/organizations/{orgId}/micro-skills', send: () => page.request.get(`/api/v1/organizations/${orgId}/micro-skills`) }),
    await measure({ name: 'GET /api/v1/organizations/{orgId}/target-roles', send: () => page.request.get(`/api/v1/organizations/${orgId}/target-roles`) }),
    await measure({ name: 'GET /api/v1/organizations/{orgId}/target-roles/{roleId}/graph', send: () => page.request.get(`/api/v1/organizations/${orgId}/target-roles/${roleId}/graph`) }),
  ]

  for (const row of results) expect(row.errors).toBe(0)

  const measuredAt = new Date().toISOString()
  const environment = {
    os: `${os.type()} ${os.release()} ${os.arch()}`,
    cpu: `${os.cpus()[0]?.model ?? 'unknown'} x ${os.cpus().length}`,
    ramGb: round(os.totalmem() / 1024 ** 3),
    node: process.version,
    docker: version('docker', ['--version']),
    stack: `docker compose -p alg-report5-wf02 (compose.dev.yml) at ${baseURL}`,
  }
  mkdirSync(OUT, { recursive: true })
  writeFileSync(path.join(OUT, 'TC-WF02-NFR01-results.json'), JSON.stringify({ measuredAt, warmup: WARMUP, samples: SAMPLES, environment, results }, null, 2))
  writeFileSync(
    path.join(OUT, 'TC-WF02-NFR01-response-time.md'),
    [
      '# TC-WF02-NFR01 — Graph query execution latency of WF-02 endpoints (NFR-P02)',
      '',
      `Measured: ${measuredAt} · Automated test: \`frontend/system-tests/EVIDENCE-WF02-nfr-response-time.spec.ts\``,
      '',
      `Method: ${WARMUP} warm-up requests, then ${SAMPLES} sequential requests per Neo4j-backed endpoint. Times are round trips in milliseconds.`,
      'No fixed latency threshold is committed; the observed result is reported.',
      '',
      '| Endpoint | Samples | Errors | Min | Median | p95 | Max |',
      '|---|---:|---:|---:|---:|---:|---:|',
      ...results.map((r) => `| \`${r.endpoint}\` | ${r.samples} | ${r.errors} | ${r.minMs} | ${r.medianMs} | ${r.p95Ms} | ${r.maxMs} |`),
      '',
      '## Environment',
      '',
      `- OS: ${environment.os}`,
      `- CPU: ${environment.cpu}`,
      `- RAM: ${environment.ramGb} GB`,
      `- Node.js: ${environment.node}`,
      `- Docker: ${environment.docker}`,
      `- Stack: ${environment.stack}`,
      '',
    ].join('\n'),
  )
})
