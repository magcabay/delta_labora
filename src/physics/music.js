// The physics and the sound of the music room: a string, its frequency, a plucked note and a pitch meter.
// No files and no network: every guitar note is computed here.

/** Scale length of the guitar: from the nut to the bridge, in metres. */
export const SCALE = .65
/** Tension of a guitar that is in tune, in newtons. Every string has about the same pull. */
export const TUNED = 73.45
/** Turkish note names (solfège), from C. */
export const NAMES = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si']

/** Frequency of note number `midi` (69 is La, 440 Hz). One octave up doubles it. */
export const noteFrequency = midi => 440 * 2 ** ((midi - 69) / 12)
/** The nearest note to a frequency, as "La4". */
export function noteName(frequency) {
  const midi = Math.round(69 + 12 * Math.log2(frequency / 440))
  return NAMES[(midi % 12 + 12) % 12] + (Math.floor(midi / 12) - 1)
}

/** Vibrating string: f = 1 / (2L) · √(T / μ). length in m, tension in N, mu (mass per metre) in kg/m. */
export const frequencyOf = (length, tension, mu) => Math.sqrt(tension / mu) / (2 * length)
/** Length that still vibrates when a finger presses fret number `fret`: each fret is one semitone, 12 halve it. */
export const fretLength = (fret, length = SCALE) => length * 2 ** (-fret / 12)
/** Distance of fret number `fret` from the nut. */
export const fretAt = (fret, length = SCALE) => length - fretLength(fret, length)
/** Mass per metre that tunes a string to `frequency` at the usual tension. */
const massFor = frequency => TUNED / (2 * SCALE * frequency) ** 2

/** The six strings of a guitar in standard tuning, thinnest first. mu in kg/m, gauge (thickness) in mm. */
export const STRINGS = [
  { name: '1. tel', midi: 64, gauge: .25 },
  { name: '2. tel', midi: 59, gauge: .33 },
  { name: '3. tel', midi: 55, gauge: .43 },
  { name: '4. tel', midi: 50, gauge: .66 },
  { name: '5. tel', midi: 45, gauge: .91 },
  { name: '6. tel', midi: 40, gauge: 1.17 }
].map(string => ({ ...string, note: noteName(noteFrequency(string.midi)), mu: massFor(noteFrequency(string.midi)) }))

/** A small repeatable random source, so a test hears the same pluck every time. */
function random(seed) {
  let state = seed >>> 0 || 1
  return () => (state = Math.imul(state ^ state >>> 15, 1 | state) + 0x6d2b79f5 >>> 0) / 2 ** 32 * 2 - 1
}

/**
 * A plucked string (Karplus–Strong, 1983): a burst of noise goes round a delay one period long and is averaged
 * each time, so it settles into the string's own note and slowly dies away. Written for this project.
 * strength 0…1 changes how loud it is, never its pitch.
 * @returns {Float32Array}
 */
export function pluck(frequency, sampleRate, { strength = .6, seconds = 2.4, seed = 7 } = {}) {
  const out = new Float32Array(Math.round(seconds * sampleRate)), noise = random(seed)
  // The average of two neighbours adds half a sample of delay; the rest is read between samples.
  const delay = sampleRate / frequency - .5, burst = Math.round(delay)
  // A soft pluck is warmer: its noise is smoothed before it starts.
  const smooth = .2 + (1 - strength) * .6
  let last = 0
  const read = at => {
    const i = Math.floor(at), part = at - i
    return i < 0 ? 0 : out[i] * (1 - part) + (i + 1 < out.length ? out[i + 1] : 0) * part
  }
  // Higher strings die faster, like real ones; the low ones ring for seconds.
  const keep = .996 - Math.min(frequency, 1000) * 3e-6
  for (let n = 0; n < out.length; n++) {
    let x = 0
    if (n < burst) {
      last = last * smooth + noise() * (1 - smooth)
      x = last * strength * 1.6
    }
    out[n] = x + keep * .5 * (read(n - delay) + read(n - delay - 1))
  }
  // Fade the end so the note does not click.
  const fade = Math.round(.05 * sampleRate)
  for (let i = 0; i < fade; i++) out[out.length - 1 - i] *= i / fade
  return out
}

/** Root mean square: how strong a sound is. */
export function loudness(samples) {
  let sum = 0
  for (const value of samples) sum += value * value
  return Math.sqrt(sum / samples.length)
}

/**
 * Frequency of a sound by autocorrelation (the ACF2+ method), or -1 when it is too quiet.
 * Adapted from PitchDetect by Chris Wilson, MIT License (see CREDITS.md).
 * The window should hold at least two periods of the lowest note: 2048 samples are enough for 82 Hz.
 */
export function pitchOf(samples, sampleRate) {
  if (loudness(samples) < .003) return -1
  // Start and end where the wave is near zero, so the edges do not add a false peak.
  const limit = .2 * Math.max(...samples.map(Math.abs))
  let start = 0, end = samples.length - 1
  for (let i = 0; i < samples.length / 2; i++) if (Math.abs(samples[i]) < limit) { start = i; break }
  for (let i = 1; i < samples.length / 2; i++) if (Math.abs(samples[samples.length - i]) < limit) { end = samples.length - i; break }
  const buffer = samples.subarray(start, end), size = buffer.length, c = new Float64Array(size)
  for (let lag = 0; lag < size; lag++) {
    let sum = 0
    for (let j = 0; j < size - lag; j++) sum += buffer[j] * buffer[j + lag]
    c[lag] = sum
  }
  // Skip the first slope down, then take the highest peak: one period.
  let d = 0
  while (d < size - 1 && c[d] > c[d + 1]) d++
  let best = -1, at = -1
  for (let i = d; i < size; i++) if (c[i] > best) { best = c[i]; at = i }
  if (at < 1 || at >= size - 1) return -1
  // A parabola through the peak finds the period between samples.
  const a = (c[at - 1] + c[at + 1] - 2 * c[at]) / 2, b = (c[at + 1] - c[at - 1]) / 2
  return sampleRate / (a ? at - b / (2 * a) : at)
}

/** Measures a plucked note the way the pitch meter does: a window a little after the pluck. */
export function measure(samples, sampleRate) {
  const from = Math.round(.08 * sampleRate), window = samples.subarray(from, from + 2048)
  return { frequency: pitchOf(window, sampleRate), level: loudness(window) }
}
