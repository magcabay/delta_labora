import { hud } from '../core/hud.js'
import { calm } from '../core/motion.js'
import { sfx } from '../core/sfx.js'
import { createChart } from './chart.js'
import { DROP_HEIGHT, GRAVITY, PLACES, decimal, gateTime, gravityFrom, heightAt } from './fall.js'
import { gravityResult } from './result.js'
import './panel.css'

const STROBE = .1 // seconds between stroboscope copies
// The signature moment: slow motion near the floor, and on Mars a frozen second when Earth's ball lands.
const SLOW = .2, SLOW_BELOW = 2 // speed of time in the last metres
const FREEZE = 2.5 // seconds the race stands still
const OUTRO = .9 // seconds the close-up lingers on the landed ball

/**
 * @typedef {object} Trial One drop of the ball
 * @property {"earth"|"mars"} planet
 * @property {number} height m between the laser gates
 * @property {number} time s, as the gates measured it
 * @property {number} g m/s², worked out from height and time
 * @property {Array<{x:number, y:number}>} samples Stroboscope: height (m) every 0.1 s, then the landing
 */

const LINES = { earth: { label: 'Dünya', color: '--blue' }, mars: { label: 'Mars', color: '--amber', dashed: true } }

/**
 * Gravity experiment: the student drops the ball, the gates time it and g follows from h and t.
 * While it is open the panel owns the camera and the keyboard.
 * @param {ReturnType<typeof import('./tower.js').createTower>} tower
 * @param {object} options
 * @param {(planet: "earth"|"mars") => void} options.travel
 * @param {ReturnType<typeof import('./stage.js').createStage>} options.stage
 * @param {{done: Function, explain: Function}} options.report Called with the experiment result
 */
export function createGravityExperiment(tower, { travel, stage, report }) {
  const panel = document.createElement('dialog')
  panel.className = 'lab-panel'
  panel.setAttribute('aria-labelledby', 'gravity-title')
  panel.innerHTML = `
    <header>
      <h2 id="gravity-title">Yerçekimi Deneyi</h2>
      <span class="pill lp-place"></span>
    </header>
    <p class="lp-hint" role="status"></p>
    <dl class="lp-vars">
      <div><dt>Değişen</dt><dd>Ortam</dd></div>
      <div><dt>Sabit</dt><dd>h = ${DROP_HEIGHT} m, demir top</dd></div>
      <div><dt>Ölçülen</dt><dd>Süre t</dd></div>
    </dl>
    <div class="lp-clock"><span>t =</span><strong>0,000 s</strong></div>
    <p class="lp-formula">g = 2h / t²</p>
    <p class="lp-assume">Varsayım: ilk hızsız, hava direnci yok</p>
    <button type="button" class="btn lp-drop">Topu Bırak <kbd>Boşluk</kbd></button>
    <div class="lp-graph"></div>
    <table class="lp-trials">
      <caption>Ölçümler</caption>
      <thead><tr><th>#</th><th>Ortam</th><th>t (s)</th><th>g (m/s²)</th></tr></thead>
      <tbody></tbody>
    </table>
    <div class="lp-actions">
      <button type="button" class="btn ghost lp-travel"></button>
      <button type="button" class="btn lp-explain" hidden>Hocaya Anlat →</button>
      <button type="button" class="btn ghost lp-close">Deneyden Çık <kbd>Esc</kbd></button>
    </div>`
  const $ = selector => panel.querySelector(selector)
  const drop = $('.lp-drop'), travelButton = $('.lp-travel'), explainButton = $('.lp-explain')
  const chart = createChart({
    title: 'Yükseklik – zaman',
    x: { label: 't', unit: 's', max: 2.5, digits: 2 },
    y: { label: 'h', unit: 'm', max: DROP_HEIGHT, digits: 2 }
  })
  $('.lp-graph').replaceWith(chart.root)
  // In the cinema bars: the gates' time and the slow-motion sign.
  const badge = document.createElement('p')
  badge.className = 'fall-badge'
  badge.setAttribute('aria-hidden', 'true')
  badge.innerHTML = '<strong></strong><span>5× yavaş</span>'

  /** @type {Trial[]} */
  const trials = []
  let planet = 'earth', active = false, reported = false
  let fall = null // { time, next, samples, race, pause } while the ball is in the air
  let outro = 0, filming = false

  const count = place => trials.filter(trial => trial.planet === place).length

  function hint() {
    if (fall) return 'Top düşüyor… Alttaki lazer kapısı süreyi durduracak.'
    if (planet === 'earth' && !count('earth')) return 'Topu bırak. Üstteki lazer kapısı kronometreyi başlatır, alttaki durdurur.'
    if (planet === 'earth' && !count('mars')) return "Dünya'da ölçtün. Şimdi Mars'a ışınlan ve aynı deneyi orada yap."
    if (planet === 'mars' && !count('mars')) return "Mars'tasın. Aynı yükseklikten bırak ve süreyi Dünya ile karşılaştır."
    if (planet === 'mars') return 'İki ölçümün de hazır. Grafiğe bak ve farkın sebebini hocaya anlat.'
    return 'İki ortamda da ölçtün. Grafiği karşılaştır, sonra sebebini hocaya anlat.'
  }

  function render() {
    $('.lp-place').textContent = planet === 'mars' ? 'Mars yüzeyi' : 'Dünya · Fizik laboratuvarı'
    $('.lp-place').classList.toggle('mars', planet === 'mars')
    $('.lp-hint').textContent = hint()
    drop.disabled = fall !== null
    drop.firstChild.textContent = trials.length && !fall ? 'Tekrar Bırak ' : 'Topu Bırak '
    travelButton.textContent = planet === 'earth' ? "Mars'a Işınlan →" : '← Laboratuvara Dön'
    travelButton.disabled = fall !== null || (planet === 'earth' && !count('earth'))
    travelButton.classList.toggle('next', planet === 'earth' && count('earth') > 0 && !count('mars'))
    explainButton.hidden = !gravityResult(trials)
    explainButton.disabled = fall !== null
    explainButton.classList.toggle('next', !explainButton.hidden)
    $('.lp-trials tbody').replaceChildren(...trials.map((trial, i) => {
      const row = document.createElement('tr')
      row.className = trial.planet
      for (const text of [i + 1, PLACES[trial.planet], decimal(trial.time, 3), decimal(trial.g, 2)]) {
        const cell = document.createElement('td')
        cell.textContent = text
        row.append(cell)
      }
      return row
    }).reverse())
    $('.lp-trials').hidden = !trials.length
  }

  /** Last drop on each planet, and the one in the air right now. */
  function graph() {
    const list = []
    for (const place of ['earth', 'mars']) {
      const falling = fall && place === planet
      const points = falling ? fall.samples : trials.findLast(trial => trial.planet === place)?.samples
      if (!points) continue
      list.push({ ...LINES[place], points, head: falling ? { x: fall.time, y: heightAt(DROP_HEIGHT, GRAVITY[planet], fall.time) } : undefined })
    }
    chart.root.hidden = !list.length
    chart.set(list)
  }

  function setClock(seconds, done) {
    const text = decimal(seconds, 3) + ' s'
    $('.lp-clock strong').textContent = text
    tower.clock(text, done ? '#5ff0b0' : '#7fe0ff')
  }

  /** Physics time runs slower near the floor, unless the student asks for little motion. */
  const pace = metres => !calm() && metres < SLOW_BELOW ? SLOW : 1

  /** Real seconds the fall takes between two physics times, slow motion included. */
  function realSpan(g, from, to) {
    let seconds = 0
    for (let t = from; t < to; t += .002) seconds += .002 / pace(heightAt(DROP_HEIGHT, g, t))
    return seconds
  }

  /** Cinema mode and the close-up, only while the panel is open. */
  function film(on) {
    on = on && active
    if (on === filming) return
    filming = on
    hud.cinema(on)
    badge.classList.toggle('on', on)
    if (!on) {
      hud.headline('')
      stage.follow(null)
    }
  }

  /** Keeps the falling ball, and on Mars Earth's ball until it has landed, in the close-up. */
  function frame() {
    if (!filming) return
    const base = tower.group.position.y + tower.bottom
    const g = GRAVITY[planet], time = fall ? fall.time : gateTime(DROP_HEIGHT, g)
    const ball = heightAt(DROP_HEIGHT, g, time)
    let low = ball, high = ball
    if (!fall) low = 0
    if (fall?.race && (fall.time < fall.race || fall.pause > 0)) {
      // Both balls in view, with room below the floor for the headline and above for the bar.
      low = Math.min(ball, heightAt(DROP_HEIGHT, GRAVITY.earth, fall.time)) - 2.4
      high = ball + .8
    }
    stage.follow({ low: base + low, high: base + high })
    badge.firstChild.textContent = 't = ' + decimal(Math.min(time, gateTime(DROP_HEIGHT, g)), 3) + ' s'
    badge.classList.toggle('slow', Boolean(fall) && !(fall.pause > 0) && pace(ball) < 1)
  }

  function reset() {
    fall = null
    outro = 0
    film(false)
    tower.setRival(null)
    tower.release(false)
    tower.setBall(DROP_HEIGHT)
    tower.clearGhosts(planet === 'mars' ? 0xf0a040 : 0x45bdf7)
    setClock(0)
    $('.lp-formula').textContent = 'g = 2h / t²'
  }

  function release() {
    if (!active || fall) return
    reset()
    tower.release(true)
    tower.flash('top')
    tower.addGhost(DROP_HEIGHT)
    // On Mars Earth's ball races alongside; time stands still the moment it lands.
    const race = planet === 'mars' ? gateTime(DROP_HEIGHT, GRAVITY.earth) : 0
    fall = { time: 0, next: STROBE, samples: [{ x: 0, y: DROP_HEIGHT }], race, pause: 0 }
    if (race) tower.setRival(DROP_HEIGHT)
    const g = GRAVITY[planet], landing = gateTime(DROP_HEIGHT, g)
    sfx('release')
    sfx('gate')
    sfx('fall', realSpan(g, 0, race || landing))
    film(true)
    frame()
    render()
    graph()
  }

  /** Earth's ball is down and the student's is still high: hold the moment. */
  function freeze() {
    fall.pause = FREEZE
    sfx('freeze')
    if (active) hud.headline('Dünya bitti. Mars hâlâ havada.', `Aynı top, aynı yükseklik, ${decimal(fall.race, 2)} saniye`)
  }

  function thaw() {
    hud.headline('')
    const g = GRAVITY[planet]
    sfx('fall', realSpan(g, fall.time, gateTime(DROP_HEIGHT, g)))
  }

  function keep(place, samples) {
    const time = gateTime(DROP_HEIGHT, GRAVITY[place])
    trials.push({ planet: place, height: DROP_HEIGHT, time, g: gravityFrom(DROP_HEIGHT, time), samples })
    const result = gravityResult(trials)
    if (result && !reported) {
      reported = true
      report.done(result)
    }
  }

  function land() {
    const g = GRAVITY[planet], time = gateTime(DROP_HEIGHT, g)
    const measured = gravityFrom(DROP_HEIGHT, time)
    keep(planet, [...fall.samples, { x: time, y: 0 }])
    fall = null
    outro = OUTRO
    tower.setBall(0)
    tower.flash('bottom')
    sfx('gate')
    sfx('impact')
    if (!calm()) stage.shake()
    setClock(time, true)
    $('.lp-formula').textContent = `g = 2·${DROP_HEIGHT} / ${decimal(time, 3)}² = ${decimal(measured, 2)} m/s²`
    render()
    graph()
  }

  function keydown(event) {
    if (!active || event.repeat) return
    // A focused button handles Space by itself.
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      release()
    } else if (event.code === 'Escape') {
      event.preventDefault()
      close()
    }
  }

  /** The student stands beside the tube, out of the camera's way. */
  const stand = () => ({ x: tower.group.position.x + 1.35, z: tower.group.position.z + .2 })

  function open() {
    if (active) return
    if (!panel.isConnected) document.body.append(panel, badge)
    active = true
    stage.open(tower.group.position, stand())
    if (!fall) reset()
    panel.show() // An open dialog pauses walking and releases the mouse.
    hud.steps(1)
    render()
    graph()
    drop.focus()
  }

  function close() {
    if (!active) return
    film(false)
    active = false
    stage.close()
    panel.close()
  }

  drop.onclick = release
  travelButton.onclick = () => { if (!fall) travel(planet === 'earth' ? 'mars' : 'earth') }
  $('.lp-close').onclick = close
  explainButton.onclick = () => {
    const result = gravityResult(trials)
    if (!result || fall) return
    close()
    report.explain(result)
  }
  panel.addEventListener('cancel', event => { event.preventDefault(); close() })
  window.addEventListener('keydown', keydown)

  return {
    get active() { return active },
    trials,
    open,
    close,
    /** A ball that fell the same 10 m outside the tube, in the target game. */
    record(place) {
      const time = gateTime(DROP_HEIGHT, GRAVITY[place]), samples = []
      for (let t = 0; t < time; t += STROBE) samples.push({ x: t, y: heightAt(DROP_HEIGHT, GRAVITY[place], t) })
      keep(place, [...samples, { x: time, y: 0 }])
    },
    /** Takes the measurements to the teacher. */
    explain() {
      const result = gravityResult(trials)
      if (result) report.explain(result)
    },
    /** Releases the ball, as the button does. Only while the panel is open. */
    drop: release,
    /** The scene moved to another planet: same tube, new gravity. */
    arrive(place) {
      planet = place
      reset()
      if (active) stage.snap(stand())
      render()
    },
    update(dt) {
      tower.update(dt)
      if (outro > 0 && (outro -= dt) <= 0) film(false)
      if (fall?.pause > 0) {
        if ((fall.pause -= dt) <= 0) {
          fall.pause = 0
          thaw()
        }
        frame()
        return
      }
      if (fall) {
        const g = GRAVITY[planet]
        fall.time += dt * pace(heightAt(DROP_HEIGHT, g, fall.time))
        const stop = fall.race && fall.time >= fall.race && !fall.frozen
        if (stop) {
          fall.time = fall.race
          fall.frozen = true
        }
        if (fall.race) tower.setRival(heightAt(DROP_HEIGHT, GRAVITY.earth, fall.time))
        while (fall.time >= fall.next) {
          const metres = heightAt(DROP_HEIGHT, g, fall.next)
          tower.addGhost(metres)
          if (metres > 0) fall.samples.push({ x: fall.next, y: metres })
          fall.next += STROBE
        }
        const metres = heightAt(DROP_HEIGHT, g, fall.time)
        tower.setBall(metres)
        setClock(Math.min(fall.time, gateTime(DROP_HEIGHT, g)))
        if (stop) freeze()
        if (metres === 0) land()
        else if (active) graph()
      }
      frame()
    },
    dispose() {
      film(false)
      window.removeEventListener('keydown', keydown)
      panel.remove()
      badge.remove()
    }
  }
}
