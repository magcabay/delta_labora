import { EXPERIMENTS } from '../core/contracts.js'
import { HOURS, PHASES, drawHour } from '../bio/cells.js'
import { bubbles } from '../bio/leaf.js'
import { REGIONS, SPECIES, diversity } from '../bio/survey.js'
import { TOPICS } from './concepts.js'
import { number, springTrials } from './results.js'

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

/** Three cabins, one lightning each. Only what stands between the bolt and the sensor changes. */
function createCages(root) {
  const cabins = [{ name: 'Plastik', tyres: true }, { name: 'Metal, lastikli', metal: true, tyres: true }, { name: 'Metal, lastiksiz', metal: true }]
  const LEFT = -42, RIGHT = 42, ROOF = 92, STRIKES = [1.2, 3.4, 5.6], GROUND = 214
  root.innerHTML = `<svg viewBox="0 0 ${W} 262" role="img" aria-label="Yıldırım canlandırması"><rect width="${W}" height="${GROUND}" rx="12" class="storm"/>
    ${cabins.map(({ name, metal, tyres }, i) => {
    const floor = tyres ? 196 : GROUND
    return `<g class="cabin" transform="translate(${70 + i * 140} 0)"><circle cy="16" r="13" class="iron"/>
      <rect x="${LEFT}" y="${ROOF}" width="84" height="${floor - ROOF}" rx="6" class="${metal ? 'cage' : 'plastic'}"/>
      ${metal ? [-21, 0, 21].map(x => `<path d="M${x} ${ROOF}V${floor}" class="cage"/>`).join('') : ''}
      ${tyres ? [-26, 26].map(x => `<circle cx="${x}" cy="204" r="10" class="tyre"/>`).join('') : ''}
      <circle cy="150" r="13" class="sensor"/><path class="bolt"/><g class="charge">${'<circle r="3.5"/>'.repeat(6)}</g>
      <text y="236" text-anchor="middle" class="place">${name}</text><text y="257" text-anchor="middle" class="verdict"></text></g>`
  }).join('')}</svg>`
  const groups = [...root.querySelectorAll('.cabin')]
  const zigzag = (from, to) => Array.from({ length: 8 }, (_, i) => `${i ? 'L' : 'M'}${i % 7 ? (i % 2 ? 9 : -8) : 0} ${from + (to - from) * i / 7}`).join('')
  return {
    end: 8, slow: 1,
    note: 'Model canlandırması. Sarı noktalar elektrik yükünün yolunu gösterir.',
    draw(time) {
      groups.forEach((group, i) => {
        // One bolt that fades once: nothing here flickers.
        const { metal, tyres } = cabins[i], after = time - STRIKES[i], hit = after >= 0, floor = tyres ? 196 : GROUND
        const bolt = group.querySelector('.bolt')
        bolt.setAttribute('d', zigzag(30, metal ? ROOF : 138))
        bolt.style.opacity = hit ? Math.max(0, 1 - after / 1.3) : 0
        group.querySelector('.sensor').dataset.state = hit ? (metal ? 'safe' : 'hit') : ''
        group.querySelector('.verdict').textContent = hit ? (metal ? 'İçerisi güvenli' : 'Alan içeride') : ''
        group.querySelector('.verdict').dataset.state = metal ? 'safe' : 'hit'
        group.querySelectorAll('.charge circle').forEach((dot, n) => {
          const side = n % 2 ? 1 : -1, way = after * 130 - (n >> 1) * 22, down = floor - ROOF
          dot.style.opacity = metal && way > 0 && way < 42 + down + (GROUND - floor) ? 1 : 0
          dot.setAttribute('cx', side * Math.min(42, Math.max(0, way)))
          dot.setAttribute('cy', ROOF + Math.max(0, way - 42))
        })
      })
    }
  }
}

/** Newton's cannon: three sideways throws from one mountain, worked out with the real law of gravity. */
function createOrbits(root, result) {
  const { circleSpeed, escapeSpeed } = result.measurements ?? {}
  const X = 210, Y = 138, EARTH = 78, SURFACE = 7.9, DT = .004 // Units: Earth's radius and the orbital speed at its surface.
  const shots = [5, circleSpeed > 0 ? circleSpeed : 7.9, escapeSpeed > 0 ? escapeSpeed : 11.2].map((speed, i) => {
    let x = 0, y = 1.12, vx = speed / SURFACE, vy = 0, turned = 0
    const path = [[x, y]]
    while (path.length < 4000 && Math.hypot(x, y) > 1 && Math.hypot(x, y) < 5 && turned < Math.PI * 2) {
      const pull = DT / Math.hypot(x, y) ** 3
      vx -= x * pull
      vy -= y * pull
      const before = Math.atan2(x, y)
      x += vx * DT
      y += vy * DT
      turned += (Math.atan2(x, y) - before + Math.PI * 2) % (Math.PI * 2)
      path.push([x, y])
    }
    return { speed, path, start: [.4, 2.3, 7][i], name: ['Yavaş: yere iner', 'Yörüngede: durmadan düşer', 'Çok hızlı: kaçar'][i], color: ['var(--red)', 'var(--green)', 'var(--purple)'][i] }
  })
  const at = ([x, y]) => `${(X + x * EARTH).toFixed(1)} ${(Y - y * EARTH).toFixed(1)}`
  root.innerHTML = `<svg viewBox="0 0 ${W} 262" role="img" aria-label="Yörünge canlandırması"><rect width="${W}" height="262" rx="12" class="storm"/>
    <circle cx="${X}" cy="${Y}" r="${EARTH}" class="earth"/><path d="M${X - 9} ${Y - EARTH + 2}L${X} ${Y - EARTH * 1.12}L${X + 9} ${Y - EARTH + 2}Z" class="iron"/>
    ${shots.map(({ color }) => `<path class="track" style="stroke:${color}"/><circle r="6" class="probe" style="fill:${color}"/>`).join('')}
    <text x="12" y="24" class="sky"></text><text x="12" y="45" class="sky"></text></svg>`
  const tracks = root.querySelectorAll('.track'), probes = root.querySelectorAll('.probe'), [title, speedText] = root.querySelectorAll('.sky')
  return {
    end: 9.5, slow: 1,
    note: 'Hesaplanmış canlandırma: hava direnci yok, dağın yüksekliği abartılı.',
    draw(time) {
      const now = shots.findLast(shot => time >= shot.start)
      title.textContent = now?.name ?? ''
      speedText.textContent = now ? number(now.speed) + ' km/s' : ''
      shots.forEach(({ path, start }, i) => {
        const step = Math.min(path.length - 1, Math.max(0, Math.round((time - start) * 1.6 / DT)))
        tracks[i].setAttribute('d', time < start ? '' : 'M' + path.filter((_, n) => n <= step && (n % 12 === 0 || n === step)).map(at).join('L'))
        probes[i].setAttribute('transform', `translate(${at(path[step])})`)
        probes[i].style.opacity = time < start ? 0 : 1
      })
    }
  }
}

/** Lithium, sodium and potassium on water. Equal pieces; only the metal differs. */
function createMetals(root) {
  const metals = [{ name: 'Lityum', bubbles: 5, speed: 22, roam: 3, says: 'Yavaşça köpürür' },
    { name: 'Sodyum', bubbles: 10, speed: 42, roam: 24, says: 'Hızla kayar' }, { name: 'Potasyum', bubbles: 16, speed: 70, roam: 36, flame: true, says: 'Mor alevle yanar' }]
  const SURFACE = 112, START = 1
  root.innerHTML = `<svg viewBox="0 0 ${W} 262" role="img" aria-label="Alkali metal canlandırması">${metals.map(({ name, bubbles, flame }, i) => `<g class="beaker" transform="translate(${70 + i * 140} 0)">
      <path d="M-56 ${SURFACE}H56V196Q56 206 46 206H-46Q-56 206-56 196Z" class="water"/><path d="M-60 66H-56V196Q-56 206-46 206H46Q56 206 56 196V66H60" class="glass"/>
      <g class="piece">${flame ? '<path d="M-13 -4C-17 -24 -5 -30 0 -50C5 -30 17 -24 13 -4Z" class="flame"/>' : ''}<circle r="9" class="iron"/></g>
      <g class="bubbles">${'<circle/>'.repeat(bubbles)}</g>
      <text y="230" text-anchor="middle" class="place">${name}</text><text y="252" text-anchor="middle" class="kind"></text></g>`).join('')}</svg>`
  const groups = [...root.querySelectorAll('.beaker')]
  return {
    end: 8, slow: 1,
    note: 'Model canlandırması. Kabarcıklar tepkimede çıkan hidrojen gazıdır.',
    draw(time) {
      const after = Math.max(0, time - START), drop = Math.min(1, time / START)
      groups.forEach((group, i) => {
        const { speed, roam, flame, says } = metals[i], x = Math.sin(after * (1 + i * .9)) * roam * Math.min(1, after)
        const y = 20 + (SURFACE - 24) * drop * drop
        group.querySelector('.piece').setAttribute('transform', `translate(${x} ${y}) scale(${1 - ease(after / 9) * .5})`)
        if (flame) group.querySelector('.flame').style.opacity = ease((after - .5) / .8)
        group.querySelectorAll('.bubbles circle').forEach((bubble, n) => {
          // The gas leaves the water right at the piece.
          const age = (after * speed + n * 37) % 34
          bubble.setAttribute('cx', x + Math.sin(n * 2.4) * (6 + age * .5))
          bubble.setAttribute('cy', SURFACE + 10 - age)
          bubble.setAttribute('r', 1.5 + n % 3)
          bubble.style.opacity = after ? 1 - age / 34 : 0
        })
        group.querySelector('.kind').textContent = after > 1 ? says : ''
      })
    }
  }
}

/** One cell through its whole cycle; the bar below shows how long every phase takes. */
function createCycle(root) {
  root.innerHTML = '<canvas width="840" height="524" role="img" aria-label="Hücre döngüsü canlandırması" style="display:block;width:100%"></canvas>'
  const pen = root.firstElementChild.getContext('2d')
  return {
    end: 14, slow: 1,
    note: 'Model canlandırması. Şeridin uzunluğu evrenin süresidir: 24 saatin 18 saati interfaz.',
    draw(time) {
      const hour = Math.min(HOURS, time / 13 * HOURS), X = 40, LONG = 760
      pen.clearRect(0, 0, 840, 524)
      pen.save()
      pen.translate(420, 200)
      const phase = drawHour(pen, hour, 440, 346)
      pen.restore()
      for (const { color, from, to } of Object.values(PHASES)) {
        pen.fillStyle = color
        pen.fillRect(X + from / HOURS * LONG, 452, (to - from) / HOURS * LONG, 26)
      }
      pen.fillStyle = '#14202e'
      pen.fillRect(X + hour / HOURS * LONG - 3, 442, 6, 46)
      pen.textAlign = 'center'
      pen.font = '700 30px Inter, sans-serif'
      pen.fillStyle = PHASES[phase].color
      pen.fillText(`${PHASES[phase].name} · ${Math.floor(hour)}. saat`, 420, 424)
    }
  }
}

/** Two animals are drawn again and again in every region. The share of different pairs comes near the index. */
function createPairs(root) {
  const areas = Object.values(REGIONS), colors = Object.values(SPECIES).map(({ color }) => color), DRAWS = 40
  const herds = areas.map(({ counts }) => Object.values(counts).flatMap((count, species) => Array(count).fill(species)))
  const pick = n => { const x = Math.sin(n * 127.1 + 7) * 43758.5453; return Math.floor((x - Math.floor(x)) * 20) } // The same draws every time
  const picks = herds.map((herd, i) => Array.from({ length: DRAWS }, (_, n) => [herd[pick(n * 2 + i * 100)], herd[pick(n * 2 + 1 + i * 100)]]))
  root.innerHTML = `<svg viewBox="0 0 ${W} 262" role="img" aria-label="Biyoçeşitlilik canlandırması">${areas.map(({ name, counts }, i) => `<g class="area" transform="translate(${70 + i * 140} 0)">
      ${herds[i].map((species, n) => `<circle cx="${(n % 5 - 2) * 22}" cy="${24 + Math.floor(n / 5) * 23}" r="8" fill="${colors[species]}"/>`).join('')}
      <g class="pair"><circle cx="-20" cy="142" r="15"/><circle cx="20" cy="142" r="15"/></g>
      <text y="186" text-anchor="middle" class="kind"></text><text y="218" text-anchor="middle" class="place">${name}</text><text y="246" text-anchor="middle" class="kind">indeks %${Math.round(diversity(counts) * 100)}</text></g>`).join('')}</svg>`
  const groups = [...root.querySelectorAll('.area')]
  return {
    end: 11, slow: 1,
    note: 'Model canlandırması. Her bölgeden 40 kez iki canlı seçiliyor: kaçı farklı türden?',
    draw(time) {
      const n = Math.min(DRAWS, Math.floor(time * 4) + 1)
      groups.forEach((group, i) => {
        const now = picks[i][n - 1], different = picks[i].slice(0, n).filter(([a, b]) => a !== b).length
        group.querySelectorAll('.pair circle').forEach((circle, k) => circle.setAttribute('fill', colors[now[k]]))
        group.querySelector('.kind').textContent = `${n} çiftte ${different} farklı`
      })
    }
  }
}

function createSprings(root, result) {
  const trials = springTrials(result.measurements).slice(0, 3)
  root.innerHTML = '<svg viewBox="0 0 420 262" role="img" aria-label="Yayların salınımları">' +
    trials.map(({ mass, period }, i) => '<g transform="translate(' + (i + .5) * W / trials.length + ' 0)">' +
      '<text y="23" text-anchor="middle" class="place">' + number(mass * 1000) + ' g</text>' +
      '<path stroke="#4381bc" stroke-width="3" fill="none"/><circle class="iron" r="' + 20 * Math.cbrt(mass) + '"/>' +
      '<text y="246" text-anchor="middle" class="place">' + number(period) + ' s</text></g>').join('') + '</svg>'
  const groups = [...root.querySelectorAll('g')]
  return {
    slow: 3, end: 4, note: 'Üç kat yavaşlatılmış gösterim. Denge konumlarını ve bir tam salınımın süresini karşılaştır.',
    draw(time) {
      trials.forEach(({ period, stretch }, i) => {
        const y = 97 + stretch * 400 + 18 * Math.cos(2 * Math.PI * time / period)
        let path = 'M0 40'
        for (let j = 1; j < 18; j++) path += ' L' + (j % 2 ? 10 : -10) + ' ' + (40 + (y - 40) * j / 18)
        groups[i].querySelector('path').setAttribute('d', path + ' L0 ' + y)
        groups[i].querySelector('circle').setAttribute('cy', y)
      })
    }
  }
}

/** Three glasses side by side: far lamp, near lamp, near lamp with baking soda. One minute in eight seconds. */
function createGlasses(root) {
  const glasses = [['40 cm', 40, false], ['10 cm', 10, false], ['10 cm + karbonat', 10, true]].map(([name, distance, soda]) => ({ name, near: distance < 20, count: bubbles(distance, { soda }) })), MINUTE = 8
  root.innerHTML = `<svg viewBox="0 0 ${W} 262" role="img" aria-label="Fotosentez canlandırması">${glasses.map(({ name, near }, i) => `<g class="glass" transform="translate(${70 + i * 140} 0)">
      <circle cx="44" cy="${near ? 46 : 22}" r="${near ? 13 : 7}" fill="#ffc845"/><rect x="-34" y="40" width="68" height="136" rx="8" fill="#9fd6ea55" stroke="#8fb3cc" stroke-width="3"/>
      <path d="M0 172V98M0 150q-20 -4 -24 -18M0 136q20 -4 24 -18M0 120q-18 -4 -20 -16" stroke="#3fa648" stroke-width="6" stroke-linecap="round" fill="none"/>${'<circle r="4" fill="#ffffff" stroke="#4aa3d0" stroke-width="1.5"/>'.repeat(14)}
      <text y="204" text-anchor="middle" class="kind"></text><text y="236" text-anchor="middle" class="place">${name}</text></g>`).join('')}</svg>`
  const groups = [...root.querySelectorAll('.glass')].map(group => ({ balls: [...group.querySelectorAll('circle')].slice(1), label: group.querySelector('.kind') }))
  return {
    end: MINUTE + 1.5, slow: 1,
    note: 'Model canlandırması: üç bardakta aynı anda 1 dakika. Sayılar deneydeki modelle aynı.',
    draw(time) {
      groups.forEach(({ balls, label }, i) => {
        const { count } = glasses[i], seen = Math.min(count, Math.floor(count * time / MINUTE))
        label.textContent = `${seen} kabarcık`
        balls.forEach((ball, k) => {
          // The last bubbles that left the plant, still on their way up.
          const number = seen - k, age = number > 0 ? time - number / count * MINUTE : 9
          ball.setAttribute('opacity', age < .9 ? 1 : 0)
          ball.setAttribute('cx', Math.sin(number * 2.3) * 9)
          ball.setAttribute('cy', 94 - Math.min(age, 1) * 54)
        })
      })
    }
  }
}

const FILMS = { [EXPERIMENTS.spring]: createSprings, [EXPERIMENTS.circuit]: createCircuit, [TOPICS.faraday]: createCages, [TOPICS.orbit]: createOrbits, [TOPICS.alkali]: createMetals, [TOPICS.division]: createCycle, [TOPICS.biodiversity]: createPairs, [TOPICS.photosynthesis]: createGlasses }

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
