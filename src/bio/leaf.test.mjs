import assert from 'node:assert/strict'
import { STOPS, bubbles, light } from './leaf.js'

assert.deepEqual(STOPS.map(stop => Math.round(light(stop))), [1, 2, 4, 8, 16])
assert.deepEqual(STOPS.map(stop => bubbles(stop)), [8, 16, 32, 34, 34])
assert.deepEqual(STOPS.map(stop => bubbles(stop, { soda: true })), [8, 16, 32, 65, 84])
for (const stop of STOPS) assert.equal(bubbles(stop, { soda: true, on: false }), 0)
