import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createBus } from '../src/core/bus.js'
import { SAMPLE_RESULTS } from '../src/core/sample-results.js'
import { createStore } from '../src/core/store.js'
import { CIRCLE, ESCAPE, advance, heightOf, launch, outcome } from '../src/planet/orbits.js'
import { handleTeacher } from '../src/teacher/server/handler.mjs'
import { pages, root } from '../scripts/pages.mjs'

const bus = createBus(), seen = []
const off = bus.on('card:unlocked', payload => seen.push(payload.cardId))
bus.emit('card:unlocked', { cardId: 'a' })
off()
bus.emit('card:unlocked', { cardId: 'b' })
assert.deepEqual(seen, ['a'])

const memory = new Map()
const storage = { getItem: key => memory.get(key) ?? null, setItem: (key, value) => memory.set(key, value) }
const store = createStore(storage)
store.set({ name: 'Ada', look: 'student-2', cards: ['x', 'x'] })
assert.deepEqual([createStore(storage).name, createStore(storage).look, [...store.cards]], ['Ada', 'student-2', ['x']])
assert.throws(() => store.cards.push('y'))
store.reset()
assert.equal(store.name, '')

const reply = await handleTeacher({ experimentResult: SAMPLE_RESULTS.gravity, studentMessage: 'x', history: [] })
assert.deepEqual(Object.keys(reply).sort(), ['covered', 'missing', 'persuaded', 'reply'])
await assert.rejects(handleTeacher({}), { status: 400 })

// Satellite: real speeds at 400 km, and the simulation agrees with the formulas.
assert.equal(CIRCLE.toFixed(2), '7.67')
assert.equal(ESCAPE.toFixed(2), '10.85')
assert.deepEqual([3, 7.5, 7.7, 10.8, 11].map(speed => outcome(speed).kind), ['fall', 'fall', 'orbit', 'orbit', 'escape'])
const circle = launch(CIRCLE)
advance(circle, outcome(CIRCLE).period / 2)
assert(Math.abs(heightOf(circle) - 400) < 1 && circle.y < -6700, 'A circle stays at 400 km')
const oval = launch(9)
advance(oval, outcome(9).period / 2)
assert(Math.abs(heightOf(oval) - outcome(9).far) < 20, 'Half an orbit later it is at its far point')
assert(heightOf(advance(launch(6), 4000)) <= 0, 'A slow one reaches the ground')

for (const { out } of Object.values(pages)) {
  const html = readFileSync(root + 'dist/' + out, 'utf8')
  for (const text of ['AEGIS Attribution License', 'href="https://github.com/Mnilax/aegis"', 'href="https://x.com/mnilax"']) {
    assert(html.includes(text), out + ' is missing ' + text)
  }
  assert(!/_API_KEY|sk-ant-/.test(html), out + ' contains server secrets')
}
console.log('Unit and package checks passed.')
