import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { hud } from '../core/hud.js'
import { calm } from '../core/motion.js'
import { sfx } from '../core/sfx.js'
import { createSign } from '../core/sign.js'
import { hush, narrate } from '../core/speech.js'
import { DROP_HEIGHT, GRAVITY, PLACES, decimal, fallTime, gateTime } from './fall.js'
import './target.css'

const SPEED = 2 // m/s, Can's car
const RIM = .95, REACH = .5 // Height of the basket and how far from its middle still counts, m
const AT = { x: 1.5, z: 2 } // Drop point, seen from the drop tube
const AFTER = 3.2 // m of track behind the drop point
const EARTH_TIME = fallTime(DROP_HEIGHT, GRAVITY.earth)
const FREEZE = 2.8 // s
const { damp, clamp } = T.MathUtils

const ROUNDS = [
  {
    planet: 'earth', track: 9.2,
    title: "Topu Can'ın sepetine düşür!",
    text: 'Araç alttan geçiyor. Top düşerken araç da ilerler, bu yüzden erken bırakmalısın. Yeşil çizgiye gelince bırak.',
    say: { text: 'Hızlıyım ben! Beni asla vuramazsın.', mood: 'stubborn' }
  },
  {
    planet: 'mars', track: 12,
    title: "Şimdi Mars'tayız",
    text: "Can: “Mars'ta da aynı sürede düşer. Dünya'daki çizgiden bırak da gör!” Haklı mı?",
    say: { text: "Top her gezegende aynı sürede düşer. Aynı çizgiden bırak da gör!", mood: 'stubborn' }
  },
  {
    planet: 'moon', track: 12,
    title: 'Final: Ay',
    text: 'Çizgi yok, ipucu yok. Önce hesapla, sonra bırak.',
    say: { text: 'Burada hiç şansın yok. Ay bambaşka!', mood: 'stubborn' }
  }
]

/** Floor of the track with a mark for every metre before the drop point. */
function createLane(length) {
  const scale = 72, canvas = Object.assign(document.createElement('canvas'), { width: (length + AFTER) * scale, height: 108 })
  const pen = canvas.getContext('2d')
  pen.fillStyle = '#16273d'
  pen.fillRect(0, 0, canvas.width, 108)
  pen.fillStyle = '#58c4ff'
  pen.fillRect(0, 0, canvas.width, 4)
  pen.fillRect(0, 104, canvas.width, 4)
  pen.font = '700 34px Inter, sans-serif'
  pen.textBaseline = 'middle'
  for (let metre = 0; metre <= length; metre++) {
    const x = (length - metre) * scale
    pen.fillStyle = metre ? '#ffffff66' : '#ffd166'
    pen.fillRect(x - (metre ? 1 : 4), 4, metre ? 2 : 8, 100)
    pen.fillStyle = metre ? '#ffffffcc' : '#ffd166'
    pen.fillText(String(metre), x + 9, 78)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  // Read from +X: the car comes from the left (+Z) and leaves to the right.
  const mesh = new T.Mesh(new T.PlaneGeometry(length + AFTER, 1.5).rotateX(-Math.PI / 2).rotateY(Math.PI / 2),
    new T.MeshStandardMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .35, roughness: .5 }))
  mesh.position.set(0, .11, (length - AFTER) / 2)
  mesh.receiveShadow = true
  return mesh
}

/** Can's car: a rover with an open basket behind the driver. */
function createCar() {
  const root = new T.Group(), wheels = [], driver = createCan()
  const white = new T.MeshPhysicalMaterial({ color: 0xe3e9f0, roughness: .3, clearcoat: .8 })
  const dark = new T.MeshStandardMaterial({ color: 0x202b3b, roughness: .5, metalness: .5 })
  const glow = new T.MeshBasicMaterial({ color: new T.Color(0xffa63d).multiplyScalar(1.7) })
  function add(geometry, material, x, y, z) {
    const mesh = new T.Mesh(geometry, material)
    mesh.position.set(x, y, z)
    mesh.castShadow = true
    root.add(mesh)
    return mesh
  }
  add(new RoundedBoxGeometry(1.05, .26, 2.3, 5, .1), white, 0, .46, -.35)
  add(new RoundedBoxGeometry(.8, .1, 2.36, 4, .04), dark, 0, .31, -.35)
  for (const side of [-1, 1]) {
    add(new T.BoxGeometry(.02, .05, 1.9), glow, side * .53, .46, -.35)
    for (const z of [.45, -1.15]) {
      const wheel = add(new T.CylinderGeometry(.24, .24, .2, 28).rotateZ(Math.PI / 2), dark, side * .56, .24, z)
      for (let i = 0; i < 3; i++) {
        const spoke = new T.Mesh(new T.BoxGeometry(.21, .05, .34), white)
        spoke.rotation.x = i * Math.PI / 3
        wheel.add(spoke)
      }
      wheels.push(wheel)
    }
  }
  const basket = new T.MeshStandardMaterial({ color: 0xffb454, roughness: .5, side: T.DoubleSide })
  add(new T.CylinderGeometry(REACH, .4, .4, 40, 1, true), basket, 0, RIM - .2, 0)
  add(new T.CircleGeometry(.4, 40).rotateX(-Math.PI / 2), dark, 0, RIM - .38, 0)
  const rim = add(new T.TorusGeometry(REACH, .035, 12, 56).rotateX(Math.PI / 2), glow, 0, RIM, 0)
  driver.root.scale.setScalar(.72)
  driver.root.position.set(0, 1.14, -1.05)
  root.add(driver.root)
  return { root, driver, rim, roll(distance) { for (const wheel of wheels) wheel.rotation.x -= distance / .24 } }
}

/**
 * "Can'a karşı": drop the ball from 10 m into the basket of a moving car. The lead that works
 * on Earth misses on Mars, because the fall lasts longer there.
 * While it runs it owns the camera and the keyboard.
 * @param {import('../core/contracts.js').SceneContext} ctx
 * @param {object} player
 * @param {object} options
 * @param {T.Group} options.home The drop tube; the track moves with it to every planet
 * @param {(planet: string) => Promise<void>} options.travel
 * @param {(planet: string) => void} options.measured A ball has fallen on this planet
 * @param {() => void} options.explain The student wants to convince Can
 * @param {() => void} options.leave Called when the game ends
 */
export function createTargetGame({ camera }, player, { home, travel, measured, explain, leave }) {
  const dialog = document.createElement('dialog')
  dialog.className = 'target'
  dialog.setAttribute('aria-label', "Can'a karşı: topu sepete düşür")
  dialog.innerHTML = `
    <div class="tg-score panel"><span>Sen <b>0</b></span><i></i><span><b>0</b> Can</span></div>
    <div class="tg-aim panel">
      <p><strong></strong><span>araç bırakma noktasına uzaklık</span></p>
      <button type="button" class="btn tg-drop">Bırak <kbd>Boşluk</kbd></button>
      <p class="tg-facts"></p>
    </div>
    <section class="tg-card panel" hidden>
      <p class="tg-stars" hidden></p><h2></h2><p class="tg-text"></p><p class="tg-sum"></p>
      <div><button type="button" class="btn tg-go"></button><button type="button" class="btn ghost tg-quit">Çık</button></div>
    </section>`
  const $ = selector => dialog.querySelector(selector)
  const card = $('.tg-card'), aim = $('.tg-aim'), [mine, his] = dialog.querySelectorAll('.tg-score b')

  // Everything below is measured from the drop point, on the floor.
  const group = new T.Group(), car = createCar()
  group.position.set(AT.x, 0, AT.z)
  const lanes = new Map([...new Set(ROUNDS.map(round => round.track))].map(length => [length, createLane(length)]))
  const metal = new T.MeshStandardMaterial({ color: 0x9fb0c4, metalness: .85, roughness: .28 })
  const arm = new T.Mesh(new T.BoxGeometry(.1, .1, Math.hypot(AT.x, AT.z)), metal)
  arm.position.set(-AT.x / 2, DROP_HEIGHT + RIM + .32, -AT.z / 2)
  arm.rotation.y = Math.atan2(AT.x, AT.z)
  const clamp3 = new T.Mesh(new T.CylinderGeometry(.16, .1, .22, 24), metal)
  clamp3.position.set(0, DROP_HEIGHT + RIM + .24, 0)
  const ball = new T.Mesh(new T.SphereGeometry(.23, 36, 24), new T.MeshPhysicalMaterial({ color: 0xff5a36, roughness: .25, clearcoat: 1, emissive: 0xff3a12, emissiveIntensity: .35 }))
  ball.castShadow = true
  const ghost = new T.Mesh(ball.geometry, new T.MeshBasicMaterial({ color: new T.Color(0x3fb4ff).multiplyScalar(1.5), transparent: true, opacity: .75 }))
  // The ball of the Earth lands at the height of the basket, next to the track.
  const landing = new T.Mesh(new T.CylinderGeometry(.34, .42, RIM - .23, 40), new T.MeshStandardMaterial({ color: 0x1c4d80, roughness: .4, emissive: 0x1a6fc0, emissiveIntensity: .5 }))
  landing.position.set(1.35, (RIM - .23) / 2, 1.1)
  const plumb = new T.Mesh(new T.CylinderGeometry(.012, .012, DROP_HEIGHT + RIM, 8), new T.MeshBasicMaterial({ color: 0xffd166, transparent: true, opacity: .45 }))
  plumb.position.y = (DROP_HEIGHT + RIM) / 2
  const line = color => {
    const mesh = new T.Mesh(new T.BoxGeometry(1.7, .03, .09), new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(1.7) }))
    mesh.position.y = .13
    return mesh
  }
  const answer = line(0x27e08a), old = line(0x2fa8ff)
  const tag = (text, z) => {
    const sign = createSign(text, { height: .5 })
    sign.rotation.y = Math.PI / 2
    sign.position.z = z
    return sign
  }
  const ghostTag = tag('Dünya', 1.15), ballTag = tag('Mars', -1.1), oldTag = tag("Dünya'da buradan bıraktın", 0)
  oldTag.position.set(-1.1, 1.5, 0)
  oldTag.scale.setScalar(1.15)
  ghost.add(ghostTag)
  ball.add(ballTag)
  old.add(oldTag)
  const dustCount = 46, dust = new T.InstancedMesh(new T.IcosahedronGeometry(.05, 0), new T.MeshStandardMaterial({ roughness: 1 }), dustCount)
  dust.frustumCulled = false
  const node = new T.Object3D(), puffs = Array.from({ length: dustCount }, (_, i) => ({ angle: i * 2.4, out: .6 + i % 7 * .22, up: 1 + i % 5 * .5 }))
  group.add(...lanes.values(), arm, clamp3, ball, ghost, landing, plumb, answer, old, car.root, dust)
  const light = new T.PointLight(0xffe0b0, 14, 9)
  light.position.set(2.4, 3.4, 1)
  group.add(light)

  const eye = new T.Vector3(), target = new T.Vector3(), eyeGoal = new T.Vector3(), targetGoal = new T.Vector3(), origin = new T.Vector3()
  /** idle | card | aim | fall | after | trip */
  let phase = 'idle', round = 0, score = [0, 0], misses = 0, tries = 0, earthLead = 0
  let gap = 0, pace = 0, clock = 0, rest = 0, shake = 0, puff = 1, frozen = 0, shown = false, hit = false, lead = 0
  let onGo = null, fov = 0, run = 0

  const here = () => ROUNDS[round], time = () => fallTime(DROP_HEIGHT, GRAVITY[here().planet])
  /** The time as the laser gates and the teacher show it. */
  const read = () => gateTime(DROP_HEIGHT, GRAVITY[here().planet])
  const showGap = () => { $('.tg-aim strong').textContent = decimal(Math.max(0, gap), 1) + ' m' }

  function setPhase(next) {
    phase = next
    aim.hidden = next !== 'aim'
    card.hidden = next !== 'card'
    hud.cinema(next === 'fall')
  }
  function showScore() {
    mine.textContent = score[0]
    his.textContent = score[1]
    $('.tg-score i').textContent = `Tur ${round + 1}/${ROUNDS.length} · ${PLACES[here().planet]}`
  }
  function showCard({ title, text, sum = '', stars = 0, go, next }) {
    card.querySelector('h2').textContent = title
    $('.tg-text').textContent = text
    $('.tg-sum').textContent = sum
    $('.tg-sum').hidden = !sum
    $('.tg-stars').hidden = !stars
    $('.tg-stars').textContent = '★'.repeat(stars) + '☆'.repeat(3 - stars)
    $('.tg-stars').setAttribute('aria-label', `${stars} yıldız`)
    $('.tg-go').innerHTML = go + ' <kbd>Boşluk</kbd>'
    onGo = next
    setPhase('card')
  }

  /** The car back at the start, the ball back in the clamp. */
  function ready() {
    gap = here().track - .4
    pace = SPEED
    clock = rest = frozen = 0
    puff = 1
    hit = false
    ball.position.set(0, DROP_HEIGHT + RIM, 0)
    group.add(ball)
    ball.scale.setScalar(1)
    ghost.visible = landing.visible = ballTag.visible = false
    car.root.position.z = gap
    car.driver.setMood('stubborn')
    showGap()
  }
  function aimAgain() {
    ready()
    old.visible = here().planet === 'mars'
    setPhase('aim')
  }
  function introduce() {
    const { title, text, say, planet, track } = here()
    tries = 0
    for (const [length, lane] of lanes) lane.visible = length === track
    answer.visible = planet === 'earth'
    answer.position.z = SPEED * time()
    old.visible = planet === 'mars'
    old.position.z = earthLead
    dust.material.color.set({ earth: 0xc9d6e4, mars: 0xb5623a, moon: 0xb9bcc2 }[planet])
    $('.tg-facts').textContent = `Yükseklik ${DROP_HEIGHT} m\nAraç ${SPEED} m/s · g = ${decimal(GRAVITY[planet], planet === 'moon' ? 2 : 1)} m/s²`
    ready()
    showScore()
    showCard({
      title, text, go: 'Hazırım', next: aimAgain,
      sum: planet === 'moon' ? `Ay'da düşüş ${decimal(read(), 2)} s sürer · uzaklık = hız × süre = ${SPEED} × ${decimal(read(), 2)} = ?` : ''
    })
    narrate(car.driver, [say])
  }

  function drop() {
    if (phase !== 'aim') return
    lead = gap
    clock = 0
    hit = Math.abs(lead - SPEED * time()) <= REACH
    ghost.visible = landing.visible = ballTag.visible = here().planet === 'mars' && (hit || tries > 0)
    ghost.position.set(landing.position.x, ball.position.y, landing.position.z)
    hush()
    old.visible = false
    sfx('release')
    sfx('fall', time())
    setPhase('fall')
  }

  function land() {
    measured(here().planet)
    tries++
    if (hit) {
      score[0]++
      shake = 1
      sfx('impact')
      sfx('win')
      car.driver.setMood('surprised')
      if (here().planet === 'earth') earthLead = lead
      ball.position.set(0, RIM - .2, ball.position.z - car.root.position.z)
      car.root.add(ball)
      player.character.greet(2.4)
      ballTag.visible = false
    } else {
      score[1]++
      misses++
      car.driver.setMood('happy')
      car.driver.wave(3)
    }
    showScore()
    hud.headline(hit ? 'TAM İSABET!' : 'ISKA!', hit ? 'Sen +1' : 'Can +1')
    rest = 0
    setPhase('after')
  }

  function judge() {
    hud.headline('')
    const { planet } = here(), seconds = decimal(read(), 2), place = { earth: "Dünya'da", mars: "Mars'ta", moon: "Ay'da" }[planet]
    if (!hit) {
      const early = lead > SPEED * time(), by = decimal(Math.abs(lead - SPEED * time()), 1)
      const known = tries > 1
      answer.visible = known
      showCard({
        title: early ? 'Çok erken bıraktın!' : 'Iska! Araç çoktan geçti',
        text: `Top ${place} ${seconds} saniyede indi. ` + (early ? `Aracın sepete ulaşmasına ${by} m vardı.` : `Araç o sırada ${by} m ilerideydi.`) +
          (planet === 'mars' && tries === 1 ? " Dünya'da 1,43 saniyeydi!" : ''),
        sum: `uzaklık = hız × süre = ${SPEED} × ${seconds} = ${known ? decimal(SPEED * read(), 1) + ' m' : '?'}`,
        go: 'Yeniden dene', next: aimAgain
      })
      narrate(car.driver, [{ text: planet === 'mars' && tries === 1 ? 'Ha ha, ıska! Dur bir dakika, top neden geç kaldı?' : 'Iskaladın! Bir daha dene bakalım.', mood: planet === 'mars' ? 'thinking' : 'happy' }])
      return
    }
    if (round < ROUNDS.length - 1) {
      const next = ROUNDS[round + 1].planet
      showCard({
        title: 'Tam isabet!',
        text: planet === 'mars' ? "Mars'ta yerçekimi zayıf, top daha geç indi. Sen de daha erken bıraktın." : `Top ${seconds} saniye düştü, araç o sürede ${decimal(SPEED * read(), 1)} m gitti.`,
        sum: `${SPEED} m/s × ${seconds} s = ${decimal(SPEED * read(), 1)} m`,
        go: next === 'mars' ? "Mars'a ışınlan →" : "Ay'a ışınlan →", next: advance
      })
      narrate(car.driver, [{ text: planet === 'mars' ? 'Nasıl yani? Yerçekimi her yerde aynı değil miymiş?' : 'Şanslıydın. Mars\'ta görüşürüz!', mood: planet === 'mars' ? 'surprised' : 'stubborn' }])
      return
    }
    confetti()
    // The first miss on Mars belongs to the lesson and costs nothing.
    showCard({
      stars: 3 - clamp(misses - 1, 0, 2),
      title: (score[0] > score[1] ? "Can'ı yendin! " : 'Üç gezegeni de bildin! ') + `${score[0]} – ${score[1]}`,
      text: "Üç gezegen, üç farklı düşüş süresi. Can hâlâ nedenini anlamadı. Ona sen anlat.",
      sum: `Dünya 1,43 s · Mars 2,33 s · Ay ${seconds} s`,
      go: "Can'ı ikna et →",
      next() { end(); explain() }
    })
    narrate(car.driver, [{ text: 'Pes! Ama neden böyle oldu, bana anlatır mısın?', mood: 'surprised' }])
  }

  async function advance() {
    const me = run
    hush()
    setPhase('trip')
    round++
    await travel(here().planet)
    if (me !== run) return
    snap()
    introduce()
  }

  function frame() {
    const { x, y, z } = ball.position
    if (phase === 'after') {
      const middle = hit ? car.root.position.z : car.root.position.z / 2
      eyeGoal.set(4.4, 2.1, middle + 1.6)
      targetGoal.set(0, 1.1, middle - .2)
    } else if (phase === 'fall' && frozen > 0) {
      eyeGoal.set(8.4, 4.2, 1.2)
      targetGoal.set(0, 4.1, 1.6)
    } else if (phase === 'fall' && !calm()) {
      // Fall together with the ball and keep the car in sight.
      eyeGoal.set(x + 3.8, Math.max(1.8, y + 1.3), z - 2.6)
      targetGoal.set(0, Math.max(.9, y - 1.5), car.root.position.z * .3)
    } else {
      eyeGoal.set(10.6, 5, 2.6)
      targetGoal.set(0, 4.9, 2.2)
    }
    eyeGoal.add(origin)
    targetGoal.add(origin)
  }
  function snap() {
    group.getWorldPosition(origin)
    frame()
    eye.copy(eyeGoal)
    target.copy(targetGoal)
    stand()
  }
  /** The student watches from beside the track. */
  function stand() {
    const { character } = player
    player.position.set(origin.x + 1.9, 0, origin.z - 1.9)
    character.root.position.copy(player.position)
    character.root.rotation.set(0, Math.PI * .75, 0)
    character.root.visible = true
  }

  function start() {
    if (phase !== 'idle') return
    if (!dialog.isConnected) document.body.append(dialog)
    run++
    round = misses = 0
    score = [0, 0]
    shown = false
    home.add(group)
    home.updateWorldMatrix(true, true)
    fov = camera.fov
    camera.fov = 74
    camera.updateProjectionMatrix()
    dialog.show() // An open dialog pauses walking and frees the mouse.
    hud.steps(1)
    ready()
    group.getWorldPosition(origin)
    eye.copy(camera.position)
    target.copy(origin).setY(3)
    stand()
    introduce()
    document.activeElement?.blur()
  }
  function end() {
    if (phase === 'idle') return
    run++
    hush()
    setPhase('idle')
    hud.headline('')
    group.removeFromParent()
    camera.fov = fov
    camera.updateProjectionMatrix()
    dialog.close()
    leave()
  }

  function act() {
    if (phase === 'aim') drop()
    else if (phase === 'card') {
      sfx('click')
      onGo()
    }
  }
  function keydown(event) {
    if (phase === 'idle' || document.querySelector('dialog:modal')) return
    if (event.code === 'Space' || event.code === 'Enter') {
      event.preventDefault()
      if (!event.repeat) act()
    } else if (event.code === 'Escape' && phase !== 'trip') {
      event.preventDefault()
      end()
    }
  }
  $('.tg-drop').addEventListener('pointerdown', event => { event.preventDefault(); drop() })
  $('.tg-go').onclick = () => onGo()
  $('.tg-quit').onclick = end
  dialog.addEventListener('cancel', event => event.preventDefault())
  window.addEventListener('keydown', keydown)

  return {
    get active() { return phase !== 'idle' },
    start, end,
    /** For tests: distance of the car, what it needs, and where the game stands. */
    get state() { return { phase, gap, need: SPEED * time(), planet: here().planet, score: [...score] } },
    update(dt) {
      if (phase === 'idle' || phase === 'trip') return
      // Time slows down just before the ball arrives.
      let step = dt
      if (phase === 'fall') {
        if (frozen > 0) {
          frozen -= dt
          step = 0
          if (frozen <= 0) {
            hud.headline('')
            hud.cinema(true)
          }
        } else if (!calm() && ball.position.y - RIM < 2.4 && clock < time()) step = dt * .32
      }
      if (phase === 'aim' || phase === 'fall' || phase === 'after') {
        if (phase === 'after') pace = damp(pace, 0, 2.2, dt)
        const before = gap
        gap = Math.max(1.5 - AFTER, gap - pace * step)
        if (phase === 'fall' && step) {
          const last = clock
          clock += step
          // Stop exactly where the ball on Earth has landed.
          if (ghost.visible && !shown && last < EARTH_TIME && clock >= EARTH_TIME) {
            gap += (clock - EARTH_TIME) * pace
            clock = EARTH_TIME
            shown = true
            frozen = FREEZE
            sfx('freeze')
            hud.headline(`${decimal(EARTH_TIME, 2)} saniye`, `Dünya'nın topu indi. Mars'taki top hâlâ ${decimal(DROP_HEIGHT - GRAVITY.mars * EARTH_TIME ** 2 / 2, 1)} metre yukarıda.`)
          }
          ball.position.y = DROP_HEIGHT + RIM - GRAVITY[here().planet] * clock * clock / 2
          ghost.position.y = Math.max(RIM, DROP_HEIGHT + RIM - GRAVITY.earth * clock * clock / 2)
        }
        car.roll(before - gap)
        car.root.position.z = gap
        if (phase === 'aim') {
          showGap()
          if (gap > 0 && Math.floor(gap) !== Math.floor(before)) sfx('click') // One tick per metre.
          if (gap <= 1.5 - AFTER) {
            ready()
            hud.toast('Araç geçti, topu bırakmadın. Bir tur daha geliyor.')
          }
        } else if (phase === 'fall' && clock >= time()) {
          if (hit) land()
          else if (ball.position.y <= .28) {
            ball.position.y = .28
            puff = 0
            sfx('impact')
            land()
          }
        } else if (phase === 'after') {
          rest += dt
          if (rest > 1.9) judge()
        }
      }
      shake = damp(shake, 0, 3.5, dt)
      car.root.position.y = .11 - Math.sin(shake * 14) * shake * .07
      car.root.rotation.z = Math.sin(shake * 22) * shake * .06
      car.rim.scale.setScalar(1 + shake * .25)
      puff = Math.min(1, puff + dt / 1.1)
      dust.visible = puff < 1
      if (dust.visible) {
        puffs.forEach(({ angle, out, up }, i) => {
          const far = out * puff * 1.6
          node.position.set(Math.cos(angle) * far, .15 + Math.max(0, up * puff - 1.9 * puff * puff), Math.sin(angle) * far)
          node.scale.setScalar((1 - puff) * 1.8)
          node.updateMatrix()
          dust.setMatrixAt(i, node.matrix)
        })
        dust.instanceMatrix.needsUpdate = true
      }
      car.driver.update(dt, camera.position)
      player.character.update(dt, 0, false)
      player.fade(dt)
      frame()
      const k = phase === 'fall' ? (frozen > 0 ? 5 : 7) : 3.2
      eye.lerp(eyeGoal, 1 - Math.exp(-k * dt))
      target.lerp(targetGoal, 1 - Math.exp(-k * dt))
      camera.position.copy(eye)
      camera.position.y += Math.sin(shake * 40) * shake * .05
      camera.lookAt(target)
    },
    dispose() {
      window.removeEventListener('keydown', keydown)
      dialog.remove()
    }
  }
}
