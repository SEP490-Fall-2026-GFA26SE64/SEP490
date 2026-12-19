/** Replaces "Row n:" (n-th imported row) with the Excel row number the author sees. */
export function importIssueLocation(message: string, sourceRows: number[], copy: (en: string, vi: string) => string): string {
  return message.replace(/\bRow (\d+):/g, (original, index: string) => {
    const row = sourceRows[Number(index) - 1]
    return row === undefined ? original : `${copy('Excel row', 'Dòng Excel')} ${row}:`
  })
}
