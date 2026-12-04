// RQ1 protocol v0.4.1, headless, using the same TypeScript engine as /platform-admin/rq1-benchmark.
//
//   node documents/research/tools/rq1_v04.mjs form <runId>
//       Runs G / C+ / C / G0 / R (five modules each) on catalog v0.2 for the 50 gold profiles. Writes results/rq1/<runId>/
//       RQ1_v041_Phieu_Chon_Module.xlsx (the same form for every reviewer) and rankings.json
//       (answer key with the code -> module map: do NOT give it to the panel).
//
//   node documents/research/tools/rq1_v04.mjs adjudicate <runId> <formA.xlsx> <formB.xlsx>
//       Writes the adjudication workbook (gaps where the two choices differ) for a third person.
//
//   node documents/research/tools/rq1_v04.mjs score <runId> <formA.xlsx> [<formB.xlsx> [<adjudication.xlsx>]]
//       Scores the adjudicated form when given, otherwise reviewer A (preliminary). Writes report.json and
//       run-manifest.json. Never overwrites a report.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const frontend = join(repo, 'frontend')
const research = join(repo, 'documents/research')
const [mode, runId, ...files] = process.argv.slice(2)
const need = { form: 0, adjudicate: 2, score: 1 }
if (!(mode in need) || !runId || files.length < need[mode]) {
  console.error('Usage: rq1_v04.mjs form <runId> | adjudicate <runId> <A.xlsx> <B.xlsx> | score <runId> <A.xlsx> [<B.xlsx> [<adj.xlsx>]]')
  process.exit(2)
}
const out = join(research, 'results/rq1', runId)
const toAB = (buf) => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
const load = (f) => toAB(readFileSync(resolve(f)))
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
  const v4 = await server.ssrLoadModule('/src/features/platform-admin/rq1PanelEngineV4.ts')
  const catalog = await engine.fetchBuiltInRq1Catalog(engine.RQ1_CATALOG_V02_BASE)
  const profiles = engine.parseProfilesFromText(readFileSync(join(frontend, 'public/fixtures/rq1-samples/gold50-profiles.jsonl'), 'utf8'), catalog)
  const run = v4.runRq1V4(profiles, catalog)
  const hashed = [
    ...['modules', 'prerequisites', 'requirements', 'role', 'skills', 'teaching-bindings'].map((f) => `frontend/public/fixtures/rq1-catalog-v02/${f}.json`),
    'frontend/public/fixtures/rq1-samples/gold50-profiles.jsonl',
    'frontend/src/features/platform-admin/rq1BenchmarkEngine.ts',
    'frontend/src/features/platform-admin/rq1PanelEngine.ts',
    'frontend/src/features/platform-admin/rq1PanelEngineV4.ts',
    'documents/research/tools/rq1_v04.mjs',
  ]
  let commit = 'unknown'
  try { commit = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD']).toString().trim() } catch { /* not a git checkout */ }
  const manifest = (extra) => ({ runId, mode, protocol: run.protocol, seed: run.seed, generatedAt: new Date().toISOString(), gitCommit: commit,
    node: process.version, sha256: Object.fromEntries(hashed.map((f) => [f, sha(join(repo, f))])), ...extra })
  const assertSameRun = () => {
    const prev = JSON.parse(readFileSync(join(out, 'rankings.json'), 'utf8'))
    if (JSON.stringify(prev) !== JSON.stringify(run)) throw new Error('rankings.json differs from the current engine output; use the code of the issued run')
  }
  const parse = (f) => v4.parseSelectionForm(load(f), run)

  if (mode === 'form') {
    if (existsSync(join(out, 'report.json'))) throw new Error(`Run already scored: ${out}`)
    if (existsSync(join(out, 'rankings.json'))) assertSameRun()
    mkdirSync(out, { recursive: true })
    const file = join(out, v4.V4_FORM_FILE)
    writeFileSync(file, Buffer.from(await (await v4.buildSelectionFormWorkbook(run, catalog)).xlsx.writeBuffer()))
    writeFileSync(join(out, 'rankings.json'), JSON.stringify(run, null, 2) + '\n')
    writeFileSync(join(out, 'form-manifest.json'), JSON.stringify(manifest({ formSha256: sha(file) }), null, 2) + '\n')
    console.log(JSON.stringify({ profiles: run.profiles.length, catalogModules: run.catalogCodes.length,
      gaps: run.profiles.reduce((s, p) => s + p.gaps.length, 0), levelGaps: run.profiles.reduce((s, p) => s + p.levelGapCount, 0),
      profilesWithLevelGaps: run.profiles.filter((p) => p.levelGapCount > 0).length, levelMatch: v4.levelMatch(run, catalog) }, null, 1))
    console.log(`Form: ${file}`)
  } else if (mode === 'adjudicate') {
    assertSameRun()
    const a = parse(files[0]), b = parse(files[1])
    mkdirSync(join(out, 'adjudication'), { recursive: true })
    const file = join(out, 'adjudication', v4.V4_ADJUDICATION_FILE)
    if (existsSync(file)) throw new Error(`Adjudication file already exists: ${file}`)
    writeFileSync(file, Buffer.from(await (await v4.buildV4AdjudicationWorkbook(run, catalog, a, b)).xlsx.writeBuffer()))
    const g = v4.selectionAgreement(run, a, b)
    console.log(JSON.stringify({ gaps: g.gaps, exactGaps: g.exactGaps, meanJaccard: g.meanJaccard, kappa: g.kappa, disagreements: g.disagreements.length }))
    console.log(`Adjudication: ${file}`)
  } else {
    assertSameRun()
    if (existsSync(join(out, 'report.json'))) throw new Error(`report.json already exists in ${out}; use a new runId`)
    const a = parse(files[0])
    const b = files[1] ? parse(files[1]) : null
    const scored = b && files[2] ? v4.mergeV4Adjudication(run, a, b, load(files[2])) : a
    const summary = v4.summarizeRq1V4(run, catalog, scored, b ? [a, b] : null)
    const { disagreements: _d, ...agreement } = summary.agreement ?? { disagreements: [] }
    writeFileSync(join(out, 'report.json'), JSON.stringify({ runId, scoredForm: { reviewer: scored.reviewerId, reviewedOn: scored.reviewedOn, adjudicated: Boolean(scored.adjudicated) },
      preliminary: !scored.adjudicated, summary: { ...summary, agreement: summary.agreement ? agreement : null }, levelMatch: v4.levelMatch(run, catalog),
      perProfile: v4.scoreRq1V4(run, scored), selections: scored.selections }, null, 2) + '\n')
    writeFileSync(join(out, 'run-manifest.json'), JSON.stringify(manifest({ inputs: Object.fromEntries(files.map((f) => [f, sha(resolve(f))])) }), null, 2) + '\n')
    console.log(JSON.stringify({ means: summary.means, paired: summary.paired, panelLevels: summary.panelLevels }, null, 1))
  }
} finally {
  await server.close()
}
