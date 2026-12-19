import * as T from 'three'
import { hud } from '../core/hud.js'
import { DROP_HEIGHT, GRAVITY, PLACES, decimal, gateTime, gravityFrom, heightAt } from './fall.js'
import './gravity.css'

const STROBE = .1 // seconds between stroboscope copies

/**
 * @typedef {object} Trial One drop of the ball
 * @property {"earth"|"mars"} planet
 * @property {number} height m between the laser gates
 * @property {number} time s, as the gates measured it
 * @property {number} g m/s², worked out from height and time
 */

/**
 * Gravity experiment: the student drops the ball, the gates time it and g follows from h and t.
 * While it is open the panel owns the camera and the keyboard.
 * @param {import('../core/contracts.js').SceneContext} ctx
 * @param {ReturnType<typeof import('./tower.js').createTower>} tower
 * @param {{ travel: (planet: "earth"|"mars") => void, player: { position: T.Vector3, character: object } }} options
 */
export function createGravityExperiment(ctx, tower, { travel, player }) {
  const panel = document.createElement('dialog')
  panel.className = 'gravity-panel'
  panel.setAttribute('aria-labelledby', 'gravity-title')
  panel.innerHTML = `
    <header>
      <h2 id="gravity-title">Yerçekimi Deneyi</h2>
      <span class="pill gp-place"></span>
    </header>
    <p class="gp-hint" role="status"></p>
    <dl class="gp-vars">
      <div><dt>Değişen</dt><dd>Ortam</dd></div>
      <div><dt>Sabit</dt><dd>h = ${DROP_HEIGHT} m, demir top</dd></div>
      <div><dt>Ölçülen</dt><dd>Süre t</dd></div>
    </dl>
    <div class="gp-clock"><span>t =</span><strong>0,000 s</strong></div>
    <p class="gp-formula">g = 2h / t²</p>
    <button type="button" class="btn gp-drop">Topu Bırak <kbd>Boşluk</kbd></button>
    <table class="gp-trials">
      <caption>Ölçümler</caption>
      <thead><tr><th>#</th><th>Ortam</th><th>t (s)</th><th>g (m/s²)</th></tr></thead>
      <tbody></tbody>
    </table>
    <div class="gp-actions">
      <button type="button" class="btn ghost gp-travel"></button>
      <button type="button" class="btn ghost gp-close">Deneyden Çık <kbd>Esc</kbd></button>
    </div>`
  const $ = selector => panel.querySelector(selector)
  const drop = $('.gp-drop'), travelButton = $('.gp-travel')

  /** @type {Trial[]} */
  const trials = []
  const camGoal = new T.Vector3(), look = new T.Vector3(), lookGoal = new T.Vector3()
  let planet = 'earth', active = false, snap = false
  let fall = null // { time, next } while the ball is in the air

  const count = place => trials.filter(trial => trial.planet === place).length

  function hint() {
    if (fall) return 'Top düşüyor… Alttaki lazer kapısı süreyi durduracak.'
    if (planet === 'earth' && !count('earth')) return 'Topu bırak. Üstteki lazer kapısı kronometreyi başlatır, alttaki durdurur.'
    if (planet === 'earth' && !count('mars')) return "Dünya'da ölçtün. Şimdi Mars'a ışınlan ve aynı deneyi orada yap."
    if (planet === 'mars' && !count('mars')) return "Mars'tasın. Aynı yükseklikten bırak ve süreyi Dünya ile karşılaştır."
    if (planet === 'mars') return 'Mars ölçümün hazır. İstersen tekrarla ya da laboratuvara dön.'
    return 'İki ortamda da ölçtün. Tablodaki g değerlerini karşılaştır.'
  }

  function render() {
    $('.gp-place').textContent = planet === 'mars' ? 'Mars yüzeyi' : 'Dünya · Fizik laboratuvarı'
    $('.gp-place').classList.toggle('mars', planet === 'mars')
    $('.gp-hint').textContent = hint()
    drop.disabled = fall !== null
    drop.firstChild.textContent = trials.length && !fall ? 'Tekrar Bırak ' : 'Topu Bırak '
    travelButton.textContent = planet === 'earth' ? "Mars'a Işınlan →" : '← Laboratuvara Dön'
    travelButton.disabled = fall !== null || (planet === 'earth' && !count('earth'))
    travelButton.classList.toggle('next', planet === 'earth' ? count('earth') > 0 && !count('mars') : count('mars') > 0)
    $('.gp-trials tbody').replaceChildren(...trials.map((trial, i) => {
      const row = document.createElement('tr')
      row.className = trial.planet
      for (const text of [i + 1, PLACES[trial.planet], decimal(trial.time, 3), decimal(trial.g, 2)]) {
        const cell = document.createElement('td')
        cell.textContent = text
        row.append(cell)
      }
      return row
    }).reverse())
    $('.gp-trials').hidden = !trials.length
  }

  function setClock(seconds, done) {
    const text = decimal(seconds, 3) + ' s'
    $('.gp-clock strong').textContent = text
    tower.clock(text, done ? '#5ff0b0' : '#7fe0ff')
  }

  function reset() {
    fall = null
    tower.release(false)
    tower.setBall(DROP_HEIGHT)
    tower.clearGhosts()
    setClock(0)
    $('.gp-formula').textContent = 'g = 2h / t²'
  }

  function release() {
    if (!active || fall) return
    reset()
    tower.release(true)
    tower.flash('top')
    tower.addGhost(DROP_HEIGHT)
    fall = { time: 0, next: STROBE }
    render()
  }

  function land() {
    const g = GRAVITY[planet], time = gateTime(DROP_HEIGHT, g)
    const measured = gravityFrom(DROP_HEIGHT, time)
    trials.push({ planet, height: DROP_HEIGHT, time, g: measured })
    fall = null
    tower.setBall(0)
    tower.flash('bottom')
    setClock(time, true)
    $('.gp-formula').textContent = `g = 2·${DROP_HEIGHT} / ${decimal(time, 3)}² = ${decimal(measured, 2)} m/s²`
    render()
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
  function standBeside() {
    const base = tower.group.position
    player.position.set(base.x + 1.35, 0, base.z + .2)
    player.character.root.position.copy(player.position)
    player.character.root.rotation.y = Math.atan2(base.x - player.position.x, base.z - player.position.z) + Math.PI
    player.character.root.visible = true
  }

  function open() {
    if (active) return
    if (!panel.isConnected) document.body.append(panel)
    active = true
    snap = false
    look.copy(ctx.camera.position).add(new T.Vector3(0, 0, -1).applyQuaternion(ctx.camera.quaternion))
    standBeside()
    if (!fall) reset()
    panel.show() // An open dialog pauses walking and releases the mouse.
    hud.steps(1)
    render()
    drop.focus()
  }

  function close() {
    if (!active) return
    active = false
    panel.close()
  }

  drop.onclick = release
  travelButton.onclick = () => { if (!fall) travel(planet === 'earth' ? 'mars' : 'earth') }
  $('.gp-close').onclick = close
  panel.addEventListener('cancel', event => { event.preventDefault(); close() })
  window.addEventListener('keydown', keydown)

  return {
    get active() { return active },
    trials,
    open,
    close,
    /** The scene moved to another planet: same tube, new gravity. */
    arrive(place) {
      planet = place
      reset()
      snap = true
      if (active) standBeside()
      render()
    },
    update(dt) {
      tower.update(dt)
      if (fall) {
        fall.time += dt
        const g = GRAVITY[planet]
        while (fall.time >= fall.next) {
          tower.addGhost(heightAt(DROP_HEIGHT, g, fall.next))
          fall.next += STROBE
        }
        const metres = heightAt(DROP_HEIGHT, g, fall.time)
        tower.setBall(metres)
        setClock(Math.min(fall.time, gateTime(DROP_HEIGHT, g)))
        if (metres === 0) land()
      }
      if (!active) return
      // Frame the whole tube on the left; the panel covers the right side.
      const base = tower.group.position
      camGoal.set(base.x + 2.7, 5.7, base.z + 11.6)
      lookGoal.set(base.x + 2.5, 5.5, base.z)
      const k = snap ? 1 : 1 - Math.exp(-4 * dt)
      snap = false
      ctx.camera.position.lerp(camGoal, k)
      look.lerp(lookGoal, k)
      ctx.camera.lookAt(look)
      player.character.update(dt, 0, false)
    },
    dispose() {
      window.removeEventListener('keydown', keydown)
      panel.remove()
    }
  }
}
