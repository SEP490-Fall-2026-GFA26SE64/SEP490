import * as XLSX from 'xlsx'
import { describe, expect, it } from 'vitest'
import { parseRows, QUESTION_HEADERS_EN, QUESTION_HEADERS_VI, readQuestionTemplate } from '../questionImportWorkbook'

function book(sheets: Record<string, unknown[][]>) {
  const wb = XLSX.utils.book_new()
  for (const [name, rows] of Object.entries(sheets)) XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(rows), name)
  return XLSX.read(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }), { type: 'array' })
}
const question = ['Which index helps?', 'B-tree', 'None', 'Random', 'Full scan', 'A', 'MS-SQL', 'SQL Indexing', 'Nền tảng', 'true', 'Because']

describe('readQuestionTemplate', () => {
  it('reads the Vietnamese and English templates with their reference sheets', () => {
    for (const headers of [QUESTION_HEADERS_VI, QUESTION_HEADERS_EN]) {
      const read = readQuestionTemplate(book({ [headers === QUESTION_HEADERS_VI ? 'Hướng dẫn' : 'Instructions']: [['Guide']], Questions: [headers, question], Skills: [['Skill Code'], ['MS-SQL']] }))
      expect(read?.rows).toHaveLength(1)
      expect(read?.sourceRows).toEqual([2])
    }
  })

  it('skips rows that only carry the Skill Name lookup and keeps Excel row numbers', () => {
    const lookupOnly = ['', '', '', '', '', '', '', 'Not found', '', '', '']
    const read = readQuestionTemplate(book({ Questions: [QUESTION_HEADERS_EN, lookupOnly, question, lookupOnly, question] }))
    expect(read?.sourceRows).toEqual([3, 5])
  })

  it('rejects earlier layouts, foreign sheets and extra columns', () => {
    const machineKeys = ['prompt', 'optionA', 'optionB', 'optionC', 'optionD', 'correctAnswer', 'skillId', 'knowledgeLevel', 'mandatory', 'explanation']
    const withoutSkillName = QUESTION_HEADERS_EN.filter(header => header !== 'Skill Name')
    expect(readQuestionTemplate(book({ Questions: [machineKeys, question] }))).toBeNull()
    expect(readQuestionTemplate(book({ Questions: [withoutSkillName, question] }))).toBeNull()
    expect(readQuestionTemplate(book({ InstructionsEN: [['Guide']], Questions: [QUESTION_HEADERS_EN, question], SkillCatalog: [['x']] }))).toBeNull()
    expect(readQuestionTemplate(book({ Sheet1: [QUESTION_HEADERS_EN, question] }))).toBeNull()
    expect(readQuestionTemplate(book({ Questions: [[...QUESTION_HEADERS_EN, 'Notes'], question] }))).toBeNull()
  })
})

describe('parseRows', () => {
  it('maps a template row to draft content without importing the Skill Name lookup', () => {
    const read = readQuestionTemplate(book({ Questions: [QUESTION_HEADERS_VI, question] }))!
    const [row] = parseRows(read.rows, 500, [{ id: 'skill-id', name: 'SQL Indexing', code: 'MS-SQL' }])
    expect(row.content).toEqual({ prompt: 'Which index helps?', options: ['B-tree', 'None', 'Random', 'Full scan'], correctAnswer: 0, skillId: 'skill-id', skillName: null, knowledgeLevel: 'FOUNDATION', mandatory: true, explanation: 'Because' })
  })

  it('reports invalid answers by imported row', () => {
    const bad = [...question]; bad[5] = 'E'
    const read = readQuestionTemplate(book({ Questions: [QUESTION_HEADERS_EN, question, bad] }))!
    expect(() => parseRows(read.rows, 500)).toThrow('Row 2: correctAnswer must be A–D')
  })
})
