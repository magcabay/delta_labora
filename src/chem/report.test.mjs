import assert from 'node:assert/strict'
import { graphOf, numberOf, pdfOf, scaleOf, unitOf } from './report-data.js'

assert.deepEqual(['7,7 km/s', '−58 °C', '1.000,5 m', '+510 K', 'çıkamaz', '1 AB', '0,39 AB'].map(numberOf), [7.7, -58, 1000.5, 510, null, 1, .39])
assert.deepEqual(['7,7 km/s', '30°', '4,5 V', 'Düştü'].map(unitOf), ['km/s', '°', 'V', ''])
for (const values of [[.9, 1.2], [0, 459, -58], [3, 3], [1312, 520]]) {
  const { step, from } = scaleOf(values, 10)
  assert(from <= Math.min(0, ...values) && from + step * 10 >= Math.max(...values), 'The graph holds ' + values)
}
const spring = graphOf('spring', { columns: ['Kütle', 'Uzama', '10 salınım', 'Periyot'], rows: [['100 g', '4,9 cm', '4,44 s', '0,44 s'], ['400 g', '19,6 cm', '8,89 s', '0,89 s']] })
assert.deepEqual([spring.points.map(({ x, y }) => [x, y]), spring.x, spring.y], [[[100, .44], [400, .89]], 'Kütle (g)', 'Periyot (s)'])
const spots = (id, rows) => graphOf(id, { rows }).points.map(({ x, y }) => [x, y])
assert.deepEqual(spots('circuit', [['1,5 V', '0,15 A', '0,15 A'], ['3,0 V', '–', '0,30 A']]), [[1.5, .15], [3, .3]], 'The first ammeter is used with one battery only')
assert.deepEqual(spots('guitar-lab', [['65,0 cm', '60,0 N', 'Sert', '299 Hz'], ['32,5 cm', '60,0 N', 'Sert', '598 Hz'], ['65,0 cm', '73,0 N', 'Sert', '330 Hz']]), [[65, 299], [32.5, 598]], 'Only rows with the same tension')
assert.equal(graphOf('orbit-lab', { rows: [['7,7 km/s', 'Tam daire']] }), null)

// The offsets in the cross-reference table must point at the objects.
const pdf = Buffer.from(await pdfOf([{ jpeg: new Uint8Array([255, 216, 255, 217]), width: 1, height: 1 }, { jpeg: new Uint8Array(9), width: 2, height: 3 }]).arrayBuffer()).toString('latin1')
const table = pdf.slice(Number(pdf.match(/startxref\n(\d+)/)[1]))
assert(table.startsWith('xref\n0 9\n'))
table.split('\n').slice(3, 11).forEach((row, i) => assert(pdf.slice(Number(row.slice(0, 10))).startsWith(`${i + 1} 0 obj`)))
console.log('Report checks passed.')
