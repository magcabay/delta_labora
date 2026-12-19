import * as T from 'three'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { noiseShader } from '../core/noise.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { fold } from '../teacher/concepts.js'
import { createAsk } from '../chem/ask.js'
import { createHand } from '../chem/hand.js'
import { STOP, createTimeline, loadKit } from '../chem/kit.js'
import { createLabPad } from '../chem/labpad.js'
import { createLabRoom } from '../chem/lab-room.js'
import { DISH } from '../chem/water.js'
import './shape.css'

const BENCH = DISH.y, SAFE = 8
const EYE = new T.Vector3(.28, 1.56, .86), LOOK = new T.Vector3(.08, 1.3, -.3), FOV = 50
const CENTER = new T.Vector3(.42, 1.32, -.42), RADIUS = .12
/** Real values. a: Bond albedo, sera: greenhouse warming in K. */
export const WORLDS = {
  Merkür: { d: .39, a: .088, sera: 0, water: 0 },
  Venüs: { d: .72, a: .77, sera: 505, water: 0 },
  Dünya: { d: 1, a: .3, sera: 33, water: .6 },
  Mars: { d: 1.52, a: .25, sera: 5, water: .08 }
}
/** Mean surface temperature in kelvin. */
export const kelvin = ({ d, a, sera }) => 278.6 * (1 - a) ** .25 / Math.sqrt(d) + sera
const celsius = k => `${Math.round(k - 273)} °C`
const STAGES = ['Tahmin', 'Şekillendir', 'Karşılaştır', 'Kanıtla', 'Evde dene']
const THEORY = `<h3>Sıcaklığı ne belirler?</h3><ul><li><b>Uzaklık:</b> yıldızdan uzaklaştıkça gelen ışık azalır.</li><li><b>Yansıtma:</b> parlak bulutlar ışığın bir kısmını geri yollar.</li><li><b>Sera etkisi:</b> atmosfer, yerden yükselen ısının uzaya kaçmasını zorlaştırır.</li></ul>
  <p class="pd-small">T = 278,6 K · (1 − A)<sup>¼</sup> / √d + sera</p><h3>Su ne zaman sıvıdır?</h3><p>0 °C (273 K) ile 100 °C (373 K) arasında.</p>`
const { damp, clamp, smoothstep } = T.MathUtils

function planetMaterial() {
  return new T.ShaderMaterial({
    uniforms: { sea: { value: .5 }, ice: { value: 0 }, lava: { value: 0 }, dry: { value: 0 }, haze: { value: 0 }, sun: { value: new T.Vector3(-1, 0, 0) }, light: { value: 1 }, time: { value: 0 } },
    vertexShader: `
      varying vec3 local, normalW, world;
      ${noiseShader}
      void main() {
        local = normalize(position);
        float h = fbm(local * 2.6 + 3.);
        vec3 moved = position * (1. + max(h - .5, 0.) * .06);
        normalW = normalize(mat3(modelMatrix) * normal);
        world = (modelMatrix * vec4(moved, 1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.);
      }`,
    fragmentShader: `
      varying vec3 local, normalW, world;
      uniform float sea, ice, lava, dry, haze, light, time; uniform vec3 sun;
      ${noiseShader}
      void main() {
        float h = fbm(local * 2.6 + 3.), fine = fbm(local * 11. + 7.);
        vec3 deep = vec3(.03, .17, .42), shore = vec3(.1, .42, .62), green = vec3(.2, .45, .17), sand = vec3(.78, .58, .34), rock = vec3(.45, .38, .33);
        vec3 land = mix(mix(green, rock, smoothstep(.62, .75, h)), mix(sand, rock, fine * .8), dry);
        vec3 color = h < sea ? mix(deep, shore, smoothstep(sea - .12, sea, h)) : land;
        // Ice: frozen seas and white poles.
        float frost = max(ice, smoothstep(.72, .92, abs(local.y)) * (1. - dry) * .9);
        color = mix(color, mix(vec3(.62, .76, .9), vec3(1.), smoothstep(.3, .7, fine)) * (.85 + h * .3), frost);
        // Molten: dark crust, glowing cracks.
        float crack = 1. - smoothstep(.0, .05, abs(fbm(local * 5. + time * .05) - .5));
        color = mix(color, mix(vec3(.12, .07, .06), vec3(1.6, .45, .08), crack), lava);
        vec3 n = normalize(normalW), view = normalize(cameraPosition - world);
        float lit = max(dot(n, sun), 0.) * light + .14;
        vec3 shade = color * lit + vec3(1.2, .35, .05) * crack * lava;
        // Air: a thick greenhouse turns the planet yellow and hazy.
        vec3 air = mix(vec3(.45, .7, 1.), vec3(1., .85, .5), smoothstep(.3, 1., haze));
        shade = mix(shade, air * (lit + .1), haze * .75);
        shade += air * pow(1. - max(dot(n, view), 0.), 3.) * (.25 + haze * .9) * (lit + .2);
        gl_FragColor = vec4(shade, 1.);
        #include <colorspace_fragment>
      }`
  })
}

/**
 * Shape your planet: the student moves the planet away from its star, thickens the air and adds water.
 * Can claims that the nearest planet is the hottest; Venus and Mercury prove him wrong.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createShapeScene() {
  const group = new T.Group(), timeline = createTimeline(), spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3()
  const world = { d: 1, a: .3, sera: 33, water: .6 }
  let ctx, room, can, hand, left, pad, chat, planet, star, glow, sliders = null, quiz = null, fov = FOV, drag = null, turn = { x: 0, y: 0 }, mouse = { x: 0 }
  let stops = [], watch = null, seen = new Set(), live = false
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])

  function build(kit) {
    room = createLabRoom(kit)
    const base = new T.Mesh(new T.CylinderGeometry(.12, .145, .04, 48), new T.MeshStandardMaterial({ color: 0x2b343f, roughness: .4, metalness: .4 }))
    base.position.set(CENTER.x, BENCH + .02, CENTER.z)
    const ring = new T.Mesh(new T.RingGeometry(.09, .105, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2f9dff }))
    ring.position.set(CENTER.x, BENCH + .041, CENTER.z)
    const beam = new T.Mesh(new T.CylinderGeometry(.095, .095, CENTER.y - BENCH - RADIUS, 48, 1, true), new T.MeshBasicMaterial({ color: 0x2f9dff, transparent: true, opacity: .08, side: T.DoubleSide, depthWrite: false }))
    beam.position.set(CENTER.x, (CENTER.y - RADIUS + BENCH) / 2, CENTER.z)
    planet = new T.Mesh(new T.SphereGeometry(RADIUS, 96, 64), planetMaterial())
    planet.position.copy(CENTER)
    star = new T.Mesh(new T.SphereGeometry(.035, 32, 16), new T.MeshBasicMaterial({ color: 0xffb020, toneMapped: false }))
    glow = new T.Sprite(new T.SpriteMaterial({ map: halo(), color: 0xff8a1c, transparent: true, opacity: .85, depthWrite: false, toneMapped: false }))
    glow.scale.setScalar(.3)
    star.add(glow)
    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(1.02, 1.42, -.95)
    group.add(room.group, base, ring, beam, planet, star, hand.group, left.group, can.root)
  }
  function halo() {
    const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), pen = canvas.getContext('2d'), fill = pen.createRadialGradient(32, 32, 0, 32, 32, 32)
    fill.addColorStop(0, '#fff')
    fill.addColorStop(1, 'rgba(255,255,255,0)')
    pen.fillStyle = fill
    pen.fillRect(0, 0, 64, 64)
    return new T.CanvasTexture(canvas)
  }

  // ---- The planet ---------------------------------------------------------------------------
  const temperature = () => kelvin(world)
  /** What the student sees: frozen, ocean, desert or molten. */
  function state(k = temperature()) {
    if (k >= 700) return 'Erimiş'
    if (k > 373 || world.water < .05) return 'Çöl'
    return k < 273 ? 'Donmuş' : 'Okyanuslu'
  }
  const liquid = () => world.water >= .05 && temperature() >= 273 && temperature() <= 373
  function draw() {
    if (!sliders) return
    const k = temperature()
    sliders.querySelector('[data-out="d"]').textContent = `${world.d.toFixed(2).replace('.', ',')} AB`
    sliders.querySelector('[data-out="sera"]').textContent = `+${Math.round(world.sera)} K`
    sliders.querySelector('[data-out="water"]').textContent = `%${Math.round(world.water * 100)}`
    sliders.querySelector('.wd-temp').innerHTML = `<b>${celsius(k)}</b><span>${Math.round(k)} K · ${state(k)}</span>`
    sliders.querySelector('.wd-temp').classList.toggle('good', liquid())
  }
  function controls(lock = false) {
    sliders = document.createElement('div')
    sliders.className = 'wd-sliders'
    const row = (key, name, min, max, step) => `<label>${name}<input type="range" data-key="${key}" min="${min}" max="${max}" step="${step}" value="${world[key]}" ${lock ? 'disabled' : ''}><output data-out="${key}"></output></label>`
    sliders.innerHTML = row('d', 'Yıldıza uzaklık', .3, 2, .01) + row('sera', 'Sera etkisi', 0, 520, 1) + row('water', 'Su miktarı', 0, 1, .01) + '<p class="wd-temp"></p>'
    sliders.oninput = event => {
      world[event.target.dataset.key] = Number(event.target.value)
      world.a = .3
      draw()
      watch?.(event.target.dataset.key)
    }
    pad.root.querySelector('[data-page="mission"] h2 + p').after(sliders)
    draw()
  }
  function set(values, seconds = 1.4) {
    const from = { ...world }
    return timeline.tween(seconds, t => {
      for (const key of Object.keys(values)) world[key] = from[key] + (values[key] - from[key]) * t
      sliders?.querySelectorAll('input').forEach(input => { input.value = world[input.dataset.key] })
      draw()
    })
  }

  // ---- The student --------------------------------------------------------------------------
  async function ask(question) {
    quiz = question
    try {
      const order = question.open ? question.options.map((_, i) => i) : question.options.map((_, i) => i).sort(() => Math.random() - .5)
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: question.why && order.map(i => question.why[i]), correct: order.indexOf(0),
        onWrong: () => say(question.recap + ' Hadi tekrar dene!', 'thinking')
      }))
      return order[answer]
    } finally { quiz = null }
  }
  function step(n) {
    pad.stage(n)
    pad.progress(n / STAGES.length)
  }
  /** Resolves when test() holds after a slider moved. */
  const until = test => stoppable(new Promise(resolve => { watch = key => { if (test(key)) { watch = null; resolve() } } }))

  async function run() {
    Object.assign(world, WORLDS.Dünya)
    seen = new Set()
    step(0)
    pad.tasks([])
    say(`${ctx.store.name || 'Arkadaşım'}, bence iş basit: yıldıza en yakın gezegen en sıcaktır! Hadi bir gezegen şekillendirelim, görürsün.`)
    const guess = await ask({ title: 'Önce tahmin et', stem: 'Can diyor ki: “Yıldıza en yakın gezegen en sıcaktır!” Sence doğru mu?', options: ['Evet, yakın olan hep daha sıcaktır', 'Hayır, başka şeyler de sıcaklığı değiştirir', 'Emin değilim'], open: true })

    step(1)
    pad.mission('Gezegenini şekillendir', 'Sürgüleri kaydır, gezegenin nasıl değiştiğine bak.', 'Uzaklığı artırınca gezegen donar, sera etkisini artırınca ısınır.')
    pad.tasks(['Gezegeni yıldızdan uzaklaştır ya da yaklaştır', 'Sera etkisini değiştir', 'Su sıvı kalsın: 0–100 °C ve biraz su'])
    controls()
    await until(key => key === 'd')
    pad.tick()
    sfx('take')
    await until(key => key === 'sera')
    pad.tick()
    sfx('take')
    if (!liquid()) await until(liquid)
    pad.tick()
    sfx('win')
    say(`${celsius(temperature())}: suyun sıvı kaldı. Okyanuslar dalgalanıyor!`)
    await timeline.wait(1.6)
    sliders = null
    await ask({
      title: 'Neden?', stem: 'Gezegeni yıldızdan uzaklaştırınca neden soğudu?',
      options: ['Uzaktaki gezegene daha az ışık düşer', 'Uzayın uzak yerleri soğuk bir gazla dolu', 'Uzaklaşan gezegenin suyu azalır', 'Yıldız uzaktaki gezegeni görmez'],
      why: ['Evet. Işık her yöne yayılır; uzaklık 2 katına çıkınca düşen ışık 4 kat azalır.', 'Uzay neredeyse boştur; ısıyı getiren yıldızın ışığıdır.', 'Su sürgüsünü değiştirmedin, yine de soğudu.', 'Yıldız ışığını her yöne saçar, kimseyi “görmez”.'],
      recap: 'Gezegeni ısıtan yıldızın ışığıdır. Uzaklaştıkça bu ışık geniş bir alana yayılır ve gezegene daha az düşer.'
    })
    await ask({
      title: 'Neden?', stem: 'Suyun sıvı kalması için neye dikkat ettin?',
      options: ['Sıcaklık 0 ile 100 °C arasında: su ne dondu ne kaynadı', 'Suyu en çoğa getirmek yeter', 'Gezegeni yıldıza en yakına getirmek gerekir', 'Sera etkisini sıfırlamak gerekir'],
      why: ['Doğru. 0 °C altında buz, 100 °C üstünde buhar olur.', 'Çok su da donar ya da kaynar; önemli olan sıcaklık.', 'En yakında su kaynar ve buhar olur.', 'Sera etkisi sıfırken Dünya bile −18 °C olurdu.'],
      recap: 'Su 0 °C’de donar, 100 °C’de kaynar. Sıcaklığı bu aralıkta tutunca okyanus kalır.'
    })

    step(2)
    say('Şimdi gerçek gezegenlere bakalım. Merkür yıldıza en yakın, o yüzden en sıcak olmalı!', 'thinking')
    pad.mission('Gerçek gezegenleri karşılaştır', 'Dört gezegenin hepsine bak. Sıcaklıklar “Veri” sekmesine yazılır.')
    pad.tasks(Object.keys(WORLDS).map(name => `${name}: ${WORLDS[name].d.toLocaleString('tr')} AB`))
    controls(true)
    const row = document.createElement('div')
    row.className = 'pd-row wd-worlds'
    sliders.after(row)
    await stoppable(new Promise(resolve => {
      for (const name of Object.keys(WORLDS)) row.append(Object.assign(document.createElement('button'), {
        type: 'button', className: 'pd-quiet', textContent: name, async onclick() {
          row.querySelectorAll('button').forEach(button => { button.disabled = true })
          await set(WORLDS[name]).catch(() => {})
          const k = temperature()
          pad.record(name, name, `${WORLDS[name].d.toLocaleString('tr')} AB`, `+${WORLDS[name].sera} K`, celsius(k))
          this.classList.add('on')
          seen.add(name)
          pad.tasks(Object.keys(WORLDS).map(other => `${other}: ${seen.has(other) ? celsius(kelvin(WORLDS[other])) : WORLDS[other].d.toLocaleString('tr') + ' AB'}`))
          row.querySelectorAll('button').forEach(button => { button.disabled = false })
          if (name === 'Venüs' && seen.has('Merkür') || name === 'Merkür' && seen.has('Venüs')) say('Bir dakika… Venüs, Merkür’den daha sıcak mı? Ama Merkür daha yakın!', 'thinking')
          if (seen.size === 4) resolve()
        }
      }))
    }))
    sliders = null
    await ask({
      title: 'Neden?', stem: 'Merkür yıldıza daha yakın. Venüs neden ondan daha sıcak?',
      options: ['Venüs’ün kalın karbondioksit havası ısıyı tutuyor: sera etkisi', 'Venüs aslında yıldıza daha yakın', 'Venüs daha büyük olduğu için ısınır', 'Venüs’ün suyu kaynayıp onu ısıtıyor'],
      why: ['Evet. Merkür’ün havası yok, ısı uzaya kaçar. Venüs’ün örtüsü ısıyı hapseder.', 'Tabloya bak: Merkür 0,39 AB, Venüs 0,72 AB.', 'Büyüklük sıcaklığı bu kadar değiştirmez; asıl fark havada.', 'Venüs’te sıvı su yok, kurudu.'],
      recap: 'Uzaklık tek başına yetmez. Merkür’ün havası yoktur, ısı uzaya kaçar: yaklaşık 165 °C. Venüs’ün kalın karbondioksit örtüsü ısıyı tutar: 460 °C’nin üstü.'
    })

    step(3)
    say('Peki, ikna olmak üzereyim. Son bir sorum var.', 'thinking')
    await ask({
      title: 'Can’ı ikna et', stem: 'Mars donuk ve soğuk (yaklaşık −58 °C). Mars’ı ısıtmak için sence ne gerekir?',
      options: ['Havasını kalınlaştırıp sera etkisini artırmak', 'Mars’a daha çok su getirmek', 'Mars’ı küçültmek', 'Mars’ın rengini koyulaştırmak yeter, başka şey gerekmez'],
      why: ['Evet! Kalın hava ısıyı tutar; Venüs bunun aşırı örneği.', 'Su bu sıcaklıkta yalnız buz olur.', 'Küçülmek ısıyı tutmayı zorlaştırır.', 'Koyu renk biraz yardım eder ama havasız ısı yine kaçar.'],
      recap: 'Sıcaklığı uzaklık, yansıtma ve sera etkisi birlikte belirler. Havası ince olan gezegen ısıyı tutamaz.'
    })
    await set({ ...WORLDS.Mars, sera: 80, water: .3 }, 2.2).catch(() => {})
    sfx('win')
    confetti()
    say('İkna oldum! En yakın olan değil, ısıyı en iyi tutan en sıcaktır.')

    step(4)
    const tried = await stoppable(pad.home({
      title: 'Evde dene: bardakta sera etkisi', safe: 'Bir yetişkinle yap. Güneşe doğrudan bakma.',
      steps: ['İki aynı bardağa aynı miktarda musluk suyu koy.', 'Birinin üstünü şeffaf bir poşet ya da ters bir kavanozla kapat.', 'İkisini 30 dakika güneşli pencere önünde beklet.', 'Parmağını ya da bir termometreyi daldır: hangisi daha ılık?'],
      ask: 'Hangisi daha ılıktı? Sence neden?'
    }))
    step(5)
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Yıldıza yakınlık tek başına yetmez: hava ısıyı tutar. Tahminin “${['evet', 'hayır', 'emin değilim'][guess]}” idi${guess === 1 ? ', kanıtladın' : '; deney onu değiştirdi'}. ${tried ? 'Gözlemin kaydedildi.' : 'Evde denemeyi unutma.'} Süren ${pad.time}.</p>${pad.table}`, [
      ['Yeniden şekillendir', () => { pad.closeSheet(); start() }], ['Deneylere dön', () => ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
  }
  function start() {
    stop()
    pad.open()
    chat.reset()
    pad.held(null)
    hand.pose('relaxed')
    hand.goal.rest = true
    turn = { x: 0, y: 0 }
    live = true
    run().catch(error => { if (error !== STOP) throw error })
  }
  function stop() {
    live = false
    watch = sliders = null
    timeline.clear()
    for (const reject of stops) reject(STOP)
    stops = []
    hush()
  }
  /** Spoken words do what a click does: "Venüs", "ikinci", "devam". */
  function command(text) {
    const words = fold(text), options = pad.root.querySelectorAll('.pd-options button:not(:disabled), .wd-worlds button:not(:disabled)')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(words)) return null
    const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /, / (d|dorduncu) /].findIndex(pattern => pattern.test(words))
    const option = [...options].find(item => words.includes(fold(item.lastChild.textContent).trim())) ?? (index < 0 ? null : options[index])
    if (option) {
      option.click()
      return 'Seçtim.'
    }
    const button = pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main, .pd-options ~ .pd-main')
    if (button && / (devam|tamam|anladim) /.test(words)) {
      button.click()
      return 'Devam!'
    }
    return null
  }

  // ---- Mouse: drag to look around -----------------------------------------------------------
  const pointerdown = event => { drag = { x: event.clientX, y: event.clientY, far: 0 } }
  function pointermove(event) {
    mouse.x = event.clientX / innerWidth * 2 - 1
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE || pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  const pointerup = () => { drag = null }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    canvas.style.cursor = on ? 'grab' : ''
  }

  return {
    id: 'world-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        stages: STAGES, theory: THEORY, columns: ['Gezegen', 'Uzaklık', 'Sera', 'Sıcaklık'], empty: 'Henüz gezegen yok. Karşılaştırma adımında dolar.',
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }), onSelect() {}, onStep() {}
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: `Gezegenini şekillendir: ${world.d.toFixed(2)} AB, sera +${Math.round(world.sera)} K, ${celsius(temperature())}, ${state()}`, quiz })
      })
    },
    enter() {
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      ctx.camera.fov = FOV
      ctx.camera.updateProjectionMatrix()
      aim.subVectors(LOOK, EYE).normalize()
      document.exitPointerLock?.()
      listen(true)
      start()
    },
    update(dt) {
      const { camera } = ctx, time = performance.now() / 1000
      if (!pad.paused) {
        timeline.update(dt)
        chat.update()
        pad.update(dt)
      }
      look.subVectors(LOOK, EYE).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-(drag ? 16 : 4) * dt)).normalize()
      camera.position.set(EYE.x + clamp(mouse.x, -1, 1) * .02, EYE.y, EYE.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(spot.copy(camera.position).add(aim))
      camera.updateMatrixWorld()
      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(time * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)

      // The star sits to the left; farther means a smaller, dimmer light.
      const k = temperature(), u = planet.material.uniforms
      star.position.set(CENTER.x - .14 - world.d * .2, CENTER.y + .06, CENTER.z - .05)
      glow.scale.setScalar(.26 / Math.sqrt(world.d))
      u.sun.value.subVectors(star.position, CENTER).normalize()
      u.light.value = clamp(1.15 / world.d, .6, 1.6)
      const wet = world.water * (1 - smoothstep(k, 360, 420))
      u.sea.value = damp(u.sea.value, .28 + wet * .42, 4, dt)
      u.dry.value = damp(u.dry.value, 1 - smoothstep(wet, .02, .25), 4, dt)
      u.ice.value = damp(u.ice.value, 1 - smoothstep(k, 235, 275), 4, dt)
      u.lava.value = damp(u.lava.value, smoothstep(k, 620, 760), 4, dt)
      u.haze.value = damp(u.haze.value, clamp(world.sera / 450, 0, 1), 4, dt)
      u.time.value = time
      planet.rotation.y += dt * .15
      can.root.position.y = 1.42 + Math.sin(time) * .01
      can.update(dt, camera.position)
    },
    exit() {
      stop()
      listen(false)
      pad.close()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      group.removeFromParent()
    },
    dispose() {
      pad.dispose()
      disposeTree(group)
    }
  }
}
