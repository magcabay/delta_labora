import { EXPERIMENTS } from '../core/contracts.js'
import { isCircuit, number } from './results.js'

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
    name, items: [{ name: 'Gülle', shape: 'ball', g, terminal: air * 60 }, { name: 'Tüy', shape: 'feather', g, terminal: air * 1.2 }]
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

/** A lamp circuit with an ammeter on both sides of the lamp. The switch closes, then opens again. */
function createCircuit(root, result) {
  const { voltage = 3, resistance = 10, current = voltage / resistance } = result.measurements ?? {}
  const CLOSE = 2, OPEN = 9, end = 12, DOTS = 18
  const meter = (x, y) => `<circle cx="${x}" cy="${y}" r="27" class="meter"/><text x="${x}" y="${y + 5}" text-anchor="middle" class="clock"></text>`
  root.innerHTML = `<svg viewBox="0 0 ${W} 270" role="img" aria-label="Devre canlandırması">
    <path d="M60 40H360V210H60Z" class="wire"/><g class="dots">${'<circle r="5"/>'.repeat(DOTS)}</g>
    <rect x="180" y="192" width="60" height="36" rx="6" class="cell"/><text x="210" y="216" text-anchor="middle" class="place">${number(voltage)} V</text>
    <rect x="270" y="196" width="44" height="28" class="gap"/><path d="M270 210H314" class="lever"/>
    <circle cx="210" cy="40" r="44" class="glow"/><circle cx="210" cy="40" r="24" class="bulb"/><path d="M200 48l5-16 5 16 5-16 5 16" class="coil"/>
    ${meter(60, 125)}${meter(360, 125)}
    <text x="96" y="130">Önce</text><text x="324" y="130" text-anchor="end">Sonra</text>
    <text x="210" y="258" text-anchor="middle" class="state"></text></svg>`
  const $ = selector => root.querySelector(selector)
  const wire = $('.wire'), length = wire.getTotalLength(), dots = root.querySelectorAll('.dots circle'), clocks = root.querySelectorAll('.clock')
  return {
    end, slow: 1,
    note: 'Hesaplanmış canlandırma: I = V / R. Noktalar akımın yönünü gösterir.',
    draw(time) {
      const on = time >= CLOSE && time < OPEN, run = Math.min(Math.max(0, time - CLOSE), OPEN - CLOSE) * 60
      $('.lever').setAttribute('transform', on ? '' : 'rotate(-32 270 210)')
      $('.glow').style.opacity = $('.dots').style.opacity = on ? 1 : 0
      $('.bulb').classList.toggle('on', on)
      $('.state').textContent = on ? 'Devre kapalı' : 'Devre açık'
      for (const clock of clocks) clock.textContent = number(on ? current : 0) + ' A'
      dots.forEach((dot, i) => {
        const { x, y } = wire.getPointAtLength((run + i * length / DOTS) % length)
        dot.setAttribute('cx', x)
        dot.setAttribute('cy', y)
      })
    }
  }
}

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
      film = isCircuit(result) ? createCircuit(root, result) : createFall(root, result, lanes)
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
