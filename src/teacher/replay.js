import { EXPERIMENTS } from '../core/contracts.js'
import { TOPICS } from './concepts.js'
import { number } from './results.js'

const TOP = 30, FLOOR = 250, W = 420
const seconds = value => value.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' s'

/** Fallen distance after t. With air: quadratic drag and the given terminal speed. */
export function fallen(g, t, terminal) {
  if (!terminal) return g * t * t / 2
  const x = g * t / terminal
  return terminal ** 2 / g * (x + Math.log1p(Math.exp(-2 * x)) - Math.LN2) // ln(cosh x), safe for large x
}

export function fallTime(g, height, terminal) {
  let low = 0, high = Math.sqrt(2 * height / g) + (terminal ? height / terminal + 1 : 0)
  for (let i = 0; i < 50; i++) {
    const middle = (low + high) / 2
    if (fallen(g, middle, terminal) < height) low = middle
    else high = middle
  }
  return high
}

/** Two places side by side, so that only one thing differs. */
function fallLanes({ experimentId, g, planet }) {
  if (experimentId === EXPERIMENTS.gravity) {
    const places = planet === 'earth' ? [['Dünya', g], ['Mars', 3.7]] : [['Dünya', 9.8], ['Mars', g]]
    return places.map(([name, value]) => ({ name: `${name} · g = ${number(value)}`, items: [{ name: 'Bilye', shape: 'ball', g: value }] }))
  }
  return [['Hava var', 1], ['Hava yok', 0]].map(([name, air]) => ({
    name, items: [{ name: 'Gülle', shape: 'ball', g, terminal: air * 95 }, { name: 'Tüy', shape: 'feather', g, terminal: air * 1.2 }]
  }))
}

const shapes = {
  ball: '<circle r="11" class="iron"/>',
  feather: '<path d="M0 11C-9 4-6-9 3-14 9-6 7 6 0 11ZM0 11 2-8" class="feather"/>'
}

function createFall(root, result, lanes = fallLanes(result)) {
  const ownHeight = result.measurements?.height > 0 ? result.measurements.height : 2, items = []
  const body = lanes.map(({ name, height = ownHeight, items: list }, lane) => {
    const left = 10 + lane * (W / 2), width = W / 2 - 20
    return `<rect x="${left}" y="4" width="${width}" height="${FLOOR}" rx="12" class="tube"/>
      <text x="${left + width / 2}" y="${FLOOR + 24}" text-anchor="middle" class="place">${name}</text>` + list.map((item, i) => {
      const x = left + width * (i + 1) / (list.length + 1)
      items.push({ ...item, x, height, time: fallTime(item.g, height, item.terminal) })
      return `<g class="item">${shapes[item.shape]}</g><text x="${x}" y="${FLOOR + 46}" text-anchor="middle">${item.name}</text>
        <text x="${x}" y="${FLOOR + 64}" text-anchor="middle" class="clock"></text>`
    }).join('')
  }).join('')
  root.innerHTML = `<svg viewBox="0 0 ${W} ${FLOOR + 70}" role="img" aria-label="Düşüş canlandırması">${body}</svg>`
  const nodes = root.querySelectorAll('.item'), clocks = root.querySelectorAll('.clock')
  const end = Math.max(...items.map(item => item.time)), slow = Math.max(1, Math.min(4, 10 / end))
  const heights = [...new Set(items.map(item => item.height))].map(number).join(' m ve ')
  return {
    end, slow,
    note: `Hesaplanmış canlandırma: ${heights} m yükseklikten${slow > 1 ? `, ${slow.toLocaleString('tr-TR', { maximumFractionDigits: 1 })} kat yavaş` : ''}. Saatler gerçek süreyi gösterir.`,
    draw(time) {
      items.forEach((item, i) => {
        const t = Math.min(time, item.time)
        const y = TOP + Math.min(1, fallen(item.g, t, item.terminal) / item.height) * (FLOOR - TOP - 8)
        nodes[i].setAttribute('transform', `translate(${item.x} ${y})`)
        clocks[i].textContent = seconds(t)
      })
    }
  }
}

/** The wire in the picture, measured in the Blender scene: clockwise from the top left corner. */
const WIRE = 'M105 84H315Q333 84 337 96L358 169Q361 186 340 186H80Q59 186 62 169L84 96Q88 84 105 84Z'
/** Where the wire runs behind or into a part: [left, top, right, bottom]. */
const PARTS = [[30, 93, 112, 155], [308, 93, 392, 155], [186, 60, 234, 100], [95, 150, 212, 204], [239, 170, 320, 204]]

/** A lamp circuit with an ammeter on both sides of the lamp. The switch closes, then opens again. */
function createCircuit(root, result) {
  const { voltage = 3, resistance = 10, current = voltage / resistance, currentAfter = current } = result.measurements ?? {}
  const CLOSE = 2, OPEN = 9, end = 12, DOTS = 26
  root.innerHTML = `<div class="photo"><i class="lit-photo"></i><svg viewBox="0 0 ${W} 262.5" role="img" aria-label="Devre canlandırması">
    <path d="${WIRE}" class="path"/><g class="dots">${'<circle r="3.4"/>'.repeat(DOTS)}</g>
    <text x="70" y="112" text-anchor="middle" class="clock"></text><text x="350" y="112" text-anchor="middle" class="clock"></text>
    <text x="65" y="149" text-anchor="middle" class="part">Önce</text><text x="355" y="149" text-anchor="middle" class="part">Sonra</text>
    <text x="136" y="180" text-anchor="middle" class="volt">${number(voltage)} V</text>
    <text x="210" y="240" text-anchor="middle" class="place"></text></svg></div>`
  const $ = selector => root.querySelector(selector)
  const wire = $('.path'), length = wire.getTotalLength(), dots = root.querySelectorAll('.dots circle'), clocks = root.querySelectorAll('.clock')
  return {
    end, slow: 1,
    note: 'Hesaplanmış canlandırma: I = V / R. Noktalar akımın yönünü gösterir.',
    draw(time) {
      const on = time >= CLOSE && time < OPEN, run = Math.min(Math.max(0, time - CLOSE), OPEN - CLOSE) * 60
      $('.lit-photo').style.opacity = $('.dots').style.opacity = on ? 1 : 0
      $('.place').textContent = on ? 'Devre kapalı' : 'Devre açık'
      clocks.forEach((clock, i) => { clock.textContent = number(on ? (i ? currentAfter : current) : 0) + ' A' })
      dots.forEach((dot, i) => {
        const { x, y } = wire.getPointAtLength((run + i * length / DOTS) % length)
        const hidden = PARTS.some(([left, top, right, bottom]) => x > left && x < right && y > top && y < bottom)
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
        dot.style.opacity = hidden ? 0 : 1
      })
    }
  }
}

const ease = value => {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

/** Water and carbon dioxide start straight, then water bends to its angle and arrows show the pull of the bonds. */
function createMolecules(root, result) {
  const { waterAngle = 104.5, carbonDioxideAngle = 180 } = result.measurements ?? {}, LENGTH = 62, Y = 90
  // pull: 1 towards the outer atoms, -1 towards the middle one.
  const molecules = [
    { name: 'Su', angle: waterAngle, x: 105, middle: ['O', 24, 'oxygen'], outer: ['H', 16, 'hydrogen'], pull: -1, kind: 'Polar' },
    { name: 'Karbondioksit', angle: carbonDioxideAngle, x: 315, middle: ['C', 22, 'carbon'], outer: ['O', 24, 'oxygen'], pull: 1, kind: 'Apolar' }
  ]
  const atom = ([name, radius, style]) => `<g class="atom"><circle r="${radius}" class="${style}"/><text y="5" text-anchor="middle">${name}</text></g>`
  root.innerHTML = `<svg viewBox="0 0 ${W} 256" role="img" aria-label="Molekül canlandırması">
    <defs><marker id="teacher-arrow" viewBox="0 0 8 8" refX="5" refY="4" markerWidth="4" markerHeight="4" orient="auto"><path d="M0 0L8 4L0 8Z"/></marker></defs>
    ${molecules.map(({ name, x, middle, outer }) => `<g class="molecule"><path class="bond"/>${atom(outer)}${atom(outer)}${atom(middle)}
      <path class="pull" marker-end="url(#teacher-arrow)"/><path class="pull" marker-end="url(#teacher-arrow)"/>
      <text x="${x}" y="198" text-anchor="middle" class="place">${name}</text><text x="${x}" y="222" text-anchor="middle" class="clock"></text>
      <text x="${x}" y="246" text-anchor="middle" class="kind"></text></g>`).join('')}</svg>`
  const groups = [...root.querySelectorAll('.molecule')]
  return {
    end: 8, slow: 1,
    note: 'Model canlandırması. Oklar, bağ elektronlarının çekildiği yönü gösterir.',
    draw(time) {
      const bend = ease((time - 1) / 2.5), arrows = ease((time - 4) / 1.2)
      groups.forEach((group, i) => {
        const { angle, x, pull, kind } = molecules[i], now = 180 + (angle - 180) * bend, half = now / 2 * Math.PI / 180
        const sides = [-1, 1].map(side => [side * Math.sin(half), Math.cos(half)])
        const ends = sides.map(([dx, dy]) => [x + dx * LENGTH, Y + dy * LENGTH])
        group.querySelector('.bond').setAttribute('d', `M${ends[0]}L${x} ${Y}L${ends[1]}`)
        const atoms = group.querySelectorAll('.atom')
        for (const [n, [ax, ay]] of [...ends, [x, Y]].entries()) atoms[n].setAttribute('transform', `translate(${ax} ${ay})`)
        group.querySelectorAll('.pull').forEach((arrow, n) => {
          // Beside the bond, on the outer side of the angle.
          const [dx, dy] = sides[n], side = n ? 1 : -1
          const cx = x + dx * LENGTH * .55 + side * dy * 36, cy = Y + dy * LENGTH * .55 - side * dx * 36
          arrow.setAttribute('d', `M${cx - dx * pull * 17} ${cy - dy * pull * 17}L${cx + dx * pull * 17} ${cy + dy * pull * 17}`)
          arrow.style.opacity = arrows
        })
        group.querySelector('.clock').textContent = number(Math.round(now * 2) / 2) + '°'
        group.querySelector('.kind').textContent = time > 5.5 ? kind : ''
      })
    }
  }
}

/** Two equal plants, one in the light and one in the dark. Numbers appear only when they were measured. */
function createPlants(root, result) {
  const { gainLight, gainDark } = result.measurements ?? {}
  const leaf = (y, side) => `<path d="M0 ${y}q${side * 14} -20 ${side * 36} -12q${side * -8} 20 ${side * -36} 12Z" class="leaf"/>`
  const pots = [{ name: 'Işıkta', style: 'day', gain: gainLight, light: true }, { name: 'Karanlıkta', style: 'night', gain: gainDark }]
  root.innerHTML = `<svg viewBox="0 0 ${W} 262" role="img" aria-label="Bitki canlandırması">${pots.map(({ name, style, light }, i) => {
    const x = 105 + i * 210
    return `<rect x="${x - 95}" y="4" width="190" height="200" rx="12" class="${style}"/>${light ? `<circle cx="${x + 64}" cy="36" r="17" class="sun"/>` : ''}
      <g transform="translate(${x} 160)"><g class="plant"><path d="M0 0V-92" class="stalk"/>${leaf(-30, -1)}${leaf(-46, 1)}${leaf(-64, -1)}${leaf(-80, 1)}</g><path d="M-30 0H30L23 38H-23Z" class="pot"/></g>
      <text x="${x}" y="228" text-anchor="middle" class="place">${name}</text><text x="${x}" y="252" text-anchor="middle" class="clock"></text>`
  }).join('')}</svg>`
  const plants = root.querySelectorAll('.plant'), clocks = root.querySelectorAll('.clock')
  return {
    end: 8, slow: 1,
    note: 'Canlandırma: iki bitkiye de eşit su verildi, yalnızca ışık farklı.',
    draw(time) {
      const part = ease((time - .5) / 6)
      pots.forEach(({ gain, light }, i) => {
        plants[i].setAttribute('transform', light ? `scale(${.6 + .4 * part})` : `scale(.6) rotate(${part * 9})`)
        plants[i].style.filter = light ? '' : `saturate(${1 - part * .75})`
        clocks[i].textContent = Number.isFinite(gain) ? `+${number(gain * part)} g` : part < 1 ? '' : light ? 'Besin üretti' : 'Besin üretemedi'
      })
    }
  }
}

const FILMS = { [EXPERIMENTS.circuit]: createCircuit, [TOPICS.molecule]: createMolecules, [TOPICS.photosynthesis]: createPlants }

/** The short repeat of the experiment: a calculated animation, at most 30 seconds. */
export function createReplay(root, onEnd) {
  let film = null, time = 0, playing = false
  function play() {
    time = 0
    playing = true
    film.draw(0)
  }
  return {
    play,
    /**
     * Builds the animation from the student's own numbers and plays it.
     * @param {object[]} [lanes] Other places to compare, see whatif.js
     * @returns {string} What the student sees, for the line below
     */
    show(result, lanes) {
      film = (FILMS[result.experimentId] ?? createFall)(root, result, lanes)
      play()
      return film.note
    },
    stop() { playing = false },
    update(dt) {
      if (!playing) return
      time += dt / film.slow
      film.draw(time)
      if (time < film.end && time * film.slow < 30) return
      playing = false
      onEnd()
    }
  }
}
