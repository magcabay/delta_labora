import * as T from 'three'
import picture from '../assets/choose-photosynthesis.webp'
import { confetti } from '../core/confetti.js'
import { sfx } from '../core/sfx.js'
import { TOPICS } from '../teacher/concepts.js'
import { createAquarium } from './aquarium.js'
import { createBench } from './bench.js'
import { STOPS, bubbles, light } from './leaf.js'
import { LEAF_LESSON } from './lessons.js'
import './photosynthesis.css'

const PLACE = { x: .1, z: -.2 }, VIEW = { at: new T.Vector3(.26, 1.0, -.14), fov: 36 }, CLOSE = { at: new T.Vector3(.23, 1.0, -.2), fov: 28 }
const NARROW = { at: new T.Vector3(.2, .89, -.2), fov: 42 } // In a narrow window the plant has to stay between the words of Can and the tablet.
const SHINE = .35 // Same as in core/app.js
const MINUTE = 4 // Seconds that show one minute
const LAST = STOPS.length - 1, GUESSES = ['Hep artar, sınırı yok', 'Artar, bir yerde durur', 'Hiç değişmez', 'Azalır']
const PLAIN = '#0070d1', SODA = '#0d7a45'
const THEORY = `<h3>Fotosentez</h3><p>Karbondioksit + su + ışık → besin (glikoz) + oksijen</p>
  <h3>Sınırlayan etken</h3><p>Hızı, o anda en az olan şey belirler. Ötekini artırmak işe yaramaz.</p>
  <h3>Işık ve uzaklık</h3><p>Uzaklık yarıya inince ışık dört katına çıkar.</p>
  <p class="pd-small">Kabarcık sayıları örnek bir modeldir. Gerçek bitkide sayı; türe, sıcaklığa ve suya göre değişir.</p>`

/** Light against bubbles, drawn while the student measures. */
function chart(plain, soda) {
  const x = i => 34 + i * 62, y = count => 92 - count * .9
  const line = (values, color) => {
    const points = STOPS.map((_, i) => values[i] === undefined ? null : [x(i), y(values[i])]).filter(Boolean)
    return `<polyline points="${points.join(' ')}" fill="none" stroke="${color}" stroke-width="3"/>${points.map(([a, b]) => `<circle cx="${a}" cy="${b}" r="5" fill="${color}"/>`).join('')}`
  }
  return `<svg viewBox="0 0 310 126" role="img" aria-label="Işık arttıkça dakikadaki kabarcık sayısı"><path d="M18 14V92H300" fill="none" stroke="#9fb2c6" stroke-width="2"/>
    ${STOPS.map((stop, i) => `<text x="${x(i)}" y="107">${Math.round(light(stop))}×</text>`).join('')}<text x="158" y="123">ışık</text><text x="24" y="14" class="up">kabarcık</text>
    ${line(plain, PLAIN)}${line(soda, SODA)}</svg>`
}

/** A water plant under a lamp: more light means more oxygen, until the carbon dioxide runs short. */
export function createPhotosynthesisScene() {
  let world, at = 0, soda = false, dim = 1, dark = 1, carried = null, popped = 0, look = VIEW
  const found = { plain: [], soda: [] }

  function build(bench) {
    world = createAquarium()
    world.group.position.set(PLACE.x, bench.BENCH + .004, PLACE.z)
    bench.group.add(world.group)
    bench.thing('plant', world.plant, 'Su bitkisi', .06, { how: 'Beyaz tabaktaki su bitkisine tıkla. Onu bardağa koyacağız.' })
    bench.thing('lamp', world.lamp, 'Lamba', .16, { how: 'Cetvelin üstündeki lambaya tıkla.' })
    bench.thing('bowl', world.bowl, 'Karbonat', .06, { how: 'Karbonat kabına tıkla. Bir kaşığını suya dökeceğiz.' })
  }
  function start() {
    world.reset()
    at = 0
    soda = false
    dark = dim = 1
    found.plain.length = found.soda.length = 0
  }
  /** The things live in the model's own space; the hand works in the room. */
  const room = spot => spot.clone().add(world.group.position)
  async function take(bench, object, name, grip) {
    const { hand, pad, reach, timeline } = bench, { x, y, z } = room(object.position).add(grip)
    hand.pose('flat')
    await reach(x + .03, y + .12, z + .04, .45)
    await reach(x + .02, y + .04, z + .02, .3)
    hand.pose('pinch')
    sfx('take')
    pad.held(name)
    await timeline.wait(.15)
    carried = { object, from: object.position.clone().sub(hand.goal.at) }
  }
  function release(bench) {
    carried = null
    bench.pad.held(null)
    bench.hand.pose('relaxed')
    bench.hand.goal.rest = true
  }
  async function plantIt(bench) {
    const { plant, inside } = world, { reach, timeline } = bench
    await take(bench, plant, 'Su bitkisi', new T.Vector3(-.05, 0, 0))
    const over = room(inside)
    await Promise.all([reach(over.x + .05, over.y + .3, over.z + .05, .7), timeline.tween(.6, t => { plant.rotation.z = (1 - t) * Math.PI / 2 })])
    carried = null
    const from = plant.position.clone(), above = inside.clone().setY(.22)
    await timeline.tween(.35, t => plant.position.lerpVectors(from, above, t))
    sfx('water')
    await timeline.tween(.6, t => plant.position.lerpVectors(above, inside, t))
    release(bench)
  }
  async function touchLamp(bench, on) {
    const { x, y, z } = room(world.lamp.position)
    bench.hand.pose('flat')
    await bench.reach(x + .06, y + .2, z + .06, .5)
    await bench.reach(x + .04, y + .15, z + .03, .25)
    sfx('click')
    world.on = on
    release(bench)
  }
  async function pourSoda(bench) {
    const { bowl, homes } = world, { reach, timeline } = bench
    await take(bench, bowl, 'Karbonat', new T.Vector3(.03, .01, 0))
    const over = room(new T.Vector3(.1, .27, .02))
    await reach(over.x, over.y, over.z, .8)
    sfx('water')
    await timeline.tween(1.5, t => {
      bowl.rotation.z = Math.min(1, t * 3) * 1.1
      world.pour(t)
    }, t => t)
    carried = null
    const from = bowl.position.clone()
    release(bench)
    await timeline.tween(.6, t => {
      bowl.position.lerpVectors(from, homes.bowl, t).y += Math.sin(t * Math.PI) * .05
      bowl.rotation.z = 1.1 * (1 - t)
    })
  }

  /** The first minute is counted by eye: the student presses for every bubble, and the counter checks. */
  function byEye(bench, box) {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'leaf-tap', innerHTML: 'Kabarcık! <kbd>Boşluk</kbd>' })
    let own = 0
    bench.say('İlk dakikayı gözünle sen say: her kabarcıkta düğmeye bas.')
    const tap = () => {
      own++
      button.firstChild.data = `Kabarcık! ${own} `
    }
    const key = event => {
      if (event.code !== 'Space' || event.repeat || event.target.matches('textarea, input:not([type="range"])')) return
      event.preventDefault()
      event.stopPropagation() // Space also folds the tablet.
      tap()
    }
    button.onpointerdown = tap
    window.addEventListener('keydown', key, true)
    box.querySelector('.leaf-count').after(button)
    button.scrollIntoView({ block: 'center' })
    return {
      get own() { return own },
      end() {
        window.removeEventListener('keydown', key, true)
        button.remove()
      }
    }
  }
  const flow = () => { world.rate = bubbles(STOPS[at], { soda, on: world.on }) / MINUTE }
  /** One minute in four seconds. Every bubble that leaves the plant is counted. */
  async function countMinute(bench, show, seconds = MINUTE) {
    const goal = bubbles(STOPS[at], { soda, on: world.on })
    let seen = 0
    world.rate = 0
    show(0)
    await bench.timeline.tween(seconds, t => {
      for (; seen < Math.floor(goal * t + 1e-6); seen++) {
        world.emit()
        if (performance.now() - popped < 90) continue
        sfx('bubble')
        popped = performance.now()
      }
      show(seen)
    }, t => t)
    flow()
    return goal
  }
  /** The student moves the lamp and counts until every needed place is measured. */
  async function measure(bench, need) {
    const { pad, say, timeline, stoppable } = bench, box = document.createElement('div'), list = soda ? found.soda : found.plain, left = new Set(need)
    box.className = 'leaf'
    box.innerHTML = `<label>Lambanın uzaklığı <b></b><input type="range" min="0" max="${LAST}" step="1" aria-label="Lambayı yaklaştır"></label><p class="leaf-count"><b>–</b>kabarcık / dakika</p><div class="leaf-chart"></div>`
    pad.root.querySelector('[data-page="mission"] h2 + p').after(box)
    const input = box.querySelector('input'), name = box.querySelector('label b'), count = box.querySelector('.leaf-count b')
    const tasks = () => {
      pad.tasks([`${need.map(i => STOPS[i]).join(', ')} cm’de say (${need.length - left.size}/${need.length})`])
      if (!left.size) pad.tick()
    }
    const draw = () => { box.querySelector('.leaf-chart').innerHTML = chart(found.plain, found.soda) }
    const move = () => {
      at = +input.value
      world.goal = STOPS[at] / 100
      name.textContent = `${STOPS[at]} cm`
      count.textContent = list[at] ?? '–'
      flow()
    }
    input.value = at
    input.oninput = move
    move()
    // The lamp itself can be pulled along the ruler; it snaps to the nearest stop.
    const nearest = cm => STOPS.reduce((best, stop, i) => Math.abs(stop - cm) < Math.abs(STOPS[best] - cm) ? i : best, 0)
    bench.slide = {
      object: world.lamp,
      move(x) {
        const stop = nearest((x - .02 - world.group.position.x) * 100)
        if (input.disabled || stop === at) return
        input.value = stop
        sfx('click')
        move()
      }
    }
    draw()
    tasks()
    while (left.size) {
      const pressed = stoppable(pad.choose('1 dakika say')), tell = () => {
        const next = [...left][0]
        return at === next ? '“1 dakika say” düğmesine bas.' : `Lambayı ${STOPS[next]} cm’ye çek, sonra “1 dakika say” düğmesine bas.`
      }
      bench.help(tell, tell)
      await pressed
      pad.root.querySelector('.pd-row').remove()
      input.disabled = true
      await timeline.wait(.4)
      const first = !soda && !list.some(value => value !== undefined), eye = first && byEye(bench, box)
      try {
        if (eye) count.textContent = '?'
        list[at] = await countMinute(bench, n => { if (!eye) count.textContent = n }, first ? MINUTE * 2 : MINUTE)
      } finally { eye && eye.end() }
      count.textContent = list[at]
      if (eye?.own) say(eye.own === list[at] ? `${eye.own} saydın, sayaç da ${list[at]} gördü. Tam isabet! Hızlanınca sayacı kullanacağız.` : `Sen ${eye.own} saydın, sayaç ${list[at]} gördü. Gözle sayarken hata olur; bu yüzden sayaç kullanacağız.`)
      left.delete(at)
      pad.record(`${STOPS[at]} cm`, `${STOPS[at]} cm`, `${Math.round(light(STOPS[at]))}×`, found.plain[at] ?? '–', found.soda[at] ?? '–')
      sfx('take')
      draw()
      tasks()
      input.disabled = !left.size
    }
    bench.slide = null
    await timeline.wait(.5)
  }

  async function run(bench) {
    look = VIEW
    const { pad, say, ask, step, stoppable, timeline, pick } = bench, name = bench.ctx.store.name || 'Arkadaşım'
    step(0)
    const saved = await bench.comeBack(), from = saved?.stage ?? 0
    // An old page may have no guess: then the end does not mention it.
    let guess = saved ? saved.guess ?? GUESSES.indexOf(saved.hypothesis) : -1, idea = saved?.idea
    if (from > 1) {
      world.plant.position.copy(world.inside)
      world.plant.rotation.z = 0
      look = CLOSE
      if (from < 6) {
        world.on = true
        dark = .45
      }
    }
    // The model always gives the same numbers, so the old counts come back by themselves.
    if (from > 2) {
      found.plain.push(...STOPS.map(stop => bubbles(stop)))
      at = LAST
      world.goal = STOPS[at] / 100
    }
    if (from > 4) {
      soda = true
      world.pour(1)
      found.soda[LAST] = bubbles(STOPS[LAST], { soda })
      found.soda[0] = bubbles(STOPS[0], { soda })
    }
    flow()
    const { plain } = found

    if (from < 1) {
      pad.mission('Görev: en güçlü lamba şart mı?', 'Bir akvaryumcu, bitkiler daha çok oksijen üretsin diye en güçlü lambayı alacak. Parasını harcamadan önce ışığın ne kadar işe yaradığını sen ölçeceksin.')
      say(`${name}, akvaryumcu bizden haber bekliyor. Işık arttıkça bitki ne yapıyor, birlikte ölçelim.`)
      await stoppable(pad.choose('Göreve başla'))
      pad.mission('Konuyu dinle', 'Can önce konuyu anlatıyor. İstersen “Geç” ile hemen başla.')
      await bench.lesson()
      say('Bence cevap belli: ışığı yaklaştırdıkça bitki hep hızlanır, sınırı yok!', 'happy')
      guess = await ask({ title: 'Önce tahmin et', stem: 'Lambayı bitkiye adım adım yaklaştırırsak dakikadaki kabarcık sayısı ne olur?', options: GUESSES, open: true })
      bench.keep({ guess })
    }

    if (from < 2) {
      step(1)
      pad.mission('Düzeneği kur', 'Önce su bitkisini bardağa koy, sonra lambayı yak.', 'Bitki beyaz tabakta, lamba cetvelin üstünde.')
      pad.tasks(['Su bitkisini suya koy', 'Lambayı yak'])
      await pick('plant')
      await plantIt(bench)
      pad.tick()
      await pick('lamp')
      await touchLamp(bench, true)
      dark = .45
      look = CLOSE
      flow()
      pad.tick()
      say('Bak, sapların ucundan kabarcıklar çıkıyor!', 'happy')
      await timeline.wait(1)
      await ask({
        title: 'Hangi gaz?', stem: 'Işık yanınca bitkiden kabarcık çıkmaya başladı. Kabarcıklarda fotosentezin ürettiği hangi gaz var?',
        options: ['Oksijen', 'Karbondioksit', 'Su buharı', 'Azot'],
        why: ['Evet. Fotosentezde besin yapılırken oksijen açığa çıkar.', 'Fotosentez karbondioksiti kullanır, çıkarmaz.', 'Su kaynamıyor; kabarcık ışıkla başladı.', 'Bitki ışıkla azot üretmez.'],
        recap: 'Fotosentezin iki ürünü var: biri bitkide kalan besin, öteki havaya ve suya çıkan gaz. Balıklar da bu gazı solur.'
      })
    }

    if (from < 3) {
      step(2)
      pad.mission('Yaklaştır ve say', 'Lambayı cetvelde sürükle, sonra say. Her durakta ışık iki katına çıkar.', 'Yalnız lambanın yerini değiştiriyoruz. Su, bitki ve sıcaklık aynı kalıyor; LED lamba suyu ısıtmıyor.')
      await measure(bench, STOPS.map((_, i) => i))
      say(`${plain[0]}, ${plain[1]}, ${plain[2]}… Sonra ${plain[3]} ve yine ${plain[4]}. Lamba mı bozuldu?`, 'thinking')
      await stoppable(pad.choose('Grafiğe baktım'))
    }

    if (from < 4) {
      step(3)
      await ask({
        title: 'Artış neden durdu?', stem: `14 cm’den 10 cm’ye gelince ışık iki katına çıktı, ama kabarcık sayısı ${plain[4]} olarak kaldı. En iyi açıklama hangisi?`,
        options: ['Işık yetti; artık başka bir şey eksik', 'Lamba artık daha az ışık veriyor', 'Bitki yoruldu', 'Bitki fotosentezi kapattı'],
        why: ['Evet. Işık artık sınır değil. Eksik olanı bulmak için onu ekleyip deneyeceğiz.', 'Lamba yaklaştı, bitkiye düşen ışık arttı.', 'Yorulsaydı sayı düşerdi; aynı kaldı.', 'Kapansaydı kabarcık çıkmazdı.'],
        recap: 'Sandviç yapıyorsun: 20 dilim ekmeğin var ama yalnız 3 dilim peynirin. Daha çok ekmek almak sandviç sayısını artırır mı?'
      })
    }

    if (from < 5) {
      step(4)
      idea = await ask({ title: 'Önce tahmin et', stem: 'Suya bir kaşık karbonat koyacağız. Karbonat suda karbondioksit kaynağı olur. Lamba 10 cm’de kalırsa ne olur?', options: ['Kabarcık artar', 'Aynı kalır', 'Azalır'], open: true })
      bench.keep({ idea })
      at = LAST
      world.goal = STOPS[at] / 100
      flow()
      pad.mission('Karbonatı ekle', 'Karbonat kabına tıkla. Lamba 10 cm’de kalıyor: bu kez yalnız karbondioksiti değiştiriyoruz.')
      pad.tasks(['Karbonatı suya dök'])
      await pick('bowl')
      await pourSoda(bench)
      soda = true
      flow()
      pad.tick()
      say('Vay! Kabarcıklar coştu!', 'surprised')
      await timeline.wait(.8)
      pad.mission('Yeniden say', 'Önce 10 cm’de, sonra en uzakta, 40 cm’de say.', 'Yeşil çizgi karbonatlı su, mavi çizgi normal su.')
      await measure(bench, [LAST, 0])
      await ask({
        title: 'Neden?', stem: `Kabarcık 10 cm’de ${plain[LAST]} iken karbonatla ${found.soda[LAST]} oldu. 40 cm’de ise ${found.soda[0]} olarak kaldı. Neden?`,
        options: ['Yakında karbondioksit, uzakta ışık azdı', 'Karbonat yalnız sıcak suda çalışır', 'Karbonat uzakta suya karışmadı', 'Uzakta bitki solunum yapmıyor'],
        why: ['Doğru. Hızı o anda en az olan şey belirler.', 'Suyun sıcaklığı hiç değişmedi.', 'Bardak aynı bardak; karbonat iki ölçümde de suyun içinde.', 'Bitki her zaman solunum yapar.'],
        recap: 'Yine sandviç: ekmek çokken peynir eklemek işe yarar. Ekmek azken peynir eklemek hiçbir şeyi değiştirmez.'
      })
    }

    if (from < 6) {
      step(5)
      pad.mission('Karanlıkta ne olur?', 'Lambaya tıkla ve söndür.')
      pad.tasks(['Lambayı söndür'])
      await pick('lamp')
      await touchLamp(bench, false)
      dark = .1
      flow()
      pad.tick()
      await timeline.wait(1.2)
      say('Kabarcıklar durdu. Bitki uyudu galiba, hiçbir şey yapmıyor!', 'thinking')
      await ask({
        title: 'Bitki karanlıkta ne yapar?', stem: 'Işık yok, kabarcık sayısı 0. Bitkinin içinde ne oluyor?',
        options: ['Fotosentez durur, solunum sürer', 'Hem fotosentez hem solunum durur', 'Solunum ilk kez şimdi başlar', 'Fotosentez sürer ama kabarcık görünmez'],
        why: ['Doğru. Bitki gece de gündüz de solunum yapar: oksijen alır, karbondioksit verir.', 'Solunum dursaydı hücreler enerjisiz kalırdı.', 'Solunum ışıkta da vardı; fotosentez daha hızlı olduğu için fark etmedin.', 'Işık olmadan fotosentez yürümez.'],
        recap: 'Sen uyurken de nefes alırsın, çünkü hücrelerin durmadan enerji ister. Bitkinin hücreleri de canlıdır.'
      })
      dark = 1
    }

    step(6)
    await bench.exam(TOPICS.photosynthesis)
    confetti()
    const tried = await stoppable(pad.home({
      title: 'Evde dene: ıspanak ve güneş', safe: 'Cam bardakları bir yetişkinle hazırla. Deney suyunu içme, sonra ellerini yıka.',
      steps: ['İki bardağa aynı musluk suyunu doldur. İkisine de bir çay kaşığı karbonat karıştır.', 'Her birine bir taze ıspanak yaprağı batır.', 'Birini güneşli pencereye, ötekini karanlık dolaba koy.', 'Bir saat sonra yapraklardaki küçük kabarcıkları karşılaştır. Sudaki hava da kabarcık yapabilir; ikinci bardak bunun için var.'],
      ask: 'Hangi yaprakta daha çok kabarcık vardı? Neden?'
    }))

    step(7)
    const result = {
      experimentId: TOPICS.photosynthesis, planet: 'earth', g: 9.81,
      measurements: { farBubbles: plain[0], nearBubbles: plain[LAST], sodaBubbles: found.soda[LAST], darkBubbles: bubbles(STOPS[LAST], { soda, on: false }) }, graphData: []
    }
    pad.finish()
    bench.ctx.bus.emit('experiment:done', result)
    say('Ben hâlâ ışığın sınırı yok diyorum. Beni ikna edebilir misin?', 'thinking')
    pad.sheet(`<h2>Akvaryumcuya haber ver! Puanın %${pad.score}</h2><p>Güçlü lamba tek başına yetmiyor: ışık 16 katına çıktı, kabarcık sayısı ${plain[LAST]} olunca durdu. Karbondioksit gelince ${found.soda[LAST]} oldu. ${guess < 0 ? '' : `İlk tahminin “${GUESSES[guess]}” idi${guess === 1 ? ', kanıtladın' : '; ölçümün onu değiştirdi'}. `}${idea === 0 ? 'Karbonatı da doğru tahmin ettin. ' : ''}${tried ? 'Gözlemin kaydedildi.' : 'Evde denemeyi unutma.'} Süren ${pad.time}.</p>${pad.table}`, [
      ['Can’ı ikna et', () => bench.ctx.bus.emit('teacher:open', { experimentId: result.experimentId, result })],
      ['Tekrar yap', bench.restart], ['Deneylere dön', () => bench.ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
  }

  return createBench({
    id: 'plant-lab', title: 'Işığın sınırını bul', stages: ['Tahmin', 'Kur', 'Ölç', 'Neden', 'Karbonat', 'Karanlık', 'Sınav'], theory: THEORY, slides: LEAF_LESSON,
    mission: { from: 'Mahalle akvaryumcusu', title: 'En güçlü lamba şart mı?', goal: 'Bitkiler daha çok oksijen üretsin diye en güçlü lamba alınacak. Işığın ne kadar işe yaradığını ölç.', facts: ['Uzaklık: 40–10 cm', 'Ölçü: kabarcık', 'Sabit: su, bitki'], image: picture },
    columns: ['Uzaklık', 'Işık', 'Normal su', 'Karbonatlı'], empty: 'Henüz sayım yok. “Ölç” adımında dolar.',
    where: () => 'Fotosentez: lamba yaklaştıkça su bitkisinden çıkan oksijen kabarcıklarını sayma',
    build, start, run,
    stop(bench) {
      carried = null
      bench.ctx.scene.environmentIntensity = SHINE
    },
    update(bench, dt, time) {
      dim += (dark - dim) * (1 - Math.exp(-2.5 * dt))
      bench.room.light = dim
      bench.view = innerWidth / innerHeight < 1.25 ? NARROW : look
      bench.ctx.scene.environmentIntensity = SHINE * dim // The reflections get dark with the lamps.
      if (bench.pad.paused) return
      world.update(dt, time)
      if (carried) carried.object.position.copy(bench.hand.root.position).add(carried.from)
    }
  })
}
