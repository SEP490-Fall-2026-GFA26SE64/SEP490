import * as XLSX from 'xlsx'
import type { BankChoice, BankRow } from '../../api/questionBankApi'

/** Column headers of the downloadable Question Bank template (backend QuestionImportTemplate), Vietnamese and English. */
export const QUESTION_HEADERS_VI = ['Nội dung câu hỏi', 'Đáp án A', 'Đáp án B', 'Đáp án C', 'Đáp án D', 'Đáp án đúng (A-D)', 'Mã Skill', 'Tên Skill', 'Mức kiến thức', 'Bắt buộc (true/false)', 'Giải thích']
export const QUESTION_HEADERS_EN = ['Question Prompt', 'Option A', 'Option B', 'Option C', 'Option D', 'Correct Answer (A-D)', 'Skill Code', 'Skill Name', 'Knowledge Level', 'Mandatory (true/false)', 'Explanation']
const KEYS = ['prompt', 'optionA', 'optionB', 'optionC', 'optionD', 'correctAnswer', 'skillCode', 'skillName', 'knowledgeLevel', 'mandatory', 'explanation'] as const
/** Read-only lookup filled by the template's formula; shown in Excel, never imported. */
const LOOKUP_KEY = 'skillName'
const TEMPLATE_SHEETS = new Set(['Questions', 'Skills', 'Instructions', 'Hướng dẫn'])

export type QuestionSheetRow = Partial<Record<(typeof KEYS)[number], unknown>>
export interface QuestionTemplateRows { rows: QuestionSheetRow[]; sourceRows: number[] }

const same = (headers: string[], expected: string[]) => expected.every((label, i) => headers[i]?.toLowerCase() === label.toLowerCase())

/**
 * Reads the Questions sheet of the current template only. Returns null when the workbook is not that template:
 * other sheets, a missing Questions sheet, or headers from an earlier layout. Rows the author never filled
 * (only the Skill Name lookup has a value) are skipped; sourceRows holds each kept row's Excel row number.
 */
export function readQuestionTemplate(workbook: XLSX.WorkBook): QuestionTemplateRows | null {
  const sheet = workbook.Sheets.Questions
  if (!sheet || workbook.SheetNames.some(name => !TEMPLATE_SHEETS.has(name))) return null
  const table = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '', blankrows: true })
  const headers = (table[0] ?? []).map(value => String(value ?? '').trim())
  if (!same(headers, QUESTION_HEADERS_VI) && !same(headers, QUESTION_HEADERS_EN)) return null
  if (headers.slice(KEYS.length).some(Boolean)) return null
  const firstRow = sheet['!ref'] ? XLSX.utils.decode_range(sheet['!ref']).s.r : 0
  const rows: QuestionSheetRow[] = [], sourceRows: number[] = []
  table.slice(1).forEach((cells, index) => {
    const row: QuestionSheetRow = {}
    KEYS.forEach((key, column) => { row[key] = cells[column] })
    const filled = KEYS.some(key => key !== LOOKUP_KEY && row[key] != null && String(row[key]).trim() !== '')
    if (!filled) return
    rows.push(row); sourceRows.push(firstRow + index + 2)
  })
  return { rows, sourceRows }
}

const levelAliases: Record<string, string> = {
  FOUNDATION: 'FOUNDATION', 'NỀN TẢNG': 'FOUNDATION',
  INTERMEDIATE: 'INTERMEDIATE', 'TRUNG CẤP': 'INTERMEDIATE',
  ADVANCED: 'ADVANCED', 'NÂNG CAO': 'ADVANCED',
}

/** Converts template rows into draft question content; "Row n" in errors is the n-th kept row (see sourceRows). */
export function parseRows(rows: QuestionSheetRow[], maxRows: number, skills: BankChoice[] = []): BankRow[] {
  if (!rows.length || rows.length > maxRows) throw new Error(`Import 1–${maxRows} questions / Nhập từ 1–${maxRows} câu hỏi`)
  const skillLookup = new Map<string, string>()
  for (const s of skills) {
    skillLookup.set(s.id.toLowerCase(), s.id)
    skillLookup.set(s.name.toLowerCase(), s.id)
    if (s.code) skillLookup.set(s.code.toLowerCase(), s.id)
  }
  return rows.map((row, index) => {
    const text = (key: (typeof KEYS)[number]) => { const v = row[key]; if (v == null) return ''; if (typeof v !== 'string' && typeof v !== 'number' && typeof v !== 'boolean') throw new Error(`Row ${index + 1}: invalid ${key}`); return String(v) }
    const answer = text('correctAnswer').trim().toUpperCase()
    if (answer && !/^[A-D]$/.test(answer)) throw new Error(`Row ${index + 1}: correctAnswer must be A–D, or blank for an incomplete draft`)
    const mandatoryRaw = text('mandatory').trim().toLowerCase()
    if (!['', 'true', 'false', 'có', 'không', 'yes', 'no'].includes(mandatoryRaw)) throw new Error(`Row ${index + 1}: mandatory must be true or false`)
    const rawSkill = text('skillCode').trim()
    const rawLevel = text('knowledgeLevel').trim()
    return {
      content: {
        prompt: text('prompt'),
        options: [text('optionA'), text('optionB'), text('optionC'), text('optionD')],
        correctAnswer: /^[A-D]$/.test(answer) ? answer.charCodeAt(0) - 65 : null,
        skillId: rawSkill ? (skillLookup.get(rawSkill.toLowerCase()) ?? rawSkill) : '',
        skillName: null,
        knowledgeLevel: rawLevel ? (levelAliases[rawLevel.toUpperCase()] ?? rawLevel) : null,
        mandatory: mandatoryRaw === 'true' || mandatoryRaw === 'có' || mandatoryRaw === 'yes',
        explanation: text('explanation'),
      },
    }
  })
}
