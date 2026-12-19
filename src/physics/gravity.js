import { hud } from '../core/hud.js'
import { createChart } from './chart.js'
import { DROP_HEIGHT, GRAVITY, PLACES, decimal, gateTime, gravityFrom, heightAt } from './fall.js'
import { gravityResult } from './result.js'
import './panel.css'

const STROBE = .1 // seconds between stroboscope copies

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

  /** @type {Trial[]} */
  const trials = []
  let planet = 'earth', active = false, reported = false
  let fall = null // { time, next, samples } while the ball is in the air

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

  function reset() {
    fall = null
    tower.release(false)
    tower.setBall(DROP_HEIGHT)
    tower.clearGhosts()
    setClock(0)
    $('.lp-formula').textContent = 'g = 2h / t²'
  }

  function release() {
    if (!active || fall) return
    reset()
    tower.release(true)
    tower.flash('top')
    tower.addGhost(DROP_HEIGHT)
    fall = { time: 0, next: STROBE, samples: [{ x: 0, y: DROP_HEIGHT }] }
    render()
    graph()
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
    tower.setBall(0)
    tower.flash('bottom')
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
    if (!panel.isConnected) document.body.append(panel)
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
      if (fall) {
        fall.time += dt
        const g = GRAVITY[planet]
        while (fall.time >= fall.next) {
          const metres = heightAt(DROP_HEIGHT, g, fall.next)
          tower.addGhost(metres)
          if (metres > 0) fall.samples.push({ x: fall.next, y: metres })
          fall.next += STROBE
        }
        const metres = heightAt(DROP_HEIGHT, g, fall.time)
        tower.setBall(metres)
        setClock(Math.min(fall.time, gateTime(DROP_HEIGHT, g)))
        if (metres === 0) land()
        else if (active) graph()
      }
    },
    dispose() {
      window.removeEventListener('keydown', keydown)
      panel.remove()
    }
  }
}
