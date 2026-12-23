const plain = (text: string | null) => (text ?? '').normalize('NFC').replace(/\s+/g, ' ').trim().toLocaleLowerCase()

/** Word files often open with the lesson title, which the preview already shows. Drops that first line only when it is the same text. */
export function lessonBodyWithoutTitle(body: string, format: string, title: string) {
  if (format !== 'HTML' || !plain(title)) return body
  const { body: root } = new DOMParser().parseFromString(body, 'text/html')
  const first = Array.from(root.children).find(element => plain(element.textContent) || element.querySelector('img'))
  if (!first || !/^(H[1-6]|P)$/.test(first.tagName) || first.querySelector('img') || plain(first.textContent) !== plain(title)) return body
  first.remove()
  return plain(root.textContent) || root.querySelector('img') ? root.innerHTML : body
}
