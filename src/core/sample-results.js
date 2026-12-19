import { EXPERIMENTS } from './contracts.js'

/** Calculated stand-in for a measurement. Only for stubs and dev pages. */
function fall(experimentId, planet, g, height, measurements) {
  const duration = Math.sqrt(2 * height / g)
  const graphData = Array.from({ length: 11 }, (_, i) => {
    const x = duration * i / 10
    return { x, y: height - g * x * x / 2 }
  })
  return { experimentId, planet, g, measurements: { height, ...measurements(duration) }, graphData }
}

/** @type {Record<string, import('./contracts.js').ExperimentResult>} */
export const SAMPLE_RESULTS = {
  [EXPERIMENTS.gravity]: fall(EXPERIMENTS.gravity, 'mars', 3.7, 10, time => ({ fallTime: time, earthTime: Math.sqrt(20 / 9.8), earthG: 9.8, marsTime: time, marsG: 3.7 })),
  [EXPERIMENTS.featherBall]: fall(EXPERIMENTS.featherBall, 'vacuum', 9.8, 10,
    time => ({ ballTime: time, featherTime: time }))
}
