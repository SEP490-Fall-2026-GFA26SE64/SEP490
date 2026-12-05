/**
 * RQ1 protocol v0.4.1: the panel chooses modules itself, from the whole catalog, without seeing module levels.
 *
 * Every method and the panel receive the same gaps of each profile: the role-level requirements (skill x
 * knowledge level) the learner has not met, derived from the raw facts (official evidence, baseline results).
 * Every method recommends exactly five modules (equal budget).
 *
 * - G  : gaps in prerequisite order; each step lists every module that TEACHES that skill x level. The Top 5 is
 *        the first five modules taken in step order. The step view (v0.3 ranking) is kept as a secondary unit.
 * - C+ : content-based with the level: one TF-IDF query per gap (skill name, definition, outcomes of that
 *        level) against module text without its level. No bindings, no prerequisites.
 * - C  : content-based without the level: one query per lacking skill (outcomes of every level).
 * - G0 : exact-binding ablation on the gaps. R: seeded random. Reference baselines.
 * - Panel: career goal (role and level), the level's requirements, the learner's gaps with their target outcomes,
 *          and the 72 modules under random codes M01…, with title, description and outcomes only. For each gap
 *          the reviewer writes every module that fills it (or "Không"); then, separately, the five modules the
 *          learner should take first, in order.
 */
import type { Cell, Workbook, Worksheet } from 'exceljs'
import * as XLSX from 'xlsx'
import {
  buildTfIdfModel,
  computeL2TfIdfVector,
  cosineSimilarity,
  deterministicTieHash,
  sortNeedsTopologically,
  tokenizeEnglishText,
  type KnowledgeLevel,
  type Rq1CatalogStore,
  type Rq1InputProfile,
  type Rq1Module,
  type Rq1SkillLevelRef,
} from './rq1BenchmarkEngine'
import { LEVEL_LABEL_VI, pairedBootstrap, profileSheetName, RQ1_V3_TOP_K, type Rq1V3Interval, type Rq1V3Unit } from './rq1PanelEngine'
import { EXCEL_COLOR, excelFont, loadExcel, solid, thin } from '../../shared/lib/excelTemplateStyle'

export const RQ1_V4_PROTOCOL = 'rq1-protocol-0.4.1'
/** Unchanged from 0.4 so that the catalog codes M01… stay the same. */
export const RQ1_V4_SEED = 'rq1-v04-20261204'
export const RQ1_V4_METHODS = ['G', 'CL', 'C', 'G0', 'R'] as const
export type Rq1V4Method = (typeof RQ1_V4_METHODS)[number]
export const RQ1_V4_METHOD_NAME: Record<Rq1V4Method, string> = { G: 'G', CL: 'C+', C: 'C', G0: 'G0', R: 'R' }
export const RQ1_V4_TOP_K = RQ1_V3_TOP_K
export const KNOWLEDGE_LEVELS: KnowledgeLevel[] = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED']

export const gapKey = (skillId: string, level: KnowledgeLevel) => `${skillId}|${level}`
export const parseGapKey = (key: string) => {
  const [skillId, knowledgeLevel] = key.split('|')
  return { skillId, knowledgeLevel: knowledgeLevel as KnowledgeLevel }
}

/** One required skill x level of the profile's role level with the raw evidence the learner has for it. */
export interface Rq1V4Fact {
  skillId: string
  knowledgeLevel: KnowledgeLevel
  baseline: 'PASSED' | 'FAILED' | null
  official: boolean
}

/** A gap shown to every method and to the panel. Codes follow catalog skill order, not the pathway order. */
export interface Rq1V4Gap {
  code: string
  key: string
  skillId: string
  knowledgeLevel: KnowledgeLevel
  skillName: string
  /** The learner holds the same skill at another level (official evidence or a passed baseline). */
  levelGap: boolean
}

export interface Rq1V4ProfileRun {
  profileId: string
  roleLevel: Rq1InputProfile['roleLevel']
  /** Required skills of the role level, in catalog order. */
  skills: string[]
  facts: Rq1V4Fact[]
  gaps: Rq1V4Gap[]
  /** Skills C searches for (no level). */
  contentSkills: string[]
  /** Five single-module units per method (equal budget). */
  methods: Record<Rq1V4Method, Rq1V3Unit[]>
  /** G's first five steps with every alternative module (the v0.3 unit), for the secondary step metric. */
  gSteps: Rq1V3Unit[]
  pathwayLength: number
  stratum: 'STEPS_LE5' | 'STEPS_GT5'
  levelGapCount: number
}

export interface Rq1V4Run {
  protocol: string
  seed: string
  catalogContentVersion: string
  /** Random catalog codes M01…, the same for every profile and reviewer. */
  catalogCodes: Array<{ code: string; moduleId: string }>
  profiles: Rq1V4ProfileRun[]
}

export function profileFacts(p: Rq1InputProfile, catalog: Rq1CatalogStore): Rq1V4Fact[] {
  const official = new Set(p.officialEvidence.map(e => gapKey(e.skillId, e.knowledgeLevel)))
  const baseline = new Map(p.baselineObservations.map(b => [gapKey(b.skillId, b.knowledgeLevel), b.outcome]))
  const order = new Map(catalog.skills.map((s, i) => [s.id, i]))
  return catalog.requirements
    .filter(r => r.roleLevel === p.roleLevel)
    .flatMap(r => r.requiredKnowledgeLevels.map(knowledgeLevel => ({ skillId: r.skillId, knowledgeLevel })))
    .sort((a, b) => (order.get(a.skillId) ?? 999) - (order.get(b.skillId) ?? 999) || KNOWLEDGE_LEVELS.indexOf(a.knowledgeLevel) - KNOWLEDGE_LEVELS.indexOf(b.knowledgeLevel))
    .map(f => {
      const k = gapKey(f.skillId, f.knowledgeLevel)
      return { ...f, baseline: baseline.get(k) ?? null, official: official.has(k) }
    })
}

/** The gap rule: a required skill x level without official evidence or a passed baseline. */
export function gapKeysOf(facts: Rq1V4Fact[]): string[] {
  return facts.filter(f => !f.official && f.baseline !== 'PASSED').map(f => gapKey(f.skillId, f.knowledgeLevel))
}

/** Skills the learner holds at some level: official evidence or a passed baseline. */
export function heldSkills(facts: Rq1V4Fact[]): Set<string> {
  return new Set(facts.filter(f => f.official || f.baseline === 'PASSED').map(f => f.skillId))
}

/** C's input: the lacking skills, without the level. */
export function contentGapSkills(gapKeys: string[]): string[] {
  return [...new Set(gapKeys.map(k => parseGapKey(k).skillId))]
}

/** Module as C, C+ and the panel see it: title, description and outcomes, with the level blanked. */
export const moduleWithoutLevel = (m: Rq1Module): Rq1Module => ({ ...m, knowledgeLevel: '' as unknown as KnowledgeLevel })

export function runRq1V4(profiles: Rq1InputProfile[], catalog: Rq1CatalogStore): Rq1V4Run {
  const skillById = new Map(catalog.skills.map(s => [s.id, s]))
  const versionOf = new Map(catalog.requirements.map(r => [r.skillId, r.skillVersion]))
  const bindingByModule = new Map(catalog.bindings.map(b => [b.moduleId, b]))
  const moduleIds = new Set(catalog.modules.map(m => m.id))
  const modulesByKey = new Map<string, string[]>()
  for (const b of catalog.bindings) {
    if (!moduleIds.has(b.moduleId)) continue
    const k = gapKey(b.skillId, b.knowledgeLevel)
    modulesByKey.set(k, [...(modulesByKey.get(k) ?? []), b.moduleId])
  }
  const tfidf = buildTfIdfModel(catalog.modules.map(moduleWithoutLevel))
  const codeSeed = `${RQ1_V4_SEED}:catalog`
  const catalogCodes = [...catalog.modules]
    .sort((a, b) => deterministicTieHash(codeSeed, '', a.id) - deterministicTieHash(codeSeed, '', b.id))
    .map((m, i) => ({ code: `M${String(i + 1).padStart(2, '0')}`, moduleId: m.id }))
  const queryOf = (skillId: string, levels: KnowledgeLevel[]) => {
    const s = skillById.get(skillId)
    const outcomes = s ? levels.flatMap(l => (s.knowledgeOutcomes[l] ?? []).map(o => o.text)) : []
    return computeL2TfIdfVector(tokenizeEnglishText([s?.name ?? skillId, s?.definition ?? '', outcomes.join(' ')].join(' ')), tfidf.idf)
  }

  const runs = profiles.map((p): Rq1V4ProfileRun => {
    const facts = profileFacts(p, catalog)
    const keys = gapKeysOf(facts)
    const dataset = p.learningNeeds.map(n => gapKey(n.skillId, n.knowledgeLevel)).sort()
    if ([...keys].sort().join(',') !== dataset.join(',')) throw new Error(`${p.profileId}: gaps from the raw facts differ from the dataset gaps`)
    const held = heldSkills(facts)
    const gaps: Rq1V4Gap[] = keys.map((key, i) => {
      const { skillId, knowledgeLevel } = parseGapKey(key)
      return { code: `L${String(i + 1).padStart(2, '0')}`, key, skillId, knowledgeLevel, skillName: skillById.get(skillId)?.name ?? skillId, levelGap: held.has(skillId) }
    })
    const gapByKey = new Map(gaps.map(g => [g.key, g]))
    const tie = (seed: string, moduleId: string) => deterministicTieHash(seed, p.profileId, moduleId)
    const topByScore = (score: (m: Rq1Module) => number) => [...catalog.modules]
      .map(m => ({ id: m.id, score: score(m), t: tie(RQ1_V4_SEED, m.id) }))
      .sort((a, b) => b.score - a.score || a.t - b.t)
      .slice(0, RQ1_V4_TOP_K)
      .map((x, i) => ({ rank: i + 1, moduleIds: [x.id], score: x.score }))
    const maxCosine = (queries: Array<Map<string, number>>) => (m: Rq1Module) => {
      const mv = tfidf.moduleVectors.get(m.id) ?? new Map<string, number>()
      return Math.round(Math.max(0, ...queries.map(q => cosineSimilarity(q, mv))) * 10000) / 10000
    }

    // G: gaps in prerequisite order, one step per gap with every module that teaches it; Top 5 = first five modules.
    const refs: Rq1SkillLevelRef[] = gaps.map(g => ({ skillId: g.skillId, knowledgeLevel: g.knowledgeLevel, skillVersion: versionOf.get(g.skillId) }))
    const { ordered } = sortNeedsTopologically(refs, catalog.prerequisites)
    const steps = ordered
      .map(n => {
        const k = gapKey(n.skillId, n.knowledgeLevel)
        return { gap: gapByKey.get(k)!, modules: [...(modulesByKey.get(k) ?? [])].sort() }
      })
      .filter(s => s.modules.length > 0)
    const gSteps: Rq1V3Unit[] = steps.slice(0, RQ1_V4_TOP_K).map((s, i) => ({ rank: i + 1, moduleIds: s.modules, needCode: s.gap.code }))
    const g: Rq1V3Unit[] = steps.flatMap(s => s.modules.map(id => ({ id, code: s.gap.code })))
      .slice(0, RQ1_V4_TOP_K)
      .map((x, i) => ({ rank: i + 1, moduleIds: [x.id], needCode: x.code }))

    // G0: exact-binding ablation.
    const keySet = new Set(keys)
    const g0 = topByScore(m => {
      const b = bindingByModule.get(m.id)
      return b && keySet.has(gapKey(b.skillId, b.knowledgeLevel)) ? 1 : 0
    })

    // C+: one query per gap with the outcomes of that level. C: one query per lacking skill, every level.
    const cl = gaps.length === 0 ? [] : topByScore(maxCosine(gaps.map(gp => queryOf(gp.skillId, [gp.knowledgeLevel]))))
    const contentSkills = contentGapSkills(keys)
    const c = contentSkills.length === 0 ? [] : topByScore(maxCosine(contentSkills.map(id => queryOf(id, KNOWLEDGE_LEVELS))))

    // R: seeded random order.
    const r = [...catalog.modules]
      .map(m => ({ id: m.id, t: tie(`${RQ1_V4_SEED}:random`, m.id) }))
      .sort((a, b) => a.t - b.t)
      .slice(0, RQ1_V4_TOP_K)
      .map((x, i) => ({ rank: i + 1, moduleIds: [x.id] }))

    return {
      profileId: p.profileId, roleLevel: p.roleLevel, skills: [...new Set(facts.map(f => f.skillId))], facts, gaps, contentSkills,
      methods: { G: g, CL: cl, C: c, G0: g0, R: r }, gSteps, pathwayLength: steps.length,
      stratum: steps.length > RQ1_V4_TOP_K ? 'STEPS_GT5' : 'STEPS_LE5', levelGapCount: gaps.filter(x => x.levelGap).length,
    }
  })
  return { protocol: RQ1_V4_PROTOCOL, seed: RQ1_V4_SEED, catalogContentVersion: catalog.modules[0]?.contentVersion ?? 'unknown', catalogCodes, profiles: runs }
}

// ---------------------------------------------------------------------------
// Panel form: catalog sheet (no level, no skill) and one sheet per profile
// ---------------------------------------------------------------------------

export const V4_OVERVIEW_SHEET = 'Tong_quan'
export const V4_CATALOG_SHEET = 'Catalog_module'
export const V4_REVIEWER_SHEET = 'Nguoi_cham'
export const V4_PROFILE_ID_CELL = 'B2'
export const V4_GAP_CODE_COL = 1
export const V4_GAP_PICK_COL = 6
export const V4_GAP_NOTE_COL = 7
export const V4_FORM_FILE = 'RQ1_v041_Phieu_Chon_Module.xlsx'
/** Reviewer sheet rows (column B holds the answer). */
export const V4_REVIEWER_ROWS = { alias: 1, date: 2, role: 3, involvement: 4, commitment: 5, startedAt: 6, finishedAt: 7, protocol: 8, catalog: 9, transparency: 10 } as const
const NONE_WORDS = new Set(['KHONG', 'KHÔNG', 'NONE', '-', '—'])
const TOP_ROW = /^T([1-9])$/

const PROFILE_SHEET_PATTERN = /^HS\d{2,}$/
const COLS = [9, 34, 16, 16, 16, 30, 26]
const rowHeightFor = (texts: Array<[string, number]>) =>
  Math.max(20, ...texts.map(([t, w]) => t.split('\n').reduce((s, line) => s + Math.max(1, Math.ceil(line.length / (w * 1.05))), 0) * 14.5 + 6))

export const gapLabel = (catalog: Rq1CatalogStore, key: string) => {
  const { skillId, knowledgeLevel } = parseGapKey(key)
  return `${catalog.skills.find(s => s.id === skillId)?.name ?? skillId} – ${LEVEL_LABEL_VI[knowledgeLevel] ?? knowledgeLevel}`
}

const INPUT = 'FFFFFBEB', AMBER = 'FFFEF3C7'
type Styler = (cell: Cell, opts?: { bold?: boolean; size?: number; color?: string; fill?: string; center?: boolean }) => void
function makeStyler(): Styler {
  const border = thin(EXCEL_COLOR.border)
  return (cell, opts = {}) => {
    cell.font = excelFont({ bold: opts.bold, size: opts.size ?? 10.5, color: { argb: opts.color ?? EXCEL_COLOR.text } })
    if (opts.fill) cell.fill = solid(opts.fill)
    cell.alignment = { vertical: 'top', wrapText: true, horizontal: opts.center ? 'center' : 'left' }
    cell.border = border
  }
}

function writeSection(ws: Worksheet, r: number, text: string): number {
  const c = ws.getCell(r, 1)
  c.value = text
  c.font = excelFont({ bold: true, size: 12, color: { argb: EXCEL_COLOR.white } })
  c.fill = solid(EXCEL_COLOR.slate)
  ws.mergeCells(r, 1, r, 7)
  ws.getRow(r).height = 20
  return r + 1
}

export async function buildSelectionFormWorkbook(run: Rq1V4Run, catalog: Rq1CatalogStore): Promise<Workbook> {
  const ExcelJS = await loadExcel()
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Adapt Learn Graph RQ1'
  wb.calcProperties.fullCalcOnLoad = true
  const style = makeStyler()
  const skillById = new Map(catalog.skills.map(s => [s.id, s]))
  const moduleById = new Map(catalog.modules.map(m => [m.id, m]))
  const levelScope = new Map(catalog.role.levels.map(l => [l.name, l.scope]))

  const guide = wb.addWorksheet('Huong_dan', { properties: { tabColor: { argb: EXCEL_COLOR.primary } } })
  guide.getColumn(1).width = 18
  guide.getColumn(2).width = 100
  const head = guide.addRow(['PHIẾU THẨM ĐỊNH RQ1 · CHỌN MODULE CHO NGƯỜI HỌC', ''])
  head.getCell(1).font = excelFont({ bold: true, size: 15, color: { argb: EXCEL_COLOR.primaryDark } })
  guide.mergeCells(1, 1, 1, 2)
  const guideRows: Array<[string, string, string?]> = [
    ['Mục đích', `Với mỗi người học, chọn trong catalog các module giúp họ lấp từng lỗ hổng, rồi chọn 5 module nên học trước. ${run.profiles.length} hồ sơ, mỗi hồ sơ một sheet (HS01…).`],
    ['Bạn được xem', `Mục tiêu nghề nghiệp (Application Developer và cấp), yêu cầu của cấp đó theo 3 mức Nền tảng / Trung cấp / Nâng cao, và các lỗ hổng người học còn thiếu kèm mục tiêu cần đạt.\nSheet "${V4_CATALOG_SHEET}" liệt kê ${run.catalogCodes.length} module với mã M01… theo thứ tự ngẫu nhiên. Module không ghi mức độ và kỹ năng: hãy đọc tiêu đề, mô tả và đầu ra để tự đánh giá.`],
    ['Phần ② · từng lỗ hổng', `Với từng lỗ hổng L01, L02…: ghi ở cột F mã TẤT CẢ module lấp được lỗ hổng đó ở đúng mức yêu cầu (vd: M07 hoặc M07, M31). Không giới hạn số lượng. Không có module phù hợp thì ghi "Không". Không để trống ô nào.`],
    ['Phần ③ · 5 module học trước', 'Nếu người học chỉ học được 5 module, đó là những module nào, theo thứ tự nên học (T1 học trước). Mỗi ô một mã. Được chọn ít hơn 5 nếu không đủ module phù hợp; không chọn trùng.'],
    ['Thế nào là phù hợp', 'Học xong module, người học đạt được mục tiêu của lỗ hổng ở đúng mức đó. Module cùng chủ đề nhưng nông hơn hoặc sâu hơn rõ rệt so với mức yêu cầu thì không chọn.', AMBER],
    ['Độc lập (bắt buộc)', `• Không xem kết quả của các thuật toán, trang kết quả, file rankings.json hay liên kết module–kỹ năng của catalog.\n• Không dùng công cụ AI hay script để điền phiếu.\n• Không trao đổi với người chấm khác trước khi cả hai nộp.\n• Ghi giờ bắt đầu, giờ kết thúc và xác nhận cam kết ở sheet "${V4_REVIEWER_SHEET}".`, AMBER],
    ['Quy tắc', `Chỉ điền cột F, G và sheet "${V4_REVIEWER_SHEET}". Không thêm/xóa dòng, không đổi tên sheet.`],
  ]
  for (const [label, text, fill] of guideRows) {
    const row = guide.addRow([label, text])
    row.getCell(1).font = excelFont({ bold: true, size: 11 })
    row.getCell(2).font = excelFont({ size: 11 })
    row.eachCell(c => { c.alignment = { wrapText: true, vertical: 'top' }; if (fill) c.fill = solid(fill) })
    row.height = rowHeightFor([[text, 100]])
  }

  const overview = wb.addWorksheet(V4_OVERVIEW_SHEET, { views: [{ state: 'frozen', ySplit: 1 }], properties: { tabColor: { argb: EXCEL_COLOR.primaryDark } } })
  ;[6, 14, 22, 10, 12, 12, 12].forEach((w, i) => { overview.getColumn(i + 1).width = w })
  const oh = overview.addRow(['#', 'Sheet', 'Profile ID', 'Cấp', 'Lỗ hổng', 'Đã điền ②', 'Top 5 ③'])
  oh.eachCell(c => style(c, { bold: true, color: EXCEL_COLOR.white, fill: EXCEL_COLOR.primary }))

  // Catalog: random codes, no level, no skill, no binding.
  const cat = wb.addWorksheet(V4_CATALOG_SHEET, { views: [{ state: 'frozen', ySplit: 1 }], properties: { tabColor: { argb: EXCEL_COLOR.slate } } })
  ;[8, 34, 64, 64].forEach((w, i) => { cat.getColumn(i + 1).width = w })
  const ch = cat.addRow(['Mã', 'Tiêu đề module', 'Mô tả', 'Sau module, người học có thể'])
  ch.eachCell(c => style(c, { bold: true, color: EXCEL_COLOR.white, fill: EXCEL_COLOR.primary }))
  for (const { code, moduleId } of run.catalogCodes) {
    const m = moduleById.get(moduleId)!
    const outcomes = m.learningOutcomes.map(o => `• ${o}`).join('\n')
    const row = cat.addRow([code, m.title, m.description, outcomes])
    row.eachCell((c, i) => style(c, { bold: i <= 2, center: i === 1 }))
    row.height = rowHeightFor([[m.description, 64], [outcomes, 64], [m.title, 34]])
  }
  cat.autoFilter = { from: 'A1', to: 'D1' }

  run.profiles.forEach((p, pi) => {
    const name = profileSheetName(pi)
    const ws = wb.addWorksheet(name)
    COLS.forEach((w, i) => { ws.getColumn(i + 1).width = w })
    ws.views = [{ state: 'normal', zoomScale: 100, showGridLines: false }]
    const merge = (row: number, from: number, to: number) => ws.mergeCells(row, from, row, to)
    let r = 1
    const title = ws.getCell(r, 1)
    title.value = `Hồ sơ ${String(pi + 1).padStart(2, '0')} / ${run.profiles.length}  ·  Mục tiêu: Application Developer – ${p.roleLevel}`
    title.font = excelFont({ bold: true, size: 15, color: { argb: EXCEL_COLOR.primaryDark } })
    merge(r, 1, 6)
    const back = ws.getCell(r, 7)
    back.value = { text: '← Tổng quan', hyperlink: `#'${V4_OVERVIEW_SHEET}'!A1` }
    back.font = excelFont({ color: { argb: EXCEL_COLOR.primary }, underline: true })
    ws.getRow(r).height = 24
    r += 1
    for (const [k, v] of [['Profile ID', p.profileId], ['Phạm vi cấp', levelScope.get(p.roleLevel) ?? '']] as Array<[string, string]>) {
      ws.getCell(r, 1).value = k
      style(ws.getCell(r, 1), { bold: true, fill: EXCEL_COLOR.muted })
      merge(r, 2, 7)
      ws.getCell(r, 2).value = v
      style(ws.getCell(r, 2), {})
      ws.getRow(r).height = rowHeightFor([[v, 140]])
      r += 1
    }
    r += 1

    r = writeSection(ws, r, `① YÊU CẦU CỦA CẤP ${p.roleLevel.toUpperCase()} · ${p.skills.length} kỹ năng, ${p.facts.length} mức yêu cầu`)
    const rh = ws.getRow(r)
    ;['#', 'Kỹ năng', 'Nền tảng', 'Trung cấp', 'Nâng cao', 'Mô tả kỹ năng', ''].forEach((t, i) => { rh.getCell(i + 1).value = t })
    merge(r, 6, 7)
    for (let c = 1; c <= 7; c++) style(rh.getCell(c), { bold: true, fill: EXCEL_COLOR.muted, center: c !== 2 && c !== 6 })
    r += 1
    p.skills.forEach((id, si) => {
      const s = skillById.get(id)
      const row = ws.getRow(r)
      row.getCell(1).value = si + 1
      row.getCell(2).value = s?.name ?? id
      row.getCell(6).value = s?.definition ?? ''
      merge(r, 6, 7)
      for (let c = 1; c <= 7; c++) style(row.getCell(c), { bold: c === 2, center: c === 1 })
      KNOWLEDGE_LEVELS.forEach((lvl, li) => {
        const required = p.facts.some(f => f.skillId === id && f.knowledgeLevel === lvl)
        const missing = p.gaps.some(g => g.skillId === id && g.knowledgeLevel === lvl)
        const cell = row.getCell(3 + li)
        cell.value = !required ? '—' : missing ? 'Yêu cầu · còn thiếu' : 'Yêu cầu · đã đạt'
        style(cell, { center: true, bold: missing, fill: missing ? AMBER : undefined, color: required ? EXCEL_COLOR.text : EXCEL_COLOR.textMuted })
      })
      row.height = rowHeightFor([[s?.name ?? '', COLS[1]], [s?.definition ?? '', COLS[5] + COLS[6]]])
      r += 1
    })
    r += 1

    r = writeSection(ws, r, `② NGƯỜI HỌC CÒN THIẾU · ${p.gaps.length} lỗ hổng · cột F: mã TẤT CẢ module lấp được lỗ hổng, hoặc "Không"`)
    const gh = ws.getRow(r)
    ;['Mã', 'Lỗ hổng (kỹ năng – mức)', 'Mục tiêu cần đạt ở mức này', '', '', 'Module phù hợp (M…)', 'Ghi chú'].forEach((t, i) => { gh.getCell(i + 1).value = t })
    merge(r, 3, 5)
    for (let c = 1; c <= 7; c++) style(gh.getCell(c), { bold: true, color: EXCEL_COLOR.white, fill: EXCEL_COLOR.primary, center: true })
    r += 1
    const first = r
    for (const g of p.gaps) {
      const row = ws.getRow(r)
      const goals = (skillById.get(g.skillId)?.knowledgeOutcomes[g.knowledgeLevel] ?? []).map(o => `• ${o.text}`).join('\n')
      row.getCell(1).value = g.code
      row.getCell(2).value = gapLabel(catalog, g.key)
      row.getCell(3).value = goals
      merge(r, 3, 5)
      for (let c = 1; c <= 7; c++) style(row.getCell(c), { bold: c <= 2, center: c === 1 || c === V4_GAP_PICK_COL, fill: c >= V4_GAP_PICK_COL ? INPUT : undefined })
      row.getCell(V4_GAP_PICK_COL).font = excelFont({ bold: true, size: 12 })
      row.height = rowHeightFor([[goals, COLS[2] * 3], [gapLabel(catalog, g.key), COLS[1]]])
      r += 1
    }
    const last = r - 1
    r += 1

    r = writeSection(ws, r, '③ NẾU CHỈ HỌC ĐƯỢC 5 MODULE · cột F: một mã mỗi ô, T1 học trước (được ít hơn 5)')
    const th = ws.getRow(r)
    ;['Thứ tự', 'Ý nghĩa', '', '', '', 'Mã module (M…)', 'Ghi chú'].forEach((t, i) => { th.getCell(i + 1).value = t })
    merge(r, 2, 5)
    for (let c = 1; c <= 7; c++) style(th.getCell(c), { bold: true, color: EXCEL_COLOR.white, fill: EXCEL_COLOR.primary, center: true })
    r += 1
    const topFirst = r
    for (let k = 1; k <= RQ1_V4_TOP_K; k++) {
      const row = ws.getRow(r)
      row.getCell(1).value = `T${k}`
      row.getCell(2).value = k === 1 ? 'Học đầu tiên' : `Học thứ ${k}`
      merge(r, 2, 5)
      for (let c = 1; c <= 7; c++) style(row.getCell(c), { bold: c === 1, center: c === 1 || c === V4_GAP_PICK_COL, fill: c >= V4_GAP_PICK_COL ? INPUT : undefined })
      row.getCell(V4_GAP_PICK_COL).font = excelFont({ bold: true, size: 12 })
      r += 1
    }
    const o = overview.addRow([pi + 1, { text: name, hyperlink: `#'${name}'!A1` }, p.profileId, p.roleLevel, p.gaps.length,
      { formula: `COUNTA('${name}'!F${first}:F${last})&"/${p.gaps.length}"`, result: `0/${p.gaps.length}` },
      { formula: `COUNTA('${name}'!F${topFirst}:F${r - 1})&"/${RQ1_V4_TOP_K}"`, result: `0/${RQ1_V4_TOP_K}` }])
    for (let c = 1; c <= 7; c++) style(o.getCell(c), { center: c !== 3 })
    o.getCell(2).font = excelFont({ size: 10.5, underline: true, color: { argb: EXCEL_COLOR.primary } })
  })

  const reviewer = wb.addWorksheet(V4_REVIEWER_SHEET)
  reviewer.getColumn(1).width = 64
  reviewer.getColumn(2).width = 40
  const rows: Array<[string, string, boolean]> = [
    ['Mã người chấm (bí danh)', '', true], ['Ngày chấm', '', true], ['Vai trò', 'Thành viên nhóm thẩm định nội bộ', false],
    ['Có tham gia dựng catalog/thuật toán? (Có/Không)', '', true],
    ['Cam kết: không xem kết quả thuật toán, rankings.json, liên kết catalog; không dùng AI/script để điền (Có/Không)', '', true],
    ['Giờ bắt đầu (vd 09:00)', '', true], ['Giờ kết thúc (vd 11:30)', '', true],
    ['Protocol', RQ1_V4_PROTOCOL, false], ['Catalog', run.catalogContentVersion, false], ['Ghi chú minh bạch (nếu có)', '', true],
  ]
  for (const [k, v, input] of rows) {
    const row = reviewer.addRow([k, v])
    style(row.getCell(1), { bold: true, fill: EXCEL_COLOR.muted })
    style(row.getCell(2), { fill: input ? INPUT : undefined })
  }
  wb.views = [{ x: 0, y: 0, width: 20000, height: 12000, firstSheet: 0, activeTab: 0, visibility: 'visible' }]
  return wb
}

// ---------------------------------------------------------------------------
// Reading a filled form
// ---------------------------------------------------------------------------

export interface Rq1V4Selection {
  profileId: string
  gapKey: string
  moduleIds: string[]
  note: string | null
}

export interface Rq1V4ExpertForm {
  reviewerId: string | null
  reviewedOn: string | null
  involvement?: string | null
  /** The independence commitment as written ("Có" expected). */
  commitment?: string | null
  startedAt?: string | null
  finishedAt?: string | null
  transparency?: string | null
  adjudicated?: boolean
  selections: Rq1V4Selection[]
  /** Per profile: the panel's ordered "learn these five first" list (1–5 modules). */
  top5: Record<string, string[]>
}

const throwErrors = (errors: string[]) => {
  if (errors.length) throw new Error(errors.slice(0, 12).join('\n') + (errors.length > 12 ? `\n… và ${errors.length - 12} lỗi khác.` : ''))
}

/** "M07, M31" -> module ids; "Không" -> []; empty -> null. Unknown codes are reported. */
export function parseModuleCodes(raw: unknown, run: Rq1V4Run): { ids: string[] | null; unknown: string[] } {
  const text = String(raw ?? '').trim()
  if (!text) return { ids: null, unknown: [] }
  if (NONE_WORDS.has(text.toUpperCase())) return { ids: [], unknown: [] }
  const byCode = new Map(run.catalogCodes.map(c => [c.code, c.moduleId]))
  const codes = text.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean).map(c => (/^M\d$/.test(c) ? `M0${c.slice(1)}` : c))
  return { ids: [...new Set(codes.filter(c => byCode.has(c)).map(c => byCode.get(c)!))], unknown: codes.filter(c => !byCode.has(c)) }
}

/** Excel stores a typed time as a day fraction and a date as a serial; keep text as written. */
const cellText = (v: unknown, kind: 'date' | 'time' | 'text'): string | null => {
  if (v === undefined || v === null || String(v).trim() === '') return null
  if (typeof v === 'number' && kind === 'date') return new Date(Date.UTC(1899, 11, 30) + v * 86_400_000).toISOString().slice(0, 10)
  if (typeof v === 'number' && kind === 'time') {
    const minutes = Math.round((v % 1) * 1440)
    return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`
  }
  return String(v).trim()
}

export function parseSelectionForm(buffer: ArrayBuffer, run: Rq1V4Run): Rq1V4ExpertForm {
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' })
  const sheets = wb.SheetNames.filter(n => PROFILE_SHEET_PATTERN.test(n))
  if (!sheets.length || !wb.Sheets[V4_CATALOG_SHEET]) throw new Error('Không phải phiếu chọn module v0.4. Hãy dùng phiếu tải từ trang này.')
  const catalogCodes = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[V4_CATALOG_SHEET], { header: 1, defval: null }).slice(1)
    .map(row => String(row[0] ?? '').trim()).filter(Boolean)
  if (catalogCodes.join(',') !== run.catalogCodes.map(c => c.code).join(',')) throw new Error('Sheet catalog của phiếu không khớp lần chạy hiện tại (mã M… khác).')
  const byProfile = new Map(run.profiles.map(p => [p.profileId, p]))
  const byCode = new Map(run.catalogCodes.map(c => [c.code, c.moduleId]))
  const selections: Rq1V4Selection[] = []
  const top5: Record<string, string[]> = {}
  const errors: string[] = []
  const seenProfiles = new Set<string>()
  for (const name of sheets) {
    const ws = wb.Sheets[name]
    const profileId = String(ws[V4_PROFILE_ID_CELL]?.v ?? '').trim()
    const p = byProfile.get(profileId)
    if (!p) { errors.push(`Sheet ${name}: hồ sơ "${profileId}" không thuộc lần chạy hiện tại.`); continue }
    if (seenProfiles.has(profileId)) { errors.push(`Sheet ${name}: hồ sơ ${profileId} bị lặp.`); continue }
    seenProfiles.add(profileId)
    const seen = new Set<string>()
    const top: string[] = []
    let topRows = 0
    XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null, blankrows: true }).forEach((row, i) => {
      const code = String(row[V4_GAP_CODE_COL - 1] ?? '').trim()
      const raw = row[V4_GAP_PICK_COL - 1]
      if (TOP_ROW.test(code)) {
        topRows += 1
        const text = String(raw ?? '').trim().toUpperCase()
        if (!text) return
        const at = `${name} dòng ${i + 1} (${code})`
        const codes = text.split(/[^A-Z0-9]+/).filter(Boolean).map(c => (/^M\d$/.test(c) ? `M0${c.slice(1)}` : c))
        if (codes.length !== 1) { errors.push(`${at}: mỗi ô Top 5 chỉ ghi một mã.`); return }
        const id = byCode.get(codes[0])
        if (!id) { errors.push(`${at}: mã module không có trong catalog: ${codes[0]}.`); return }
        if (top.includes(id)) { errors.push(`${at}: ${codes[0]} bị chọn trùng.`); return }
        top.push(id)
        return
      }
      if (!/^L\d+$/.test(code)) return
      const gap = p.gaps.find(g => g.code === code)
      const at = `${name} dòng ${i + 1} (${code})`
      if (!gap) { errors.push(`${at}: lỗ hổng không thuộc hồ sơ.`); return }
      if (seen.has(code)) { errors.push(`${at}: lỗ hổng bị lặp.`); return }
      seen.add(code)
      const { ids, unknown } = parseModuleCodes(raw, run)
      if (ids === null) { errors.push(`${at}: chưa chọn module (ghi mã M… hoặc "Không").`); return }
      if (unknown.length) { errors.push(`${at}: mã module không có trong catalog: ${unknown.join(', ')}.`); return }
      selections.push({ profileId, gapKey: gap.key, moduleIds: ids, note: String(row[V4_GAP_NOTE_COL - 1] ?? '').trim() || null })
    })
    if (seen.size !== p.gaps.length) errors.push(`Sheet ${name}: có ${seen.size}/${p.gaps.length} lỗ hổng.`)
    if (topRows !== RQ1_V4_TOP_K) errors.push(`Sheet ${name}: không có phần ③ (5 module học trước). Hãy dùng phiếu v0.4.1.`)
    else if (!top.length) errors.push(`Sheet ${name}: phần ③ chưa chọn module nào.`)
    top5[profileId] = top
  }
  const missing = run.profiles.filter(p => !seenProfiles.has(p.profileId))
  if (missing.length) errors.push(`Thiếu ${missing.length} hồ sơ: ${missing.slice(0, 5).map(p => p.profileId).join(', ')}${missing.length > 5 ? '…' : ''}.`)
  throwErrors(errors)

  const meta = wb.Sheets[V4_REVIEWER_SHEET]
  const at = (row: number, kind: 'date' | 'time' | 'text' = 'text') => cellText(meta?.[`B${row}`]?.v, kind)
  const R = V4_REVIEWER_ROWS
  return {
    reviewerId: at(R.alias), reviewedOn: at(R.date, 'date'), involvement: at(R.involvement), commitment: at(R.commitment),
    startedAt: at(R.startedAt, 'time'), finishedAt: at(R.finishedAt, 'time'), transparency: at(R.transparency), selections, top5,
  }
}

/** The form's independence declaration is complete: commitment "Có", start and end times. */
export const independenceDeclared = (f: Rq1V4ExpertForm) => /^c[oó]$/i.test(f.commitment ?? '') && !!f.startedAt && !!f.finishedAt

// ---------------------------------------------------------------------------
// Two reviewers: agreement, adjudication, merged form
// ---------------------------------------------------------------------------

export const V4_ADJUDICATION_SHEET = 'Phan_xu'
export const V4_ADJUDICATION_FILE = 'RQ1_v041_Phan_Xu.xlsx'
export const V4_TOP5_ADJ_CODE = 'TOP5'

const selKey = (s: { profileId: string; gapKey: string }) => `${s.profileId}|${s.gapKey}`
const sameSet = (x: string[], y: string[]) => [...x].sort().join(',') === [...y].sort().join(',')
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0)
const jaccard = (x: string[], y: string[]) => {
  const union = new Set([...x, ...y]).size
  return union ? x.filter(id => y.includes(id)).length / union : 1
}

export interface Rq1V4Agreement {
  gaps: number
  /** Gaps on which both reviewers chose exactly the same modules. */
  exactGaps: number
  meanJaccard: number
  /** Cohen's kappa over every gap x catalog module decision (chosen / not chosen). */
  kappa: number
  disagreements: Array<{ a: Rq1V4Selection; b: Rq1V4Selection }>
  /** Top 5: mean Jaccard of the two sets, profiles with the same ordered list, and profiles whose lists differ. */
  top5Jaccard: number
  top5Exact: number
  top5Disagreements: string[]
}

export function selectionAgreement(run: Rq1V4Run, a: Rq1V4ExpertForm, b: Rq1V4ExpertForm): Rq1V4Agreement {
  const bs = new Map(b.selections.map(s => [selKey(s), s]))
  const n = run.catalogCodes.length
  let both = 0, onlyA = 0, onlyB = 0, neither = 0, exact = 0
  const jac: number[] = []
  const disagreements: Rq1V4Agreement['disagreements'] = []
  for (const x of a.selections) {
    const y = bs.get(selKey(x))
    if (!y) continue
    const B = new Set(y.moduleIds)
    const inter = x.moduleIds.filter(id => B.has(id)).length
    both += inter
    onlyA += x.moduleIds.length - inter
    onlyB += y.moduleIds.length - inter
    neither += n - new Set([...x.moduleIds, ...y.moduleIds]).size
    jac.push(jaccard(x.moduleIds, y.moduleIds))
    if (sameSet(x.moduleIds, y.moduleIds)) exact += 1
    else disagreements.push({ a: x, b: y })
  }
  const total = both + onlyA + onlyB + neither || 1
  const po = (both + neither) / total
  const pe = ((both + onlyA) / total) * ((both + onlyB) / total) + ((neither + onlyB) / total) * ((neither + onlyA) / total)
  const profiles = run.profiles.map(p => p.profileId).filter(id => a.top5[id] && b.top5[id])
  const top5Disagreements = profiles.filter(id => a.top5[id].join(',') !== b.top5[id].join(','))
  return {
    gaps: jac.length, exactGaps: exact, meanJaccard: mean(jac), kappa: pe === 1 ? 1 : (po - pe) / (1 - pe), disagreements,
    top5Jaccard: mean(profiles.map(id => jaccard(a.top5[id], b.top5[id]))), top5Exact: profiles.length - top5Disagreements.length, top5Disagreements,
  }
}

export async function buildV4AdjudicationWorkbook(run: Rq1V4Run, catalog: Rq1CatalogStore, a: Rq1V4ExpertForm, b: Rq1V4ExpertForm): Promise<Workbook> {
  const ExcelJS = await loadExcel()
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(V4_ADJUDICATION_SHEET, { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = [
    { header: 'Profile ID', key: 'pid', width: 20 }, { header: 'Sheet', key: 'sheet', width: 7 }, { header: 'Mã', key: 'code', width: 7 },
    { header: 'Lỗ hổng (kỹ năng – mức) hoặc Top 5', key: 'gap', width: 40 }, { header: 'Người 1', key: 'a', width: 22 }, { header: 'Người 2', key: 'b', width: 22 },
    { header: 'Module chỉ một người chọn', key: 'diff', width: 60 }, { header: 'Cuối (M… hoặc Không; Top 5: theo thứ tự)', key: 'final', width: 26 }, { header: 'Lý do', key: 'why', width: 30 },
  ]
  ws.getRow(1).font = { bold: true }
  const codeOf = new Map(run.catalogCodes.map(c => [c.moduleId, c.code]))
  const titleOf = new Map(catalog.modules.map(m => [m.id, m.title]))
  const sheetOf = new Map(run.profiles.map((p, i) => [p.profileId, profileSheetName(i)]))
  const codes = (ids: string[], ordered = false) => (ids.length ? (ordered ? ids.map(id => codeOf.get(id)) : ids.map(id => codeOf.get(id)).sort()).join(', ') : 'Không')
  const onlyOne = (x: string[], y: string[]) => [...x.filter(id => !y.includes(id)).map(id => `${codeOf.get(id)} ${titleOf.get(id)} (người 1)`),
    ...y.filter(id => !x.includes(id)).map(id => `${codeOf.get(id)} ${titleOf.get(id)} (người 2)`)].join('\n')
  const agreement = selectionAgreement(run, a, b)
  const add = (values: Record<string, unknown>) => {
    const row = ws.addRow(values)
    row.alignment = { vertical: 'top', wrapText: true }
    row.getCell('final').fill = solid(EXCEL_COLOR.tint)
  }
  for (const { a: x, b: y } of agreement.disagreements) {
    const gap = run.profiles.find(q => q.profileId === x.profileId)!.gaps.find(g => g.key === x.gapKey)!
    add({ pid: x.profileId, sheet: sheetOf.get(x.profileId), code: gap.code, gap: gapLabel(catalog, x.gapKey), a: codes(x.moduleIds), b: codes(y.moduleIds), diff: onlyOne(x.moduleIds, y.moduleIds) })
  }
  for (const pid of agreement.top5Disagreements) {
    add({ pid, sheet: sheetOf.get(pid), code: V4_TOP5_ADJ_CODE, gap: '5 module học trước (theo thứ tự)', a: codes(a.top5[pid], true), b: codes(b.top5[pid], true),
      diff: onlyOne(a.top5[pid], b.top5[pid]) || 'Cùng module, khác thứ tự' })
  }
  return wb
}

/** Agreed answers keep the shared choice; each disputed gap or Top 5 takes the third person's "Cuối". */
export function mergeV4Adjudication(run: Rq1V4Run, a: Rq1V4ExpertForm, b: Rq1V4ExpertForm, buffer: ArrayBuffer): Rq1V4ExpertForm {
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' })
  const ws = wb.Sheets[V4_ADJUDICATION_SHEET]
  if (!ws) throw new Error(`Không tìm thấy sheet "${V4_ADJUDICATION_SHEET}". Hãy dùng file phân xử tải từ trang này.`)
  const decided = new Map<string, unknown>()
  XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null }).slice(1).forEach(r => {
    const pid = String(r[0] ?? '').trim(), code = String(r[2] ?? '').trim()
    if (pid && code) decided.set(`${pid}|${code}`, r[7])
  })
  const errors: string[] = []
  const final = new Map<string, Rq1V4Selection>()
  const agreement = selectionAgreement(run, a, b)
  for (const { a: x } of agreement.disagreements) {
    const gap = run.profiles.find(p => p.profileId === x.profileId)!.gaps.find(g => g.key === x.gapKey)!
    const { ids, unknown } = parseModuleCodes(decided.get(`${x.profileId}|${gap.code}`), run)
    const at = `${x.profileId} ${gap.code}`
    if (ids === null) { errors.push(`${at}: chưa có lựa chọn cuối.`); continue }
    if (unknown.length) { errors.push(`${at}: mã không có trong catalog: ${unknown.join(', ')}.`); continue }
    final.set(selKey(x), { ...x, moduleIds: ids, note: null })
  }
  const top5 = { ...a.top5 }
  for (const pid of agreement.top5Disagreements) {
    const { ids, unknown } = parseModuleCodes(decided.get(`${pid}|${V4_TOP5_ADJ_CODE}`), run)
    const at = `${pid} ${V4_TOP5_ADJ_CODE}`
    if (!ids?.length) { errors.push(`${at}: chưa có Top 5 cuối.`); continue }
    if (unknown.length || ids.length > RQ1_V4_TOP_K) { errors.push(`${at}: Top 5 cuối không hợp lệ.`); continue }
    top5[pid] = ids
  }
  throwErrors(errors.length ? [`${errors.length} mục chưa phân xử xong:`, ...errors] : [])
  return {
    reviewerId: `${a.reviewerId ?? 'Người 1'} + ${b.reviewerId ?? 'Người 2'} (đã phân xử)`, reviewedOn: null, adjudicated: true,
    selections: a.selections.map(x => final.get(selKey(x)) ?? x), top5,
  }
}

// ---------------------------------------------------------------------------
// Scoring against the panel's choices
// ---------------------------------------------------------------------------

export interface Rq1V4MethodProfileScore {
  /** Primary. Share of the gaps with a panel choice that have a chosen module in the Top 5; null when none has one. */
  gapCoverage: number | null
  /** Covered gaps / min(5, gaps with a choice): the same ceiling for every method. */
  gapCoverageCeil: number | null
  /** Gap coverage over level gaps only (the learner holds the skill at another level). */
  levelGapCoverage: number | null
  hit: number
  precision: number
  /** Chosen modules recommended in the Top 5 / all chosen modules. */
  recall: number | null
  ndcg: number | null
  /** Panel Top 5 found in the method's Top 5 / size of the panel Top 5. */
  top5Overlap: number | null
  /** Order agreement with the panel Top 5: graded nDCG with gain 6 − panel rank. */
  top5Ndcg: number | null
}

export interface Rq1V4ProfileScore {
  profileId: string
  roleLevel: string
  stratum: Rq1V4ProfileRun['stratum']
  hasLevelGap: boolean
  chosenCount: number
  methods: Record<Rq1V4Method, Rq1V4MethodProfileScore>
  /** Secondary: G scored by steps (a step counts when any of its alternatives covers the gap). */
  gStepGapCoverage: number | null
}

const dcg = (gains: number[]) => gains.reduce((s, g, i) => s + g / Math.log2(i + 2), 0)

export function scoreRq1V4(run: Rq1V4Run, form: Rq1V4ExpertForm): Rq1V4ProfileScore[] {
  const sel = new Map(form.selections.map(s => [selKey(s), s.moduleIds]))
  return run.profiles.map(p => {
    const byGap = p.gaps.map(g => ({ gap: g, chosen: new Set(sel.get(`${p.profileId}|${g.key}`) ?? []) }))
    const chosen = new Set(byGap.flatMap(x => [...x.chosen]))
    const withChoice = byGap.filter(x => x.chosen.size > 0)
    const levelWithChoice = withChoice.filter(x => x.gap.levelGap)
    const panelTop = form.top5[p.profileId] ?? []
    const panelGain = new Map(panelTop.map((id, i) => [id, RQ1_V4_TOP_K + 1 - (i + 1)]))
    const idcgTop = dcg(panelTop.map((_, i) => RQ1_V4_TOP_K - i))
    const idcg = dcg(Array.from({ length: Math.min(chosen.size, RQ1_V4_TOP_K) }, () => 1))
    const coverageOf = (recommended: Set<string>) => {
      const covers = (x: { chosen: Set<string> }) => [...x.chosen].some(id => recommended.has(id))
      return {
        covered: withChoice.filter(covers).length,
        level: levelWithChoice.length ? levelWithChoice.filter(covers).length / levelWithChoice.length : null,
      }
    }
    const methods = {} as Record<Rq1V4Method, Rq1V4MethodProfileScore>
    for (const m of RQ1_V4_METHODS) {
      const ids = p.methods[m].flatMap(u => u.moduleIds)
      const recommended = new Set(ids)
      const relevant = ids.map(id => chosen.has(id))
      const { covered, level } = coverageOf(recommended)
      methods[m] = {
        gapCoverage: withChoice.length ? covered / withChoice.length : null,
        gapCoverageCeil: withChoice.length ? covered / Math.min(RQ1_V4_TOP_K, withChoice.length) : null,
        levelGapCoverage: level,
        hit: relevant.some(Boolean) ? 1 : 0,
        precision: relevant.filter(Boolean).length / RQ1_V4_TOP_K,
        recall: chosen.size ? [...chosen].filter(id => recommended.has(id)).length / chosen.size : null,
        ndcg: idcg > 0 ? dcg(relevant.map(Number)) / idcg : null,
        top5Overlap: panelTop.length ? panelTop.filter(id => recommended.has(id)).length / panelTop.length : null,
        top5Ndcg: idcgTop > 0 ? dcg(ids.map(id => panelGain.get(id) ?? 0)) / idcgTop : null,
      }
    }
    const steps = coverageOf(new Set(p.gSteps.flatMap(u => u.moduleIds)))
    return {
      profileId: p.profileId, roleLevel: p.roleLevel, stratum: p.stratum, hasLevelGap: p.levelGapCount > 0, chosenCount: chosen.size, methods,
      gStepGapCoverage: withChoice.length ? steps.covered / withChoice.length : null,
    }
  })
}

export interface Rq1V4LevelMatch { rightLevel: number; sameSkillOtherLevel: number; otherSkill: number; total: number }

/**
 * Diagnostic from the catalog bindings (secondary, uses G's own data): of each method's Top-5 modules, how many
 * teach one of the profile's gaps at its level, the same skill at another level, or another skill.
 */
export function levelMatch(run: Rq1V4Run, catalog: Rq1CatalogStore): Record<Rq1V4Method, Rq1V4LevelMatch> {
  const binding = new Map(catalog.bindings.map(b => [b.moduleId, b]))
  const out = {} as Record<Rq1V4Method, Rq1V4LevelMatch>
  for (const m of RQ1_V4_METHODS) {
    const s: Rq1V4LevelMatch = { rightLevel: 0, sameSkillOtherLevel: 0, otherSkill: 0, total: 0 }
    for (const p of run.profiles) {
      const keys = new Set(p.gaps.map(g => g.key))
      const skills = new Set(p.gaps.map(g => g.skillId))
      for (const id of p.methods[m].flatMap(u => u.moduleIds)) {
        const b = binding.get(id)
        s.total += 1
        if (b && keys.has(gapKey(b.skillId, b.knowledgeLevel))) s.rightLevel += 1
        else if (b && skills.has(b.skillId)) s.sameSkillOtherLevel += 1
        else s.otherSkill += 1
      }
    }
    out[m] = s
  }
  return out
}

/**
 * How the panel's per-gap choices relate to the catalog: of the modules chosen for a gap, how many are bound to
 * that skill at that level, to the same skill at another level, or to another skill. `exactSets` counts gaps whose
 * chosen set is exactly the catalog's set for that gap: a very high share may mean the panel read the bindings.
 */
export function panelLevelAgreement(catalog: Rq1CatalogStore, form: Rq1V4ExpertForm): Rq1V4LevelMatch & { gapsWithoutChoice: number; exactSets: number; gaps: number } {
  const binding = new Map(catalog.bindings.map(b => [b.moduleId, b]))
  const out = { rightLevel: 0, sameSkillOtherLevel: 0, otherSkill: 0, total: 0, gapsWithoutChoice: 0, exactSets: 0, gaps: form.selections.length }
  for (const s of form.selections) {
    if (!s.moduleIds.length) out.gapsWithoutChoice += 1
    const { skillId } = parseGapKey(s.gapKey)
    const bound = catalog.bindings.filter(b => gapKey(b.skillId, b.knowledgeLevel) === s.gapKey).map(b => b.moduleId)
    if (s.moduleIds.length && sameSet(s.moduleIds, bound)) out.exactSets += 1
    for (const id of s.moduleIds) {
      const b = binding.get(id)
      out.total += 1
      if (b && gapKey(b.skillId, b.knowledgeLevel) === s.gapKey) out.rightLevel += 1
      else if (b && b.skillId === skillId) out.sameSkillOtherLevel += 1
      else out.otherSkill += 1
    }
  }
  return out
}

export const RQ1_V4_PAIRS = [['G', 'CL'], ['CL', 'C'], ['G', 'C'], ['G', 'G0'], ['G', 'R']] as const
export type Rq1V4PairKey = `${(typeof RQ1_V4_PAIRS)[number][0]}-${(typeof RQ1_V4_PAIRS)[number][1]}`
export const pairName = (k: string) => k.split('-').map(m => RQ1_V4_METHOD_NAME[m as Rq1V4Method] ?? m).join(' − ')
export type Rq1V4Strata = Record<string, { n: number; gapCoverage: Record<Rq1V4Method, number | null> }>
export interface Rq1V4Summary {
  profileCount: number
  means: Record<Rq1V4Method, Record<keyof Rq1V4MethodProfileScore, number | null>>
  gStepGapCoverage: number | null
  paired: Record<Rq1V4PairKey, { gapCoverage: Rq1V3Interval; levelGapCoverage: Rq1V3Interval; top5Overlap: Rq1V3Interval; wins: number; ties: number; losses: number }>
  byLevelGap: Rq1V4Strata
  byStratum: Rq1V4Strata
  byRoleLevel: Rq1V4Strata
  panelLevels: ReturnType<typeof panelLevelAgreement>
  agreement: Rq1V4Agreement | null
}

export const RQ1_V4_SCORE_KEYS: Array<keyof Rq1V4MethodProfileScore> = ['gapCoverage', 'gapCoverageCeil', 'levelGapCoverage', 'hit', 'precision', 'recall', 'ndcg', 'top5Overlap', 'top5Ndcg']

const meanOf = (xs: Array<number | null>) => {
  const vals = xs.filter((v): v is number => v !== null)
  return vals.length ? mean(vals) : null
}

/** `reviewers` are the two independent forms used for agreement; `form` is the one scored (usually the adjudicated one). */
export function summarizeRq1V4(run: Rq1V4Run, catalog: Rq1CatalogStore, form: Rq1V4ExpertForm, reviewers: [Rq1V4ExpertForm, Rq1V4ExpertForm] | null = null): Rq1V4Summary {
  const scores = scoreRq1V4(run, form)
  const means = {} as Rq1V4Summary['means']
  for (const m of RQ1_V4_METHODS) {
    means[m] = {} as Record<keyof Rq1V4MethodProfileScore, number | null>
    for (const k of RQ1_V4_SCORE_KEYS) means[m][k] = meanOf(scores.map(s => s.methods[m][k]))
  }
  const diffs = (x: Rq1V4Method, y: Rq1V4Method, k: keyof Rq1V4MethodProfileScore) =>
    scores.filter(s => s.methods[x][k] !== null && s.methods[y][k] !== null).map(s => (s.methods[x][k] as number) - (s.methods[y][k] as number))
  const paired = {} as Rq1V4Summary['paired']
  for (const [x, y] of RQ1_V4_PAIRS) {
    const cov = diffs(x, y, 'gapCoverage')
    paired[`${x}-${y}` as Rq1V4PairKey] = {
      gapCoverage: pairedBootstrap(cov), levelGapCoverage: pairedBootstrap(diffs(x, y, 'levelGapCoverage')), top5Overlap: pairedBootstrap(diffs(x, y, 'top5Overlap')),
      wins: cov.filter(d => d > 0).length, ties: cov.filter(d => d === 0).length, losses: cov.filter(d => d < 0).length,
    }
  }
  const group = (keyOf: (s: Rq1V4ProfileScore) => string): Rq1V4Strata => {
    const out: Rq1V4Strata = {}
    for (const k of [...new Set(scores.map(keyOf))].sort()) {
      const subset = scores.filter(s => keyOf(s) === k)
      const gapCoverage = {} as Record<Rq1V4Method, number | null>
      for (const m of RQ1_V4_METHODS) gapCoverage[m] = meanOf(subset.map(s => s.methods[m].gapCoverage))
      out[k] = { n: subset.length, gapCoverage }
    }
    return out
  }
  return {
    profileCount: scores.length,
    means,
    gStepGapCoverage: meanOf(scores.map(s => s.gStepGapCoverage)),
    paired,
    byLevelGap: group(s => (s.hasLevelGap ? 'HAS_LEVEL_GAP' : 'NO_LEVEL_GAP')),
    byStratum: group(s => s.stratum),
    byRoleLevel: group(s => s.roleLevel),
    panelLevels: panelLevelAgreement(catalog, form),
    agreement: reviewers ? selectionAgreement(run, reviewers[0], reviewers[1]) : null,
  }
}

/** One module of the panel's "learn these five first" list, with the gaps the panel chose it for and whether each method's Top 5 holds it. */
export interface Rq1V4PanelTopEntry {
  moduleId: string
  /** Gaps of this profile for which the same form selected the module (Part ②), in gap order. */
  gapCodes: string[]
  inTop5: Record<'G' | 'CL' | 'C', boolean>
}

export function panelTopFive(profile: Rq1V4ProfileRun, form: Rq1V4ExpertForm): Rq1V4PanelTopEntry[] {
  const tops = {
    G: new Set(profile.methods.G.flatMap(u => u.moduleIds)),
    CL: new Set(profile.methods.CL.flatMap(u => u.moduleIds)),
    C: new Set(profile.methods.C.flatMap(u => u.moduleIds)),
  }
  const chosenFor = (moduleId: string) => profile.gaps
    .filter(g => form.selections.some(s => s.profileId === profile.profileId && s.gapKey === g.key && s.moduleIds.includes(moduleId)))
    .map(g => g.code)
  return (form.top5[profile.profileId] ?? []).map(moduleId => ({
    moduleId,
    gapCodes: chosenFor(moduleId),
    inTop5: { G: tops.G.has(moduleId), CL: tops.CL.has(moduleId), C: tops.C.has(moduleId) },
  }))
}
