// Free fall without air. Motion comes from the elapsed time, never from the frame rate.

/** m/s² for each place the student can measure in. */
export const GRAVITY = { earth: 9.8, mars: 3.7, moon: 1.62 }

/** Turkish names of the places. */
export const PLACES = { earth: 'Dünya', mars: 'Mars', moon: 'Ay' }

/** Distance between the two laser gates, in metres. */
export const DROP_HEIGHT = 10

/** Height above the lower gate after t seconds: h = h0 - g·t²/2, never below 0. */
export const heightAt = (h0, g, t) => Math.max(0, h0 - g * t * t / 2)

/** Exact time to fall h metres from rest. */
export const fallTime = (h, g) => Math.sqrt(2 * h / g)

/** What the laser gates report: the fall time to the nearest millisecond. */
export const gateTime = (h, g) => Math.round(fallTime(h, g) * 1000) / 1000

/** g worked out from a measured fall: g = 2h / t². */
export const gravityFrom = (h, t) => 2 * h / (t * t)

/** Turkish decimal comma, fixed digits: 1.4286 -> "1,429". */
export const decimal = (value, digits) =>
  value.toLocaleString('tr-TR', { minimumFractionDigits: digits, maximumFractionDigits: digits })

// Air drag that grows with the square of the speed. Closed forms, so motion still
// comes from the elapsed time: v = vt·tanh(g·t/vt), distance = vt²/g · ln cosh(g·t/vt).

/** Air pressure at sea level, kPa. */
export const SEA_LEVEL = 101.3

/** Terminal speed in air at sea level, m/s: a 5 cm iron ball and a bird feather. */
export const TERMINAL = { ball: 95, feather: 1.2 }

/** Terminal speed at a pressure; Infinity in a vacuum. Air density follows the pressure. */
export const terminalSpeed = (kind, pressure) =>
  pressure > 0 ? TERMINAL[kind] * Math.sqrt(SEA_LEVEL / pressure) : Infinity

/** Distance fallen from rest after t seconds. */
export function fallen(g, vt, t) {
  if (!Number.isFinite(vt)) return g * t * t / 2
  const x = g * t / vt
  return vt * vt / g * (x + Math.log1p(Math.exp(-2 * x)) - Math.LN2)
}

/** Speed after t seconds. */
export const speedAt = (g, vt, t) => Number.isFinite(vt) ? vt * Math.tanh(g * t / vt) : g * t

/** Exact time to fall h metres from rest. */
export function dropTime(h, g, vt) {
  if (!Number.isFinite(vt)) return fallTime(h, g)
  const a = h * g / (vt * vt)
  return vt / g * (a + Math.log1p(Math.sqrt(-Math.expm1(-2 * a))))
}

/** Rounds to the laser gates' millisecond. */
export const toGate = seconds => Math.round(seconds * 1000) / 1000
