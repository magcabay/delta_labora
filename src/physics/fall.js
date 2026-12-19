// Free fall without air. Motion comes from the elapsed time, never from the frame rate.

/** m/s² for each place the student can measure in. */
export const GRAVITY = { earth: 9.8, mars: 3.7 }

/** Turkish names of the places. */
export const PLACES = { earth: 'Dünya', mars: 'Mars' }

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
