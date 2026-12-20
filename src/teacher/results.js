import { EXPERIMENTS } from '../core/contracts.js'
import { TOPICS } from './concepts.js'

const PLACES = { earth: 'Dünya', mars: 'Mars', vacuum: 'Vakum odası' }
const MEASUREMENTS = {
  height: ['Yükseklik', 'm'], fallTime: ['Düşme süresi', 's'],
  ballTime: ['Güllenin düşme süresi', 's'], featherTime: ['Tüyün düşme süresi', 's'],
  voltage: ['Pilin gerilimi', 'V'], resistance: ['Ampulün direnci', 'Ω'],
  current: ['Ampulden önceki akım', 'A'], currentAfter: ['Ampulden sonraki akım', 'A'],
  plasticField: ['Plastik kabinin içi', 'kV/m'], tyreField: ['Lastikli metal kafesin içi', 'kV/m'], cageField: ['Lastiksiz metal kafesin içi', 'kV/m'],
  speed: ['Senin uydunun hızı', 'km/s'], circleSpeed: ['Tam daire için hız', 'km/s'], period: ['Bir tur', 'dakika'], escapeSpeed: ['Kaçış hızı', 'km/s'],
  lithiumTime: ['Lityumun tepkime süresi', 's'], sodiumTime: ['Sodyumun tepkime süresi', 's'], potassiumTime: ['Potasyumun tepkime süresi', 's'],
  interphaseCells: ['İlaçsız kökte interfaz', 'hücre'], metaphaseCells: ['İlaçsız kökte metafaz', 'hücre'], drugMetaphaseCells: ['İlaçlı kökte metafaz', 'hücre'], metaphaseMinutes: ['Metafazın süresi', 'dakika'],
  plainDiversity: ['Ova’nın çeşitlilik indeksi', '/ 100'], slopeDiversity: ['Yamaç’ın çeşitlilik indeksi', '/ 100'], forestDiversity: ['Orman’ın çeşitlilik indeksi', '/ 100'],
  plainSpecies: ['Ova’daki tür sayısı', 'tür'], slopeSpecies: ['Yamaç’taki tür sayısı', 'tür'],
  farBubbles: ['Lamba 40 cm’de', 'kabarcık/dakika'], nearBubbles: ['Lamba 10 cm’de', 'kabarcık/dakika'], sodaBubbles: ['10 cm’de karbonatlı suda', 'kabarcık/dakika'], darkBubbles: ['Karanlıkta', 'kabarcık/dakika']
}

export function springTrials(m = {}) {
  if (!Array.isArray(m.masses)) return []
  return m.masses.map((mass, i) => ({ mass, period: m.periods?.[i], stretch: m.stretches?.[i] }))
    .filter(({ mass, period, stretch }) => [mass, period, stretch].every(value => Number.isFinite(value) && value > 0))
}

export const number = value => value.toLocaleString('tr-TR', { maximumFractionDigits: 2 })
/** The measurements in plain Turkish, for a small model. */
export function named({ planet, g, measurements = {}, experimentId }) {
  if (experimentId === EXPERIMENTS.spring) return springTrials(measurements).map(({ mass, period, stretch }) =>
    number(mass * 1000) + ' g için uzama ' + number(stretch * 100) + ' cm, periyot ' + number(period) + ' s').join('; ') || 'ölçüm yok'
  const extra = { earthTime: ["Dünya'da düşme süresi", 's'], earthG: ["Dünya'da g", 'm/s²'], marsTime: ["Mars'ta düşme süresi", 's'], marsG: ["Mars'ta g", 'm/s²'],
    airBallTime: ['Güllenin havada düşme süresi', 's'], airFeatherTime: ['Tüyün havada düşme süresi', 's'] }
  // The satellite flies 400 km up; a falling ball starts a few metres up.
  const labels = { ...MEASUREMENTS, ...extra, ...(experimentId === EXPERIMENTS.orbit ? { height: ['Yükseklik', 'km'] } : {}) }
  const list = Object.entries(measurements).filter(([key, value]) => labels[key] && Number.isFinite(value) && !(key === 'fallTime' && measurements.marsTime))
    .map(([key, value]) => `${labels[key][0]} ${number(value)} ${labels[key][1]}`)
  if (!measurements.marsG && isFall({ experimentId }) && g > 0) list.push(`${PLACES[planet] ?? planet}: g ${number(g)} m/s²`)
  return list.join('; ') || 'sayı yok, yalnız gözlem'
}
export const isCircuit = ({ experimentId }) => experimentId === EXPERIMENTS.circuit
/** Only falls have a place with its own gravity. */
export const isFall = ({ experimentId }) => experimentId === EXPERIMENTS.gravity || experimentId === EXPERIMENTS.featherBall
/** For experiments whose evidence is what the student saw, not a number. */
const SEEN = 'Deneyde gördüklerini kanıt olarak kullan.'
const all = (...values) => values.every(Number.isFinite)

/**
 * The two numbers that decide the argument, for the big type above the graph.
 * @returns {{ caption: string, items: Array<{ label: string, value: string, note?: string }> }|null} null when one is missing
 */
export function keyNumbers({ experimentId, planet, g, measurements: m = {} }) {
  const pair = (caption, ...items) => ({ caption, items: items.map(([label, value, note]) => ({ label, value, note })) })
  const { marsTime = m.fallTime, marsG = g } = m
  if (experimentId === EXPERIMENTS.gravity && all(m.height, m.earthTime, m.earthG, marsTime, marsG)) {
    return pair(`${number(m.height)} m yükseklikten düşme süresi`,
      ['Dünya', number(m.earthTime) + ' s', `g = ${number(m.earthG)} m/s²`], ['Mars', number(marsTime) + ' s', `g = ${number(marsG)} m/s²`])
  }
  if (experimentId === EXPERIMENTS.featherBall && planet === 'vacuum' && all(m.height, m.ballTime, m.featherTime)) {
    const air = time => Number.isFinite(time) ? `havada ${number(time)} s` : ''
    return pair(`Havasız ortamda ${number(m.height)} m düşme süresi`,
      ['Gülle', number(m.ballTime) + ' s', air(m.airBallTime)], ['Tüy', number(m.featherTime) + ' s', air(m.airFeatherTime)])
  }
  if (experimentId === EXPERIMENTS.circuit && all(m.voltage, m.resistance, m.current, m.currentAfter)) {
    return pair(`${number(m.voltage)} V pil, ${number(m.resistance)} Ω ampul`, ['Ampulden önce', number(m.current) + ' A'], ['Ampulden sonra', number(m.currentAfter) + ' A'])
  }
  if (experimentId === EXPERIMENTS.spring) {
    const trials = springTrials(m)
    if (trials.length) return pair('Kütleye göre periyot ve uzama', ...trials.map(({ mass, period, stretch }) =>
      [number(mass * 1000) + ' g', number(period) + ' s', 'Uzama ' + number(stretch * 100) + ' cm']))
  }
  if (experimentId === TOPICS.faraday && all(m.plasticField, m.cageField)) {
    const field = value => number(value) + ' kV/m'
    return pair('Kabinin içindeki elektrik alanı', ['Plastik', field(m.plasticField)],
      ...all(m.tyreField) ? [['Lastikli metal', field(m.tyreField)]] : [], ['Lastiksiz metal', field(m.cageField)])
  }
  if (experimentId === TOPICS.orbit && all(m.speed, m.escapeSpeed)) {
    return pair('Fırlatma hızı', ['Yörüngede kaldı', number(m.speed) + ' km/s'], ['Kaçış hızı', number(m.escapeSpeed) + ' km/s'])
  }
  if (experimentId === TOPICS.alkali && all(m.lithiumTime, m.sodiumTime, m.potassiumTime)) {
    return pair('Suda tepkime süresi', ['Lityum', number(m.lithiumTime) + ' s'], ['Sodyum', number(m.sodiumTime) + ' s'], ['Potasyum', number(m.potassiumTime) + ' s'])
  }
  if (experimentId === TOPICS.division && all(m.metaphaseCells, m.drugMetaphaseCells)) {
    return pair('72 hücrede metafaz', ['İlaçsız kök', number(m.metaphaseCells) + ' hücre'], ['İlaçlı kök', number(m.drugMetaphaseCells) + ' hücre'])
  }
  if (experimentId === TOPICS.biodiversity && all(m.plainDiversity, m.slopeDiversity)) {
    return pair('Çeşitlilik indeksi, 20’şer canlı', ['Ova', '%' + Math.round(m.plainDiversity)], ['Yamaç', '%' + Math.round(m.slopeDiversity)])
  }
  if (experimentId === TOPICS.photosynthesis && all(m.nearBubbles, m.sodaBubbles)) {
    return pair('Lamba 10 cm’deyken dakikadaki kabarcık', ['Normal su', number(m.nearBubbles)], ['Karbonatlı su', number(m.sodaBubbles)])
  }
  return null
}

/** Two runs of one experiment as [label, first, second] rows; a value for both runs stands alone. */
function comparisonRows({ experimentId, g, measurements = {} }) {
  const { height, fallTime, earthTime, earthG, marsTime = fallTime, marsG = g, ballTime, featherTime, airBallTime, airFeatherTime } = measurements
  const time = value => number(value) + ' s', speedUp = value => number(value) + ' m/s²'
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
  if (result.experimentId === EXPERIMENTS.spring) return springTrials(result.measurements).map(({ mass, period, stretch }) =>
    [number(mass * 1000) + ' g', number(period) + ' s', number(stretch * 100) + ' cm'])
  const compared = comparisonRows(result)
  if (compared) return compared
  const rows = !isFall(result) ? [] : [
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

/** Shows the key numbers big; without them the table stands in. */
export function fillEvidence(root, result) {
  const key = keyNumbers(result), list = root.querySelector('dl'), big = root.querySelector('.key-numbers')
  const element = (tag, textContent) => Object.assign(document.createElement(tag), { textContent })
  root.querySelector('.caption').textContent = key?.caption ?? (measurementRows(result).length ? '' : SEEN)
  big.hidden = !key
  list.hidden = Boolean(key)
  big.replaceChildren(...(key?.items ?? []).map(({ label, value, note }) => {
    const item = document.createElement('p')
    item.append(element('span', label), element('strong', value))
    if (note) item.append(element('small', note))
    return item
  }))
  if (!key) fillMeasurements(list, result)
}

/** One line for the proof card, or '' when the numbers are missing. */
export function measuredLine(result) {
  const { height, fallTime, ballTime, voltage, resistance, current } = result.measurements ?? {}, time = fallTime ?? ballTime
  if (isCircuit(result)) {
    return voltage > 0 && resistance > 0 && current > 0 ? `${number(voltage)} V, ${number(resistance)} Ω, ${number(current)} A` : ''
  }
  if (!isFall(result)) return keyNumbers(result)?.items.map(({ label, value }) => `${label} ${value}`).join(', ') ?? ''
  return height > 0 && time > 0 ? `${number(height)} m, ${number(result.g)} m/s², ${number(time)} s` : ''
}
