// Easy songs for the music room, written down by us from melodies that are in the public domain.
// A note is [midi, beats]: 60 is Do4, one beat is a quarter note.

/** Turkish solfège names, from Do. Black keys are written with ♯, except Si♭ (70), which the songs in Fa use. */
const NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'Si♭', 'Si']
/** Steps on the staff from Do (0) to Si (6) for each of the 12 notes; a black key sits on the step of its letter. */
const STEP = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 6, 6]
const SIGN = ['', '♯', '', '♯', '', '', '♯', '', '♯', '', '♭', '']

export const SONGS = [
  {
    id: 'twinkle', title: 'Parlak Yıldız', origin: 'Twinkle Twinkle Little Star · Fransız halk ezgisi, 18. yüzyıl', tempo: 100,
    notes: [[60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2],
      [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2], [67, 1], [67, 1], [65, 1], [65, 1], [64, 1], [64, 1], [62, 2],
      [60, 1], [60, 1], [67, 1], [67, 1], [69, 1], [69, 1], [67, 2], [65, 1], [65, 1], [64, 1], [64, 1], [62, 1], [62, 1], [60, 2]]
  },
  {
    id: 'mary', title: 'Kuzucuk', origin: 'Mary Had a Little Lamb · Amerikan çocuk şarkısı, 1830', tempo: 110,
    notes: [[64, 1.5], [62, .5], [60, 1], [62, 1], [64, 1], [64, 1], [64, 2], [62, 1], [62, 1], [62, 2], [64, 1], [67, 1], [67, 2],
      [64, 1.5], [62, .5], [60, 1], [62, 1], [64, 1], [64, 1], [64, 1], [64, 1], [62, 1], [62, 1], [64, 1], [62, 1], [60, 4]]
  },
  {
    id: 'jacques', title: 'Frère Jacques', origin: 'Fransız halk şarkısı, 18. yüzyıl · Fa majör', tempo: 104,
    notes: [[65, 1], [67, 1], [69, 1], [65, 1], [65, 1], [67, 1], [69, 1], [65, 1], [69, 1], [70, 1], [72, 2], [69, 1], [70, 1], [72, 2],
      [72, .5], [74, .5], [72, .5], [70, .5], [69, 1], [65, 1], [72, .5], [74, .5], [72, .5], [70, .5], [69, 1], [65, 1],
      [65, 1], [60, 1], [65, 2], [65, 1], [60, 1], [65, 2]]
  },
  {
    id: 'ode', title: 'Neşeye Övgü', origin: 'Ludwig van Beethoven, 9. Senfoni, 1824', tempo: 108,
    notes: [[64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [64, 1.5], [62, .5], [62, 2],
      [64, 1], [64, 1], [65, 1], [67, 1], [67, 1], [65, 1], [64, 1], [62, 1], [60, 1], [60, 1], [62, 1], [64, 1], [62, 1.5], [60, .5], [60, 2]]
  }
]

/** "Sol" for 67. */
export const nameOf = midi => NAMES[midi % 12]
/** "Sol4" for 67. */
export const fullName = midi => nameOf(midi) + (Math.floor(midi / 12) - 1)
/** Line or space on the staff counted from Do4 (0): Mi4 is the bottom line (2), Fa5 the top one (10). */
export const staffStep = midi => STEP[midi % 12] + 7 * (Math.floor(midi / 12) - 5)
/** ♯ or ♭ beside the note head, or nothing. */
export const signOf = midi => SIGN[midi % 12]

/** The three thinnest guitar strings in standard tuning, 1st first: Mi4, Si3, Sol3. */
const OPEN = [64, 59, 55]
/**
 * Where to play a note on the guitar in the first position: the thinnest string that can reach it.
 * @returns {{ string: number, fret: number } | null} string 0 is the 1st string
 */
export function guitarSpot(midi) {
  for (const [string, open] of OPEN.entries()) if (midi >= open && midi - open <= 12) return { string, fret: midi - open }
  return null
}

/** Stars for a song played with this many wrong notes. */
export const starsFor = mistakes => mistakes === 0 ? 3 : mistakes <= 3 ? 2 : 1
