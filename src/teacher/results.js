import { EXPERIMENTS } from '../core/contracts.js'

const PLACES = { earth: 'Dünya', mars: 'Mars', vacuum: 'Vakum odası' }
const MEASUREMENTS = {
  height: ['Yükseklik', 'm'], fallTime: ['Düşme süresi', 's'],
  ballTime: ['Güllenin düşme süresi', 's'], featherTime: ['Tüyün düşme süresi', 's'],
  voltage: ['Pilin gerilimi', 'V'], resistance: ['Ampulün direnci', 'Ω'],
  current: ['Ampulden önceki akım', 'A'], currentAfter: ['Ampulden sonraki akım', 'A']
}

export const number = value => value.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
export const isCircuit = ({ experimentId }) => experimentId === EXPERIMENTS.circuit

/** Two runs of one experiment as [label, first, second] rows; a value for both runs stands alone. */
function comparisonRows({ experimentId, g, measurements = {} }) {
  const { height, fallTime, earthTime, earthG, marsTime = fallTime, marsG = g, ballTime, featherTime, airBallTime, airFeatherTime } = measurements
  const all = (...values) => values.every(Number.isFinite), time = value => number(value) + ' s', speedUp = value => number(value) + ' m/s²'
  if (experimentId === EXPERIMENTS.gravity && all(height, earthTime, earthG, marsTime, marsG)) {
    return [['', 'Dünya', 'Mars'], ['Yerçekimi ivmesi (g)', speedUp(earthG), speedUp(marsG)],
      ['Düşme süresi', time(earthTime), time(marsTime)], ['Yükseklik', number(height) + ' m']]
  }
  if (experimentId === EXPERIMENTS.featherBall && all(height, ballTime, featherTime, airBallTime, airFeatherTime)) {
    return [['', 'Hava var', 'Hava yok'], ['Gülle', time(airBallTime), time(ballTime)], ['Tüy', time(airFeatherTime), time(featherTime)],
      ['Yükseklik', number(height) + ' m'], ['Yerçekimi ivmesi (g)', speedUp(g)]]
  }
  return null
}

/** The student's measurements as rows: a label, then one value or one for each of two runs. */
export function measurementRows(result) {
  const compared = comparisonRows(result)
  if (compared) return compared
  const rows = isCircuit(result) ? [] : [
    ['Ortam', PLACES[result.planet] ?? result.planet], ['Yerçekimi ivmesi (g)', number(result.g) + ' m/s²']
  ]
  for (const [key, [label, unit]] of Object.entries(MEASUREMENTS)) {
    const value = result.measurements?.[key]
    if (Number.isFinite(value)) rows.push([label, number(value) + ' ' + unit])
  }
  return rows
}

/** Fills a <dl> with the measurements; two runs stand side by side. */
export function fillMeasurements(list, result) {
  const rows = measurementRows(result)
  list.classList.toggle('compare', rows.some(row => row.length > 2))
  list.replaceChildren(...rows.flatMap(row => row.map((text, i) =>
    Object.assign(document.createElement(i ? 'dd' : 'dt'), { textContent: text, className: i && row.length === 2 ? 'both' : '' }))))
}

/** One line for the proof card, or '' when the numbers are missing. */
export function measuredLine(result) {
  const { height, fallTime, ballTime, voltage, resistance, current } = result.measurements ?? {}, time = fallTime ?? ballTime
  if (isCircuit(result)) {
    return voltage > 0 && resistance > 0 && current > 0 ? `${number(voltage)} V, ${number(resistance)} Ω, ${number(current)} A` : ''
  }
  return height > 0 && time > 0 ? `${number(height)} m, ${number(result.g)} m/s², ${number(time)} s` : ''
}
