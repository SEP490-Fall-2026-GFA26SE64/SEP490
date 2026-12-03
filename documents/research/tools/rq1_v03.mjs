// RQ1 protocol v0.3, headless, using the same TypeScript engine as /platform-admin/rq1-benchmark.
//
//   node documents/research/tools/rq1_v03.mjs form  <runId>
//       Runs G / G0 / C / R on catalog v0.2 for the 50 gold profiles and writes
//       results/rq1/<runId>/RQ1_v03_Phieu_Cham_Mu.xlsx (send this to the panel) and rankings.json
//       (answer key: do NOT give it to the panel).
//
//   node documents/research/tools/rq1_v03.mjs score <runId> <filled.xlsx> [second-reviewer.xlsx]
//       Scores the filled (adjudicated) form; the optional second form is used only for agreement.
//       Writes report.json and run-manifest.json into the same run folder. Never overwrites a report.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const frontend = join(repo, 'frontend')
const research = join(repo, 'documents/research')
const [mode, runId, filled, second] = process.argv.slice(2)
if (!['form', 'score'].includes(mode) || !runId || (mode === 'score' && !filled)) {
  console.error('Usage: rq1_v03.mjs form <runId> | rq1_v03.mjs score <runId> <filled.xlsx> [second.xlsx]')
  process.exit(2)
}
const out = join(research, 'results/rq1', runId)
const toAB = (buf) => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')

const require = createRequire(join(frontend, 'package.json'))
const { createServer } = await import(pathToFileURL(require.resolve('vite')))
globalThis.fetch = async (url) => {
  const body = readFileSync(join(frontend, 'public', String(url).replace(/^\//, '')))
  return { ok: true, status: 200, json: async () => JSON.parse(body.toString('utf8')), text: async () => body.toString('utf8') }
}
const server = await createServer({ root: frontend, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })
try {
  const engine = await server.ssrLoadModule('/src/features/platform-admin/rq1BenchmarkEngine.ts')
  const panel = await server.ssrLoadModule('/src/features/platform-admin/rq1PanelEngine.ts')
  const catalog = await engine.fetchBuiltInRq1Catalog(engine.RQ1_CATALOG_V02_BASE)
  const profilesFile = join(frontend, 'public/fixtures/rq1-samples/gold50-profiles.jsonl')
  const profiles = engine.parseProfilesFromText(readFileSync(profilesFile, 'utf8'), catalog)
  const run = panel.runRq1V3(profiles, catalog)
  const hashed = [
    ...['modules', 'prerequisites', 'requirements', 'role', 'skills', 'teaching-bindings'].map((f) => `frontend/public/fixtures/rq1-catalog-v02/${f}.json`),
    'frontend/public/fixtures/rq1-samples/gold50-profiles.jsonl',
    'frontend/src/features/platform-admin/rq1BenchmarkEngine.ts',
    'frontend/src/features/platform-admin/rq1PanelEngine.ts',
    'documents/research/tools/rq1_v03.mjs',
  ]
  let commit = 'unknown'
  try { commit = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD']).toString().trim() } catch { /* not a git checkout */ }
  const manifest = (extra) => ({ runId, mode, protocol: run.protocol, seed: run.seed, generatedAt: new Date().toISOString(), gitCommit: commit,
    node: process.version, sha256: Object.fromEntries(hashed.map((f) => [f, sha(join(repo, f))])), ...extra })

  if (mode === 'form') {
    if (existsSync(out)) {
      // Re-issuing the form (layout change) is allowed only before scoring and only when every pool and ranking is unchanged.
      if (existsSync(join(out, 'report.json'))) throw new Error(`Run already scored, refusing to re-issue the form: ${out}`)
      const prev = JSON.parse(readFileSync(join(out, 'rankings.json'), 'utf8'))
      const core = (r) => JSON.stringify(r.profiles.map((p) => ({ id: p.profileId, needs: p.needs, methods: p.methods, pool: p.pool })))
      if (core(prev) !== core(run)) throw new Error('Pools or rankings differ from the issued form; use a new runId')
      console.log('Re-issuing the form with identical pools and rankings (layout change only).')
    }
    mkdirSync(out, { recursive: true })
    const wb = await panel.buildPanelFormWorkbook(run, catalog)
    const formFile = join(out, 'RQ1_v03_Phieu_Cham_Mu.xlsx')
    writeFileSync(formFile, Buffer.from(await wb.xlsx.writeBuffer()))
    writeFileSync(join(out, 'rankings.json'), JSON.stringify(run, null, 2) + '\n')
    writeFileSync(join(out, 'form-manifest.json'), JSON.stringify(manifest({ formSha256: sha(formFile) }), null, 2) + '\n')
    const pool = run.profiles.map((p) => p.pool.length)
    console.log(JSON.stringify({ profiles: run.profiles.length, cards: pool.reduce((a, b) => a + b, 0), poolMin: Math.min(...pool), poolMax: Math.max(...pool),
      stepsGt5: run.profiles.filter((p) => p.stratum === 'STEPS_GT5').length }, null, 1))
    console.log(`Form: ${formFile}`)
  } else {
    if (existsSync(join(out, 'report.json'))) throw new Error(`report.json already exists in ${out}; use a new runId`)
    const formA = panel.parsePanelForm(toAB(readFileSync(resolve(filled))), run)
    const formB = second ? panel.parsePanelForm(toAB(readFileSync(resolve(second))), run) : null
    const scores = panel.scoreRq1V3(run, formA)
    const summary = panel.summarizeRq1V3(scores, formB ? panel.panelAgreement(formA, formB) : null)
    mkdirSync(out, { recursive: true })
    writeFileSync(join(out, 'report.json'), JSON.stringify({ runId, reviewer: { id: formA.reviewerId, reviewedOn: formA.reviewedOn }, summary, perProfile: scores, judgments: formA.judgments }, null, 2) + '\n')
    writeFileSync(join(out, 'run-manifest.json'), JSON.stringify(manifest({ filledFormSha256: sha(resolve(filled)), secondFormSha256: second ? sha(resolve(second)) : null }), null, 2) + '\n')
    console.log(JSON.stringify({ means: summary.means, paired: summary.paired, agreement: summary.agreement && { items: summary.agreement.items, exact: summary.agreement.exact, kappa: summary.agreement.weightedKappa } }, null, 1))
  }
} finally {
  await server.close()
}
