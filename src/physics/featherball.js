import * as T from 'three'
import { hud } from '../core/hud.js'
import { createChart } from './chart.js'
import { DROP_HEIGHT, GRAVITY, SEA_LEVEL, decimal, dropTime, fallen, speedAt, terminalSpeed, toGate } from './fall.js'
import { featherResult } from './result.js'
import { createTower } from './tower.js'
import './panel.css'

const ROOMS = ['A', 'B']
const ROOM_NAMES = { A: 'Oda A · Hava', B: 'Oda B · Vakum odası' }
const PUMP = .55, VENT = .35 // seconds, time constants of the pressure change
const KINDS = ['ball', 'feather']
// Colour names the object, the dash names the air: the vacuum pair lie on top of each other.
const CURVES = [
  { kind: 'ball', air: true, label: 'Top · hava', color: '--blue' },
  { kind: 'feather', air: true, label: 'Tüy · hava', color: '--amber' },
  { kind: 'ball', air: false, label: 'Top · vakum', color: '--blue', dashed: true },
  { kind: 'feather', air: false, label: 'Tüy · vakum', color: '--amber', dashed: true }
]
const SAMPLE = .1 // s between the points of a speed curve

/** Speed of a falling object from the release until it reaches the lower gate. */
function speedCurve(vt, gate, upto) {
  const g = GRAVITY.earth, end = Math.min(upto, gate), points = []
  for (let t = 0; t < end - 1e-9; t += SAMPLE) points.push({ x: t, y: speedAt(g, vt, t) })
  points.push({ x: end, y: speedAt(g, vt, end) })
  return points
}

/**
 * @typedef {object} RoomRun One release, seen in one tube
 * @property {"A"|"B"} room
 * @property {number} pressure kPa inside the tube
 * @property {number} ball s, as the gates measured it
 * @property {number} feather s
 */

/**
 * Galileo's feather and ball: two 10 m tubes side by side. Room A keeps its air;
 * the pump empties room B. One button releases both tubes at once.
 * @param {object} options
 * @param {{x:number, z:number}} options.at Floor point between the two tubes
 * @param {number} options.gap Distance between the tubes
 * @param {{x:number, z:number}} options.pumpAt Where the pump stands (its hose runs to tube B)
 * @param {ReturnType<typeof import('./stage.js').createStage>} options.stage
 * @param {ReturnType<typeof import('./prediction.js').createPrediction>} options.prediction
 * @param {{done: Function, explain: Function}} options.report Called with the experiment result
 * @param {(g: number) => void} options.onGravity The student switched gravity off (0) or on again
 */
export function createFeatherExperiment({ at, gap, pumpAt, stage, prediction, report, onGravity }) {
  const group = new T.Group()
  const towers = {
    A: createTower(DROP_HEIGHT, { feather: true, label: ROOM_NAMES.A, dial: true }),
    B: createTower(DROP_HEIGHT, { feather: true, label: ROOM_NAMES.B, dial: true })
  }
  towers.A.group.position.set(at.x - gap / 2, 0, at.z)
  towers.B.group.position.set(at.x + gap / 2, 0, at.z)
  group.add(towers.A.group, towers.B.group)

  // The hose appears when the student has brought the pump.
  const base = towers.B.group.position
  const hose = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([
    new T.Vector3(pumpAt.x + .08, 1.2, pumpAt.z), new T.Vector3(pumpAt.x + .2, .7, pumpAt.z - .5),
    new T.Vector3(base.x - .15, .1, base.z + 1.1), new T.Vector3(base.x - .1, .15, base.z + .62)
  ]), 40, .025, 8), new T.MeshStandardMaterial({ color: 0x1d2a3a, roughness: .6 }))
  hose.visible = false
  group.add(hose)

  const panel = document.createElement('dialog')
  panel.className = 'lab-panel feather-panel'
  panel.setAttribute('aria-labelledby', 'feather-title')
  panel.innerHTML = `
    <header>
      <h2 id="feather-title">Tüy ve Gülle</h2>
      <span class="pill lp-place">Dünya · h = ${DROP_HEIGHT} m</span>
    </header>
    <p class="lp-hint" role="status"></p>
    <p class="fp-guess" hidden>Tahminin: <b></b></p>
    <div class="fp-rooms">
      ${ROOMS.map(room => `
        <section class="fp-room" data-room="${room}">
          <h3>${ROOM_NAMES[room]}</h3>
          <p class="fp-pressure"></p>
          <dl>
            <dt>Demir top</dt><dd class="ball">–</dd>
            <dt>Tüy</dt><dd class="feather">–</dd>
            <dt>Fark Δt</dt><dd class="gap">–</dd>
          </dl>
        </section>`).join('')}
    </div>
    <button type="button" class="btn lp-drop">İkisini Birden Bırak <kbd>Boşluk</kbd></button>
    <button type="button" class="btn ghost fp-pump" hidden></button>
    <button type="button" class="btn ghost fp-gravity" hidden></button>
    <div class="lp-graph"></div>
    <table class="lp-trials">
      <caption>Ölçümler</caption>
      <thead><tr><th>#</th><th>Oda</th><th>kPa</th><th>Top (s)</th><th>Tüy (s)</th></tr></thead>
      <tbody></tbody>
    </table>
    <div class="lp-actions">
      <button type="button" class="btn lp-explain" hidden>Hocaya Anlat →</button>
      <button type="button" class="btn ghost lp-close">Deneyden Çık <kbd>Esc</kbd></button>
    </div>`
  const $ = selector => panel.querySelector(selector)
  const drop = $('.lp-drop'), pumpButton = $('.fp-pump'), explainButton = $('.lp-explain'), gravityButton = $('.fp-gravity')
  const chart = createChart({
    title: 'Hız – zaman (formülle hesaplanan)',
    x: { label: 't', unit: 's', max: 2, digits: 1 },
    y: { label: 'v', unit: 'm/s', max: 16, digits: 2 }
  })
  $('.lp-graph').replaceWith(chart.root)

  const pressure = { A: SEA_LEVEL, B: SEA_LEVEL }
  /** @type {RoomRun[]} */
  const runs = []
  const waiting = []
  let active = false, loaded = false, pumpReady = false, reported = false
  let pumping = null // { out: boolean, time }
  let run = null // { time, items: [{ room, kind, vt, landed, gate }] }
  let g = GRAVITY.earth // 0 while the student has switched gravity off
  let floating = null // { time } while released with g = 0: nothing falls

  const busy = () => run !== null || pumping !== null || floating !== null
  const last = room => runs.findLast(entry => entry.room === room)
  const vacuumRun = () => runs.find(entry => entry.room === 'B' && entry.pressure === 0)

  function notify() {
    for (let i = waiting.length - 1; i >= 0; i--) {
      if (waiting[i].test()) waiting.splice(i, 1)[0].resolve()
    }
  }
  const until = test => new Promise(resolve => {
    if (test()) resolve()
    else waiting.push({ test, resolve })
  })

  function hint() {
    if (!loaded) return "Can'ın istediği malzemeleri masaya getir."
    if (run) return 'Düşüyorlar… Her cismi lazer kapıları ayrı ölçüyor.'
    if (floating) return 'g = 0: top da tüy de bırakıldıkları yerde duruyor. Düşmeleri için yerçekimi gerekir.'
    if (g === 0) return 'Yerçekimi kapalı. Bırak ve izle. Paneli kapatırsan sen de süzülürsün: Boşluk yükseltir, C alçaltır.'
    if (pumping?.out) return "Pompa çalışıyor: Oda B'deki hava boşaltılıyor."
    if (pumping) return "Oda B'ye hava geri veriliyor."
    if (!runs.length) return 'İki tüp de havayla dolu. Bırak ve hangisinin önce düştüğünü izle.'
    const vacuum = vacuumRun()
    if (!vacuum) {
      if (!pumpReady) return 'Havada top önce düştü. Peki hava olmasaydı?'
      return pressure.B === 0 ? 'Oda B artık vakum. Şimdi tekrar bırak!' : "Pompayı çalıştır, Oda B'deki havayı boşalt."
    }
    const same = vacuum.ball === vacuum.feather
    const guess = prediction.get('feather-ball')
    const verdict = !guess ? '' : (guess.choice === 'same-time') === same ? ' Tahminin doğru çıktı!' : ' Tahminin tutmadı. Neden olabilir?'
    return (same ? 'Vakumda ikisi aynı anda düştü: Δt = 0,000 s.' : 'Vakumda da fark var.') + verdict
  }

  function render() {
    $('.lp-hint').textContent = hint()
    const guess = prediction.get('feather-ball')
    $('.fp-guess').hidden = !guess
    if (guess) $('.fp-guess b').textContent = guess.text
    for (const room of ROOMS) {
      const card = $(`.fp-room[data-room="${room}"]`), entry = last(room)
      card.querySelector('.fp-pressure').textContent = decimal(pressure[room], 1) + ' kPa'
      card.classList.toggle('vacuum', pressure[room] === 0)
      card.querySelector('.ball').textContent = entry ? decimal(entry.ball, 3) + ' s' : '–'
      card.querySelector('.feather').textContent = entry ? decimal(entry.feather, 3) + ' s' : '–'
      card.querySelector('.gap').textContent = entry ? decimal(Math.abs(entry.feather - entry.ball), 3) + ' s' : '–'
    }
    drop.disabled = !loaded || busy()
    pumpButton.hidden = !pumpReady
    pumpButton.disabled = busy() || g === 0
    $('.lp-place').textContent = g === 0 ? `g = 0 · h = ${DROP_HEIGHT} m` : `Dünya · h = ${DROP_HEIGHT} m`
    gravityButton.hidden = !featherResult(runs)
    gravityButton.disabled = run !== null || pumping !== null
    gravityButton.textContent = g === 0 ? 'Yerçekimini Aç · g = 9,8' : 'Yerçekimini Kapat · g = 0'
    pumpButton.textContent = pressure.B > 0 ? 'Vakum Pompasını Çalıştır' : "Oda B'ye Havayı Geri Ver"
    pumpButton.classList.toggle('next', pressure.B > 0 && runs.length > 0 && !vacuumRun())
    explainButton.hidden = !featherResult(runs)
    explainButton.disabled = busy()
    explainButton.classList.toggle('next', !explainButton.hidden)
    $('.lp-trials').hidden = !runs.length
    $('.lp-trials tbody').replaceChildren(...runs.map((entry, i) => {
      const row = document.createElement('tr')
      row.className = 'room-' + entry.room
      for (const text of [Math.floor(i / 2) + 1, entry.room, decimal(entry.pressure, 1), decimal(entry.ball, 3), decimal(entry.feather, 3)]) {
        const cell = document.createElement('td')
        cell.textContent = text
        row.append(cell)
      }
      return row
    }).reverse())
  }

  /**
   * One line per object, in air and in a vacuum: from the release in the air
   * right now, else from the last finished one.
   */
  function graph() {
    const list = [], g = GRAVITY.earth
    let longest = 0, fastest = 0
    for (const curve of CURVES) {
      let vt, gate, upto = Infinity
      const room = run && ROOMS.find(name => (pressure[name] > 0) === curve.air)
      if (room) {
        const item = run.items.find(entry => entry.room === room && entry.kind === curve.kind)
        ;({ vt, gate } = item)
        upto = run.time
      } else {
        const entry = runs.findLast(other => (other.pressure > 0) === curve.air)
        if (!entry) continue
        vt = terminalSpeed(curve.kind, entry.pressure)
        gate = entry[curve.kind]
      }
      longest = Math.max(longest, gate)
      fastest = Math.max(fastest, speedAt(g, vt, gate))
      list.push({ ...curve, dots: false, points: speedCurve(vt, gate, upto) })
    }
    chart.root.hidden = !list.length
    // The axes are set from the whole fall, so they stay still while it runs.
    chart.set(list, { x: Math.max(2, Math.ceil(longest)), y: Math.max(2, Math.ceil(fastest / 2) * 2) })
  }

  function showPressure(room) {
    towers[room].setPressure(pressure[room], decimal(pressure[room], 1) + ' kPa')
  }

  function rest() {
    for (const room of ROOMS) {
      const tower = towers[room]
      tower.release(false)
      tower.setBall(DROP_HEIGHT)
      tower.setFeather(DROP_HEIGHT)
      tower.clock('0,000 s')
    }
  }

  function release() {
    if (!active || !loaded || busy()) return
    rest()
    for (const room of ROOMS) {
      towers[room].release(true)
      towers[room].flash('top')
    }
    if (g === 0) {
      floating = { time: 0 }
      render()
    } else fall()
  }

  /** Both objects start to fall from the top: just released, or gravity came back. */
  function fall() {
    run = { time: 0, items: [] }
    for (const room of ROOMS) {
      for (const kind of KINDS) {
        const vt = terminalSpeed(kind, pressure[room])
        run.items.push({ room, kind, vt, landed: false, gate: toGate(dropTime(DROP_HEIGHT, g, vt)), phase: Math.random() * 6 })
      }
    }
    render()
    graph()
  }

  function settle() {
    for (const room of ROOMS) {
      const [ball, feather] = KINDS.map(kind => run.items.find(item => item.room === room && item.kind === kind).gate)
      runs.push({ room, pressure: pressure[room], ball, feather })
    }
    run = null
    const result = featherResult(runs)
    if (result && !reported) {
      reported = true
      report.done(result)
    }
    render()
    graph()
    notify()
  }

  /** Gravity off: the student floats and released objects stay put. On: they fall from where they are. */
  function setWeightless(on, notify = true) {
    if ((g === 0) === on || run || pumping) return
    g = on ? 0 : GRAVITY.earth
    if (!on && floating) {
      floating = null
      if (notify) fall()
      else rest()
    }
    if (notify) onGravity(g)
    render()
  }

  function pump() {
    if (!pumpReady || busy()) return
    pumping = { out: pressure.B > 0, time: 0 }
    render()
  }

  function keydown(event) {
    if (!active || event.repeat) return
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault()
      release()
    } else if (event.code === 'Escape') {
      event.preventDefault()
      close()
    }
  }

  function open() {
    if (active) return
    if (!panel.isConnected) document.body.append(panel)
    active = true
    stage.open(at, { x: at.x - gap / 2 - 1.2, z: at.z + 2.1 })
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
  pumpButton.onclick = pump
  gravityButton.onclick = () => setWeightless(g > 0)
  $('.lp-close').onclick = close
  explainButton.onclick = () => {
    const result = featherResult(runs)
    if (!result || busy()) return
    close()
    report.explain(result)
  }
  window.addEventListener('keydown', keydown)
  for (const room of ROOMS) showPressure(room)
  rest()
  for (const room of ROOMS) towers[room].loaded(false)

  return {
    group, runs,
    get active() { return active },
    get loaded() { return loaded },
    get weightless() { return g === 0 },
    setWeightless,
    /** Releases both tubes, as the button does. Only while the panel is open. */
    drop: release,
    /** Room B is a vacuum at once, for the short repeat. */
    evacuate() {
      if (run || !pumpReady) return
      pumping = null
      pressure.B = 0
      showPressure('B')
      render()
    },
    open, close,
    /** The ball and the feather go into both tubes. */
    load() {
      loaded = true
      for (const room of ROOMS) towers[room].loaded(true)
      rest()
      render()
    },
    /** The pump is in place and its hose reaches room B. */
    connectPump() {
      pumpReady = true
      hose.visible = true
      render()
    },
    /** Resolves after a release has fully landed. With vacuum: only a release in an empty room B. */
    settled: ({ vacuum = false } = {}) => {
      const before = runs.length
      return until(() => runs.length > before && (!vacuum || vacuumRun() !== undefined))
    },
    /** Resolves when room B is empty. */
    pumped: () => until(() => pressure.B === 0 && !pumping),
    /** Back to the start: empty tubes, no pump, air in both rooms. Measurements stay. */
    reset() {
      close()
      run = pumping = null
      loaded = pumpReady = false
      hose.visible = false
      pressure.A = pressure.B = SEA_LEVEL
      for (const room of ROOMS) {
        showPressure(room)
        towers[room].loaded(false)
      }
      rest()
      waiting.length = 0
      g = GRAVITY.earth
      floating = null
    },
    colliders: () => ROOMS.map(room => towers[room].foot()),
    update(dt) {
      for (const room of ROOMS) towers[room].update(dt)
      if (pumping) {
        pumping.time += dt
        const p = pumping.out
          ? SEA_LEVEL * Math.exp(-pumping.time / PUMP)
          : SEA_LEVEL * (1 - Math.exp(-pumping.time / VENT))
        const done = pumping.out ? p < .05 : p > SEA_LEVEL - .05
        pressure.B = done ? (pumping.out ? 0 : SEA_LEVEL) : p
        showPressure('B')
        if (done) pumping = null
        if (done || active) render()
        if (done) notify()
      }
      if (floating) {
        // No weight, so nothing falls: only the clocks run.
        floating.time += dt
        for (const room of ROOMS) {
          towers[room].setFeather(DROP_HEIGHT, { spin: .15 * floating.time })
          towers[room].clock(decimal(floating.time, 3) + ' s', '#7fe0ff')
        }
      }
      if (!run) return
      run.time += dt
      const g = GRAVITY.earth, t = run.time
      for (const item of run.items) {
        const tower = towers[item.room]
        const metres = Math.max(0, DROP_HEIGHT - fallen(g, item.vt, t))
        if (metres === 0 && !item.landed) {
          item.landed = true
          tower.flash('bottom')
        }
        if (item.kind === 'ball') tower.setBall(metres)
        else if (item.landed) tower.setFeather(0, { landed: true })
        else if (Number.isFinite(item.vt)) {
          // Air pushes the feather about; the fall itself still follows the formula.
          const settle = 1 - Math.exp(-2 * t)
          tower.setFeather(metres, {
            sway: .05 * Math.sin(1.9 * t + item.phase) * settle,
            roll: .45 * Math.sin(2.7 * t + item.phase) * settle,
            spin: .6 * t
          })
        } else tower.setFeather(metres)
      }
      for (const room of ROOMS) {
        const mine = run.items.filter(item => item.room === room)
        const end = Math.max(...mine.map(item => item.gate))
        towers[room].clock(decimal(Math.min(t, end), 3) + ' s', mine.every(item => item.landed) ? '#5ff0b0' : '#7fe0ff')
      }
      if (run.items.every(item => item.landed)) settle()
      else if (active) graph()
    },
    dispose() {
      window.removeEventListener('keydown', keydown)
      panel.remove()
      for (const room of ROOMS) towers[room].dispose()
    }
  }
}
