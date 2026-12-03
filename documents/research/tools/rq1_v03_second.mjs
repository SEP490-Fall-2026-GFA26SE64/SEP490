// RQ1 protocol v0.3: second-reviewer analysis for an already scored run.
//
//   node documents/research/tools/rq1_v03_second.mjs <runId> <second.xlsx>
//
// Reads rankings.json and report.json (reviewer 1) from results/rq1/<runId>, parses the second reviewer's form with
// the same parser, and writes:
//   second-reviewer.json   agreement (exact, linear-weighted kappa, confusion matrix) and reviewer 2's own scores
//   adjudication/RQ1_v03_Phan_Xu.xlsx   one row per card on which the two reviewers disagree, for a third person
// Never overwrites existing outputs. Reviewer 1's report.json is not modified.
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../..')
const frontend = join(repo, 'frontend')
const [runId, second] = process.argv.slice(2)
if (!runId || !second) { console.error('Usage: rq1_v03_second.mjs <runId> <second.xlsx>'); process.exit(2) }
const out = join(repo, 'documents/research/results/rq1', runId)
const outJson = join(out, 'second-reviewer.json')
const outXlsx = join(out, 'adjudication', 'RQ1_v03_Phan_Xu.xlsx')
if (existsSync(outJson) || existsSync(outXlsx)) throw new Error('Second-reviewer outputs already exist; refusing to overwrite')
const run = JSON.parse(readFileSync(join(out, 'rankings.json'), 'utf8'))
const report = JSON.parse(readFileSync(join(out, 'report.json'), 'utf8'))
const buf = readFileSync(resolve(second))
const toAB = (b) => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength)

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
  const formA = { reviewerId: report.reviewer.id, reviewedOn: report.reviewer.reviewedOn, judgments: report.judgments }
  const formB = panel.parsePanelForm(toAB(buf), run)
  const agreement = panel.panelAgreement(formA, formB)
  const scoresB = panel.scoreRq1V3(run, formB)
  const summaryB = panel.summarizeRq1V3(scoresB, null)

  // Same definitions as the page (/platform-admin/rq1-benchmark): one implementation in rq1PanelEngine.ts.
  const key = (j) => `${j.profileId}|${j.moduleId}`
  const b = new Map(formB.judgments.map((j) => [key(j), j]))
  const confusion = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  for (const a of formA.judgments) confusion[a.grade][b.get(key(a)).grade] += 1
  const disagreements = panel.listDisagreements(formA, formB)
  const wb = await panel.buildAdjudicationWorkbook(run, catalog, formA, formB)
  mkdirSync(dirname(outXlsx), { recursive: true })
  writeFileSync(outXlsx, Buffer.from(await wb.xlsx.writeBuffer()))

  const result = {
    runId, generatedAt: new Date().toISOString(),
    reviewer1: { id: formA.reviewerId, reviewedOn: formA.reviewedOn },
    reviewer2: { id: formB.reviewerId, reviewedOn: formB.reviewedOn, formSha256: createHash('sha256').update(buf).digest('hex') },
    agreement, confusionRowsReviewer1ColsReviewer2: confusion, disagreementCount: disagreements.length,
    reviewer2Summary: summaryB,
    note: 'Reviewer 2 scored alone. Not adjudicated; the registered result needs the adjudicated form.',
  }
  writeFileSync(outJson, JSON.stringify(result, null, 2) + '\n')
  console.log(JSON.stringify({ agreement: { items: agreement.items, exact: agreement.exact, kappa: agreement.weightedKappa }, confusion,
    disagreements: disagreements.length, reviewer2Means: summaryB.means, reviewer2Paired: summaryB.paired }, null, 1))
} finally {
  await server.close()
}
