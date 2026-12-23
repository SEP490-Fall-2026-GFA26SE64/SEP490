import { expect, it } from 'vitest'
import { lessonShortNames } from './lessonShortNames'

it.each([
  ['drops the repeated module title', ['Docker Basics Concepts', 'docker basics: guided activity'], 'Docker Basics', ['Concepts', 'Guided activity']],
  ['keeps unrelated names', ['Introduction', 'Docker Basics'], 'Docker Basics', ['Introduction', 'Docker Basics']],
  ['does not cut inside a word', ['Java Streams', 'JavaScript intro'], 'Java', ['Streams', 'JavaScript intro']],
  ['keeps full names when the short ones collide', ['SQL Practice', 'Practice'], 'SQL', ['SQL Practice', 'Practice']],
  ['handles a missing module title', ['One', ''], '', ['One', '']],
])('%s', (_, titles, moduleTitle, expected) => {
  expect(lessonShortNames(titles, moduleTitle)).toEqual(expected)
})
