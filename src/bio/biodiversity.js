import * as T from 'three'
import { confetti } from '../core/confetti.js'
import { TESTS, examSection } from '../chem/exam.js'
import { sfx } from '../core/sfx.js'
import { TOPICS } from '../teacher/concepts.js'
import { createBench } from './bench.js'
import { createDiorama } from './diorama.js'
import './eyepiece.css'
import { SURVEY_LESSON } from './lessons.js'
import { REGIONS, SPECIES, diversity, richness, total } from './survey.js'

const KEYS = Object.keys(REGIONS), PLACE = { x: .34, z: -.16 }, VIEW = { at: new T.Vector3(.2, 1.03, -.16), fov: 36 }
const THEORY = `<h3>Çeşitlilik iki parçadır</h3><ul><li><b>Zenginlik:</b> kaç farklı tür var?</li><li><b>Denge:</b> canlılar türlere ne kadar eşit dağılmış?</li></ul>
  <h3>Çeşitlilik indeksi</h3><p>Rastgele seçilen iki canlının farklı türden olma olasılığı: 1 − Σp². p, türün payıdır.</p>
  <p class="pd-small">Astakos IV, üç canlısı ve sayılar kurgudur. Yöntem ve hesap gerçektir.</p>`
const SHINE = .35 // Same as in core/app.js
const PLACES = ['Ova', 'Yamaç', 'Orman', 'Üçü eşit']
const percent = value => '%' + Math.round(value * 100)

/** Camera traps on three regions of a fictional planet: the same total can hide a very different diversity. */
export function createBiodiversityScene() {
  let world, dim = 1, dark = 1, carried = null
  const traps = {}, spot = new T.Vector3()

  function build(bench) {
    world = createDiorama()
    world.group.position.set(PLACE.x, bench.BENCH + .004, PLACE.z)
    bench.group.add(world.group)
    const body = new T.MeshStandardMaterial({ color: 0x2b343f, roughness: .5 }), lens = new T.MeshStandardMaterial({ color: 0xff5a4a, emissive: 0xff3a2a, emissiveIntensity: 1.4 })
    KEYS.forEach((key, i) => {
      const trap = new T.Group(), box = new T.Mesh(new T.BoxGeometry(.026, .032, .018).translate(0, .04, 0), body)
      box.castShadow = true
      trap.add(box, new T.Mesh(new T.CylinderGeometry(.003, .004, .03, 10).translate(0, .014, 0), body), new T.Mesh(new T.SphereGeometry(.0055, 14, 10).translate(0, .043, -.01), lens))
      trap.home = new T.Vector3(PLACE.x + .2 + i * .06, bench.BENCH + .008, PLACE.z + .2)
      traps[key] = trap
      bench.group.add(trap)
      bench.thing(key, world.tiles[key], REGIONS[key].name, .13)
    })
  }
  function start() {
    world.reset()
    dark = dim = 1
    for (const trap of Object.values(traps)) {
      trap.position.copy(trap.home)
      trap.rotation.y = 0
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
      trap.rotation.y = t * .7
    })
    sfx('land')
    pad.held(null)
    hand.pose('relaxed')
    hand.goal.rest = true
  }
  const under = (pad, node) => pad.root.querySelector('[data-page="mission"] h2 + p').after(node)
  const bars = (rows, most) => `<div class="eye-bars">${rows.map(([name, value, text, tint]) => `<div style="--tint:${tint};--share:${value / most}"><span>${name}</span><i></i><b>${text}</b></div>`).join('')}</div>`
  async function night(bench, on) {
    dark = on ? .22 : 1
    world.night = on
    await bench.timeline.wait(on ? 2.4 : 1.2)
  }
  /** Puts the model as it is at the start of a later step. */
  function prepare(stage) {
    if (stage < 2) return
    for (const key of KEYS) {
      traps[key].position.copy(world.stand(key, spot))
      traps[key].rotation.y = .7
    }
    if (stage < 3) return
    dark = .22
    world.night = true
  }
  /** The two-way key: every answer halves the list until one name is left. */
  async function identify(bench) {
    const { ask, pad, say, timeline } = bench
    const key = (title, stem, options, right, recap) => ask({ title, stem, options: right ? [...options].reverse() : options, why: ['Evet, anahtarın bu kolundan gidiyoruz.', 'Bir daha bak: canlı yavaşça dönüyor.'], recap })
    say('Kapan bir şey çekmiş! Adını ezberden söyleme, anahtarı izle.', 'surprised')
    for (const [species, wing, leg] of [['pulkanat', 0], ['tombik', 1, 0], ['uzunbacak', 1, 1]]) {
      world.look(species)
      await key('Tanı anahtarı · 1', 'Fotoğraftaki canlıya bak. Kanadı var mı?', ['Kanadı var', 'Kanadı yok'], wing, 'Anahtarda her soru listeyi ikiye böler. Önce gövdenin yanlarına bak: geniş, ince bir zar görüyor musun?')
      if (leg !== undefined) await key('Tanı anahtarı · 2', 'Kanatsız. Bacakları nasıl?', ['Altı kısa bacağı var', 'Dört uzun bacağı var'], leg, 'Anahtarın ikinci sorusu bacaklar. Gövdenin altına bak ve say: gövde yere yakın mı, yüksekte mi?')
      pad.mission(`Bu bir ${SPECIES[species].name}!`, species === 'uzunbacak' ? 'Üç türü de tanıdın.' : 'Anahtar tek bir ada indi. Sıradaki fotoğraf geliyor.')
      sfx('take')
      await timeline.wait(1.3)
    }
    world.look(null)
  }
  async function count(bench) {
    const { pad, timeline } = bench, box = document.createElement('div'), seen = new Set()
    under(pad, box)
    for (const species of Object.keys(SPECIES)) {
      world.bright = species
      sfx('take')
      seen.add(species)
      box.innerHTML = KEYS.map(key => `<h3>${REGIONS[key].name}</h3>` + bars(Object.entries(SPECIES).map(([id, { name, color }]) => [name, seen.has(id) ? REGIONS[key].counts[id] : 0, seen.has(id) ? REGIONS[key].counts[id] : '', color]), 20)).join('')
      await timeline.wait(1.8)
    }
    world.bright = null
    for (const key of KEYS) pad.record(REGIONS[key].name, REGIONS[key].name, ...Object.values(REGIONS[key].counts), total(REGIONS[key].counts))
    sfx('win')
  }

  async function run(bench) {
    const { pad, say, ask, step, stoppable, timeline, pick } = bench, name = bench.ctx.store.name || 'Arkadaşım'
    step(0)
    bench.view = VIEW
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
      pad.mission('Türleri say', 'Her tür sırayla parlıyor.')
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
      pad.mission('Çeşitlilik indeksini gör', 'Gözünü kapatıp iki canlı seçsen, farklı türden olma olasılığı ne?', 'İndeks 1 − Σp². Yamaç için: 1 − (0,35² + 0,35² + 0,30²) = 0,665.')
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
    world.bright = 'uzunbacak'
    sfx('win')
    await timeline.wait(1.4)
    say('İşte orada! Orman’da bir Uzunbacak! Görmemek, yok demek değilmiş.', 'surprised')
    pad.record('Orman, 2. gece', 'Orman, 2. gece', '–', '–', 'görüldü', '')
    await stoppable(pad.choose('Gördüm'))
    world.bright = null
    await night(bench, false)
    confetti()
    await stoppable(examSection(pad, ask, TESTS.biodiversity, say))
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
      if (carried) carried.trap.position.copy(bench.hand.root.position).add(carried.from)
    }
  })
}
