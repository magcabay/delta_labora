import assert from 'node:assert/strict'
import { COUNT, HOURS, ORDER, PHASES, SAMPLES, cellAt, layout, minutes, phaseAt } from './cells.js'

for (const kind of ['normal', 'drug']) {
  const cells = layout(kind)
  assert.equal(cells.length, COUNT)
  // The table the student reads is really what lies under the microscope.
  for (const phase of ORDER) assert.equal(cells.filter(cell => cell.phase === phase).length, SAMPLES[kind][phase], kind + ' ' + phase)
  assert.deepEqual(layout(kind), cells, 'same picture every time')
  cells.forEach(({ x, y }, i) => assert.equal(cellAt(cells, x, y), i))
}
// Share of the cells = share of the 24 hours.
for (const phase of ORDER) assert(Math.abs(minutes(SAMPLES.normal[phase]) - (PHASES[phase].to - PHASES[phase].from) * 60) < 1e-6, phase)
assert.equal(ORDER.reduce((sum, phase) => sum + minutes(SAMPLES.normal[phase]), 0), HOURS * 60)
assert.deepEqual([0, 17.9, 18, 21.5, 22.5, 23.5, 24].map(phaseAt), ['interfaz', 'interfaz', 'profaz', 'metafaz', 'anafaz', 'telofaz', 'telofaz'])
