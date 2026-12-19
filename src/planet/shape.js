import * as T from 'three'
import { gaze } from '../core/motion.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { disposeTree } from '../core/room.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { fold } from '../teacher/concepts.js'
import { createAsk } from '../chem/ask.js'
import { createAtmosphere, createPlanetMesh } from './procedural.js'
import { createHand } from '../chem/hand.js'
import { STOP, createTimeline, loadKit } from '../chem/kit.js'
import { remind, teach } from '../chem/lesson.js'
import { WORLD_LESSON } from '../chem/lessons.js'
import { drawBriefing } from '../chem/briefing.js'
import { convince } from '../chem/convince.js'
import { PROOFS } from '../chem/convince-rules.js'
import { film } from '../chem/film.js'
import dawn from '../assets/window-space.webp'
import planet from '../assets/choose-world.webp'
import { TESTS, examSection } from '../chem/exam.js'
import { createStations } from '../chem/stations.js'
import { save } from '../core/journal.js'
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
const CALL = { from: 'Gezegen Keşif Ekibi', accent: '#7CFFB2', shots: [
  { image: dawn, focus: '56% 44%', text: 'Labora, burası Gezegen Keşif Ekibi. Canlı olduğunu bildiğimiz tek gezegen Dünya.' },
  { image: planet, focus: '75% 50%', text: 'Bir benzerini tasarlamak istiyoruz: okyanusları ne donsun ne kaynasın.' },
  { image: dawn, focus: '80% 70%', text: 'Yıldıza uzaklık, hava ve su senin elinde. Nasıl bir gezegen kurardın?' }
] }
const STAGES = ['Tahmin', 'Şekillendir', 'Karşılaştır', 'Kanıtla', 'Evde dene']
const THEORY = `<h3>Sıcaklığı ne belirler?</h3><ul><li><b>Uzaklık:</b> yıldızdan uzaklaştıkça gelen ışık azalır.</li><li><b>Yansıtma:</b> parlak bulutlar ışığın bir kısmını geri yollar.</li><li><b>Sera etkisi:</b> atmosfer, yerden yükselen ısının uzaya kaçmasını zorlaştırır.</li></ul>
  <p class="pd-small">T = 278,6 K · (1 − A)<sup>¼</sup> / √d + sera</p><h3>Su ne zaman sıvıdır?</h3><p>0 °C (273 K) ile 100 °C (373 K) arasında.</p>`
const { damp, clamp, smoothstep } = T.MathUtils

/** Five height layers of the planet (sea floor to peaks) for each kind of world. */
const PALETTES = {
  earth: [[.014, .117, .279], [.08, .527, .351], [.62, .516, .372], [.149, .254, .084], [.15, .15, .15]],
  ice: [[.55, .7, .88], [.82, .9, .98], [.93, .96, 1], [.78, .84, .9], [1, 1, 1]],
  desert: [[.5, .3, .17], [.72, .48, .27], [.84, .64, .4], [.58, .36, .21], [.4, .3, .25]],
  molten: [[3, .75, .1], [.16, .08, .06], [.1, .08, .08], [.2, .15, .13], [.12, .1, .1]]
}
const mixPalette = (out, from, to, t) => out.forEach((color, i) => color.forEach((_, j) => { color[j] = from[i][j] + (to[i][j] - from[i][j]) * t }))

/**
 * Shape your planet: the student moves the planet away from its star, thickens the air and adds water.
 * Can claims that the nearest planet is the hottest; Venus and Mercury prove him wrong.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createShapeScene() {
  const group = new T.Group(), timeline = createTimeline(), spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3()
  const world = { d: 1, a: .3, sera: 33, water: .6 }
  let air, ctx, room, can, hand, left, pad, chat, planet, star, glow, sliders = null, quiz = null, fov = FOV, drag = null, turn = { x: 0, y: 0 }, mouse = new T.Vector2()
  let stops = [], watch = null, seen = new Set(), live = false
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])
  // While Can teaches the topic, the camera circles the hologram like a film.
  let touring = false, tourMix = 0, tourTime = 0
  const tourAt = new T.Vector3(), tourLook = new T.Vector3()
  // Labster-like opening: the camera glides from the door to the bench while the wall screen shows the mission.
  const OPEN_FROM = new T.Vector3(-1.5, 1.85, 2.7), OPEN_WINDOW = new T.Vector3(3.6, 1.7, .1), OPEN_LOOK = new T.Vector3(-1.2, 1.7, -2.4), MISSION = { from: 'Gezegen Keşif Ekibi', title: 'Yaşanabilir gezegen', goal: 'İnsanların yaşayabileceği bir gezegen tasarla: okyanusları ne donmalı ne kaynamalı.', facts: ['Su: 0–100 °C', 'Yıldıza uzaklık', 'Sera etkisi'], accent: '#7CFFB2' }
  let opening = 1
  const stations = createStations()
  async function lesson() {
    touring = true
    tourTime = 0
    stations.enabled = false
    try { await stoppable(teach({ slides: WORLD_LESSON, say })) } finally { touring = false; stations.enabled = true }
  }

  function build(kit) {
    room = createLabRoom(kit, { view: 'space' })
    const base = new T.Mesh(new T.CylinderGeometry(.12, .145, .04, 48), new T.MeshStandardMaterial({ color: 0x2b343f, roughness: .4, metalness: .4 }))
    base.position.set(CENTER.x, BENCH + .02, CENTER.z)
    const ring = new T.Mesh(new T.RingGeometry(.09, .105, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2f9dff }))
    ring.position.set(CENTER.x, BENCH + .041, CENTER.z)
    const beam = new T.Mesh(new T.CylinderGeometry(.095, .095, CENTER.y - BENCH - RADIUS, 48, 1, true), new T.MeshBasicMaterial({ color: 0x2f9dff, transparent: true, opacity: .08, side: T.DoubleSide, depthWrite: false }))
    beam.position.set(CENTER.x, (CENTER.y - RADIUS + BENCH) / 2, CENTER.z)
    planet = createPlanetMesh()
    planet.position.copy(CENTER)
    planet.scale.setScalar(RADIUS / 21)
    Object.assign(planet.material.uniforms, { ambientIntensity: { value: .12 }, specularIntensity: { value: .6 } })
    air = createAtmosphere({ particles: 1800, minSize: 10, maxSize: 22, lightDirection: { value: new T.Vector3() } })
    planet.add(air)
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
    sliders.innerHTML = '<p class="wd-do" hidden></p>' + row('d', 'Yıldıza uzaklık', .3, 2, .01) + row('sera', 'Sera etkisi', 0, 520, 1) + row('water', 'Su miktarı', 0, 1, .01) + '<p class="wd-temp"></p>'
    sliders.oninput = event => {
      world[event.target.dataset.key] = Number(event.target.value)
      world.a = .3
      draw()
      watch?.(event.target.dataset.key)
    }
    pad.root.querySelector('[data-page="mission"] h2 + p').after(sliders)
    draw()
  }
  /** Never lost: says what to do now and makes those sliders glow. */
  function point(keys, text) {
    if (!sliders) return
    sliders.querySelectorAll('label').forEach(label => label.classList.toggle('wd-now', keys.includes(label.querySelector('input').dataset.key)))
    const line = sliders.querySelector('.wd-do')
    line.hidden = !text
    line.textContent = text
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
        onWrong: () => remind(WORLD_LESSON, say)(question.recap)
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
    room.show(drawBriefing(MISSION))
    Object.assign(world, WORLDS.Dünya)
    seen = new Set()
    // Defterim keeps the step: the student may go on from there, with the points and the table.
    const saved = pad.saved
    if (!saved) await stoppable(film(CALL)) // Who comes back knows the story.
    opening = 0
    step(0)
    pad.tasks([])
    let from = 0, guess = saved?.guess ?? 2
    if (saved && !saved.done && saved.stage > 0 && saved.stage < STAGES.length) {
      pad.mission(`Tekrar hoş geldin, ${ctx.store.name || 'kaşif'}!`, `Geçen sefer “${STAGES[saved.stage]}” adımında kalmıştın. Ölçümlerin, cevapların ve puanın defterinde duruyor.`)
      if (await stoppable(pad.choose('Kaldığın yerden devam et', 'Baştan başla')) === 0) {
        from = saved.stage
        pad.resume(saved)
        step(from)
      }
    }
    if (from < 1) {
      pad.mission('Görev: yaşanabilir gezegen', 'Bir uzay ajansı insanların yaşayabileceği bir gezegen tasarlamanı istiyor. Okyanusları ne donmalı ne kaynamalı.')
      await stoppable(pad.choose('Göreve başla'))
      pad.mission('Konuyu dinle', 'Can önce konuyu anlatıyor. İstersen “Geç” ile hemen başla.')
      await lesson()
      say(`${ctx.store.name || 'Arkadaşım'}, bence iş basit: yıldıza en yakın gezegen en sıcaktır! Hadi bir gezegen şekillendirelim, görürsün.`)
      guess = await ask({ title: 'Önce tahmin et', stem: 'Can diyor ki: “Yıldıza en yakın gezegen en sıcaktır!” Sence doğru mu?', options: ['Evet, yakın olan hep daha sıcaktır', 'Hayır, başka şeyler de sıcaklığı değiştirir', 'Emin değilim'], open: true })
      save('world-lab', { guess })
    }

    if (from < 2) {
      step(1)
      pad.mission('Gezegenini şekillendir', 'Sürgüleri kaydır, gezegenin nasıl değiştiğine bak.', 'Uzaklığı artırınca gezegen donar, sera etkisini artırınca ısınır.')
      pad.tasks(['Gezegeni yıldızdan uzaklaştır ya da yaklaştır', 'Sera etkisini değiştir', 'Su sıvı kalsın: 0–100 °C ve biraz su'])
      controls()
      point(['d'], '1. Parlayan “Yıldıza uzaklık” sürgüsünü sağa ya da sola kaydır.')
      await until(key => key === 'd')
      pad.tick()
      sfx('take')
      point(['sera'], '2. Şimdi “Sera etkisi” sürgüsünü kaydır: hava ısıyı ne kadar tutuyor?')
      await until(key => key === 'sera')
      pad.tick()
      sfx('take')
      point(['d', 'sera', 'water'], '3. Sıcaklık 0 ile 100 °C arasına gelsin ve biraz su olsun. Aşağıdaki sıcaklığa bak.')
      if (!liquid()) await until(liquid)
      point([], '')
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
    }

    if (from < 3) {
      step(2)
      say('Şimdi gerçek gezegenlere bakalım. Merkür yıldıza en yakın, o yüzden en sıcak olmalı!', 'thinking')
      pad.mission('Gerçek gezegenleri karşılaştır', 'Dört gezegenin hepsine bak. Sıcaklıklar “Veri” sekmesine yazılır.')
      pad.tasks(Object.keys(WORLDS).map(name => `${name}: ${WORLDS[name].d.toLocaleString('tr')} AB`))
      controls(true)
      const row = document.createElement('div')
      row.className = 'pd-row wd-worlds'
      sliders.after(row)
      queueMicrotask(() => row.firstElementChild?.classList.add('wd-next'))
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
            row.querySelector('.wd-next')?.classList.remove('wd-next')
          row.querySelector('button:not(.on)')?.classList.add('wd-next')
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

    }

    if (from < 4) {
      step(3)
      say('Peki, ikna olmak üzereyim. Son bir sorum var.', 'thinking')
      await ask({
        title: 'Son soru', stem: 'Mars donuk ve soğuk (yaklaşık −58 °C). Mars’ı ısıtmak için sence ne gerekir?',
        options: ['Havasını kalınlaştırıp sera etkisini artırmak', 'Mars’a daha çok su getirmek', 'Mars’ı küçültmek', 'Mars’ın rengini koyulaştırmak yeter, başka şey gerekmez'],
        why: ['Evet! Kalın hava ısıyı tutar; Venüs bunun aşırı örneği.', 'Su bu sıcaklıkta yalnız buz olur.', 'Küçülmek ısıyı tutmayı zorlaştırır.', 'Koyu renk biraz yardım eder ama havasız ısı yine kaçar.'],
        recap: 'Sıcaklığı uzaklık, yansıtma ve sera etkisi birlikte belirler. Havası ince olan gezegen ısıyı tutamaz.'
      })
      await set({ ...WORLDS.Mars, sera: 80, water: .3 }, 2.2).catch(() => {})
      const proof = await stoppable(convince({ pad, say, quiet: hush, ...PROOFS.world }))
      if (proof.convinced) {
        sfx('win')
        confetti()
      }
      await stoppable(new Promise(resolve => setTimeout(resolve, 600)))
      await stoppable(examSection(pad, ask, TESTS.world, say))
    }
    step(4)
    const tried = await stoppable(pad.home({
      title: 'Evde dene: bardakta sera etkisi', safe: 'Bir yetişkinle yap. Güneşe doğrudan bakma.',
      steps: ['İki aynı bardağa aynı miktarda musluk suyu koy.', 'Birinin üstünü şeffaf bir poşet ya da ters bir kavanozla kapat.', 'İkisini 30 dakika güneşli pencere önünde beklet.', 'Parmağını ya da bir termometreyi daldır: hangisi daha ılık?'],
      ask: 'Hangisi daha ılıktı? Sence neden?'
    }))
    step(5)
    pad.finish()
    pad.sheet(`<h2>Kanıtladın! Puanın %${pad.score}</h2><p>Yıldıza yakınlık tek başına yetmez: hava ısıyı tutar. Tahminin “${['evet', 'hayır', 'emin değilim'][guess]}” idi${guess === 1 ? ', kanıtladın' : '; deney onu değiştirdi'}. ${tried ? 'Gözlemin defterine kaydedildi.' : 'Evde denemeyi unutma; gözlemini sonra Defterim’e yazabilirsin.'} Süren ${pad.time}.</p>${pad.table}`, [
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
    mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
    if (!drag) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE || pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  function pointerup(event) {
    const far = drag?.far ?? SAFE
    drag = null
    if (far < SAFE && opening >= 1 && event.target === ctx.renderer.domElement) stations.click(mouse, ctx.camera)
  }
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
        journal: { id: 'world-lab', title: 'Gezegenini şekillendir' },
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
      stations.mount()
      start()
    },
    update(dt) {
      const { camera } = ctx, time = performance.now() / 1000
      if (!pad.paused) {
        if (!chat.talking) timeline.update(dt)
        chat.update()
        pad.update(dt)
      }
      look.subVectors(LOOK, EYE).normalize().applyAxisAngle(T.Object3D.DEFAULT_UP, turn.x)
      look.y += Math.tan(turn.y) * Math.hypot(look.x, look.z)
      aim.lerp(look.normalize(), 1 - Math.exp(-gaze(drag) * dt)).normalize()
      camera.position.set(EYE.x + clamp(mouse.x, -1, 1) * .02, EYE.y, EYE.z)
      camera.up.set(0, 1, 0)
      camera.lookAt(spot.copy(camera.position).add(aim))
      tourMix += ((touring ? 1 : 0) - tourMix) * (1 - Math.exp(-1.6 * dt))
      if (opening < 1) {
        // First the view out of the window, then the mission on the wall screen, then the bench.
        opening = Math.min(1, opening + dt / 9)
        const smooth = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t), e = smooth((opening - .3) / .7)
        tourAt.copy(camera.position)
        camera.position.lerpVectors(OPEN_FROM, tourAt, e)
        if (opening < .55) tourLook.lerpVectors(OPEN_WINDOW, OPEN_LOOK, smooth((opening - .12) / .43))
        else tourLook.copy(OPEN_LOOK).lerp(spot, smooth((opening - .55) / .45))
        camera.lookAt(tourLook)
      }
      stations.update(dt, camera, spot)
      ctx.renderer.domElement.style.cursor = stations.hover(mouse, camera) ? 'pointer' : 'grab'
      if (tourMix > .002) {
        tourTime += dt
        const angle = Math.sin(tourTime * .22) * .85, ease = tourMix * tourMix * (3 - 2 * tourMix)
        tourAt.set(CENTER.x + Math.sin(angle) * .6, CENTER.y + .1 + Math.sin(tourTime * .5) * .04, CENTER.z + Math.cos(angle) * .6)
        camera.position.lerp(tourAt, ease)
        camera.lookAt(tourLook.copy(spot).lerp(CENTER, ease))
      }
      camera.updateMatrixWorld()
      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(time * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)

      // The star sits to the left; farther means a smaller, dimmer light.
      const k = temperature(), u = planet.material.uniforms, a = air.material.uniforms
      star.position.set(CENTER.x - .14 - world.d * .2, CENTER.y + .06, CENTER.z - .05)
      glow.scale.setScalar(.26 / Math.sqrt(world.d))
      // The shader wants the direction the light travels, in the planet's own space.
      u.lightDirection.value.subVectors(CENTER, star.position).normalize().applyQuaternion(spin.copy(planet.quaternion).invert())
      a.lightDirection.value.copy(u.lightDirection.value).negate()
      u.diffuseIntensity.value = clamp(1.15 / world.d, .6, 1.6)
      const wet = world.water * (1 - smoothstep(k, 360, 420)), dry = 1 - smoothstep(wet, .02, .25)
      const ice = (1 - smoothstep(k, 235, 275)) * clamp(world.water * 4, .3, 1), lava = smoothstep(k, 620, 760), haze = clamp(world.sera / 450, 0, 1)
      mixPalette(look5, PALETTES.earth, PALETTES.desert, dry)
      mixPalette(look5, look5, PALETTES.ice, ice)
      mixPalette(look5, look5, PALETTES.molten, lava)
      look5.forEach((rgb, i) => u['color' + (i + 1)].value.lerp(tint.setRGB(...rgb), 1 - Math.exp(-4 * dt)))
      const sea = .02 + wet * .3
      u.transition2.value = damp(u.transition2.value, sea, 4, dt)
      u.transition3.value = damp(u.transition3.value, sea + .14, 4, dt)
      u.transition4.value = damp(u.transition4.value, sea + .3, 4, dt)
      a.opacity.value = damp(a.opacity.value, .2 + haze * .65, 4, dt)
      a.density.value = damp(a.density.value, -.2 + haze * 1.2, 4, dt)
      a.color.value.lerp(tint.set(haze > .5 ? 0xf2d79a : 0xffffff), 1 - Math.exp(-3 * dt))
      a.time.value = time
      planet.rotation.y += dt * .15
      can.root.position.y = 1.42 + Math.sin(time) * .01
      can.update(dt, camera.position)
    },
    exit() {
      stop()
      room.show(null)
      listen(false)
      stations.unmount()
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
const look5 = PALETTES.earth.map(rgb => [...rgb]), tint = new T.Color(), spin = new T.Quaternion()
