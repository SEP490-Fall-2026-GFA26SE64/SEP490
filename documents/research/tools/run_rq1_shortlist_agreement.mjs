// Reruns RQ1 headlessly with the same TypeScript engine used by /platform-admin/rq1-benchmark.
// Inputs: RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx (profiles + baseline) and
// RQ1_Golden_Set_50_Dong_Thuan.xlsx (consensus priority shortlist).
// Usage (from the repository root): node documents/research/tools/run_rq1_shortlist_agreement.mjs [runId]
// Without a runId the run is a demo and writes results/demo/rq1-<timestamp>/; with one it writes results/rq1/<runId>/.
// An existing folder is never overwritten. Every run ends by comparing report.json with the official run
// (results/rq1/20261126-final/report.json), ignoring only the runId field, and writes comparison.txt.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const frontend = join(repo, 'frontend')
const research = join(repo, 'documents/research')
const explicitRunId = process.argv[2]?.trim() || null
const pad = (n) => String(n).padStart(2, '0')
const now = new Date()
const stamp = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
const runId = explicitRunId ?? `rq1-${stamp}`
const out = explicitRunId ? join(research, 'results/rq1', explicitRunId) : join(research, 'results/demo', runId)
if (existsSync(out)) {
  console.error(`Output folder already exists, refusing to overwrite it: ${out}\nPass another runId, or leave it out to write a new demo folder.`)
  process.exit(1)
}

const require = createRequire(join(frontend, 'package.json'))
const { createServer } = await import(pathToFileURL(require.resolve('vite')))

// The engine fetches catalog fixtures by URL; serve them from frontend/public.
globalThis.fetch = async (url) => {
  const path = join(frontend, 'public', String(url).replace(/^\//, ''))
  const body = readFileSync(path)
  return { ok: true, status: 200, json: async () => JSON.parse(body.toString('utf8')), text: async () => body.toString('utf8') }
}

const server = await createServer({ root: frontend, configFile: false, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })
try {
  const engine = await server.ssrLoadModule('/src/features/platform-admin/rq1BenchmarkEngine.ts')
  const reference = await server.ssrLoadModule('/src/features/platform-admin/rq1Top5Reference.ts')
  const shortlistReport = await server.ssrLoadModule('/src/features/platform-admin/rq1ShortlistReport.ts')

  const inputFile = join(research, 'RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx')
  const shortlistFile = join(research, 'RQ1_Golden_Set_50_Dong_Thuan.xlsx')
  const toArrayBuffer = (buf) => buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)

  const catalog = await engine.fetchBuiltInRq1Catalog()
  const profiles = engine.parseProfilesFromExcelBuffer(toArrayBuffer(readFileSync(inputFile)), catalog)
  const results = engine.runStep1PathwayAndRanking(profiles, catalog)

  // Engine's own summary (validates the shortlist against the published baseline and scores exact IDs).
  const engineSummary = await reference.readTop5Reference(toArrayBuffer(readFileSync(shortlistFile)), results, catalog)
  if (!engineSummary) throw new Error('Sheet "Golden Set 50" not found')

  const report = shortlistReport.buildRq1ShortlistReport(runId, results, engineSummary.shortlist, engineSummary)

  const sha = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
  const hashed = [
    'documents/research/RQ1_Input_1_50_Golden_Profiles_Baseline.xlsx',
    'documents/research/RQ1_Golden_Set_50_Dong_Thuan.xlsx',
    ...['modules', 'prerequisites', 'requirements', 'role', 'skills', 'teaching-bindings'].map((f) => `frontend/public/fixtures/rq1-catalog/${f}.json`),
    'frontend/public/fixtures/rq1-samples/gold50-profiles.jsonl',
    'frontend/src/features/platform-admin/rq1BenchmarkEngine.ts',
    'frontend/src/features/platform-admin/rq1Top5Reference.ts',
    'frontend/src/features/platform-admin/rq1InputValidation.ts',
    'frontend/src/features/platform-admin/rq1ShortlistReport.ts',
    'documents/research/tools/run_rq1_shortlist_agreement.mjs',
  ]
  let commit = 'unknown'
  try { commit = execFileSync('git', ['-C', repo, 'rev-parse', '--short', 'HEAD']).toString().trim() } catch { /* not a git checkout */ }
  const manifest = {
    runId, generatedAt: new Date().toISOString(), gitCommit: commit, node: process.version,
    catalogStamp: results[0]?.catalogStamp ?? null,
    sha256: Object.fromEntries(hashed.map((f) => [f, sha(join(repo, f))])),
  }
  mkdirSync(out, { recursive: true })
  writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n')
  writeFileSync(join(out, 'run-manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  console.log(JSON.stringify({ overall: report.overall, paired: report.pairedDifferenceG0minusC0, wtl: report.winsTiesLossesOnMatches }, null, 1))

  // Compare with the official run, ignoring only runId (it names the run, not a result).
  const officialFile = join(research, 'results/rq1', shortlistReport.RQ1_OFFICIAL_RUN_ID, 'report.json')
  const strip = (r) => JSON.stringify({ ...r, runId: undefined })
  const status = !existsSync(officialFile) ? 'MISSING'
    : strip(JSON.parse(readFileSync(officialFile, 'utf8'))) === strip(report) ? 'MATCH' : 'DIFFERENT'
  const header = `Compared with ${relative(repo, officialFile)} (runId ignored)`
  writeFileSync(join(out, 'comparison.txt'), `${header}\n${status}  report.json\n`)
  console.log(`Wrote RQ1 run ${runId} to ${out}\n${header}\n  ${status}  report.json`)
} finally {
  await server.close()
}
