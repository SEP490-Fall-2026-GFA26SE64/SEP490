import * as XLSX from 'xlsx'
import { QUESTION_HEADERS_EN } from '../../src/shared/components/question-bank/questionImportWorkbook'

/** One question for the English Question Bank template; omitted fields stay blank like an unfinished draft row. */
export interface TemplateQuestion { prompt: string; options?: [string, string, string, string]; correct?: string; skillCode: string; level?: string; mandatory?: boolean; explanation?: string }

/** A filled copy of the current English template: the only layout the importer accepts. */
export function questionTemplateFile(questions: TemplateQuestion[], name = 'questions.xlsx') {
  const rows = questions.map(q => [q.prompt, ...(q.options ?? ['', '', '', '']), q.correct ?? '', q.skillCode, '', q.level ?? '', q.mandatory === undefined ? '' : String(q.mandatory), q.explanation ?? ''])
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet([QUESTION_HEADERS_EN, ...rows]), 'Questions')
  return { name, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', buffer: XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' }) as Buffer }
}
