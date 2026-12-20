import * as T from 'three'
import picture from '../assets/choose-biodiversity.webp'
import { confetti } from '../core/confetti.js'
import { sfx } from '../core/sfx.js'
import { TOPICS } from '../teacher/concepts.js'
import { createBench } from './bench.js'
import { createDiorama, createTrap } from './diorama.js'
import './eyepiece.css'
import { SURVEY_LESSON } from './lessons.js'
import { REGIONS, SPECIES, diversity, meet, richness, total } from './survey.js'

const KEYS = Object.keys(REGIONS), PLACE = { x: .34, z: -.16 }, WIDE = { at: new T.Vector3(.2, 1.03, -.16), fov: 36 }, NARROW = { at: new T.Vector3(PLACE.x, .8, -.16), fov: 70 }
const THEORY = `<h3>Çeşitlilik iki parçadır</h3><ul><li><b>Zenginlik:</b> kaç farklı tür var?</li><li><b>Denge:</b> canlılar türlere ne kadar eşit dağılmış?</li></ul>
  <h3>Çeşitlilik indeksi</h3><p>Rastgele seçilen iki canlının farklı türden olma olasılığı: 1 − Σp². p, türün payıdır.</p>
  <p class="pd-small">Astakos IV, üç canlısı ve sayılar kurgudur. Yöntem ve hesap gerçektir.</p>`
const ANGLE = Math.PI * .25 // The traps look from the back corner over their region.
const SHINE = .35 // Same as in core/app.js
const PLACES = ['Ova', 'Yamaç', 'Orman', 'Üçü eşit']
const percent = value => '%' + Math.round(value * 100)

/** On a phone all three regions have to fit above the tablet. */
const whole = () => innerWidth / innerHeight < 1.25 ? NARROW : WIDE

/** Camera traps on three regions of a fictional planet: the same total can hide a very different diversity. */
export function createBiodiversityScene() {
  let world, flash, dim = 1, dark = 1, carried = null
  const traps = {}, lamps = [], spot = new T.Vector3()

  function build(bench) {
    world = createDiorama()
    world.group.position.set(PLACE.x, bench.BENCH + .004, PLACE.z)
    bench.group.add(world.group)
    flash = new T.PointLight(0xffffff, 0, .9, 2)
    bench.group.add(flash)
    KEYS.forEach((key, i) => {
      const { trap, led } = createTrap()
      lamps.push(led)
      trap.home = new T.Vector3(PLACE.x + .2 + i * .06, bench.BENCH + .008, PLACE.z + .2)
      traps[key] = trap
      bench.group.add(trap)
      bench.thing(key, world.tiles[key], REGIONS[key].name, .13, { how: `${REGIONS[key].name} bölgesine tıkla. Fotokapanı oraya koyacağız.` })
      world.animals(key).forEach(({ object }, n) => bench.thing(key + n, object, 'Canlı', .04, { crowded: true }))
    })
  }
  function start() {
    world.reset()
    dark = dim = 1
    for (const trap of Object.values(traps)) {
      trap.position.copy(trap.home)
      trap.rotation.y = -.25
    }
  }
  async function place(bench, key) {
    const { hand, pad, reach, timeline } = bench, trap = traps[key], { x, y, z } = trap.position
    hand.pose('flat')
    await reach(x + .03, y + .12, z + .05, .45)
    await reach(x + .02, y + .05, z + .02, .3)
    hand.pose('pinch')
    sfx('take')
    pad.held('Fotokapan')
    await timeline.wait(.15)
    carried = { trap, from: trap.position.clone().sub(hand.goal.at) }
    const goal = world.stand(key, spot).clone()
    await reach(goal.x + .02, goal.y + .16, goal.z + .04, .5)
    await reach(goal.x + .02, goal.y + .05, goal.z + .02, .35)
    carried = null
    const from = trap.position.clone()
    await timeline.tween(.2, t => {
      trap.position.lerpVectors(from, goal, t)
      trap.rotation.y = -.25 + t * (ANGLE + .25)
    })
    sfx('land')
    pad.held(null)
    hand.pose('relaxed')
    hand.goal.rest = true
  }
  const under = (pad, node) => pad.root.querySelector('[data-page="mission"] h2 + p').after(node)
  const bars = (rows, most) => `<div class="eye-bars">${rows.map(([name, value, text, tint]) => `<div style="--tint:${tint};--share:${value / most}"><span>${name}</span><i></i><b>${text}</b></div>`).join('')}</div>`
  /** The trap of a region takes a photo. */
  function snap(key) {
    flash.position.copy(world.stand(key, spot)).add(flash.up.clone().multiplyScalar(.06))
    flash.position.z += .03
    flash.intensity = .16
    sfx('click')
  }
  /** Closer to one region; a narrow screen needs a wider look. */
  const closer = (x, y, fov) => innerWidth < 900 ? { at: new T.Vector3(x, y - .08, PLACE.z), fov: fov * 1.7 } : { at: new T.Vector3(x - .055, y, PLACE.z), fov }
  async function night(bench, on) {
    dark = on ? .22 : 1
    world.night = on
    await bench.timeline.wait(on ? 1.1 : .8)
    if (on) for (const key of KEYS) {
      snap(key)
      await bench.timeline.wait(.35)
    }
  }
  /** Puts the model as it is at the start of a later step. */
  function prepare(stage) {
    if (stage < 2) return
    for (const key of KEYS) {
      traps[key].position.copy(world.stand(key, spot))
      traps[key].rotation.y = ANGLE
    }
    if (stage < 3) return
    dark = .22
    world.night = true
  }
  /** The two-way key: every answer halves the list until one name is left. */
  async function identify(bench) {
    const { ask, pad, say, timeline } = bench
    const key = (title, stem, options, right, recap) => ask({ title, stem, options: right ? [...options].reverse() : options, why: ['Evet, anahtarın bu kolundan gidiyoruz.', 'Bir daha bak: canlı yavaşça dönüyor.'], recap })
    bench.view = closer(PLACE.x, 1.15, 27)
    say('Kapan bir şey çekmiş! Adını ezberden söyleme, anahtarı izle.', 'surprised')
    for (const [species, wing, leg] of [['pulkanat', 0], ['tombik', 1, 0], ['uzunbacak', 1, 1]]) {
      world.look(species)
      await key('Tanı anahtarı · 1', 'Fotoğraftaki canlıya bak. Kanadı var mı?', ['Kanadı var', 'Kanadı yok'], wing, 'Anahtarda her soru listeyi ikiye böler. Önce gövdenin yanlarına bak: geniş, ince bir zar görüyor musun?')
      if (leg !== undefined) await key('Tanı anahtarı · 2', 'Kanatsız. Bacakları nasıl?', ['Altı kısa bacağı var', 'Dört uzun bacağı var'], leg, 'Anahtarın ikinci sorusu bacaklar. Gövdenin altına bak ve say: gövde yere yakın mı, yüksekte mi?')
      pad.mission(`Bu bir ${SPECIES[species].name}!`, species === 'uzunbacak' ? 'Üç türü de tanıdın.' : 'Anahtar tek bir ada indi. Sıradaki fotoğraf geliyor.')
      sfx('take')
      await timeline.wait(1)
    }
    world.look(null)
    bench.view = whole()
  }
  /** The student looks for one animal of every species; a species that was found lights up and the trap gives its number. */
  async function search(bench, key) {
    const { pad, timeline } = bench, { name, counts } = REGIONS[key], crowd = world.animals(key), box = document.createElement('div'), found = new Set()
    const there = Object.keys(SPECIES).filter(species => counts[species]), ids = crowd.map((_, n) => key + n)
    let note = '', helped = false, misses = 0
    const draw = () => {
      box.innerHTML = bars(Object.entries(SPECIES).map(([id, { name, color }]) => [found.has(id) ? name : '?', found.has(id) ? counts[id] : 0, found.has(id) ? counts[id] : '', color]), 20) + `<p class="eye-note" role="status">${note}</p>`
    }
    function take(species) {
      found.add(species)
      world.lit = [...found].map(one => key + ':' + one)
      note = `${SPECIES[species].name}: kapanın kaydında ${counts[species]} tane.`
      snap(key)
      sfx('take')
      draw()
    }
    bench.view = closer(PLACE.x + world.tiles[key].position.x, .985, 16.5)
    while (found.size < there.length) {
      pad.mission('Türleri say: ' + name, 'Her türden bir canlı bul ve tıkla. Başka tür kalmadıysa düğmeye bas.')
      under(pad, box)
      draw()
      const none = bench.stoppable(pad.choose('Başka tür yok'))
      document.activeElement?.blur() // Enter takes the animal that the arrow keys chose.
      const tell = () => {
        const left = there.filter(species => !found.has(species))
        if (!left.length) return `${name} bölgesinde başka tür kalmadı. “Başka tür yok” düğmesine bas.`
        world.lit = left.map(one => key + ':' + one)
        return 'Parlayıp zıplayan canlılardan birine tıkla: onu daha saymadın.'
      }
      // The crowd has no names to point at, so this takes the place of the sentence of pick.
      const animal = () => {
        const picked = bench.pick(...ids)
        bench.help(tell, tell)
        return picked
      }
      let answer
      while (found.size < Object.keys(SPECIES).length && typeof (answer = await Promise.race([none, animal()])) === 'string') {
        const { species } = crowd[answer.slice(key.length)]
        if (!found.has(species)) take(species)
        else {
          note = `Bu da ${SPECIES[species].name}. Onu saydık, farklı birini ara.`
          if (++misses === 2) bench.say(tell(), 'thinking')
          draw()
        }
      }
      bench.unpick()
      const missing = there.filter(species => !found.has(species))
      if (!missing.length) break
      if (helped) missing.forEach(take)
      else {
        helped = true
        note = 'Bir tür daha var. Parlayıp zıplayan canlıya bak.'
        world.lit = missing.map(one => key + ':' + one)
      }
    }
    if (there.length < Object.keys(SPECIES).length) {
      note = `Doğru: ${name} kapanında yalnız ${there.length} tür var.`
      draw()
    }
    pad.record(name, name, ...Object.values(counts), total(counts))
    await timeline.wait(1)
    world.lit = []
  }
  async function count(bench) {
    for (const key of KEYS) await search(bench, key)
    bench.view = whole()
    bench.pad.mission('Türleri say', 'Üç kapanın bütün kaydı:')
    const box = document.createElement('div')
    under(bench.pad, box)
    box.innerHTML = KEYS.map(key => `<h3>${REGIONS[key].name}</h3>` + bars(Object.entries(SPECIES).map(([id, { name, color }]) => [name, REGIONS[key].counts[id], REGIONS[key].counts[id], color]), 20)).join('')
    sfx('win')
  }
  /** Two animals with closed eyes, again and again: how often they differ is the index. */
  async function pairs(bench, help) {
    const { pad, stoppable, timeline } = bench, box = document.createElement('div'), tally = Object.fromEntries(KEYS.map(key => [key, 0]))
    let drawn = 0
    const dot = species => `<i style="background:${SPECIES[species].color}" title="${SPECIES[species].name}"></i>`
    function draw(times) {
      const last = {}
      for (; drawn < times; drawn++) for (const key of KEYS) {
        const pair = last[key] = [meet(REGIONS[key].counts), meet(REGIONS[key].counts)]
        if (pair[0] !== pair[1]) tally[key]++
      }
      if (last.ova) box.innerHTML = `<div class="eye-pairs">${KEYS.map(key => `<div><span>${REGIONS[key].name}</span><em>${last[key].map(dot).join('')}</em><span>${last[key][0] === last[key][1] ? 'aynı tür' : '<b>farklı</b>'}</span><b>${tally[key]}/${drawn}</b></div>`).join('')}</div>`
    }
    pad.mission('Çeşitlilik indeksini gör', 'Gözünü kapat ve her bölgeden iki canlı seç. Aynı türden mi çıkacak?', help)
    await stoppable(pad.choose('İki canlı seç'))
    draw(1)
    sfx('take')
    pad.mission('Bir seçim yetmez', 'Şans yanıltabilir. Çok kez seç ve “farklı” çıkanları say.', help)
    under(pad, box)
    await stoppable(pad.choose('100 kez seç'))
    await timeline.tween(1.6, t => draw(Math.round(1 + t * 99)))
    sfx('win')
    await timeline.wait(.8)
    return tally
  }

  async function run(bench) {
    const { pad, say, ask, step, stoppable, timeline, pick } = bench, name = bench.ctx.store.name || 'Arkadaşım'
    step(0)
    bench.view = whole()
    const saved = await bench.comeBack(), from = saved?.stage ?? 0
    // An old page may have no guess: then the end does not mention it.
    let guess = saved ? saved.guess ?? PLACES.indexOf(saved.hypothesis) : -1
    if (saved) prepare(from)
    else {
      pad.mission('Görev: hangi bölge korunmalı?', 'Uzak gezegen Astakos IV’te bir araştırma üssü kurulacak. Canlı çeşitliliği en yüksek bölgeye dokunulmayacak. O bölgeyi sen bulacaksın.')
      say(`${name}, masada Astakos IV’ün üç bölgesi var. Hangisini koruyacağımıza kanıtla karar verelim.`)
      await stoppable(pad.choose('Göreve başla'))
      pad.mission('Konuyu dinle', 'Can önce konuyu anlatıyor. İstersen “Geç” ile hemen başla.')
      await bench.lesson()
      say('Bence kolay: hangi bölgede daha çok hayvan varsa orası daha çeşitlidir!', 'thinking')
      guess = await ask({ title: 'Önce tahmin et', stem: 'Solda Ova, ortada Yamaç, sağda Orman. Sence en çeşitli bölge hangisi?', options: PLACES, open: true })
      bench.keep({ guess })
    }

    if (from <= 1) {
      step(1)
      pad.mission('Fotokapanları kur', 'Bu canlılar gece çıkıyor ve insandan kaçıyor. Her bölgeye bir fotokapan koy: bölgeye tıkla.', 'Üç bölgeye de aynı sayıda kapan koyuyoruz. Yoksa karşılaştırma adil olmaz.')
      const left = new Set(KEYS)
      pad.tasks(KEYS.map(key => `${REGIONS[key].name}: bir fotokapan`))
      while (left.size) {
        const key = await pick(...left)
        await place(bench, key)
        left.delete(key)
        pad.tasks([...KEYS].sort((a, b) => left.has(a) - left.has(b)).map(one => `${REGIONS[one].name}: bir fotokapan`))
        for (let i = left.size; i < KEYS.length; i++) pad.tick()
      }
      await timeline.wait(.8)
      await ask({
        title: 'Neden?', stem: 'Neden her bölgeye aynı kapandan ve aynı sayıda koyduk?',
        options: ['Fark bölgeden gelsin, yöntemden gelmesin diye', 'Kapanlar birbirini görsün diye', 'Canlılar kapanı sevsin diye', 'Pilleri aynı anda bitsin diye'],
        why: ['Evet. Yalnız bir şey değişmeli: bölge. Öteki koşullar aynı kalır.', 'Kapanların birbirini görmesi gerekmez.', 'Kapan canlıyı çekmek için değil, görmek için.', 'Pil süresi sonucu açıklamaz.'],
        recap: 'Bir yarışta herkes aynı çizgiden başlar. Bir bölgeye üç kapan koysaydık orada daha çok fotoğraf çıkardı.'
      })
    }

    if (from <= 2) {
      step(2)
      pad.tasks([])
      pad.mission('Gece başlıyor', 'Işıklar sönüyor. Canlılar yavaş yavaş ortaya çıkıyor, sessizce izle.')
      await night(bench, true)
      say('Vay! Geceleri bütün gezegen parlıyor!')
      await stoppable(pad.choose('Fotoğraflara bak'))
      await identify(bench)
    }

    if (from <= 3) {
      step(3)
      await count(bench)
      say('Üçünde de 20 canlı var. Demek ki üçü de eşit çeşitli. Bitti!', 'happy')
      await stoppable(pad.choose('Saydım'))
      await ask({
        title: 'Kaç tür var?', stem: 'Ova 18 · 1 · 1, Yamaç 7 · 7 · 6, Orman 10 · 10 · 0. Tür zenginliği için hangisi doğru?',
        options: ['Ova ve Yamaç eşit: üçer tür. Orman’da iki tür', 'En zengini Ova, çünkü 18 Tombik var', 'Üçü eşit, çünkü hepsinde 20 canlı var', 'En zengini Orman'],
        why: ['Doğru. Zenginlik yalnız tür sayısıdır, canlı sayısı değil.', '18 canlının hepsi tek bir tür.', '20, canlı sayısı. Tür sayısını sorduk.', 'Orman’da yalnız iki tür göründü.'],
        recap: 'Bir kalem kutusunda 20 mavi kalem de 20 kalemdir, ama tek renktir. Zenginlik için canlıları değil, farklı türleri say.'
      })
    }

    if (from <= 4) {
      step(4)
      const help = 'İndeks 1 − Σp². Yamaç için: 1 − (0,35² + 0,35² + 0,30²) = 0,665.', tally = await pairs(bench, help)
      pad.mission('Hesap ne diyor?', `100 seçimde “farklı” sayın: Ova ${tally.ova}, Yamaç ${tally.yamac}, Orman ${tally.orman}. Formül olasılığı doğrudan verir:`, help)
      const box = document.createElement('div')
      under(pad, box)
      await timeline.tween(1.6, t => {
        box.innerHTML = bars(KEYS.map((key, i) => [REGIONS[key].name, diversity(REGIONS[key].counts) * t, percent(diversity(REGIONS[key].counts) * t), ['#b9a13a', '#8a5fd0', '#1d8f55'][i]]), .7)
      })
      say('Ova yalnız %19 mu? Yamaç %67! Ama ikisinde de üç tür vardı…', 'thinking')
      await stoppable(pad.choose('Farkı gördüm'))
      await ask({
        title: 'Neden?', stem: 'Ova’da da Yamaç’ta da 3 tür ve 20 canlı var. Yamaç neden daha çeşitli?',
        options: ['Canlılar türlere daha dengeli dağılmış', 'Yamaç’ta daha çok canlı var', 'Yamaç daha yüksek, yüksek yer hep çeşitlidir', 'Yamaç’taki canlılar daha renkli'],
        why: ['Evet. Ova’da 20 canlıdan 18’i aynı tür; ötekiler neredeyse görünmüyor.', 'İkisinde de 20 canlı saydın.', 'Üç bölgeyle böyle bir kural söylenemez.', 'Renk çeşitlilik ölçüsü değildir.'],
        recap: 'İki sınıf düşün: birinde 18 kişi futbol, 1 kişi satranç, 1 kişi resim seçmiş. Ötekinde 7, 7 ve 6. Hangisinde seçimler daha dengeli dağılmış?'
      })
    }

    step(5)
    say('Tamam. Ama Orman’da Uzunbacak sayısı sıfır. Demek ki orada hiç yok!', 'thinking')
    await ask({
      title: 'Sıfır ne demek?', stem: 'Bir gecede Orman’daki kapan hiç Uzunbacak çekmedi. Ne söyleyebiliriz?',
      options: ['Bu yöntemle bu gece görülmedi; orada yaşıyor olabilir', 'Orman’da kesinlikle Uzunbacak yok', 'Uzunbacak’ın soyu tükenmiş', 'Kapan bozuk'],
      why: ['Doğru. Her yöntemin bir algılama sınırı var. Deneyelim: bir gece daha bekle.', 'Tek gece ve tek kapan bunu kanıtlamaz.', 'Ova ve Yamaç’ta Uzunbacak gördün.', 'Aynı kapan 20 canlı çekti, çalışıyor.'],
      recap: 'Bir saat pencereden baktın, kedi görmedin. Sokakta kedi yok diyebilir misin? Kapan da yalnız önünden geçeni görür.'
    })
    pad.mission('Bir gece daha', 'Kapanlar aynı yerde. Orman’a iyi bak.')
    await night(bench, false)
    await night(bench, true)
    world.late = true
    world.lit = ['orman:uzunbacak']
    bench.view = closer(PLACE.x + world.tiles.orman.position.x, .985, 16.5)
    snap('orman')
    sfx('win')
    await timeline.wait(1.4)
    say('İşte orada! Orman’da bir Uzunbacak! Görmemek, yok demek değilmiş.', 'surprised')
    pad.record('Orman, 2. gece', 'Orman, 2. gece', '–', '–', 'görüldü', '')
    await stoppable(pad.choose('Gördüm'))
    world.lit = []
    bench.view = whole()
    await night(bench, false)
    confetti()
    await bench.exam(TOPICS.biodiversity)
    const tried = await stoppable(pad.home({
      title: 'Evde dene: kendi sayımın', safe: 'Bir yetişkinle yap. Canlılara dokunma, yalnız bak ve yaz.',
      steps: ['İki yer seç: örneğin park ve kaldırım kenarı.', 'Her yerde 10 dakika bekle. Gördüğün kuşları ya da böcekleri türüne göre say.', 'Tür sayısını ve en kalabalık türün payını karşılaştır.', 'Ertesi gün aynı saatte yinele. Yeni bir tür çıktı mı?'],
      ask: 'Hangi yer daha çeşitliydi? Bunu nereden anladın?'
    }))
    step(6)
    const index = key => Math.round(diversity(REGIONS[key].counts) * 1000) / 10
    const result = {
      experimentId: TOPICS.biodiversity, planet: 'earth', g: 9.81,
      measurements: { plainDiversity: index('ova'), slopeDiversity: index('yamac'), forestDiversity: index('orman'), plainSpecies: richness(REGIONS.ova.counts), slopeSpecies: richness(REGIONS.yamac.counts) }, graphData: []
    }
    pad.finish()
    bench.ctx.bus.emit('experiment:done', result)
    say('Bence hâlâ 20 ile 20 aynı şey. Beni ikna edebilir misin?', 'thinking')
    pad.sheet(`<h2>Korunacak yer: Yamaç! Puanın %${pad.score}</h2><p>İki canlı seçince farklı tür çıkma olasılığı Yamaç’ta %67, Orman’da %50, Ova’da %19. ${guess < 0 ? '' : `İlk tahminin “${PLACES[guess]}” idi${guess === 1 ? ', kanıtladın' : '; ölçümün onu değiştirdi'}. `}${tried ? 'Gözlemin kaydedildi.' : 'Evde denemeyi unutma.'} Süren ${pad.time}.</p>${pad.table}`, [
      ['Can’ı ikna et', () => bench.ctx.bus.emit('teacher:open', { experimentId: result.experimentId, result })],
      ['Tekrar yap', bench.restart], ['Deneylere dön', () => bench.ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
  }

  return createBench({
    id: 'field-lab', title: 'Gizli canlıları say', stages: ['Tahmin', 'Kur', 'Tanı', 'Say', 'Hesapla', 'Sorgula'], theory: THEORY, slides: SURVEY_LESSON,
    mission: { from: 'Uzay Keşif Ekibi · Astakos IV', title: 'Gizli canlıları say', goal: 'Gezegene araştırma üssü kurulacak. Canlı çeşitliliği en yüksek bölgeyi bul, oraya dokunulmasın.', facts: ['3 bölge', '3 fotokapan', 'Yalnız gece'], image: picture },
    columns: ['Bölge', ...Object.values(SPECIES).map(({ name }) => name), 'Toplam'], empty: 'Henüz sayım yok. “Say” adımında dolar.',
    where: () => 'Biyoçeşitlilik: üç bölgede fotokapanla sayım',
    build, start, run,
    stop(bench) {
      carried = null
      bench.ctx.scene.environmentIntensity = SHINE
    },
    update(bench, dt, time) {
      dim += (dark - dim) * (1 - Math.exp(-2.5 * dt))
      bench.room.light = dim
      bench.ctx.scene.environmentIntensity = SHINE * dim // The reflections get dark with the lamps.
      world.update(dt, time)
      flash.intensity *= Math.exp(-9 * dt)
      for (const { material } of lamps) material.emissiveIntensity = dark < 1 ? 1.6 + Math.sin(time * 4) * .5 : .3
      if (carried) carried.trap.position.copy(bench.hand.root.position).add(carried.from)
    }
  })
}
