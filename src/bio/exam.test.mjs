import assert from 'node:assert/strict'
import { EXAM } from './exam.js'
import { diversity } from './survey.js'

for (const [topic, questions] of Object.entries(EXAM)) {
  assert.equal(questions.length, 4, topic)
  for (const { stem, options, why, recap } of questions) {
    assert.equal(new Set(options).size, 5, stem)
    assert.equal(why.length, 5, stem)
    assert(recap && why[0].startsWith('Doğru!'), stem)
  }
}
assert.equal(8 / 200 * 20 * 60, 48)
assert.equal(4 / 200 * 20 * 60, 24)
assert.equal(diversity({ a: 8, b: 2 }).toFixed(2), '0.32')
assert(diversity({ a: 10, b: 10, c: 10 }).toFixed(2) === '0.67' && diversity({ a: 10, b: 10 }) === .5)
