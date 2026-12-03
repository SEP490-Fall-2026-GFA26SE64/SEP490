import { describe, expect, it } from 'vitest'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { parseProfilesFromText, type Rq1CatalogStore } from './rq1BenchmarkEngine'
import {
  ADJUDICATION_SHEET,
  buildAdjudicationWorkbook,
  buildPanelFormWorkbook,
  listDisagreements,
  mergeAdjudication,
  pairedBootstrap,
  panelAgreement,
  parsePanelForm,
  PANEL_GRADE_COL,
  PANEL_NEED_COL,
  PANEL_CODE_COL,
  PANEL_PROFILE_ID_CELL,
  profileSheetName,
  runRq1V3,
  scoreRq1V3,
  summarizeRq1V3,
  type Rq1V3PanelForm,
  type Rq1V3Run,
} from './rq1PanelEngine'

const ROOT = path.resolve(__dirname, '../../../..')
const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(path.join(ROOT, dir, `${name}.json`), 'utf8'))
function catalogV02(): Rq1CatalogStore {
  const dir = 'documents/research/data/rq1/application-developer-v0.2'
  return { role: read(dir, 'role'), skills: read(dir, 'skills'), modules: read(dir, 'modules'), bindings: read(dir, 'teaching-bindings'),
    requirements: read(dir, 'requirements'), prerequisites: read(dir, 'prerequisites') }
}
const gold = () => fs.readFileSync(path.join(ROOT, 'frontend/public/fixtures/rq1-samples/gold50-profiles.jsonl'), 'utf8')

/** TEST DOUBLE ONLY: grades derived from bindings so the scorer can be checked. Never a research annotation. */
async function filledFormFromBindings(run: Rq1V3Run, catalog: Rq1CatalogStore, mutate?: (profileId: string, code: string) => number | null): Promise<ArrayBuffer> {
  const wb = await buildPanelFormWorkbook(run, catalog)
  const binding = new Map(catalog.bindings.map(b => [b.moduleId, b]))
  run.profiles.forEach((p, pi) => {
  const sheet = wb.getWorksheet(profileSheetName(pi))!
  expect(sheet.getCell(PANEL_PROFILE_ID_CELL).value).toBe(p.profileId)
  sheet.eachRow(row => {
    const code = String(row.getCell(PANEL_CODE_COL).value)
    if (!/^P\d+$/.test(code)) return
    const moduleId = p.pool.find(c => c.code === code)!.moduleId
    const b = binding.get(moduleId)!
    const need = p.needs.find(x => x.skillId === b.skillId && x.knowledgeLevel === b.knowledgeLevel)
    const override = mutate?.(p.profileId, code)
    row.getCell(PANEL_GRADE_COL).value = override ?? (need ? 2 : 0)
    row.getCell(PANEL_NEED_COL).value = need ? need.code : null
  })
  })
  const buf = await wb.xlsx.writeBuffer()
  return buf instanceof ArrayBuffer ? buf : (buf as Uint8Array).buffer.slice(0) as ArrayBuffer
}

describe('RQ1 v0.3 panel engine', { timeout: 90_000 }, () => {
  const catalog = catalogV02()
  const profiles = parseProfilesFromText(gold(), catalog)
  const run = runRq1V3(profiles, catalog)

  it('builds the G pathway as ordered steps with alternatives and never pads short pathways', () => {
    const binding = new Map(catalog.bindings.map(b => [b.moduleId, b]))
    for (const p of run.profiles) {
      expect(p.methods.G.length).toBe(Math.min(5, p.pathwayLength))
      p.methods.G.forEach((u, i) => {
        const need = p.needs.find(n => n.code === u.needCode)!
        expect(need).toBeDefined()
        expect(u.rank).toBe(i + 1)
        u.moduleIds.forEach(id => expect(binding.get(id)).toMatchObject({ skillId: need.skillId, knowledgeLevel: need.knowledgeLevel }))
      })
      for (const m of ['G0', 'C', 'R'] as const) expect(p.methods[m]).toHaveLength(5)
    }
    expect(run.profiles.some(p => p.methods.G.some(u => u.moduleIds.length > 1))).toBe(true)
  })

  it('is deterministic and C ignores graph bindings and edges', () => {
    expect(runRq1V3(profiles, catalog)).toEqual(run)
    const blind = runRq1V3(profiles, { ...catalog, bindings: [], prerequisites: [] })
    blind.profiles.forEach((p, i) => expect(p.methods.C.map(u => u.moduleIds)).toEqual(run.profiles[i].methods.C.map(u => u.moduleIds)))
  })

  it('shows the role requirements of the profile level, with every need among them', async () => {
    for (const p of run.profiles) {
      expect(p.requirements.length).toBeGreaterThan(0)
      for (const n of p.needs) expect(p.requirements).toContainEqual({ skillId: n.skillId, knowledgeLevel: n.knowledgeLevel, state: 'NEEDS_LEARNING' })
    }
    const wb = await buildPanelFormWorkbook(run, catalog)
    expect(wb.worksheets.map(w => w.name)).toEqual(['Huong_dan', 'Tong_quan', ...run.profiles.map((_, i) => profileSheetName(i)), 'Nguoi_cham'])
    const text: string[] = []
    wb.getWorksheet(profileSheetName(0))!.eachRow(row => row.eachCell(c => text.push(String(c.value))))
    expect(text.join(' ')).toMatch(/YÊU CẦU CỦA VAI TRÒ/)
    expect(text.join(' ')).not.toMatch(/RQM-|MS-(CORE|FS)\d/)
  })

  it('pools every method output exactly once with per-profile codes', () => {
    for (const p of run.profiles) {
      const ids = p.pool.map(c => c.moduleId)
      expect(new Set(ids).size).toBe(ids.length)
      expect(new Set(p.pool.map(c => c.code)).size).toBe(ids.length)
      for (const m of ['G', 'G0', 'C', 'R'] as const) p.methods[m].flatMap(u => u.moduleIds).forEach(id => expect(ids).toContain(id))
    }
  })

  it('round-trips a filled form and scores it', async () => {
    const form = parsePanelForm(await filledFormFromBindings(run, catalog), run)
    expect(form.judgments).toHaveLength(run.profiles.reduce((s, p) => s + p.pool.length, 0))
    const scores = scoreRq1V3(run, form)
    expect(scores.every(s => s.methods.G.hit === 1 && s.methods.G.hitStrict === 1)).toBe(true)
    const summary = summarizeRq1V3(scores, panelAgreement(form, form))
    expect(summary.means.G.hit).toBe(1)
    expect(summary.means.R.hit!).toBeLessThan(1)
    expect(summary.agreement?.weightedKappa).toBeCloseTo(1)
    expect(summary.agreement?.disagreements).toHaveLength(0)
  })

  it('separates lenient and strict hits when one alternative is downgraded', async () => {
    const p = run.profiles.find(x => x.methods.G.some(u => u.moduleIds.length > 1))!
    const altStep = p.methods.G.find(u => u.moduleIds.length > 1)!
    const weakCode = p.pool.find(c => c.moduleId === altStep.moduleIds[1])!.code
    const form = parsePanelForm(await filledFormFromBindings(run, catalog, (pid, code) => (pid === p.profileId && code === weakCode ? 1 : null)), run)
    const score = scoreRq1V3(run, form).find(s => s.profileId === p.profileId)!
    const fullSteps = p.methods.G.length
    expect(score.methods.G.precision).toBeCloseTo(fullSteps / 5)
    expect(score.methods.G.precisionStrict).toBeCloseTo((fullSteps - 1) / 5)
  })

  it('rejects ungraded cards and grade 2 without a need code', async () => {
    const first = run.profiles[0]
    const missing = await filledFormFromBindings(run, catalog, (pid, code) => (pid === first.profileId && code === 'P01' ? NaN : null))
    expect(() => parsePanelForm(missing, run)).toThrow(/chưa chấm/)
  })

  it('computes kappa and a bootstrap interval on a hand example', () => {
    const a: Rq1V3PanelForm = { reviewerId: 'a', reviewedOn: null, judgments: [
      { profileId: 'X', moduleId: 'm1', code: 'P01', grade: 2, needCodes: ['N1'] },
      { profileId: 'X', moduleId: 'm2', code: 'P02', grade: 0, needCodes: [] }] }
    const b: Rq1V3PanelForm = { ...a, judgments: [{ ...a.judgments[0], grade: 1 }, a.judgments[1]] }
    const agr = panelAgreement(a, b)
    expect(agr.exact).toBe(0.5)
    expect(agr.disagreements).toHaveLength(1)
    const boot = pairedBootstrap([1, 1, 1, 1])
    expect(boot).toEqual({ mean: 1, low: 1, high: 1 })
  })

  it('lists disagreements, builds the adjudication sheet and merges the final grades', async () => {
    // TEST DOUBLES ONLY: reviewer 2 differs from reviewer 1 on the first card of the first two profiles.
    const a = parsePanelForm(await filledFormFromBindings(run, catalog), run)
    const flip = new Set(run.profiles.slice(0, 2).map(p => `${p.profileId}|P01`))
    const b = parsePanelForm(await filledFormFromBindings(run, catalog, (pid, code) => (flip.has(`${pid}|${code}`) ? 1 : null)), run)
    const diffs = listDisagreements(a, b)
    expect(diffs.map(d => `${d.a.profileId}|${d.a.code}`).sort()).toEqual([...flip].sort())

    const wb = await buildAdjudicationWorkbook(run, catalog, a, b)
    const ws = wb.getWorksheet(ADJUDICATION_SHEET)!
    expect(ws.rowCount).toBe(1 + diffs.length)
    const toBuf = async () => { const x = await wb.xlsx.writeBuffer(); return x instanceof ArrayBuffer ? x : (x as Uint8Array).buffer.slice(0) as ArrayBuffer }

    // Undecided rows are refused.
    await expect((async () => mergeAdjudication(run, a, b, await toBuf()))()).rejects.toThrow(/chưa phân xử xong/)

    // Decide: first row grade 0, second row grade 1.
    ws.getRow(2).getCell(10).value = 0
    ws.getRow(3).getCell(10).value = 1
    const merged = mergeAdjudication(run, a, b, await toBuf())
    expect(merged.adjudicated).toBe(true)
    expect(merged.judgments).toHaveLength(a.judgments.length)
    const decided = new Map(merged.judgments.map(j => [`${j.profileId}|${j.code}`, j.grade]))
    const first = String(ws.getRow(2).getCell(1).value) + '|' + String(ws.getRow(2).getCell(3).value)
    const second = String(ws.getRow(3).getCell(1).value) + '|' + String(ws.getRow(3).getCell(3).value)
    expect(decided.get(first)).toBe(0)
    expect(decided.get(second)).toBe(1)
    // Cards the reviewers agreed on keep reviewer 1's grade.
    const agreed = a.judgments.filter(j => !flip.has(`${j.profileId}|${j.code}`))
    expect(agreed.every(j => decided.get(`${j.profileId}|${j.code}`) === j.grade)).toBe(true)
  })
})
