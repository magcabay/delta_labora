import * as T from 'three'
import { gaze } from '../core/motion.js'
import { createCan } from '../core/can.js'
import { confetti } from '../core/confetti.js'
import { disposeTree } from '../core/room.js'
import { createSpace } from '../core/space.js'
import { sfx } from '../core/sfx.js'
import { hush, narrate } from '../core/speech.js'
import { fold } from '../teacher/concepts.js'
import { createAsk } from '../chem/ask.js'
import { createHand } from '../chem/hand.js'
import { inView, loadKit, STOP } from '../chem/kit.js'
import { remind, teach } from '../chem/lesson.js'
import { ORBIT_LESSON } from '../chem/lessons.js'
import { drawBriefing } from '../chem/briefing.js'
import { convince } from '../chem/convince.js'
import { PROOFS } from '../chem/convince-rules.js'
import satellite from '../assets/brief-satellite.webp'
import { TESTS, examSection } from '../chem/exam.js'
import { createStations } from '../chem/stations.js'
import { createLabPad } from '../chem/labpad.js'
import { createLabRoom } from '../chem/lab-room.js'
import { DISH } from '../chem/water.js'
import './orbit-lab.css'
import { createEarth } from './earth.js'
import { createOrbitGame } from './orbit-game.js'
import { hud } from '../core/hud.js'
import { GRAVITY_LEFT } from './orbits.js'
import { save } from '../core/journal.js'
import { geoMission, GEO } from './geo.js'

const BENCH = DISH.y, SAFE = 8
const EYE = new T.Vector3(.28, 1.56, .86), LOOK = new T.Vector3(.2, 1.25, -.3), FOV = 50
const HOLO = new T.Vector3(.42, 1.3, -.42)
const STAGES = ['Görev', 'Fırlat', 'Tam daire', 'Yerçekimi', 'Kanıtla', 'Evde dene']
const STORY = 'Bir uzay ajansı 400 km yükseğe yeni bir haberleşme uydusu yerleştirecek. Uydu yana doğru fırlatılacak. Senin görevin: uydunun düşmeden Dünya’nın çevresinde dönmesi için gereken hızı bulmak.'
const THEORY = `<h3>Yana atılan cisim</h3><p>Yavaş atarsan yakına, hızlı atarsan uzağa düşer. Dünya yuvarlak olduğu için yeterince hızlı atılan cisim düşerken yer de altından kıvrılır.</p>
  <h3>400 km yukarıda</h3><ul><li>Yerçekimi yerdekinin yaklaşık %${Math.round(GRAVITY_LEFT * 100)}’u.</li><li>Tam daire için hız yaklaşık 7,7 km/s.</li><li>11 km/s’yi geçen uydu geri dönmez.</li></ul>`
const GUESSES = ['Aynen dönmeye devam eder', 'Dümdüz uzaklaşır', 'Dünya’ya düşer']
const { clamp } = T.MathUtils

/** Why-questions after the shots. The first option is right. */
const WHY = {
  fall: {
    title: 'Neden?', stem: 'Uydu neden yere düştü?',
    options: ['Yeterince hızlı değildi: yere, yer altından kıvrılmadan önce vardı', 'Uzayda hava olmadığı için tutunamadı', 'Uydu çok ağırdı', 'Kule yeterince yüksek değildi'],
    why: ['Evet. Her atılan cisim düşer; hızlıysa daha uzağa düşer.', 'Hava uyduyu taşımaz; hava olmaması onu düşürmez.', 'Ağır ve hafif cisimler aynı hızla düşer.', 'Kule 400 km; sorun yükseklik değil, yana hız.'],
    recap: 'Atılan her cisim düşer. Yavaşsa yere varır. Yeterince hızlıysa, düşerken Dünya’nın yuvarlak yüzeyi altından kıvrılır ve yere hiç varamaz.'
  },
  escape: {
    title: 'Neden?', stem: 'Uydu neden uzaya kaçtı?',
    options: ['Hızı o kadar büyüktü ki yerçekimi onu geri çeviremedi', 'Uzayda yerçekimi olmadığı için', 'Güneş onu kendine çekti', 'Kule onu fazla yukarı fırlattı'],
    why: ['Doğru. Yerçekimi onu yavaşlattı ama durduramadı.', 'Yerçekimi oradaydı; yolunu büktü ama yetmedi.', 'Bu deneyde yalnız Dünya’nın çekimi var.', 'Uydu yana fırlatıldı, yukarı değil.'],
    recap: 'Yerçekimi uyduyu hep kendine çeker. Hız çok büyükse çekim onu yavaşlatır ama geri döndüremez.'
  },
  orbit: {
    title: 'Neden?', stem: 'Uydu artık neden yere düşmüyor?',
    options: ['Hâlâ düşüyor, ama yer onun altından kıvrılıp kaçıyor', 'Bu yükseklikte yerçekimi yok', 'Uydunun motoru onu taşıyor', 'Havanın kaldırma kuvveti onu taşıyor'],
    why: ['Evet! Uydu sürekli düşer ama hep ıskalar.', `400 km’de yerçekimi yerdekinin %${Math.round(GRAVITY_LEFT * 100)}’u.`, 'Fırlattıktan sonra motor çalışmadı.', '400 km’de hava neredeyse yok.'],
    recap: 'Uydu sürekli Dünya’ya düşer. Ama yana o kadar hızlı gider ki, düştüğü kadar yer de altından kıvrılır. Buna yörünge denir.'
  },
  hold: {
    title: 'Neden?', stem: 'Yerçekimini kapatınca uydu dümdüz gitti. Uyduyu yörüngede tutan neydi?',
    options: ['Yerçekimi: uyduyu sürekli Dünya’ya doğru çekiyordu', 'Uydunun hızı tek başına', 'Uzayın soğukluğu', 'Uydunun güneş panelleri'],
    why: ['Doğru. Çekim olmayınca uydu dümdüz gider.', 'Hız tek başına uyduyu dümdüz götürür; az önce gördün.', 'Sıcaklık uydunun yolunu değiştirmez.', 'Paneller elektrik üretir, yolu değiştirmez.'],
    recap: 'Yerçekimi kapanınca uydu dümdüz uzaklaştı. Demek ki onu yörüngede tutan, sürekli Dünya’ya doğru çeken yerçekimiydi.'
  }
}

/**
 * Orbit experiment in the bright lab: the story, a hologram of the Earth on the bench, then the big Earth of the
 * orbit game with the tablet asking why after every shot.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createOrbitLabScene() {
  const group = new T.Group(), space = new T.Group(), ray = new T.Raycaster(), mouse = new T.Vector2(9, 9)
  const spot = new T.Vector3(), aim = new T.Vector3(), look = new T.Vector3()
  const stub = { position: new T.Vector3(), character: { root: new T.Object3D(), update() {} }, fade() {} }
  let ctx, can, hand, left, pad, chat, holo, game, quiz = null, fov = FOV, drag = null, turn = { x: 0, y: 0 }
  let diving = -1, shots = 0, stops = [], asked = new Set(), guess = 0, onHolo = null, outside = false, live = false
  const stoppable = promise => Promise.race([promise, new Promise((_, reject) => stops.push(reject))])
  const say = (text, mood = 'happy') => narrate(can, [{ text, mood }])
  // While Can teaches the topic, the camera circles the hologram like a film.
  let room, touring = false, tourMix = 0, tourTime = 0
  const tourAt = new T.Vector3(), tourLook = new T.Vector3()
  // Labster-like opening: the camera glides from the door to the bench while the wall screen shows the mission.
  const OPEN_FROM = new T.Vector3(-1.5, 1.85, 2.7), OPEN_WINDOW = new T.Vector3(3.6, 1.7, .1), OPEN_LOOK = new T.Vector3(-1.2, 1.7, -2.4), MISSION = { from: 'Uzay Ajansı · Haberleşme', title: 'Haberleşme uydusu', goal: 'Uydu 400 km yükseğe yana doğru fırlatılacak. Düşmeden Dünya’nın çevresinde dönmesi için gereken hızı bul.', facts: ['Yükseklik: 400 km', 'Yerçekimi: %89', 'Hedef: tam daire'], image: satellite }
  let opening = 1
  const stations = createStations()
  async function lesson() {
    touring = true
    tourTime = 0
    stations.enabled = false
    try { await stoppable(teach({ slides: ORBIT_LESSON, say })) } finally { touring = false; stations.enabled = true }
  }

  function build(kit) {
    room = createLabRoom(kit, { view: 'space' })
    const base = new T.Mesh(new T.CylinderGeometry(.12, .145, .04, 48), new T.MeshStandardMaterial({ color: 0x2b343f, roughness: .4, metalness: .4 }))
    base.position.set(HOLO.x, BENCH + .02, HOLO.z)
    const ring = new T.Mesh(new T.RingGeometry(.09, .105, 64).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: 0x2f9dff }))
    ring.position.set(HOLO.x, BENCH + .041, HOLO.z)
    holo = createEarth(.11, new T.Vector3(-.62, .5, .6))
    holo.group.position.copy(HOLO)
    hand = createHand(kit.hand)
    left = createHand(kit.hand, -1)
    for (const side of [hand, left]) side.wear(true, true)
    can = createCan()
    can.root.scale.setScalar(.42)
    can.root.position.set(1.02, 1.42, -.95)
    group.add(room.group, base, ring, holo.group, hand.group, left.group, can.root)
    space.add(createSpace())
    space.visible = false
  }

  // ---- Tablet -------------------------------------------------------------------------------
  function step(n) {
    pad.stage(n)
    pad.progress(n / STAGES.length)
  }
  async function ask(question) {
    quiz = question
    try {
      const order = question.open ? question.options.map((_, i) => i) : question.options.map((_, i) => i).sort(() => Math.random() - .5)
      const answer = await stoppable(pad.ask({
        ...question, options: order.map(i => question.options[i]), why: question.why && order.map(i => question.why[i]), correct: order.indexOf(0),
        onWrong: () => remind(ORBIT_LESSON, say)(question.recap)
      }))
      return order[answer]
    } finally { quiz = null }
  }
  /** Each kind of shot is asked about once. */
  async function why(kind) {
    if (asked.has(kind)) return
    asked.add(kind)
    await ask(WHY[kind])
  }
  const host = {
    card({ title, text, go, next, ask: predict }) {
      if (predict) {
        step(3)
        return ask({ title, stem: text, options: GUESSES, open: true }).then(i => { guess = i; pad.mission('Yerçekimini kapat', 'Uydunun yanında uçuyorsun. Hazır olunca “Yerçekimini kapat” düğmesine bas.'); game.ride(i) }, () => {})
      }
      pad.mission(title, text)
      if (go) stoppable(pad.choose(go)).then(() => { sfx('click'); next?.(); aimNote() }, () => {})
    },
    async after({ kind, good, perfect, round, speed }) {
      pad.record(++shots, `${speed.toLocaleString('tr', { maximumFractionDigits: 1 })} km/s`, kind === 'fall' ? 'Düştü' : kind === 'escape' ? 'Uzaya kaçtı' : perfect ? 'Tam daire' : 'Oval yörünge')
      if (!good) return why(kind === 'orbit' ? 'orbit' : kind)
      if (round === 0) {
        pad.tick()
        await why('orbit')
        step(2)
      }
      if (perfect) pad.tick()
    },
    done() {
      finish().catch(error => { if (error !== STOP) throw error })
    }
  }
  const aimNote = () => pad.mission('Hızı ayarla ve fırlat', 'Sürgüyü kaydır ya da oklara bas, sonra “Fırlat” düğmesine bas. Enter da fırlatır.', 'Yolcu uçağı saniyede 0,25 km gider. Uydu bunun 30 katı kadar hızlı olmalı.')

  function toSpace(on) {
    outside = on
    group.visible = !on
    space.visible = on
    ctx.scene.background = on ? null : new T.Color(0xc9ced3)
    pad.root.classList.toggle('down', on)
  }
  async function run() {
    room.show(drawBriefing(MISSION))
    await stoppable(inView())
    opening = 0
    asked = new Set()
    shots = 0
    step(0)
    pad.tasks([])
    // Defterim keeps the step: the student may go on from the launch console with the points and the table.
    const saved = pad.saved
    let back = false
    if (saved && !saved.done && saved.stage > 0 && saved.stage < STAGES.length) {
      pad.mission(`Tekrar hoş geldin, ${ctx.store.name || 'kaşif'}!`, `Geçen sefer “${STAGES[saved.stage]}” adımında kalmıştın. Puanın ve atışların defterinde duruyor; fırlatma konsolundan devam edebilirsin.`)
      back = await stoppable(pad.choose('Kaldığın yerden devam et', 'Baştan başla')) === 0
    }
    if (back) {
      pad.resume(saved)
      shots = saved.rows?.length ?? 0 // Rows are keyed by shot number; new shots come after the saved ones.
      guess = saved.guess ?? 2
    } else {
      pad.mission('Görev: haberleşme uydusu', STORY)
      say(`${ctx.store.name || 'Arkadaşım'}, bir uzay ajansı bizden yardım istiyor! Ama baştan söyleyeyim: uzayda yerçekimi yok. Uydu orada öylece durur.`, 'stubborn')
      await stoppable(pad.choose('Göreve başla'))
      pad.mission('Konuyu dinle', 'Can önce konuyu anlatıyor. İstersen “Geç” ile hemen başla.')
      await lesson()
      guess = await ask({ title: 'Önce tahmin et', stem: 'Uydu 400 km yukarıda olacak. Sence orada yerçekimi var mı?', options: ['Yok, uzayda yerçekimi yoktur', 'Var, yerdekine yakın', 'Var ama çok az'], open: true })
      save('orbit-lab', { guess })
    }
    pad.mission('Fırlatma konsolu', 'Masadaki Dünya hologramına tıkla ya da düğmeye bas. Fırlatma görüntüsü açılır.')
    await stoppable(new Promise(resolve => {
      onHolo = resolve
      pad.choose('Konsola geç').then(resolve)
    }))
    onHolo = null
    step(1)
    pad.tasks(['Uyduyu düşmeden döndür', 'Tam daire: hep 400 km yukarıda', 'Yerçekimini kapat ve izle', 'Bonus: Türksat’ı Türkiye’nin üstünde tut'])
    await dive()
    toSpace(true)
    game.start()
    hud.headline('400 km yukarıda', 'Fırlatma kulesi hazır')
    setTimeout(() => hud.headline(''), 2600)
  }
  async function finish() {
    pad.tick()
    await timelineWait(1.2)
    await why('hold')
    game.end()
    toSpace(false)
    step(4)
    say('Peki, yerçekimi oradaymış. Ama bir sorum var: astronotlar istasyonda neden süzülüyor?', 'thinking')
    await ask({
      title: 'Son soru', stem: 'Uzay istasyonu da 400 km yukarıda. Astronotlar içeride neden süzülüyor?',
      options: ['İstasyonla birlikte sürekli düşüyorlar, o yüzden ağırlık hissetmiyorlar', 'Orada yerçekimi olmadığı için', 'İstasyonun içinde hava olmadığı için', 'Özel giysileri onları havada tutuyor'],
      why: ['Evet! Hepsi aynı anda düştüğü için kimse yere bastırmaz.', `Yerçekimi orada yerdekinin %${Math.round(GRAVITY_LEFT * 100)}’u.`, 'İstasyonun içinde hava var.', 'İstasyonda giysisiz de süzülürler.'],
      recap: 'İstasyon da uydu gibi sürekli Dünya’ya düşer. Astronotlar da onunla birlikte düşer. Hepsi aynı anda düştüğü için ağırlık hissetmezler.'
    })
    const proof = await stoppable(convince({ pad, say, quiet: hush, ...PROOFS.orbit }))
    if (proof.convinced) {
      sfx('win')
      confetti()
    }
    await stoppable(new Promise(resolve => setTimeout(resolve, 600)))
    // Bonus: a satellite high enough turns with the Earth. The past ÖSYM question of the exam asks about it.
    const geo = geoMission(pad, say)
    stops.push(geo.stop)
    const height = await geo.done
    pad.record('Türksat', `${GEO.speed(height).toLocaleString('tr', { maximumFractionDigits: 2 })} km/s`, `Yerdurağan · ${height.toLocaleString('tr')} km`)
    pad.tick()
    await stoppable(examSection(pad, ask, TESTS.orbit, say))
    step(5)
    const tried = await stoppable(pad.home({
      title: 'Evde dene: ipe bağlı top', safe: 'Açık bir alanda, çevrende kimse ve kırılacak bir şey yokken yap. Yumuşak bir top kullan.',
      steps: ['Bir çorabın içine yumuşak bir top koy, ağzını iple bağla.', 'İpin ucundan tut ve topu yavaşça yanında çevir.', 'Top önündeyken ipi bırak.', 'Topun hangi yöne gittiğine dikkat et.'],
      ask: 'İpi bırakınca top nereye gitti? Uydunun hikayesinde ip neyin yerini tutuyor?'
    }))
    step(6)
    pad.finish()
    pad.sheet(`<h2>Görev tamam! Puanın %${pad.score}</h2><p>Uydu 7,7 km/s ile 400 km yukarıda dönüyor: hep düşüyor ama yere yetişemiyor. Tahminin “${['yerçekimi yok', 'yerdekine yakın', 'çok az'][guess]}” idi${guess === 1 ? ', kanıtladın' : '; deney onu değiştirdi'}. ${tried ? 'Gözlemin kaydedildi.' : 'Evde denemeyi unutma.'} Süren ${pad.time}.</p>`, [
      ['Yeniden dene', () => { pad.closeSheet(); start() }], ['Deneylere dön', () => ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
  }
  /** The camera dives into the hologram, a blue flash, and the big Earth opens. */
  function dive() {
    sfx('teleport')
    const flash = Object.assign(document.createElement('div'), { className: 'ol-flash' })
    document.body.append(flash)
    diving = 0
    return stoppable(new Promise(resolve => setTimeout(resolve, 1300))).finally(() => {
      diving = -1
      flash.classList.add('out')
      setTimeout(() => flash.remove(), 900)
    })
  }
  const timelineWait = seconds => stoppable(new Promise(resolve => setTimeout(resolve, seconds * 1000)))

  function start() {
    stop()
    pad.open()
    chat.reset()
    pad.held(null)
    hand.pose('relaxed')
    hand.goal.rest = true
    turn = { x: 0, y: 0 }
    toSpace(false)
    live = true
    run().catch(error => { if (error !== STOP) throw error })
  }
  function stop() {
    live = false
    onHolo = null
    for (const reject of stops) reject(STOP)
    stops = []
    if (game.active) game.end()
    hush()
  }
  /** "fırlat", "ikinci", "devam": the words do what a click does. */
  function command(text) {
    const words = fold(text), options = pad.root.querySelectorAll('.pd-options button:not(:disabled)')
    if (text.includes('?') || / (neden|niye|nasil|nedir|mi|mu|ne olur) /.test(words)) return null
    const index = [/ (a|birinci|ilk) /, / (b|ikinci) /, / (c|ucuncu) /, / (d|dorduncu) /].findIndex(pattern => pattern.test(words))
    const option = [...options].find(item => words.includes(fold(item.lastChild.textContent).trim())) ?? (index < 0 ? null : options[index])
    if (option) {
      option.click()
      return 'Seçtim.'
    }
    if (/ (firlat|kapat|devam|tamam|hazirim|basla) /.test(words)) {
      const button = pad.root.querySelector('.pd-row .pd-main, .pd-sheet:not([hidden]) .pd-main')
      if (button) button.click()
      else game.act()
      return 'Tamam!'
    }
    return null
  }

  // ---- Mouse --------------------------------------------------------------------------------
  const pointer = event => mouse.set(event.clientX / innerWidth * 2 - 1, 1 - event.clientY / innerHeight * 2)
  const pointerdown = event => { pointer(event); drag = { x: event.clientX, y: event.clientY, far: 0 } }
  function pointermove(event) {
    pointer(event)
    if (!drag || outside) return
    const dx = event.clientX - drag.x, dy = event.clientY - drag.y
    Object.assign(drag, { x: event.clientX, y: event.clientY, far: drag.far + Math.hypot(dx, dy) })
    if (drag.far < SAFE || pad.paused) return
    turn.x = clamp(turn.x + dx * .0044, -2.8, 2.8)
    turn.y = clamp(turn.y + dy * .0036, -.6, .6)
  }
  function pointerup(event) {
    const far = drag?.far ?? SAFE
    drag = null
    pointer(event)
    if (far >= SAFE || outside || opening < 1 || event.target !== ctx.renderer.domElement) return
    ray.setFromCamera(mouse, ctx.camera)
    if (onHolo && !stations.away && ray.ray.distanceToPoint(HOLO) < .16) return onHolo()
    stations.click(mouse, ctx.camera)
  }
  function listen(on) {
    const canvas = ctx.renderer.domElement, change = on ? 'addEventListener' : 'removeEventListener'
    canvas[change]('pointerdown', pointerdown)
    window[change]('pointermove', pointermove)
    window[change]('pointerup', pointerup)
    if (!on) canvas.style.cursor = ''
  }

  return {
    id: 'orbit-lab',
    async init(context) {
      ctx = context
      build(await loadKit())
      pad = createLabPad({
        journal: { id: 'orbit-lab', title: 'Uyduyu yörüngeye oturt' },
        stages: STAGES, theory: THEORY, columns: ['Hız', 'Sonuç'], empty: 'Henüz atış yok. Fırlattıkça burası dolar.',
        onPause: value => { if (value) hush() }, onHome: () => ctx.bus.emit('scene:goto', { to: 'hub' }),
        onSelect: () => game.active && game.act(), onStep() {}
      })
      chat = createAsk({
        root: pad.root, command, quiet: hush, say: text => say(text, 'thinking'),
        context: () => ({ step: 'Uyduyu yörüngeye oturt: ' + (outside ? 'fırlatma görüntüsünde' : 'laboratuvarda'), quiz })
      })
      game = createOrbitGame(ctx, stub, { leave() {}, host })
      space.add(game.group)
    },
    enter() {
      ctx.scene.add(group, space)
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
        chat.update()
        pad.update(dt)
        if (game.active) game.update(dt)
      }
      if (outside) return
      if (diving >= 0) {
        // Into the hologram: closer and narrower until the flash covers everything.
        diving = Math.min(1, diving + dt / 1.2)
        const t = diving * diving
        camera.position.lerpVectors(EYE, HOLO, t * .92)
        camera.fov = FOV - t * 28
        camera.updateProjectionMatrix()
        camera.lookAt(HOLO)
        holo.update(dt)
        holo.group.rotation.y += dt * (.3 + t * 3)
        document.querySelector('.ol-flash')?.style.setProperty('opacity', Math.max(0, (diving - .55) / .45))
        return
      }
      if (camera.fov !== FOV) {
        camera.fov = FOV
        camera.updateProjectionMatrix()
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
      if (tourMix > .002) {
        tourTime += dt
        const angle = Math.sin(tourTime * .22) * .85, ease = tourMix * tourMix * (3 - 2 * tourMix)
        tourAt.set(HOLO.x + Math.sin(angle) * .6, HOLO.y + .1 + Math.sin(tourTime * .5) * .04, HOLO.z + Math.cos(angle) * .6)
        camera.position.lerp(tourAt, ease)
        camera.lookAt(tourLook.copy(spot).lerp(HOLO, ease))
      }
      camera.updateMatrixWorld()
      if (hand.goal.rest) {
        hand.goal.turn = [0, .1, 0]
        hand.goal.at.set(.3, -.28 + Math.sin(time * 1.4) * .004, -.56).applyMatrix4(camera.matrixWorld)
      }
      left.goal.at.set(-.3, -.75, -.4).applyMatrix4(camera.matrixWorld)
      hand.update(dt, camera)
      left.update(dt, camera)
      holo.update(dt)
      holo.group.rotation.y += dt * .3
      holo.group.scale.setScalar(onHolo ? 1 + Math.sin(time * 4) * .04 : 1)
      can.root.position.y = 1.42 + Math.sin(time) * .01
      can.update(dt, camera.position)
      ray.setFromCamera(mouse, camera)
      ctx.renderer.domElement.style.cursor = (onHolo && ray.ray.distanceToPoint(HOLO) < .16) || stations.hover(mouse, camera) ? 'pointer' : 'grab'
    },
    exit() {
      stop()
      room.show(null)
      listen(false)
      stations.unmount()
      pad.close()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      ctx.scene.background = new T.Color(0xc9ced3)
      group.removeFromParent()
      space.removeFromParent()
    },
    dispose() {
      pad.dispose()
      game.dispose()
      disposeTree(group)
      disposeTree(space)
    }
  }
}
