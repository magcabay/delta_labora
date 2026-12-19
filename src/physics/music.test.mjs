import assert from 'node:assert/strict'
import { STRINGS, SCALE, TUNED, fretAt, fretLength, frequencyOf, measure, noteFrequency, noteName, pitchOf, pluck } from './music.js'

const near = (a, b, d) => assert(Math.abs(a - b) <= d, `${a} ≈ ${b}`)
const RATE = 48000

// Notes: La is 440 Hz, Do4 261.63 Hz, one octave up doubles the frequency.
near(noteFrequency(69), 440, 1e-9)
near(noteFrequency(60), 261.63, .01)
near(noteFrequency(81) / noteFrequency(69), 2, 1e-12)
assert.equal(noteName(440), 'La4')
assert.equal(noteName(261.6), 'Do4')
assert.equal(noteName(329.6), 'Mi4')

// The string formula: half the length doubles the frequency, four times the tension doubles it, a heavier string is lower.
const mi = STRINGS[0]
assert.equal(mi.note, 'Mi4')
near(frequencyOf(SCALE, TUNED, mi.mu), 329.63, .01)
near(frequencyOf(SCALE / 2, TUNED, mi.mu) / frequencyOf(SCALE, TUNED, mi.mu), 2, 1e-12)
near(frequencyOf(SCALE, TUNED * 4, mi.mu) / frequencyOf(SCALE, TUNED, mi.mu), 2, 1e-12)
assert(frequencyOf(SCALE, TUNED, STRINGS[5].mu) < frequencyOf(SCALE, TUNED, mi.mu))
near(frequencyOf(SCALE, TUNED, STRINGS[5].mu), 82.41, .01)
// 0.4 g/m at 73 N on 0.65 m: about 329 Hz.
near(frequencyOf(.65, 73, .0004), 328.6, .1)
// Fret 12 is in the middle of the string.
near(fretLength(12), SCALE / 2, 1e-12)
near(fretAt(12), SCALE / 2, 1e-12)
assert(fretAt(1) > fretAt(2) - fretAt(1))

// The plucked string sounds at its frequency, soft or hard: a hard pluck is only louder.
for (const string of [STRINGS[0], STRINGS[3], STRINGS[5]]) {
  const f = frequencyOf(SCALE, TUNED, string.mu)
  const soft = measure(pluck(f, RATE, { strength: .2 }), RATE), hard = measure(pluck(f, RATE, { strength: 1 }), RATE)
  near(soft.frequency, f, f * .006)
  near(hard.frequency, f, f * .006)
  assert(hard.level > soft.level * 2.5, `${string.name}: hard ${hard.level} vs soft ${soft.level}`)
}
// Fret 12 is an octave up, and the meter hears it.
const open = measure(pluck(frequencyOf(SCALE, TUNED, mi.mu), RATE), RATE).frequency
const twelve = measure(pluck(frequencyOf(fretLength(12), TUNED, mi.mu), RATE), RATE).frequency
near(twelve / open, 2, .02)
// A pure tone is measured too, and silence is not.
const tone = Float32Array.from({ length: 2048 }, (_, i) => .5 * Math.sin(2 * Math.PI * 440 * i / RATE))
near(pitchOf(tone, RATE), 440, 1)
assert.equal(pitchOf(new Float32Array(2048), RATE), -1)
console.log('Music checks passed.')
