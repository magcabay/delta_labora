import assert from 'node:assert/strict'
import { SONGS, fullName, guitarSpot, nameOf, signOf, staffStep, starsFor } from './songs.js'

// Every note is on the two-octave piano (Do4 … Si5) and on the guitar's three thin strings.
for (const song of SONGS) {
  assert(song.notes.length >= 20, song.id)
  for (const [midi, beats] of song.notes) {
    assert(midi >= 60 && midi <= 83, `${song.id}: ${midi}`)
    assert(beats > 0)
    const spot = guitarSpot(midi)
    assert(spot && spot.fret >= 0 && spot.fret <= 12, `${song.id}: ${midi} on the guitar`)
  }
}
assert.deepEqual(SONGS.map(song => song.id), ['twinkle', 'mary', 'jacques', 'ode'])
// The first bars as names, so a typo in a song shows here.
const names = id => SONGS.find(song => song.id === id).notes.slice(0, 7).map(([midi]) => nameOf(midi)).join(' ')
assert.equal(names('twinkle'), 'Do Do Sol Sol La La Sol')
assert.equal(names('mary'), 'Mi Re Do Re Mi Mi Mi')
assert.equal(names('jacques'), 'Fa Sol La Fa Fa Sol La')
assert.equal(names('ode'), 'Mi Mi Fa Sol Sol Fa Mi')
assert.equal(fullName(70), 'Si♭4')
assert.equal(signOf(70), '♭')
// Staff: Do4 on the ledger line below, Mi4 on the bottom line, Fa5 on the top line.
assert.deepEqual([60, 64, 71, 77].map(staffStep), [0, 2, 6, 10])
assert.equal(staffStep(70), staffStep(71))
// Guitar first position: Do4 is the 2nd string, 1st fret; Mi4 the open 1st string.
assert.deepEqual(guitarSpot(60), { string: 1, fret: 1 })
assert.deepEqual(guitarSpot(64), { string: 0, fret: 0 })
assert.deepEqual(guitarSpot(57), { string: 2, fret: 2 })
assert.deepEqual([0, 2, 3, 9].map(starsFor), [3, 2, 2, 1])
console.log('Song checks passed.')
