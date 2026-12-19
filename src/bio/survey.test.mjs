import assert from 'node:assert/strict'
import { REGIONS, diversity, richness, total } from './survey.js'

const of = key => REGIONS[key].counts
assert.deepEqual(Object.keys(REGIONS).map(key => total(of(key))), [20, 20, 20])
assert.deepEqual(Object.keys(REGIONS).map(key => richness(of(key))), [3, 3, 2])
// 1 - (.9² + .05² + .05²), 1 - (.35² + .35² + .3²), 1 - (.5² + .5²)
assert.deepEqual(Object.keys(REGIONS).map(key => diversity(of(key)).toFixed(3)), ['0.185', '0.665', '0.500'])
assert.equal(diversity({ a: 5 }), 0)
