/** Phases in their order. sign: what the student has to see. from, to: hours of the 24 hour cycle in this model. */
export const PHASES = {
  interfaz: { name: 'İnterfaz', color: '#5d86c9', from: 0, to: 18, sign: 'Çekirdek bütün, kromozomlar tek tek seçilmiyor' },
  profaz: { name: 'Profaz', color: '#8a5fd0', from: 18, to: 21, sign: 'Kromozomlar kısalıp kalınlaşıyor, dağınık duruyor' },
  metafaz: { name: 'Metafaz', color: '#e08a1e', from: 21, to: 22 + 1 / 3, sign: 'Kromozomlar hücrenin ortasında dizili' },
  anafaz: { name: 'Anafaz', color: '#d5485a', from: 22 + 1 / 3, to: 23, sign: 'Kardeş kromatitler iki kutba ayrılıyor' },
  telofaz: { name: 'Telofaz', color: '#1d8f55', from: 23, to: 24, sign: 'İki uçta iki çekirdek, ortada yeni bir bölme' }
}
export const ORDER = Object.keys(PHASES), HOURS = 24, COUNT = 72, COLUMNS = 9, CELL = { w: 150, h: 118 }
/**
 * Cells of both samples. Illustrative numbers: every cell stands for 20 minutes of the cycle, so the
 * untreated counts follow from the hours above. The drug keeps cells in metaphase.
 */
export const SAMPLES = {
  normal: { interfaz: 54, profaz: 9, metafaz: 4, anafaz: 2, telofaz: 3 },
  drug: { interfaz: 48, profaz: 6, metafaz: 18, anafaz: 0, telofaz: 0 }
}
export const minutes = cells => cells / COUNT * HOURS * 60
export const phaseAt = hour => ORDER.find(id => hour < PHASES[id].to) ?? 'telofaz'

/** The same picture every time, without Math.random. */
function dice(seed) {
  let a = seed * 2654435761 >>> 0
  return () => {
    a = a + 0x6d2b79f5 >>> 0
    let t = Math.imul(a ^ a >>> 15, 1 | a)
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

/** Places the cells of a sample like bricks. Rare phases stay near the middle, where the student looks first. */
export function layout(kind) {
  const random = dice(kind === 'drug' ? 11 : 4), rows = COUNT / COLUMNS
  const places = Array.from({ length: COUNT }, (_, i) => {
    const column = i % COLUMNS, row = i / COLUMNS | 0
    return { x: (column + .5 + (row % 2 ? .22 : -.22)) * CELL.w, y: (row + .5) * CELL.h, edge: Math.hypot(column - 4, row - 3.5) + random() * 2.4 }
  }).sort((a, b) => a.edge - b.edge)
  const rare = ORDER.slice(1).flatMap(phase => Array(SAMPLES[kind][phase]).fill(phase)), inner = Math.round(rare.length * 2.4)
  for (let i = rare.length; i < inner; i++) rare.push('interfaz')
  for (let i = rare.length - 1; i > 0; i--) {
    const j = random() * (i + 1) | 0
    ;[rare[i], rare[j]] = [rare[j], rare[i]]
  }
  return places.map(({ x, y }, i) => ({ x, y, phase: rare[i] ?? 'interfaz', t: .45 + random() * .3, seed: i + 1 + (kind === 'drug' ? 100 : 0) }))
}
export const size = { w: COLUMNS * CELL.w, h: COUNT / COLUMNS * CELL.h }
export const cellAt = (cells, x, y) => cells.findIndex(cell => Math.abs(cell.x - x) < CELL.w / 2 && Math.abs(cell.y - y) < CELL.h / 2)

const mix = (a, b, t) => a + (b - a) * t
const ease = t => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u) }
const DARK = '#4a1767', PAIRS = 8 // 2n = 8, as in the question about the daughter cells.

/**
 * Draws one plant cell around the origin, w × h. t: 0 to 1 inside its phase; the end of a phase looks like the start of the next.
 * @param {CanvasRenderingContext2D} pen
 */
export function drawCell(pen, { phase, t, seed }, w, h) {
  const random = dice(seed), r = h * .29, wall = h * .035
  pen.save()
  pen.lineCap = pen.lineJoin = 'round'
  const ground = pen.createRadialGradient(0, 0, h * .1, 0, 0, w * .6)
  ground.addColorStop(0, '#fbeef6')
  ground.addColorStop(1, '#eccfe2')
  pen.fillStyle = ground
  pen.strokeStyle = '#a9789f'
  pen.lineWidth = wall
  pen.beginPath()
  pen.roundRect(-w / 2 + wall / 2, -h / 2 + wall / 2, w - wall, h - wall, h * .11)
  pen.fill()
  pen.stroke()
  pen.fillStyle = '#b77fa8'
  for (let i = 0; i < 46; i++) {
    pen.globalAlpha = .1 + random() * .16
    pen.beginPath()
    pen.arc((random() - .5) * w * .88, (random() - .5) * h * .84, h * (.006 + random() * .012), 0, 7)
    pen.fill()
  }
  pen.globalAlpha = 1

  const nucleus = (x, radius, alpha) => {
    if (alpha < .01) return
    pen.save()
    pen.globalAlpha = alpha
    const shade = pen.createRadialGradient(x - radius * .3, -radius * .3, radius * .1, x, 0, radius)
    shade.addColorStop(0, '#b98bd0')
    shade.addColorStop(1, '#8350a3')
    pen.fillStyle = shade
    pen.beginPath()
    pen.ellipse(x, 0, radius, radius * .95, 0, 0, 7)
    pen.fill()
    const grain = dice(seed + 7)
    pen.fillStyle = DARK
    for (let i = 0; i < 80; i++) {
      const a = grain() * 6.283, far = Math.sqrt(grain()) * radius * .88
      pen.globalAlpha = alpha * (.15 + grain() * .35)
      pen.beginPath()
      pen.arc(x + Math.cos(a) * far, Math.sin(a) * far * .95, radius * (.025 + grain() * .05), 0, 7)
      pen.fill()
    }
    pen.globalAlpha = alpha * .85
    for (const [dx, dy] of [[.28, -.2], [-.3, .25]]) {
      pen.beginPath()
      pen.arc(x + dx * radius, dy * radius, radius * .15, 0, 7)
      pen.fill()
    }
    pen.restore()
  }
  // Where each chromosome starts in the nucleus, and its place on the middle plane.
  const homes = Array.from({ length: PAIRS }, (_, i) => {
    const a = i * 2.4 + random(), far = r * (.28 + .5 * ((i * 5 % 8) / 8))
    return { x: Math.cos(a) * far, y: Math.sin(a) * far, turn: random() * 3, plane: (i - (PAIRS - 1) / 2) * h * .082, wave: random() * 6 }
  })
  const arm = h * .062, thick = h * .03
  const line = (points, width) => {
    pen.lineWidth = width
    pen.strokeStyle = DARK
    pen.beginPath()
    points.forEach(([x, y], i) => i ? pen.lineTo(x, y) : pen.moveTo(x, y))
    pen.stroke()
  }
  const spindle = (alpha, reach) => {
    pen.save()
    pen.globalAlpha = alpha
    pen.strokeStyle = '#7f9ccf'
    pen.lineWidth = h * .006
    for (const side of [-1, 1]) for (const { plane } of homes) {
      pen.beginPath()
      pen.moveTo(side * w * .41, 0)
      pen.quadraticCurveTo(side * w * .22, plane * 1.25, side * reach, plane)
      pen.stroke()
    }
    pen.restore()
  }
  /** Both sister chromatids side by side, like an X. */
  const pair = (x, y, turn) => {
    pen.save()
    pen.translate(x, y)
    pen.rotate(turn)
    for (const side of [-1, 1]) line([[side * arm * .8, -arm * .85], [side * thick * .42, 0], [side * arm * .8, arm * .85]], thick)
    pen.restore()
  }

  if (phase === 'interfaz') nucleus(0, r, .9)
  else if (phase === 'profaz') {
    const k = ease(t)
    nucleus(0, r, .9 * (1 - ease(t * 1.6)))
    pen.strokeStyle = '#8350a3'
    pen.globalAlpha = .5 * (1 - k)
    pen.lineWidth = h * .012
    pen.beginPath()
    pen.arc(0, 0, r, 0, 7)
    pen.stroke()
    pen.globalAlpha = ease(t * 4)
    for (const { x, y, turn, wave } of homes) {
      if (k > .85) { pair(x, y, turn); continue }
      const long = mix(r * .62, arm * 1.3, k), bend = mix(r * .16, 0, k)
      line(Array.from({ length: 13 }, (_, i) => {
        const s = i / 6 - 1, off = Math.sin(s * 5 + wave) * bend
        return [x + Math.cos(turn) * s * long - Math.sin(turn) * off, y + Math.sin(turn) * s * long + Math.cos(turn) * off]
      }), mix(thick * .35, thick, k))
    }
  } else if (phase === 'metafaz') {
    const k = ease(t / .4)
    spindle(.75 * k, 0)
    for (const { x, y, turn, plane } of homes) pair(x * (1 - k), mix(y, plane, k), mix(turn, 0, k))
  } else if (phase === 'anafaz') {
    const k = ease(t), away = mix(thick * .5, w * .3, k)
    spindle(.75 * (1 - k * .5), away)
    for (const side of [-1, 1]) for (const { plane } of homes) {
      const y = plane * mix(1, .72, k), lag = arm * mix(.4, 1.25, ease(t * 2))
      line([[side * (away - lag), y - arm * .6], [side * away, y], [side * (away - lag), y + arm * .6]], thick)
    }
  } else {
    const k = ease(t), x = w * .29
    pen.globalAlpha = 1 - ease(t * 1.5)
    for (const side of [-1, 1]) for (const { plane } of homes) {
      const y = plane * .72 * mix(1, .7, k)
      line([[side * (w * .3 - arm * 1.1), y - arm * .5], [side * w * .3, y], [side * (w * .3 - arm * 1.1), y + arm * .5]], thick)
    }
    pen.globalAlpha = 1
    for (const side of [-1, 1]) nucleus(side * x, mix(r * .62, r * .8, k), ease(t * 1.5) * .9)
    // The new wall grows from the middle outwards.
    const half = h / 2 * Math.min(1, t * 1.25)
    pen.strokeStyle = '#a9789f'
    pen.lineWidth = wall * .8
    pen.beginPath()
    pen.moveTo(0, -half)
    pen.lineTo(0, half)
    pen.stroke()
  }
  pen.restore()
}

/** The whole sample on one canvas, drawn once. Returns the canvas; scale is its pixels per unit. */
export function drawSheet(cells, scale = 2) {
  const sheet = Object.assign(document.createElement('canvas'), { width: size.w * scale, height: size.h * scale }), pen = sheet.getContext('2d')
  pen.scale(scale, scale)
  for (const cell of cells) {
    pen.save()
    pen.translate(cell.x, cell.y)
    drawCell(pen, cell, CELL.w, CELL.h)
    pen.restore()
  }
  return sheet
}

/** One cell at an hour of its cycle. */
export function drawHour(pen, hour, w, h) {
  const phase = phaseAt(hour), { from, to } = PHASES[phase]
  drawCell(pen, { phase, t: Math.min(1, (hour - from) / (to - from)), seed: 3 }, w, h)
  return phase
}
