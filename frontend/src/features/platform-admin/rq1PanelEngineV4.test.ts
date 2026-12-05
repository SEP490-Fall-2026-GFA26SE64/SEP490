import { describe, expect, it } from 'vitest'
import * as fs from 'node:fs'
import * as path from 'node:path'
import type { Workbook } from 'exceljs'
import { parseProfilesFromText, type Rq1CatalogStore } from './rq1BenchmarkEngine'
import { profileSheetName, runRq1V3 } from './rq1PanelEngine'
import {
  buildSelectionFormWorkbook,
  buildV4AdjudicationWorkbook,
  contentGapSkills,
  gapKey,
  levelMatch,
  mergeV4Adjudication,
  panelTopFive,
  parseModuleCodes,
  parseSelectionForm,
  independenceDeclared,
  runRq1V4,
  scoreRq1V4,
  selectionAgreement,
  summarizeRq1V4,
  V4_ADJUDICATION_SHEET,
  V4_CATALOG_SHEET,
  V4_GAP_CODE_COL,
  V4_GAP_PICK_COL,
  V4_PROFILE_ID_CELL,
  V4_REVIEWER_ROWS,
  V4_TOP5_ADJ_CODE,
  type Rq1V4Run,
} from './rq1PanelEngineV4'

const ROOT = path.resolve(__dirname, '../../../..')
const read = (dir: string, name: string) => JSON.parse(fs.readFileSync(path.join(ROOT, dir, `${name}.json`), 'utf8'))
function catalogV02(): Rq1CatalogStore {
  const dir = 'documents/research/data/rq1/application-developer-v0.2'
  return { role: read(dir, 'role'), skills: read(dir, 'skills'), modules: read(dir, 'modules'), bindings: read(dir, 'teaching-bindings'),
    requirements: read(dir, 'requirements'), prerequisites: read(dir, 'prerequisites') }
}
const gold = () => fs.readFileSync(path.join(ROOT, 'frontend/public/fixtures/rq1-samples/gold50-profiles.jsonl'), 'utf8')
const toBuffer = async (wb: Workbook) => {
  const x = await wb.xlsx.writeBuffer()
  return x instanceof ArrayBuffer ? x : (x as Uint8Array).buffer.slice(0) as ArrayBuffer
}
const allText = (wb: Workbook) => {
  const text: string[] = []
  wb.eachSheet(ws => ws.eachRow(row => row.eachCell(c => text.push(String(c.value)))))
  return text.join(' ')
}

// TEST DOUBLES ONLY: each gap is filled with the modules the catalog binds to it ("Không" when none);
// the Top 5 is G's own five modules unless `top` overrides it.
async function filledForm(run: Rq1V4Run, catalog: Rq1CatalogStore, reviewerId: string,
  override?: (pid: string, code: string, codes: string) => string | null, top?: (pid: string, codes: string[]) => string[]) {
  const wb = await buildSelectionFormWorkbook(run, catalog)
  const codeOf = new Map(run.catalogCodes.map(c => [c.moduleId, c.code]))
  run.profiles.forEach((p, pi) => {
    const ws = wb.getWorksheet(profileSheetName(pi))!
    expect(ws.getCell(V4_PROFILE_ID_CELL).value).toBe(p.profileId)
    const g5 = p.methods.G.map(u => codeOf.get(u.moduleIds[0])!)
    const top5 = top?.(p.profileId, g5) ?? g5
    ws.eachRow(row => {
      const code = String(row.getCell(V4_GAP_CODE_COL).value)
      const t = /^T(\d)$/.exec(code)
      if (t) { row.getCell(V4_GAP_PICK_COL).value = top5[Number(t[1]) - 1] ?? null; return }
      const gap = p.gaps.find(g => g.code === code)
      if (!gap) return
      const ids = catalog.bindings.filter(b => gapKey(b.skillId, b.knowledgeLevel) === gap.key).map(b => codeOf.get(b.moduleId)!)
      const codes = ids.length ? ids.sort().join(', ') : 'Không'
      row.getCell(V4_GAP_PICK_COL).value = override?.(p.profileId, code, codes) ?? codes
    })
  })
  const meta = wb.getWorksheet('Nguoi_cham')!
  meta.getCell(`B${V4_REVIEWER_ROWS.alias}`).value = reviewerId
  meta.getCell(`B${V4_REVIEWER_ROWS.commitment}`).value = 'Có'
  meta.getCell(`B${V4_REVIEWER_ROWS.startedAt}`).value = '09:00'
  meta.getCell(`B${V4_REVIEWER_ROWS.finishedAt}`).value = '12:00'
  return { wb, form: parseSelectionForm(await toBuffer(wb), run) }
}

describe('RQ1 v0.4 engine (panel chooses from the catalog)', { timeout: 120_000 }, () => {
  const catalog = catalogV02()
  const profiles = parseProfilesFromText(gold(), catalog)
  const run = runRq1V4(profiles, catalog)

  it('gives every method the same gaps from the raw facts and keeps the v0.3 pathway for G', () => {
    const v3 = runRq1V3(profiles, catalog)
    run.profiles.forEach((p, i) => {
      expect(p.gaps.map(g => g.key).sort()).toEqual(profiles[i].learningNeeds.map(n => gapKey(n.skillId, n.knowledgeLevel)).sort())
      expect(p.gSteps.map(u => u.moduleIds)).toEqual(v3.profiles[i].methods.G.map(u => u.moduleIds))
      expect(p.methods.G.map(u => u.moduleIds[0])).toEqual(p.gSteps.flatMap(u => u.moduleIds).slice(0, 5))
      for (const m of ['G', 'CL', 'C', 'G0', 'R'] as const) expect(p.methods[m].every(u => u.moduleIds.length === 1) && p.methods[m].length <= 5).toBe(true)
    })
    const total = run.profiles.reduce((s, p) => s + p.gaps.length, 0)
    const level = run.profiles.reduce((s, p) => s + p.levelGapCount, 0)
    expect([total, level, run.profiles.filter(p => p.levelGapCount > 0).length]).toEqual([214, 118, 32])
    expect(run.catalogCodes).toHaveLength(72)
    expect(new Set(run.catalogCodes.map(c => c.moduleId)).size).toBe(72)
    expect(runRq1V4(profiles, catalog).catalogCodes).toEqual(run.catalogCodes)
  })

  it('C knows the lacking skills without level; C+ uses the gap level; neither uses module levels, bindings or edges', () => {
    for (const p of run.profiles) {
      expect([...p.contentSkills].sort()).toEqual([...new Set(p.gaps.map(g => g.skillId))].sort())
      expect(p.methods.C).toHaveLength(5)
      expect(p.methods.CL).toHaveLength(5)
    }
    expect(contentGapSkills(['S1|FOUNDATION'])).toEqual(contentGapSkills(['S1|ADVANCED']))
    const blind = runRq1V4(profiles, { ...catalog, bindings: [], prerequisites: [], modules: catalog.modules.map(m => ({ ...m, knowledgeLevel: 'ADVANCED' })) })
    blind.profiles.forEach((p, i) => {
      expect(p.methods.C).toEqual(run.profiles[i].methods.C)
      expect(p.methods.CL).toEqual(run.profiles[i].methods.CL)
    })
    // C+ differs from C somewhere: the level changes the query.
    expect(run.profiles.some(p => p.methods.CL.map(u => u.moduleIds[0]).join() !== p.methods.C.map(u => u.moduleIds[0]).join())).toBe(true)
  })

  it('the panel form shows goal, requirements, gaps and a catalog without levels, skills or ids', async () => {
    const wb = await buildSelectionFormWorkbook(run, catalog)
    const cat = wb.getWorksheet(V4_CATALOG_SHEET)!
    expect(cat.rowCount).toBe(73)
    expect(cat.getRow(1).values).not.toContain('Cấp độ')
    const catText: string[] = []
    cat.eachRow(row => row.eachCell(c => catText.push(String(c.value))))
    expect(catText.join(' ')).not.toMatch(/FOUNDATION|INTERMEDIATE|ADVANCED|Nền tảng|Trung cấp|Nâng cao|RQM-|RQS-/)
    for (const s of catalog.skills) expect(catText.join(' ')).not.toContain(s.researchFocus ?? '\u0000')
    const text = allText(wb)
    expect(text).toMatch(/Mục tiêu: Application Developer – /)
    expect(text).toMatch(/Yêu cầu · còn thiếu/)
    expect(text).toMatch(/NẾU CHỈ HỌC ĐƯỢC 5 MODULE/)
    expect(text).toMatch(/Không dùng công cụ AI/)
    expect(text).not.toMatch(/RQM-|MS-(CORE|FS)\d/)
    expect(text).not.toMatch(/\bN\d+\b/)
  })

  it('reads codes, "Không", and refuses blanks and unknown codes', async () => {
    expect(parseModuleCodes('m7; M31', run).ids).toHaveLength(2)
    expect(parseModuleCodes('Không', run)).toEqual({ ids: [], unknown: [] })
    expect(parseModuleCodes('', run).ids).toBeNull()
    expect(parseModuleCodes('M99', run).unknown).toEqual(['M99'])
    const p0 = run.profiles[0]
    await expect(filledForm(run, catalog, 'UE-A', (pid, code) => (pid === p0.profileId && code === 'L01' ? '' : null))).rejects.toThrow(/chưa chọn module/)
    await expect(filledForm(run, catalog, 'UE-A', (pid, code) => (pid === p0.profileId && code === 'L01' ? 'M99' : null))).rejects.toThrow(/không có trong catalog/)
    await expect(filledForm(run, catalog, 'UE-A', undefined, (pid, c) => (pid === p0.profileId ? [] : c))).rejects.toThrow(/phần ③ chưa chọn/)
    await expect(filledForm(run, catalog, 'UE-A', undefined, (pid, c) => (pid === p0.profileId ? [c[0], c[0]] : c))).rejects.toThrow(/chọn trùng/)
    const p2 = run.profiles.find(p => p.methods.G.length >= 3)!
    const ok = (await filledForm(run, catalog, 'UE-A', undefined, (pid, c) => (pid === p2.profileId ? c.slice(0, 2) : c))).form
    expect(ok.top5[p2.profileId]).toHaveLength(2)
    expect(independenceDeclared(ok)).toBe(true)
    expect(ok.startedAt).toBe('09:00')
  })

  it('scores every method on a five-module budget against the panel choices, with the diagnostics', async () => {
    const { form } = await filledForm(run, catalog, 'UE-A')
    expect(form.selections).toHaveLength(214)
    const scores = scoreRq1V4(run, form)
    expect(scores.every(s => s.methods.G.hit === 1 && s.methods.G.top5Overlap === 1)).toBe(true)
    const s = summarizeRq1V4(run, catalog, form)
    expect(s.means.G.gapCoverage!).toBeLessThanOrEqual(s.gStepGapCoverage!)
    expect(s.means.G.gapCoverageCeil!).toBeGreaterThanOrEqual(s.means.G.gapCoverage!)
    expect(s.means.C.gapCoverage!).toBeLessThan(s.means.G.gapCoverage!)
    expect(s.means.R.hit!).toBeLessThan(1)
    expect(Object.keys(s.paired).sort()).toEqual(['CL-C', 'G-C', 'G-CL', 'G-G0', 'G-R'])
    expect(s.panelLevels).toMatchObject({ sameSkillOtherLevel: 0, otherSkill: 0, gaps: 214 })
    expect(s.panelLevels.exactSets).toBe(214 - s.panelLevels.gapsWithoutChoice)
    expect(Object.keys(s.byLevelGap).sort()).toEqual(['HAS_LEVEL_GAP', 'NO_LEVEL_GAP'])
    const lm = levelMatch(run, catalog)
    expect(lm.G.rightLevel).toBe(lm.G.total)
    expect(lm.CL.total).toBe(250)
  })

  it('measures agreement and merges an adjudication of gaps and Top 5', async () => {
    const p0 = run.profiles[1], p1 = run.profiles.find(p => p.methods.G.length >= 2 && p !== run.profiles[1])!
    const a = (await filledForm(run, catalog, 'UE-A')).form
    const b = (await filledForm(run, catalog, 'UE-B', (pid, code) => (pid === p0.profileId && code === 'L01' ? 'Không' : null),
      (pid, c) => (pid === p1.profileId ? [...c].reverse() : c))).form
    const agr = selectionAgreement(run, a, b)
    expect(agr.gaps).toBe(214)
    expect(agr.disagreements).toHaveLength(1)
    expect(agr.exactGaps).toBe(213)
    expect(agr.kappa).toBeLessThan(1)
    expect(agr.top5Disagreements).toEqual([p1.profileId])
    expect(agr.top5Jaccard).toBe(1)
    const wb = await buildV4AdjudicationWorkbook(run, catalog, a, b)
    await expect((async () => mergeV4Adjudication(run, a, b, await toBuffer(wb)))()).rejects.toThrow(/chưa phân xử/)
    const ws = wb.getWorksheet(V4_ADJUDICATION_SHEET)!
    expect(ws.rowCount).toBe(3)
    expect(ws.getRow(3).getCell(3).value).toBe(V4_TOP5_ADJ_CODE)
    for (const r of [2, 3]) ws.getRow(r).getCell(8).value = String(ws.getRow(r).getCell(5).value)
    const merged = mergeV4Adjudication(run, a, b, await toBuffer(wb))
    expect(merged.adjudicated).toBe(true)
    expect(merged.selections.map(x => x.moduleIds)).toEqual(a.selections.map(x => x.moduleIds))
    expect(merged.top5[p1.profileId]).toEqual(a.top5[p1.profileId])
    expect(summarizeRq1V4(run, catalog, merged, [a, b]).agreement?.disagreements).toHaveLength(1)
  })

  it('lists the panel five-first modules with the gaps they were chosen for and each method\'s Top 5 membership', () => {
    const p = run.profiles.find(x => x.gaps.length >= 2)!
    const g = p.methods.G[0].moduleIds[0]
    const outside = run.catalogCodes.map(c => c.moduleId).find(id => !['G', 'CL', 'C'].some(m => p.methods[m as 'G'].some(u => u.moduleIds.includes(id))))!
    const form = {
      reviewerId: 'T', reviewedOn: null,
      selections: [
        { profileId: p.profileId, gapKey: p.gaps[0].key, moduleIds: [g], note: null },
        { profileId: p.profileId, gapKey: p.gaps[1].key, moduleIds: [g, outside], note: null },
      ],
      top5: { [p.profileId]: [g, outside, run.catalogCodes.map(c => c.moduleId).find(id => id !== g && id !== outside)!] },
    }
    const [first, second, third] = panelTopFive(p, form)
    expect(first).toMatchObject({ moduleId: g, gapCodes: [p.gaps[0].code, p.gaps[1].code] })
    expect(first.inTop5.G).toBe(true)
    expect(second).toEqual({ moduleId: outside, gapCodes: [p.gaps[1].code], inTop5: { G: false, CL: false, C: false } })
    expect(third.gapCodes).toEqual([])
    expect(panelTopFive(p, { ...form, top5: {} })).toEqual([])
  })
})
