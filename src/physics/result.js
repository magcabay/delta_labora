import { DROP_HEIGHT, GRAVITY, fallen, gravityFrom, terminalSpeed } from './fall.js'

const SAMPLE = .1 // s between worked-out graph points
const round = (value, digits = 3) => Math.round(value * 10 ** digits) / 10 ** digits
const point = (x, y, label) => ({ x: round(x), y: round(Math.max(0, y)), label })

/** Height against time for a release, every 0.1 s and at the lower gate. */
function heightCurve(vt, gate, label) {
  const g = GRAVITY.earth, points = []
  for (let t = 0; t < gate - 1e-9; t += SAMPLE) points.push(point(t, DROP_HEIGHT - fallen(g, vt, t), label))
  points.push(point(gate, 0, label))
  return points
}

/**
 * Gravity result once the ball has fallen on Earth and on Mars. The last drop
 * of each counts; the graph points are the stroboscope frames.
 * @param {Array<import('./gravity.js').Trial>} trials
 * @returns {import('../core/contracts.js').ExperimentResult | null}
 */
export function gravityResult(trials) {
  const earth = trials.findLast(trial => trial.planet === 'earth')
  const mars = trials.findLast(trial => trial.planet === 'mars')
  if (!earth || !mars) return null
  return {
    experimentId: 'gravity',
    planet: 'mars',
    g: round(mars.g, 2),
    measurements: {
      height: DROP_HEIGHT,
      fallTime: mars.time,
      earthTime: earth.time,
      earthG: round(earth.g, 2),
      marsTime: mars.time,
      marsG: round(mars.g, 2)
    },
    graphData: [
      ...earth.samples.map(sample => point(sample.x, sample.y, 'Dünya')),
      ...mars.samples.map(sample => point(sample.x, sample.y, 'Mars'))
    ]
  }
}

/**
 * Feather and ball result once both have fallen in a vacuum, next to the last
 * release in air. Ball and feather share one line in the vacuum.
 * @param {Array<import('./featherball.js').RoomRun>} runs
 * @returns {import('../core/contracts.js').ExperimentResult | null}
 */
export function featherResult(runs) {
  const vacuum = runs.findLast(run => run.pressure === 0)
  const air = runs.findLast(run => run.pressure > 0)
  if (!vacuum || !air) return null
  const same = vacuum.ball === vacuum.feather
  return {
    experimentId: 'feather-ball',
    planet: 'vacuum',
    g: round(gravityFrom(DROP_HEIGHT, vacuum.ball), 2),
    measurements: {
      height: DROP_HEIGHT,
      ballTime: vacuum.ball,
      featherTime: vacuum.feather,
      airBallTime: air.ball,
      airFeatherTime: air.feather,
      airPressure: air.pressure
    },
    graphData: [
      ...heightCurve(terminalSpeed('ball', air.pressure), air.ball, 'Hava · top'),
      ...heightCurve(terminalSpeed('feather', air.pressure), air.feather, 'Hava · tüy'),
      ...heightCurve(Infinity, vacuum.ball, same ? 'Vakum · ikisi' : 'Vakum · top'),
      ...(same ? [] : heightCurve(Infinity, vacuum.feather, 'Vakum · tüy'))
    ]
  }
}

/** Resistance of the lamp in the circuit, ohms. */
export const LAMP_OHMS = 10

/**
 * Circuit result once the current was measured on both sides of the lamp with one cell.
 * graphData: current against voltage, one point per cell the student tried.
 * @param {Array<{voltage:number, before?:number, after?:number}>} readings
 */
export function circuitResult(readings) {
  const both = readings.findLast(reading => reading.before !== undefined && reading.after !== undefined)
  if (!both) return null
  return {
    experimentId: 'circuit',
    planet: 'earth',
    g: GRAVITY.earth,
    measurements: { voltage: both.voltage, resistance: LAMP_OHMS, current: both.before, currentAfter: both.after },
    graphData: readings
      .filter(reading => reading.before !== undefined || reading.after !== undefined)
      .map(reading => ({ x: reading.voltage, y: reading.before ?? reading.after, label: 'Ölçüm' }))
      .sort((a, b) => a.x - b.x)
  }
}
