// RQ1 protocol v0.3: EXPLORATORY (post-hoc) analysis of an already scored run. Not part of the registered analysis.
//
//   node documents/research/tools/rq1_v03_posthoc.mjs <runId>
//
// Reads rankings.json and report.json from results/rq1/<runId>, writes posthoc.json. It reports:
//   1. Lenient relevance: a Top-5 unit counts as a hit when any of its modules was graded >= 1 (registered metric: grade 2).
//   2. How the panel's grades relate to the catalog's TEACHES bindings for the profile's needs (a check of rubric use).
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const frontend = join(repo, 'frontend')
const runId = process.argv[2]
if (!runId) { console.error('Usage: rq1_v03_posthoc.mjs <runId>'); process.exit(2) }
const out = join(repo, 'documents/research/results/rq1', runId)
if (!existsSync(join(out, 'report.json'))) throw new Error('Score the run first (report.json missing)')
const run = JSON.parse(readFileSync(join(out, 'rankings.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'))
const bindings = JSON.parse(readFileSync(join(frontend, 'public/fixtures/rq1-catalog-v02/teaching-bindings.json'), 'utf8'))

const require = createRequire(join(frontend, 'package.json'))
const { createServer } = await import(pathToFileURL(require.resolve('vite')))
const server = await createServer({ root: frontend, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })
try {
  const panel = await server.ssrLoadModule('/src/features/platform-admin/rq1PanelEngine.ts')
  const K = panel.RQ1_V3_TOP_K
  const grade = new Map(report.judgments.map((j) => [`${j.profileId}|${j.moduleId}`, j.grade]))
  const methods = panel.RQ1_V3_METHODS
  const per = run.profiles.map((p) => Object.fromEntries(methods.map((m) => {
    const units = p.methods[m].slice(0, K)
    const ok = units.map((u) => u.moduleIds.some((id) => (grade.get(`${p.profileId}|${id}`) ?? 0) >= 1))
    return [m, { hit: ok.some(Boolean) ? 1 : 0, precision: ok.filter(Boolean).length / K }]
  })))
  const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
  const lenient = {
    definition: 'Unit relevant when any of its modules has grade >= 1. Exploratory, decided after seeing the grades.',
    means: Object.fromEntries(methods.map((m) => [m, { hit: mean(per.map((s) => s[m].hit)), precision: mean(per.map((s) => s[m].precision)) }])),
    paired: Object.fromEntries(['C', 'G0', 'R'].map((o) => {
      const d = (k) => per.map((s) => s.G[k] - s[o][k])
      return [`G-${o}`, { hit: panel.pairedBootstrap(d('hit')), precision: panel.pairedBootstrap(d('precision')) }]
    })),
  }

  // Grade versus binding: does the module TEACH one of the profile's needs (same skill and level)?
  const key = (b) => `${b.skillId}|${b.knowledgeLevel}`
  const teaches = new Map()
  for (const b of bindings) teaches.set(b.moduleId, [...(teaches.get(b.moduleId) ?? []), b])
  const table = { NEED_EXACT: [0, 0, 0], NEED_SKILL_OTHER_LEVEL: [0, 0, 0], NOT_A_NEED: [0, 0, 0] }
  for (const p of run.profiles) {
    const needPairs = new Set(p.needs.map(key)), needSkills = new Set(p.needs.map((n) => n.skillId))
    for (const c of p.pool) {
      const bs = teaches.get(c.moduleId) ?? []
      const cls = bs.some((b) => needPairs.has(key(b))) ? 'NEED_EXACT' : bs.some((b) => needSkills.has(b.skillId)) ? 'NEED_SKILL_OTHER_LEVEL' : 'NOT_A_NEED'
      table[cls][grade.get(`${p.profileId}|${c.moduleId}`) ?? 0] += 1
    }
  }
  const result = { runId, exploratory: true, generatedAt: new Date().toISOString(), lenient,
    gradeByBinding: { columns: ['grade0', 'grade1', 'grade2'], rows: table } }
  writeFileSync(join(out, 'posthoc.json'), JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify(result, null, 1))
} finally {
  await server.close()
}
