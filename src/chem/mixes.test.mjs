import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GUESSES, MIXES, THINGS, mixOf } from './mixes.js'

test('every pair has a result, in both orders, and every discovery can be made', () => {
  const ids = Object.keys(THINGS), seen = new Set()
  for (const a of ids) for (const b of ids) {
    if (a === b) continue
    assert.ok(MIXES[mixOf(a, b)], a + b)
    assert.equal(mixOf(a, b), mixOf(b, a))
    seen.add(mixOf(a, b))
  }
  assert.deepEqual([...seen].sort(), Object.keys(MIXES).sort())
})
test('bleach is always stopped', () => {
  for (const id of Object.keys(THINGS)) if (id !== 'bleach') assert.equal(GUESSES[MIXES[mixOf('bleach', id)].result], 'Tehlikeli, karıştırmam')
})
test('three options with a reason each', () => {
  for (const { options, why, recap } of Object.values(MIXES)) assert.ok(options.length === 3 && why.length === 3 && recap)
})
