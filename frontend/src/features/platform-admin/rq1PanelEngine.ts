/**
 * RQ1 protocol v0.3: step-based recommendation, blind pooled panel judging and paired scoring.
 *
 * Methods (all rank against the same catalog and receive the same learning needs):
 * - G  : the product pathway. Needs ordered by prerequisite/topological order; each step is one
 *        skill-knowledge pair with every module that TEACHES it as interchangeable alternatives.
 *        Top 5 = first five steps. No random fill when the pathway is shorter than five.
 * - G0 : exact-binding match ablation (score 1/0, seeded hash tie-break), one module per slot.
 * - C  : content-based TF-IDF. One query per need (skill name, definition, target outcomes, level);
 *        module score = max cosine over needs. No graph edges, bindings or labels.
 * - R  : seeded random order, sanity check.
 *
 * The panel judges a blind pool (union of all methods' top-5 modules) per profile, with per-profile
 * card codes and no method, rank, id or binding shown.
 */
import type { Cell, Workbook } from 'exceljs'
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
  type RequirementStateKind,
} from './rq1BenchmarkEngine'
import { EXCEL_COLOR, excelFont, loadExcel, solid, thin, type RangeValidations } from '../../shared/lib/excelTemplateStyle'

export const RQ1_V3_PROTOCOL = 'rq1-protocol-0.3'
export const RQ1_V3_SEED = 'rq1-v03-20261203'
export const RQ1_V3_METHODS = ['G', 'G0', 'C', 'R'] as const
export type Rq1V3Method = (typeof RQ1_V3_METHODS)[number]
export const RQ1_V3_TOP_K = 5

export const LEVEL_LABEL_VI: Record<KnowledgeLevel, string> = { FOUNDATION: 'Nền tảng', INTERMEDIATE: 'Trung cấp', ADVANCED: 'Nâng cao' }

export interface Rq1V3Need {
  code: string
  skillId: string
  knowledgeLevel: KnowledgeLevel
  skillName: string
  definition: string
  outcomes: string[]
}

/** One recommendation slot. For G a slot is a pathway step that may hold several alternative modules. */
export interface Rq1V3Unit {
  rank: number
  moduleIds: string[]
  needCode?: string
  score?: number
}

export interface Rq1V3PoolCard {
  code: string
  moduleId: string
}

export interface Rq1V3ProfileRun {
  profileId: string
  roleLevel: Rq1InputProfile['roleLevel']
  gapCount: number
  officialCount: number
  exemptCount: number
  needs: Rq1V3Need[]
  /** Role requirements at the profile's level with their state; shown to the panel without codes. */
  requirements: Array<{ skillId: string; knowledgeLevel: KnowledgeLevel; state: RequirementStateKind }>
  pathwayLength: number
  stratum: 'STEPS_LE5' | 'STEPS_GT5'
  methods: Record<Rq1V3Method, Rq1V3Unit[]>
  pool: Rq1V3PoolCard[]
}

export interface Rq1V3Run {
  protocol: string
  seed: string
  catalogContentVersion: string
  profiles: Rq1V3ProfileRun[]
}

const pairKey = (skillId: string, level: string) => `${skillId}|${level}`

export function runRq1V3(profiles: Rq1InputProfile[], catalog: Rq1CatalogStore): Rq1V3Run {
  const skillById = new Map(catalog.skills.map(s => [s.id, s]))
  const bindingByModule = new Map(catalog.bindings.map(b => [b.moduleId, b]))
  const modulesByPair = new Map<string, Rq1Module[]>()
  for (const b of catalog.bindings) {
    const m = catalog.modules.find(x => x.id === b.moduleId)
    if (!m) continue
    const list = modulesByPair.get(pairKey(b.skillId, b.knowledgeLevel)) ?? []
    list.push(m)
    modulesByPair.set(pairKey(b.skillId, b.knowledgeLevel), list)
  }
  const tfidf = buildTfIdfModel(catalog.modules)

  const runs = profiles.map((p): Rq1V3ProfileRun => {
    const { ordered } = sortNeedsTopologically(p.learningNeeds, catalog.prerequisites)
    const needs: Rq1V3Need[] = ordered.map((n, i) => {
      const s = skillById.get(n.skillId)
      return {
        code: `N${i + 1}`, skillId: n.skillId, knowledgeLevel: n.knowledgeLevel, skillName: s?.name ?? n.skillId,
        definition: s?.definition ?? '', outcomes: (s?.knowledgeOutcomes[n.knowledgeLevel] ?? []).map(o => o.text),
      }
    })
    const needByPair = new Map(needs.map(n => [pairKey(n.skillId, n.knowledgeLevel), n]))
    const tie = (seed: string, moduleId: string) => deterministicTieHash(seed, p.profileId, moduleId)

    // G: pathway steps in order, alternatives grouped.
    const steps = needs
      .map(n => ({ need: n, modules: (modulesByPair.get(pairKey(n.skillId, n.knowledgeLevel)) ?? []).map(m => m.id).sort() }))
      .filter(s => s.modules.length > 0)
    const g: Rq1V3Unit[] = steps.slice(0, RQ1_V3_TOP_K).map((s, i) => ({ rank: i + 1, moduleIds: s.modules, needCode: s.need.code }))

    // G0: exact binding ablation.
    const g0 = [...catalog.modules]
      .map(m => {
        const b = bindingByModule.get(m.id)
        return { id: m.id, score: b && needByPair.has(pairKey(b.skillId, b.knowledgeLevel)) ? 1 : 0, t: tie(RQ1_V3_SEED, m.id) }
      })
      .sort((a, b) => b.score - a.score || a.t - b.t)
      .slice(0, RQ1_V3_TOP_K)
      .map((x, i) => ({ rank: i + 1, moduleIds: [x.id], score: x.score }))

    // C: per-need TF-IDF query, max cosine over needs.
    const queries = needs.map(n => computeL2TfIdfVector(
      tokenizeEnglishText([n.skillName, n.definition, n.outcomes.join(' '), n.knowledgeLevel].join(' ')), tfidf.idf))
    const c = [...catalog.modules]
      .map(m => {
        const mv = tfidf.moduleVectors.get(m.id) ?? new Map<string, number>()
        const score = Math.round(Math.max(0, ...queries.map(q => cosineSimilarity(q, mv))) * 10000) / 10000
        return { id: m.id, score, t: tie(RQ1_V3_SEED, m.id) }
      })
      .sort((a, b) => b.score - a.score || a.t - b.t)
      .slice(0, RQ1_V3_TOP_K)
      .map((x, i) => ({ rank: i + 1, moduleIds: [x.id], score: x.score }))

    // R: seeded random order.
    const r = [...catalog.modules]
      .map(m => ({ id: m.id, t: tie(`${RQ1_V3_SEED}:random`, m.id) }))
      .sort((a, b) => a.t - b.t)
      .slice(0, RQ1_V3_TOP_K)
      .map((x, i) => ({ rank: i + 1, moduleIds: [x.id] }))

    const methods: Record<Rq1V3Method, Rq1V3Unit[]> = { G: g, G0: g0, C: c, R: r }
    const poolIds = [...new Set(RQ1_V3_METHODS.flatMap(k => methods[k].flatMap(u => u.moduleIds)))]
      .sort((a, b) => tie(`${RQ1_V3_SEED}:pool`, a) - tie(`${RQ1_V3_SEED}:pool`, b))
    return {
      profileId: p.profileId, roleLevel: p.roleLevel, gapCount: p.learningNeeds.length,
      officialCount: p.requirementStates.filter(s => s.state === 'OFFICIALLY_ACHIEVED').length,
      exemptCount: p.requirementStates.filter(s => s.state === 'BASELINE_EXEMPT').length,
      needs, requirements: p.requirementStates.map(q => ({ skillId: q.skillId, knowledgeLevel: q.knowledgeLevel, state: q.state })),
      pathwayLength: steps.length, stratum: steps.length > RQ1_V3_TOP_K ? 'STEPS_GT5' : 'STEPS_LE5',
      methods, pool: poolIds.map((moduleId, i) => ({ code: `P${String(i + 1).padStart(2, '0')}`, moduleId })),
    }
  })
  return { protocol: RQ1_V3_PROTOCOL, seed: RQ1_V3_SEED, catalogContentVersion: catalog.modules[0]?.contentVersion ?? 'unknown', profiles: runs }
}

// ---------------------------------------------------------------------------
// Blind panel form: one sheet per profile (HS01…), an overview sheet with progress, a guide.
// ---------------------------------------------------------------------------

export const PANEL_OVERVIEW_SHEET = 'Tong_quan'
export const PANEL_REVIEWER_SHEET = 'Nguoi_cham'
export const PANEL_PROFILE_ID_CELL = 'B2'
export const profileSheetName = (index: number) => `HS${String(index + 1).padStart(2, '0')}`
const PROFILE_SHEET_PATTERN = /^HS\d{2,}$/
/** Card table columns on a profile sheet (1-based). */
export const PANEL_CODE_COL = 1
export const PANEL_GRADE_COL = 4
export const PANEL_NEED_COL = 5

export function describeProfileForPanel(p: Rq1V3ProfileRun): string {
  return [
    `Application Developer – ${p.roleLevel}. Đã đạt chính thức ${p.officialCount}, miễn qua baseline ${p.exemptCount}, cần học ${p.needs.length}.`,
    ...p.needs.map(n => `${n.code}. ${n.skillName} – ${LEVEL_LABEL_VI[n.knowledgeLevel]}`),
  ].join('\n')
}

const COLS = [9, 34, 12, 11, 15, 78, 26] // A code | B title | C level | D grade | E needs | F content | G note
const rowHeightFor = (texts: Array<[string, number]>) =>
  Math.max(20, ...texts.map(([t, w]) => t.split('\n').reduce((s, line) => s + Math.max(1, Math.ceil(line.length / (w * 1.05))), 0) * 14.5 + 6))

export async function buildPanelFormWorkbook(run: Rq1V3Run, catalog: Rq1CatalogStore): Promise<Workbook> {
  const ExcelJS = await loadExcel()
  const wb = new ExcelJS.Workbook()
  wb.creator = 'Adapt Learn Graph RQ1'
  wb.calcProperties.fullCalcOnLoad = true
  const moduleById = new Map(catalog.modules.map(m => [m.id, m]))
  const skillById = new Map(catalog.skills.map(s => [s.id, s]))
  const levelScope = new Map(catalog.role.levels.map(l => [l.name, l.scope]))
  const border = thin(EXCEL_COLOR.border)
  const GREEN = 'FFDCFCE7', AMBER = 'FFFEF3C7', INPUT = 'FFFFFBEB'

  const style = (cell: Cell, opts: { bold?: boolean; size?: number; color?: string; fill?: string; wrap?: boolean; center?: boolean } = {}) => {
    cell.font = excelFont({ bold: opts.bold, size: opts.size ?? 10.5, color: { argb: opts.color ?? EXCEL_COLOR.text } })
    if (opts.fill) cell.fill = solid(opts.fill)
    cell.alignment = { vertical: 'top', wrapText: opts.wrap ?? true, horizontal: opts.center ? 'center' : 'left' }
    cell.border = border
  }

  // Guide
  const guide = wb.addWorksheet('Huong_dan', { properties: { tabColor: { argb: EXCEL_COLOR.primary } } })
  guide.getColumn(1).width = 16
  guide.getColumn(2).width = 100
  const g = (label: string, text: string, opts: { title?: boolean; fill?: string } = {}) => {
    const row = guide.addRow([label, text])
    row.getCell(1).font = excelFont({ bold: true, size: opts.title ? 15 : 11, color: { argb: opts.title ? EXCEL_COLOR.primaryDark : EXCEL_COLOR.text } })
    row.getCell(2).font = excelFont({ size: 11 })
    row.eachCell(c => { c.alignment = { wrapText: true, vertical: 'top' }; if (opts.fill) c.fill = solid(opts.fill) })
    if (!opts.title) row.height = rowHeightFor([[text, 100]])
  }
  g('PHIẾU CHẤM MÙ RQ1', '', { title: true })
  guide.mergeCells(1, 1, 1, 2)
  g('Mục đích', `Đánh giá mỗi module có phù hợp với nhu cầu học hiện tại của người học hay không. ${run.profiles.length} hồ sơ, mỗi hồ sơ một sheet (HS01…). Sheet "${PANEL_OVERVIEW_SHEET}" có link tới từng hồ sơ và đếm số thẻ đã chấm.`)
  g('Cách làm', '1) Đọc phần trên của sheet hồ sơ: vị trí, bảng yêu cầu của vai trò, và các nhu cầu N1, N2… (các dòng "Cần học").\n2) Với mỗi thẻ module P01, P02…: đọc tiêu đề và nội dung, rồi chọn Mức ở cột D.\n3) Nếu Mức là 1 hoặc 2, ghi mã nhu cầu ở cột E (vd: N2 hoặc N1, N3).')
  g('Mức 2', 'Phù hợp trực tiếp: dạy đúng một nhu cầu hiện tại, đúng mức. Bắt buộc ghi mã nhu cầu. Hai thẻ có thể cùng phù hợp một nhu cầu.', { fill: GREEN })
  g('Mức 1', 'Bổ trợ: liên quan, làm nền hoặc cạnh bên, nhưng không thay được việc đáp ứng nhu cầu (vd: đúng kỹ năng nhưng sai mức, hoặc kỹ năng đã đạt).', { fill: AMBER })
  g('Mức 0', 'Không phù hợp với nhu cầu hiện tại của hồ sơ này.', { fill: EXCEL_COLOR.muted })
  g('Quy tắc', `• Chấm độc lập: không xem kết quả thuật toán, không mở file đáp án, không trao đổi với người chấm khác trước khi cả hai nộp.\n• Chấm theo nội dung thẻ; thứ tự thẻ đã được trộn ngẫu nhiên, không mang ý nghĩa.\n• Chỉ điền cột D, E, G. Không thêm/xóa dòng, không đổi tên sheet.\n• Điền sheet "${PANEL_REVIEWER_SHEET}" (bí danh, ngày chấm thật).`)

  // Overview
  const overview = wb.addWorksheet(PANEL_OVERVIEW_SHEET, { views: [{ state: 'frozen', ySplit: 1 }], properties: { tabColor: { argb: EXCEL_COLOR.primaryDark } } })
  ;[6, 14, 22, 10, 10, 10, 12].forEach((w, i) => { overview.getColumn(i + 1).width = w })
  const oh = overview.addRow(['#', 'Sheet', 'Profile ID', 'Cấp', 'Nhu cầu', 'Số thẻ', 'Đã chấm'])
  oh.eachCell(c => style(c, { bold: true, color: EXCEL_COLOR.white, fill: EXCEL_COLOR.primary }))

  run.profiles.forEach((p, pi) => {
    const name = profileSheetName(pi)
    const ws = wb.addWorksheet(name)
    COLS.forEach((w, i) => { ws.getColumn(i + 1).width = w })
    ws.views = [{ state: 'normal', zoomScale: 100, showGridLines: false }]
    const merge = (row: number, from: number, to: number) => ws.mergeCells(row, from, row, to)
    let r = 1

    // Header
    const title = ws.getCell(r, 1)
    title.value = `Hồ sơ ${String(pi + 1).padStart(2, '0')} / ${run.profiles.length}  ·  Application Developer – ${p.roleLevel}`
    title.font = excelFont({ bold: true, size: 15, color: { argb: EXCEL_COLOR.primaryDark } })
    merge(r, 1, 6)
    const back = ws.getCell(r, 7)
    back.value = { text: '← Tổng quan', hyperlink: `#'${PANEL_OVERVIEW_SHEET}'!A1` }
    back.font = excelFont({ color: { argb: EXCEL_COLOR.primary }, underline: true })
    ws.getRow(r).height = 24
    r += 1
    const info: Array<[string, string]> = [
      ['Profile ID', p.profileId],
      ['Phạm vi cấp', levelScope.get(p.roleLevel) ?? ''],
      ['Tóm tắt', `Đã đạt chính thức ${p.officialCount} · Miễn qua baseline ${p.exemptCount} · Cần học ${p.needs.length} (N1…N${p.needs.length})`],
    ]
    for (const [k, v] of info) {
      ws.getCell(r, 1).value = k
      style(ws.getCell(r, 1), { bold: true, fill: EXCEL_COLOR.muted })
      merge(r, 2, 7)
      ws.getCell(r, 2).value = v
      style(ws.getCell(r, 2), {})
      r += 1
    }
    r += 1

    const section = (text: string) => {
      const c = ws.getCell(r, 1)
      c.value = text
      c.font = excelFont({ bold: true, size: 12, color: { argb: EXCEL_COLOR.white } })
      c.fill = solid(EXCEL_COLOR.slate)
      merge(r, 1, 7)
      ws.getRow(r).height = 20
      r += 1
    }

    // Role requirements at this level: one row per skill, one column per knowledge level.
    const reqSkills = [...new Set(p.requirements.map(q => q.skillId))]
    section(`YÊU CẦU CỦA VAI TRÒ Ở CẤP ${p.roleLevel.toUpperCase()} (${reqSkills.length} kỹ năng, ${p.requirements.length} mức yêu cầu)`)
    const rh = ws.getRow(r)
    ;['Mã NC', 'Kỹ năng', 'Nền tảng', 'Trung cấp', 'Nâng cao', 'Mô tả kỹ năng', ''].forEach((t, i) => { rh.getCell(i + 1).value = t })
    merge(r, 6, 7)
    for (let c = 1; c <= 7; c++) style(rh.getCell(c), { bold: true, fill: EXCEL_COLOR.muted, center: c >= 3 && c <= 5 })
    r += 1
    const needCodeByPair = new Map(p.needs.map(n => [`${n.skillId}|${n.knowledgeLevel}`, n.code]))
    const LEVELS: KnowledgeLevel[] = ['FOUNDATION', 'INTERMEDIATE', 'ADVANCED']
    const SHORT: Record<RequirementStateKind, string> = { NEEDS_LEARNING: 'CẦN HỌC', OFFICIALLY_ACHIEVED: 'Đã đạt', BASELINE_EXEMPT: 'Miễn' }
    const FILL: Record<RequirementStateKind, string> = { NEEDS_LEARNING: 'FFFED7AA', OFFICIALLY_ACHIEVED: GREEN, BASELINE_EXEMPT: EXCEL_COLOR.muted }
    const rowsBySkill = reqSkills.map(id => {
      const codes = p.needs.filter(n => n.skillId === id).map(n => n.code)
      return { id, codes, first: codes.length ? Number(codes[0].slice(1)) : 999 }
    }).sort((a, b) => a.first - b.first || a.id.localeCompare(b.id))
    for (const { id, codes } of rowsBySkill) {
      const s = skillById.get(id)
      const row = ws.getRow(r)
      row.getCell(1).value = codes.join(', ')
      row.getCell(2).value = s?.name ?? id
      row.getCell(6).value = s?.definition ?? ''
      merge(r, 6, 7)
      for (let c = 1; c <= 7; c++) style(row.getCell(c), { bold: c <= 2 && codes.length > 0, color: codes.length ? EXCEL_COLOR.text : EXCEL_COLOR.textMuted, center: c === 1 })
      LEVELS.forEach((lvl, li) => {
        const q = p.requirements.find(x => x.skillId === id && x.knowledgeLevel === lvl)
        const cell = row.getCell(3 + li)
        const code = q ? needCodeByPair.get(`${id}|${lvl}`) : undefined
        cell.value = q ? (code ? `${SHORT[q.state]} (${code})` : SHORT[q.state]) : '—'
        style(cell, { center: true, bold: q?.state === 'NEEDS_LEARNING', fill: q ? FILL[q.state] : undefined, color: q ? EXCEL_COLOR.text : EXCEL_COLOR.textMuted })
      })
      row.height = rowHeightFor([[s?.name ?? '', COLS[1]], [s?.definition ?? '', COLS[5] + COLS[6]]])
      r += 1
    }
    const legend = ws.getCell(r, 1)
    legend.value = 'CẦN HỌC = nhu cầu hiện tại (mã N…) · Đã đạt = có bằng chứng chính thức · Miễn = đạt bài đánh giá đầu vào · — = cấp này không yêu cầu'
    legend.font = excelFont({ italic: true, size: 9.5, color: { argb: EXCEL_COLOR.textMuted } })
    merge(r, 1, 7)
    r += 2

    // Needs detail
    section('NHU CẦU HỌC CẦN ĐÁP ỨNG (dùng mã này ở cột E)')
    for (const n of p.needs) {
      const row = ws.getRow(r)
      const goal = `Mục tiêu cần đạt:\n${n.outcomes.map(o => `• ${o}`).join('\n')}`
      const label = `${n.skillName} – ${LEVEL_LABEL_VI[n.knowledgeLevel]}`
      row.getCell(1).value = n.code
      row.getCell(2).value = label
      row.getCell(3).value = goal
      merge(r, 3, 7)
      for (let c = 1; c <= 7; c++) style(row.getCell(c), { bold: c <= 2, fill: EXCEL_COLOR.tint })
      row.height = rowHeightFor([[goal, COLS.slice(2).reduce((a, b) => a + b, 0)], [label, COLS[1]]])
      r += 1
    }
    r += 1

    // Cards
    section(`CHẤM ${p.pool.length} THẺ MODULE (điền cột D và E)`)
    const ch = ws.getRow(r)
    ;['Mã thẻ', 'Tiêu đề module', 'Cấp', 'Mức 0/1/2', 'Nhu cầu (N…)', 'Nội dung module', 'Ghi chú'].forEach((t, i) => { ch.getCell(i + 1).value = t })
    for (let c = 1; c <= 7; c++) style(ch.getCell(c), { bold: true, color: EXCEL_COLOR.white, fill: EXCEL_COLOR.primary, center: true })
    ch.height = 20
    r += 1
    const first = r
    for (const card of p.pool) {
      const m = moduleById.get(card.moduleId)!
      const content = `${m.description}\n\nSau module, người học có thể:\n${m.learningOutcomes.map(o => `• ${o}`).join('\n')}`
      const row = ws.getRow(r)
      row.values = [card.code, m.title, LEVEL_LABEL_VI[m.knowledgeLevel], null, null, content, null]
      for (let c = 1; c <= 7; c++) {
        const input = c === PANEL_GRADE_COL || c === PANEL_NEED_COL || c === 7
        style(row.getCell(c), { bold: c <= 2, fill: input ? INPUT : undefined, center: c === 1 || c === 3 || c === PANEL_GRADE_COL || c === PANEL_NEED_COL })
      }
      row.getCell(PANEL_GRADE_COL).font = excelFont({ bold: true, size: 14 })
      row.getCell(PANEL_GRADE_COL).alignment = { vertical: 'middle', horizontal: 'center' }
      row.getCell(PANEL_NEED_COL).alignment = { vertical: 'middle', horizontal: 'center', wrapText: true }
      row.height = rowHeightFor([[content, COLS[5]], [m.title, COLS[1]]])
      r += 1
    }
    const last = r - 1
    const v = (ws as unknown as RangeValidations).dataValidations
    v.add(`D${first}:D${last}`, { type: 'list', allowBlank: true, formulae: ['"0,1,2"'], showErrorMessage: true, errorTitle: 'Mức không hợp lệ', error: 'Chỉ chọn 0, 1 hoặc 2.' })
    v.add(`E${first}:E${last}`, { type: 'list', allowBlank: true, formulae: [`"${p.needs.map(n => n.code).join(',')}"`], showErrorMessage: true, errorStyle: 'information',
      errorTitle: 'Nhiều nhu cầu?', error: 'Có thể ghi nhiều mã, cách nhau bằng dấu phẩy (vd: N1, N3).', showInputMessage: true, promptTitle: 'Mã nhu cầu', prompt: 'Bắt buộc khi Mức = 2.' })
    ws.addConditionalFormatting({ ref: `D${first}:D${last}`, rules: [
      { type: 'cellIs', operator: 'equal', formulae: ['2'], priority: 1, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: GREEN } } } },
      { type: 'cellIs', operator: 'equal', formulae: ['1'], priority: 2, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: AMBER } } } },
      { type: 'cellIs', operator: 'equal', formulae: ['0'], priority: 3, style: { fill: { type: 'pattern', pattern: 'solid', bgColor: { argb: 'FFE2E8F0' } } } },
    ] })

    const o = overview.addRow([pi + 1, { text: name, hyperlink: `#'${name}'!A1` }, p.profileId, p.roleLevel, p.needs.length, p.pool.length,
      { formula: `COUNT('${name}'!D${first}:D${last})&"/${p.pool.length}"`, result: `0/${p.pool.length}` }])
    for (let c = 1; c <= 7; c++) style(o.getCell(c), { center: c !== 3 })
    o.getCell(2).font = excelFont({ size: 10.5, underline: true, color: { argb: EXCEL_COLOR.primary } })
  })

  const reviewer = wb.addWorksheet(PANEL_REVIEWER_SHEET)
  reviewer.getColumn(1).width = 46
  reviewer.getColumn(2).width = 40
  ;[['Mã người chấm (bí danh)', ''], ['Ngày chấm', ''], ['Vai trò', 'Thành viên nhóm thẩm định nội bộ'], ['Có tham gia dựng catalog/thuật toán? (Có/Không)', ''], ['Protocol', RQ1_V3_PROTOCOL], ['Catalog', run.catalogContentVersion]]
    .forEach(([k, val], i) => {
      const row = reviewer.addRow([k, val])
      style(row.getCell(1), { bold: true, fill: EXCEL_COLOR.muted })
      style(row.getCell(2), { fill: [0, 1, 3].includes(i) ? INPUT : undefined })
    })
  wb.views = [{ x: 0, y: 0, width: 20000, height: 12000, firstSheet: 0, activeTab: 1, visibility: 'visible' }]
  return wb
}

// ---------------------------------------------------------------------------
// Reading a filled panel form
// ---------------------------------------------------------------------------

export interface Rq1V3Judgment {
  profileId: string
  moduleId: string
  code: string
  grade: 0 | 1 | 2
  needCodes: string[]
}

export interface Rq1V3PanelForm {
  reviewerId: string | null
  reviewedOn: string | null
  /** Answer to "took part in building the catalog/algorithm?" on the reviewer sheet, as written. */
  involvement?: string | null
  /** True for a form produced by merging two reviewers with an adjudication sheet. */
  adjudicated?: boolean
  judgments: Rq1V3Judgment[]
}

export function parsePanelForm(buffer: ArrayBuffer, run: Rq1V3Run): Rq1V3PanelForm {
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' })
  const sheets = wb.SheetNames.filter(n => PROFILE_SHEET_PATTERN.test(n))
  if (!sheets.length) throw new Error('Không tìm thấy sheet hồ sơ (HS01…). Hãy dùng phiếu chấm tải từ trang này.')
  const byProfile = new Map(run.profiles.map(p => [p.profileId, p]))
  const judgments: Rq1V3Judgment[] = []
  const errors: string[] = []
  const seenProfiles = new Set<string>()
  for (const name of sheets) {
    const ws = wb.Sheets[name]
    const profileId = String(ws[PANEL_PROFILE_ID_CELL]?.v ?? '').trim()
    const p = byProfile.get(profileId)
    if (!p) { errors.push(`Sheet ${name}: hồ sơ "${profileId}" không thuộc lần chạy hiện tại.`); continue }
    if (seenProfiles.has(profileId)) { errors.push(`Sheet ${name}: hồ sơ ${profileId} bị lặp.`); continue }
    seenProfiles.add(profileId)
    const valid = new Set(p.needs.map(n => n.code))
    const seen = new Set<string>()
    const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null, blankrows: true })
    rows.forEach((row, i) => {
      const code = String(row[PANEL_CODE_COL - 1] ?? '').trim()
      if (!/^P\d+$/.test(code)) return
      const at = `${name} dòng ${i + 1} (${code})`
      const card = p.pool.find(c => c.code === code)
      if (!card) { errors.push(`${at}: thẻ không có trong pool.`); return }
      if (seen.has(code)) { errors.push(`${at}: thẻ bị lặp.`); return }
      seen.add(code)
      const rawGrade = row[PANEL_GRADE_COL - 1]
      const grade = rawGrade === null || rawGrade === '' ? NaN : Number(rawGrade)
      if (![0, 1, 2].includes(grade)) { errors.push(`${at}: chưa chấm hoặc mức không hợp lệ.`); return }
      const needCodes = String(row[PANEL_NEED_COL - 1] ?? '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean)
      const bad = needCodes.filter(n => !valid.has(n))
      if (bad.length) errors.push(`${at}: mã nhu cầu không tồn tại: ${bad.join(', ')}.`)
      if (grade === 2 && needCodes.length === 0) errors.push(`${at}: mức 2 phải ghi mã nhu cầu.`)
      judgments.push({ profileId, moduleId: card.moduleId, code, grade: grade as 0 | 1 | 2, needCodes: needCodes.filter(n => valid.has(n)) })
    })
    if (seen.size !== p.pool.length) errors.push(`Sheet ${name}: có ${seen.size}/${p.pool.length} thẻ.`)
  }
  const missing = run.profiles.filter(p => !seenProfiles.has(p.profileId))
  if (missing.length) errors.push(`Thiếu ${missing.length} hồ sơ: ${missing.slice(0, 5).map(p => p.profileId).join(', ')}${missing.length > 5 ? '…' : ''}.`)
  if (errors.length) throw new Error(errors.slice(0, 12).join('\n') + (errors.length > 12 ? `\n… và ${errors.length - 12} lỗi khác.` : ''))

  const meta = wb.Sheets[PANEL_REVIEWER_SHEET]
  const cell = (addr: string) => {
    const v = meta?.[addr]?.v
    return v === undefined || v === null || String(v).trim() === '' ? null : String(v).trim()
  }
  const raw = meta?.['B2']?.v
  // Excel stores dates as serial days since 1899-12-30.
  const reviewedOn = typeof raw === 'number' ? new Date(Date.UTC(1899, 11, 30) + raw * 86_400_000).toISOString().slice(0, 10) : cell('B2')
  return { reviewerId: cell('B1'), reviewedOn, involvement: cell('B4'), judgments }
}

// ---------------------------------------------------------------------------
// Two reviewers: disagreements, adjudication sheet and the adjudicated form
// ---------------------------------------------------------------------------

export const ADJUDICATION_SHEET = 'Phan_xu'
export const ADJUDICATION_FILE = 'RQ1_v03_Phan_Xu.xlsx'

export interface Rq1V3Disagreement {
  a: Rq1V3Judgment
  b: Rq1V3Judgment
}

const sameNeeds = (x: string[], y: string[]) => [...x].sort().join(',') === [...y].sort().join(',')

/** Cards on which the reviewers differ in grade, or both gave 2 but named different needs. */
export function listDisagreements(a: Rq1V3PanelForm, b: Rq1V3PanelForm): Rq1V3Disagreement[] {
  const byKey = new Map(b.judgments.map(j => [`${j.profileId}|${j.moduleId}`, j]))
  const out: Rq1V3Disagreement[] = []
  for (const x of a.judgments) {
    const y = byKey.get(`${x.profileId}|${x.moduleId}`)
    if (!y) continue
    if (x.grade !== y.grade || (x.grade === 2 && !sameNeeds(x.needCodes, y.needCodes))) out.push({ a: x, b: y })
  }
  return out
}

/** One row per disagreement for a third person: the card, the profile's needs and both grades. Never the method or rank. */
export async function buildAdjudicationWorkbook(run: Rq1V3Run, catalog: Rq1CatalogStore, a: Rq1V3PanelForm, b: Rq1V3PanelForm): Promise<Workbook> {
  const ExcelJS = await loadExcel()
  const wb = new ExcelJS.Workbook()
  const ws = wb.addWorksheet(ADJUDICATION_SHEET, { views: [{ state: 'frozen', ySplit: 1 }] })
  ws.columns = [
    { header: 'Profile ID', key: 'pid', width: 20 }, { header: 'Sheet', key: 'sheet', width: 7 }, { header: 'Mã thẻ', key: 'code', width: 8 },
    { header: 'Tiêu đề module', key: 'title', width: 36 }, { header: 'Nhu cầu của hồ sơ', key: 'needs', width: 60 },
    { header: 'Người 1', key: 'ga', width: 9 }, { header: 'NC người 1', key: 'na', width: 11 },
    { header: 'Người 2', key: 'gb', width: 9 }, { header: 'NC người 2', key: 'nb', width: 11 },
    { header: 'Mức cuối 0/1/2', key: 'final', width: 14 }, { header: 'NC cuối (N…)', key: 'finalNeed', width: 13 }, { header: 'Lý do', key: 'why', width: 30 },
  ]
  ws.getRow(1).font = { bold: true }
  const moduleById = new Map(catalog.modules.map(m => [m.id, m]))
  const sheetOf = new Map(run.profiles.map((p, i) => [p.profileId, profileSheetName(i)]))
  const needsOf = new Map(run.profiles.map(p => [p.profileId, p.needs.map(n => `${n.code} ${n.skillName} (${n.knowledgeLevel})`).join('\n')]))
  for (const { a: x, b: y } of listDisagreements(a, b)) {
    const row = ws.addRow({ pid: x.profileId, sheet: sheetOf.get(x.profileId), code: x.code, title: moduleById.get(x.moduleId)?.title ?? '',
      needs: needsOf.get(x.profileId), ga: x.grade, na: x.needCodes.join(', '), gb: y.grade, nb: y.needCodes.join(', ') })
    row.alignment = { vertical: 'top', wrapText: true }
    row.getCell('final').dataValidation = { type: 'list', allowBlank: false, formulae: ['"0,1,2"'] }
    row.getCell('final').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFF5EB' } }
  }
  return wb
}

/**
 * Builds the adjudicated form: cards both reviewers agree on keep that grade; every disagreement takes the
 * third person's "Mức cuối" from the adjudication sheet. Throws when any disagreement is left undecided.
 */
export function mergeAdjudication(run: Rq1V3Run, a: Rq1V3PanelForm, b: Rq1V3PanelForm, buffer: ArrayBuffer): Rq1V3PanelForm {
  const wb = XLSX.read(new Uint8Array(buffer), { type: 'array' })
  const ws = wb.Sheets[ADJUDICATION_SHEET]
  if (!ws) throw new Error(`Không tìm thấy sheet "${ADJUDICATION_SHEET}". Hãy dùng file phân xử tải từ trang này.`)
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: null })
  const decided = new Map<string, { grade: number; needs: string[] }>()
  rows.slice(1).forEach(r => {
    const pid = String(r[0] ?? '').trim(), code = String(r[2] ?? '').trim()
    if (!pid || !code) return
    const g = r[9] === null || r[9] === '' ? NaN : Number(r[9])
    decided.set(`${pid}|${code}`, { grade: g, needs: String(r[10] ?? '').toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean) })
  })
  const validNeeds = new Map(run.profiles.map(p => [p.profileId, new Set(p.needs.map(n => n.code))]))
  const errors: string[] = []
  const final = new Map<string, Rq1V3Judgment>()
  for (const { a: x } of listDisagreements(a, b)) {
    const d = decided.get(`${x.profileId}|${x.code}`)
    const at = `${x.profileId} ${x.code}`
    if (!d || ![0, 1, 2].includes(d.grade)) { errors.push(`${at}: chưa có mức cuối.`); continue }
    const ok = d.needs.filter(n => validNeeds.get(x.profileId)?.has(n))
    if (d.grade === 2 && ok.length === 0) { errors.push(`${at}: mức 2 phải ghi mã nhu cầu hợp lệ.`); continue }
    final.set(`${x.profileId}|${x.moduleId}`, { ...x, grade: d.grade as 0 | 1 | 2, needCodes: d.grade === 2 ? ok : [] })
  }
  if (errors.length) throw new Error(`${errors.length} thẻ chưa phân xử xong:\n` + errors.slice(0, 10).join('\n') + (errors.length > 10 ? '\n…' : ''))
  return {
    reviewerId: `${a.reviewerId ?? 'Người 1'} + ${b.reviewerId ?? 'Người 2'} (đã phân xử)`,
    reviewedOn: null,
    adjudicated: true,
    judgments: a.judgments.map(x => final.get(`${x.profileId}|${x.moduleId}`) ?? x),
  }
}

// ---------------------------------------------------------------------------
// Scoring
// ---------------------------------------------------------------------------

export interface Rq1V3MethodProfileScore {
  hit: number
  hitStrict: number
  precision: number
  precisionStrict: number
  needCoverage: number
  ndcg: number | null
}

export interface Rq1V3ProfileScore {
  profileId: string
  roleLevel: string
  stratum: Rq1V3ProfileRun['stratum']
  relevantCount: number
  methods: Record<Rq1V3Method, Rq1V3MethodProfileScore>
}

export interface Rq1V3Interval { mean: number; low: number; high: number }

export interface Rq1V3Summary {
  profileCount: number
  positiveProfileCount: number
  means: Record<Rq1V3Method, Record<keyof Rq1V3MethodProfileScore, number | null>>
  paired: Record<'G-C' | 'G-G0' | 'G-R', { hit: Rq1V3Interval; needCoverage: Rq1V3Interval; precision: Rq1V3Interval; wins: number; ties: number; losses: number }>
  byStratum: Record<string, { n: number; hit: Record<Rq1V3Method, number>; needCoverage: Record<Rq1V3Method, number> }>
  byRoleLevel: Record<string, { n: number; hit: Record<Rq1V3Method, number>; needCoverage: Record<Rq1V3Method, number> }>
  agreement: Rq1V3Agreement | null
}

export interface Rq1V3Agreement {
  items: number
  exact: number
  weightedKappa: number
  matrix: number[][]
  disagreements: Array<{ profileId: string; code: string; moduleId: string; a: number; b: number }>
}

const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : 0)

export function scoreRq1V3(run: Rq1V3Run, form: Rq1V3PanelForm): Rq1V3ProfileScore[] {
  const grade = new Map(form.judgments.map(j => [`${j.profileId}|${j.moduleId}`, j]))
  return run.profiles.map(p => {
    const j = (id: string) => grade.get(`${p.profileId}|${id}`)
    const allGrades: number[] = p.pool.map(c => j(c.moduleId)?.grade ?? 0).sort((a, b) => b - a)
    const idcg = allGrades.slice(0, RQ1_V3_TOP_K).reduce((s, g, i) => s + g / Math.log2(i + 2), 0)
    const relevantCount = allGrades.filter(g => g === 2).length
    const methods = {} as Record<Rq1V3Method, Rq1V3MethodProfileScore>
    for (const m of RQ1_V3_METHODS) {
      const units = p.methods[m]
      const lenient = units.map(u => u.moduleIds.some(id => j(id)?.grade === 2))
      const strict = units.map(u => u.moduleIds.every(id => j(id)?.grade === 2))
      const covered = new Set(units.flatMap(u => u.moduleIds.flatMap(id => (j(id)?.grade === 2 ? j(id)!.needCodes : []))))
      const dcg = units.reduce((s, u, i) => s + Math.max(0, ...u.moduleIds.map(id => j(id)?.grade ?? 0)) / Math.log2(i + 2), 0)
      methods[m] = {
        hit: lenient.some(Boolean) ? 1 : 0,
        hitStrict: strict.some(Boolean) ? 1 : 0,
        precision: lenient.filter(Boolean).length / RQ1_V3_TOP_K,
        precisionStrict: strict.filter(Boolean).length / RQ1_V3_TOP_K,
        needCoverage: p.needs.length ? p.needs.filter(n => covered.has(n.code)).length / p.needs.length : 0,
        ndcg: idcg > 0 ? dcg / idcg : null,
      }
    }
    return { profileId: p.profileId, roleLevel: p.roleLevel, stratum: p.stratum, relevantCount, methods }
  })
}

function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function pairedBootstrap(diffs: number[], iterations = 10000, seed = 20261203): Rq1V3Interval {
  if (!diffs.length) return { mean: 0, low: 0, high: 0 }
  const rand = mulberry32(seed)
  const means: number[] = []
  for (let i = 0; i < iterations; i++) {
    let s = 0
    for (let k = 0; k < diffs.length; k++) s += diffs[Math.floor(rand() * diffs.length)]
    means.push(s / diffs.length)
  }
  means.sort((a, b) => a - b)
  return { mean: mean(diffs), low: means[Math.floor(0.025 * iterations)], high: means[Math.ceil(0.975 * iterations) - 1] }
}

export function panelAgreement(a: Rq1V3PanelForm, b: Rq1V3PanelForm): Rq1V3Agreement {
  const gb = new Map(b.judgments.map(j => [`${j.profileId}|${j.moduleId}`, j.grade]))
  const pairs = a.judgments.filter(j => gb.has(`${j.profileId}|${j.moduleId}`)).map(j => ({ j, b: gb.get(`${j.profileId}|${j.moduleId}`)! }))
  const matrix = [[0, 0, 0], [0, 0, 0], [0, 0, 0]]
  pairs.forEach(({ j, b: g }) => { matrix[j.grade][g] += 1 })
  const n = pairs.length || 1
  const w = (i: number, k: number) => 1 - Math.abs(i - k) / 2
  const rowSum = matrix.map(r => r.reduce((s, x) => s + x, 0))
  const colSum = [0, 1, 2].map(k => matrix.reduce((s, r) => s + r[k], 0))
  let po = 0, pe = 0
  for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) {
    po += w(i, k) * matrix[i][k] / n
    pe += w(i, k) * (rowSum[i] / n) * (colSum[k] / n)
  }
  return {
    items: pairs.length,
    exact: pairs.filter(x => x.j.grade === x.b).length / n,
    weightedKappa: pe === 1 ? 1 : (po - pe) / (1 - pe),
    matrix,
    disagreements: pairs.filter(x => x.j.grade !== x.b).map(x => ({ profileId: x.j.profileId, code: x.j.code, moduleId: x.j.moduleId, a: x.j.grade, b: x.b })),
  }
}

export function summarizeRq1V3(scores: Rq1V3ProfileScore[], agreement: Rq1V3Agreement | null = null): Rq1V3Summary {
  const keys: Array<keyof Rq1V3MethodProfileScore> = ['hit', 'hitStrict', 'precision', 'precisionStrict', 'needCoverage', 'ndcg']
  const means = {} as Rq1V3Summary['means']
  for (const m of RQ1_V3_METHODS) {
    means[m] = {} as Record<keyof Rq1V3MethodProfileScore, number | null>
    for (const k of keys) {
      const vals = scores.map(s => s.methods[m][k]).filter((v): v is number => v !== null)
      means[m][k] = vals.length ? mean(vals) : null
    }
  }
  const pair = (other: Rq1V3Method) => {
    const d = (k: 'hit' | 'needCoverage' | 'precision') => scores.map(s => s.methods.G[k] - s.methods[other][k])
    const cov = d('needCoverage')
    return {
      hit: pairedBootstrap(d('hit')), needCoverage: pairedBootstrap(cov), precision: pairedBootstrap(d('precision')),
      wins: cov.filter(x => x > 0).length, ties: cov.filter(x => x === 0).length, losses: cov.filter(x => x < 0).length,
    }
  }
  const group = (keyOf: (s: Rq1V3ProfileScore) => string) => {
    const out: Rq1V3Summary['byStratum'] = {}
    for (const s of scores) {
      const k = keyOf(s)
      out[k] ??= { n: 0, hit: {} as Record<Rq1V3Method, number>, needCoverage: {} as Record<Rq1V3Method, number> }
      out[k].n += 1
    }
    for (const k of Object.keys(out)) {
      const subset = scores.filter(s => keyOf(s) === k)
      for (const m of RQ1_V3_METHODS) {
        out[k].hit[m] = mean(subset.map(s => s.methods[m].hit))
        out[k].needCoverage[m] = mean(subset.map(s => s.methods[m].needCoverage))
      }
    }
    return out
  }
  return {
    profileCount: scores.length,
    positiveProfileCount: scores.filter(s => s.relevantCount > 0).length,
    means,
    paired: { 'G-C': pair('C'), 'G-G0': pair('G0'), 'G-R': pair('R') },
    byStratum: group(s => s.stratum),
    byRoleLevel: group(s => s.roleLevel),
    agreement,
  }
}
