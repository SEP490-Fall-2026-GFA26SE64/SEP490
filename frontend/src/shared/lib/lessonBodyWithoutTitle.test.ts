import { expect, it } from 'vitest'
import { lessonBodyWithoutTitle as strip } from './lessonBodyWithoutTitle'

it('drops only a first line that repeats the lesson title', () => {
  expect(strip('<h1>SQL  <strong>joins</strong></h1><p>Body</p>', 'HTML', 'SQL Joins')).toBe('<p>Body</p>')
  expect(strip('<p></p><p>SQL joins</p><h2>SQL joins</h2>', 'HTML', 'SQL joins')).toBe('<p></p><h2>SQL joins</h2>')
})
it('keeps everything else unchanged', () => {
  for (const body of ['<h1>SQL joins in depth</h1><p>Body</p>', '<p>Intro</p><h1>SQL joins</h1>', '<h1>SQL joins</h1>', '<ul><li>SQL joins</li></ul><p>Body</p>', '<p><img src="/a">SQL joins</p><p>Body</p>']) expect(strip(body, 'HTML', 'SQL joins')).toBe(body)
  expect(strip('# SQL joins\n\nBody', 'MARKDOWN', 'SQL joins')).toBe('# SQL joins\n\nBody')
  expect(strip('<h1></h1><p>Body</p>', 'HTML', '')).toBe('<h1></h1><p>Body</p>')
})
