/** Lesson names for a compact picker: drops the module title that lessons repeat, and keeps the full name whenever that would be unclear. */
export function lessonShortNames(titles: string[], moduleTitle: string) {
  const prefix = moduleTitle.normalize('NFC').trim()
  const short = titles.map(raw => {
    const title = raw.normalize('NFC').trim()
    if (!prefix || title.slice(0, prefix.length).toLocaleLowerCase() !== prefix.toLocaleLowerCase()) return title
    const rest = title.slice(prefix.length)
    if (/^[\p{L}\p{N}]/u.test(rest)) return title
    const name = rest.replace(/^[\s:–—\-·|.,]+/, '')
    return name ? name[0].toLocaleUpperCase() + name.slice(1) : title
  })
  return short.map((name, index) => short.indexOf(name) === short.lastIndexOf(name) ? name : titles[index].trim())
}
