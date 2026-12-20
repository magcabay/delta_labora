import * as T from 'three'
import picture from '../assets/choose-division.webp'
import { confetti } from '../core/confetti.js'
import { sfx } from '../core/sfx.js'
import { TOPICS } from '../teacher/concepts.js'
import { createBench } from './bench.js'
import { COUNT, HOURS, ORDER, PHASES, SAMPLES, layout, minutes } from './cells.js'
import { createEyepiece } from './eyepiece.js'
import { DIVISION_LESSON } from './lessons.js'

const SCOPE = { x: .3, z: -.16 }, STAGE = new T.Vector3(SCOPE.x, 1.06, SCOPE.z + .03), CLOSE = new T.Vector3(.32, 1.08, -.1)
const SLIDES = { normal: { name: 'İlaçsız kök', color: 0xd98bbd, x: .55, z: -.2 }, drug: { name: 'Paklitakselli kök', color: 0x8a5fd0, x: .55, z: -.08 } }
const FINDS = ['profaz', 'metafaz', 'anafaz', 'telofaz'], SPEEDS = ['En hızlısı', 'En uzun süreni', 'Emin değilim'], STUCK = ['İnterfazda', 'Metafazda', 'Telofazda', 'Bilmiyorum']
const THEORY = `<h3>Hücre döngüsü</h3><ul>${ORDER.map(id => `<li><b>${PHASES[id].name}:</b> ${PHASES[id].sign.toLocaleLowerCase('tr')}.</li>`).join('')}</ul>
  <h3>Neden soğan kökü?</h3><p>Kök ucu durmadan uzar. Bu yüzden orada bölünen hücre çoktur.</p>
  <p class="pd-small">Hücreler ve sayılar örnek bir modeldir: döngü 24 saat, her hücrede 2n = 8 kromozom. Gerçek soğanda 2n = 16’dır.</p>`
const WRONG = {
  interfaz: 'Bu hücrenin çekirdeği bütün, kromozomları seçilmiyor: hazırlık evresinde.', profaz: 'Burada kromozomlar kalın ama dağınık duruyor.',
  metafaz: 'Burada kromozomlar hücrenin ortasında tek sıra.', anafaz: 'Burada iki takım kromozom birbirinden uzaklaşıyor.', telofaz: 'Burada iki çekirdek ve arada bir bölme var.'
}
const list = values => values.map(text => text.toLocaleLowerCase('tr')).join(', ')

/** Chromosomes of one cell for the last drawing. Colours: from the mother and from the father. */
function drawDivisions(pen, width) {
  const s = width / 640, MOTHER = '#d5485a', FATHER = '#2f7fe0'
  pen.fillStyle = '#fbeef6'
  pen.fillRect(0, 0, width, width)
  pen.save()
  pen.scale(s, s)
  pen.textAlign = 'center'
  pen.lineCap = 'round'
  const cell = (x, y, r, rods, count) => {
    pen.fillStyle = '#fff'
    pen.strokeStyle = '#a9789f'
    pen.lineWidth = 4
    pen.beginPath()
    pen.arc(x, y, r, 0, 7)
    pen.fill()
    pen.stroke()
    const columns = rods.length > 4 ? 4 : rods.length, gap = r * .36
    rods.forEach(([length, color, tip], i) => {
      const cx = x + (i % columns - (columns - 1) / 2) * gap, cy = y - r * .08 + (rods.length > 4 ? (i < 4 ? -1 : 1) * r * .3 : 0)
      pen.strokeStyle = color
      pen.lineWidth = r * .12
      pen.beginPath()
      pen.moveTo(cx, cy - length * r * .2)
      pen.lineTo(cx, cy + length * r * .2)
      pen.stroke()
      if (!tip) return // Crossing over: the end of the arm came from the other parent.
      pen.strokeStyle = tip
      pen.beginPath()
      pen.moveTo(cx, cy + length * r * .08)
      pen.lineTo(cx, cy + length * r * .2)
      pen.stroke()
    })
    pen.fillStyle = '#14202e'
    pen.font = `750 ${r * .34}px Inter, sans-serif`
    pen.fillText(count, x, y + r * .86)
  }
  const line = (x1, y1, x2, y2) => {
    pen.strokeStyle = '#8494a4'
    pen.lineWidth = 3
    pen.beginPath()
    pen.moveTo(x1, y1)
    pen.lineTo(x2, y2)
    pen.stroke()
  }
  const SIZES = [1, .8, .6, .42], full = [...SIZES.map(size => [size, MOTHER]), ...SIZES.map(size => [size, FATHER])]
  const half = (first, tip) => SIZES.map((size, i) => [size, (i + first) % 2 ? MOTHER : FATHER, i ? null : tip])
  line(320, 60, 320, 570)
  pen.fillStyle = '#013d70'
  pen.font = '750 30px Inter, sans-serif'
  pen.fillText('Mitoz', 190, 112)
  pen.fillText('Mayoz', 455, 112)
  for (const to of [125, 255]) line(190, 230, to, 350)
  cell(190, 190, 62, full, '8')
  for (const x of [125, 255]) cell(x, 380, 60, full, '8')
  for (const [first, x] of [[1, 392], [0, 518]]) {
    line(455, 230, x, 320)
    for (const side of [-1, 1]) line(x, 330, x + side * 31, 430)
    cell(x, 325, 42, half(first), '4')
    cell(x - 31, 445, 29, half(first), '4')
    cell(x + 31, 445, 29, half(first, first ? FATHER : MOTHER), '4')
  }
  cell(455, 190, 62, full, '8')
  pen.restore()
}

/**
 * Microscope laboratory: the student tells the phases of mitosis apart, counts them and learns that a phase
 * seen often is a long one. Then a drug holds the cells in metaphase.
 */
export function createDivisionScene() {
  let eye, slides = {}, carried = null, sheen

  function build(bench, kit) {
    const scope = kit.microscope.clone()
    scope.traverse(node => { if (node.name.includes('cable')) node.visible = false })
    scope.position.set(SCOPE.x, bench.BENCH, SCOPE.z)
    bench.group.add(scope)
    sheen = new T.PointLight(0xfff1d8, 0, .5)
    sheen.position.copy(STAGE).y -= .03
    bench.group.add(sheen)
    const glass = new T.MeshPhysicalMaterial({ color: 0xd8ecf6, transparent: true, opacity: .55, roughness: .06, clearcoat: 1, envMapIntensity: 1.6 })
    for (const [key, { name, color }] of Object.entries(SLIDES)) {
      const slide = new T.Group(), label = new T.Mesh(new T.BoxGeometry(.03, .0026, .034), new T.MeshStandardMaterial({ color: key === 'drug' ? 0x8a5fd0 : 0xf6d7e8, roughness: .6 }))
      const root = new T.Mesh(new T.CapsuleGeometry(.006, .02, 6, 14).rotateZ(Math.PI / 2).scale(1, .12, 1), new T.MeshStandardMaterial({ color, roughness: .5 }))
      label.position.x = .038
      root.position.set(-.012, .0018, 0)
      slide.add(new T.Mesh(new T.BoxGeometry(.106, .0022, .036), glass), label, root)
      slide.children[0].castShadow = true
      slide.scale.setScalar(1.35)
      slides[key] = slide
      bench.group.add(slide)
      bench.thing(key, slide, name, .05, { how: `Mikroskobun sağındaki ${key === 'drug' ? 'mor' : 'pembe'} etiketli lama tıkla. Onu mikroskobun tablasına koyacağız.` })
    }
    eye = createEyepiece(bench.pad.root)
  }
  function start() {
    for (const [key, { x, z }] of Object.entries(SLIDES)) {
      slides[key].position.set(x, .934, z)
      slides[key].rotation.set(0, -.12, 0)
    }
    sheen.intensity = 0
  }
  async function place(bench, key) {
    const { hand, pad, timeline, reach } = bench, slide = slides[key], { x, z } = SLIDES[key]
    hand.pose('flat')
    await reach(x + .07, 1.02, z + .05)
    await reach(x + .045, .95, z + .02, .35)
    hand.pose('pinch')
    sfx('take')
    pad.held(SLIDES[key].name)
    await timeline.wait(.2)
    carried = { slide, from: slide.position.clone().sub(hand.goal.at) }
    await reach(x + .02, 1.16, z + .06, .45)
    await reach(STAGE.x + .07, 1.14, STAGE.z + .1, .6)
    await reach(STAGE.x + .05, STAGE.y + .02, STAGE.z + .02, .4)
    carried = null
    const a = slide.position.clone()
    await timeline.tween(.25, t => slide.position.lerpVectors(a, STAGE, t))
    sfx('land')
    sheen.intensity = .05
    hand.pose('relaxed')
    pad.held(null)
    hand.goal.rest = true
  }
  async function putBack(bench, key) {
    const { x, z } = SLIDES[key], a = slides[key].position.clone()
    await bench.timeline.tween(.7, t => {
      slides[key].position.set(a.x + (x - a.x) * t, a.y + (.934 - a.y) * t + Math.sin(t * Math.PI) * .08, a.z + (z - a.z) * t)
    })
  }
  /** The blurred picture becomes sharp only near one place of the knob. */
  async function focus(bench, key) {
    const { pad, timeline, stoppable } = bench, target = key === 'drug' ? 34 : 66
    eye.load(layout(key))
    eye.blur(1)
    eye.show()
    const knob = Object.assign(document.createElement('label'), { className: 'eye-focus', innerHTML: 'Netlik düğmesi<input type="range" min="0" max="100" value="5">' })
    pad.root.querySelector('[data-page="mission"] h2 + p').after(knob)
    const input = knob.lastElementChild, off = () => Math.abs(input.value - target) / 60
    eye.blur(off())
    const tell = () => `Netlik düğmesini yavaşça ${input.value < target ? 'sağa' : 'sola'} çek. Hücre duvarları keskin görününce bırak.`
    let misses = 0
    bench.help(tell, tell)
    await stoppable(new Promise(resolve => {
      input.oninput = () => eye.blur(Math.max(0, off() - .05))
      input.onchange = () => off() < .13 ? resolve() : ++misses % 2 || bench.say(tell(), 'thinking')
    }))
    bench.help()
    input.disabled = true
    eye.blur(0)
    sfx('take')
    await timeline.wait(.5)
  }
  const bars = counts => `<div class="eye-bars">${ORDER.map(id => `<div style="--tint:${PHASES[id].color};--share:${counts[id] / 54}"><span>${PHASES[id].name}</span><i></i><b>${counts[id]}</b></div>`).join('')}</div>`
  /** The student names the phase of three cells before the computer colours the rest. */
  async function classify(bench) {
    const { pad, say, stoppable, timeline } = bench, cells = layout('normal'), box = document.createElement('div')
    const order = ['metafaz', 'interfaz', 'telofaz'], phases = cells.map(({ phase }) => phase)
    pad.mission('Hepsini say: önce sen', 'Çerçeveli hücre hangi evrede? Üç hücreyi sen adlandır, kalanını bilgisayar saysın.')
    box.className = 'eye-sort'
    box.innerHTML = ORDER.map(id => `<button type="button" data-phase="${id}"><i style="background:${PHASES[id].color}"></i>${PHASES[id].name}</button>`).join('') + '<p role="status"></p>'
    pad.root.querySelector('[data-page="mission"] h2 + p').after(box)
    const note = box.querySelector('p')
    eye.clearMarks()
    eye.zoom(1.5)
    for (const [i, phase] of order.entries()) {
      const index = phases.lastIndexOf(phase)
      eye.look(index)
      eye.mark(index, '#14202e')
      note.textContent = `${i + 1} / ${order.length}`
      let misses = 0
      const tell = () => {
        box.querySelector(`[data-phase="${phase}"]`).classList.add('told')
        return `Söyleyeyim: ${PHASES[phase].sign.toLocaleLowerCase('tr')}. “${PHASES[phase].name}” düğmesine bas.`
      }
      bench.help(tell, tell)
      await stoppable(new Promise(resolve => {
        box.onclick = ({ target }) => {
          const named = target.closest('button')?.dataset.phase
          if (named === phase) return resolve()
          if (!named) return
          sfx('land')
          say(++misses < 2 ? WRONG[phase] + ' Bir daha bak!' : tell(), 'thinking')
        }
      }))
      box.onclick = null
      bench.help()
      box.querySelector('.told')?.classList.remove('told')
      sfx('take')
      eye.mark(index, PHASES[phase].color)
      note.textContent = `Doğru: ${PHASES[phase].sign}.`
      await timeline.wait(.7)
    }
    eye.look(null)
  }
  /** Colours every cell by its phase while the bars grow. */
  async function count(bench, key) {
    const { pad, timeline } = bench, cells = layout(key), counts = Object.fromEntries(ORDER.map(id => [id, 0]))
    const box = document.createElement('div')
    pad.root.querySelector('[data-page="mission"] h2 + p').after(box)
    eye.clearMarks()
    eye.zoom(.4)
    let done = 0
    await timeline.tween(3, t => {
      while (done < t * COUNT) {
        const { phase } = cells[done]
        counts[phase]++
        eye.mark(done++, PHASES[phase].color, true)
      }
      box.innerHTML = bars(counts)
    }, t => t)
    for (const id of ORDER) pad.record(PHASES[id].name, PHASES[id].name, ...['normal', 'drug'].map(kind => kind === 'normal' || key === 'drug' ? `${SAMPLES[kind][id]}` : '–'))
    sfx('win')
  }
  /** Puts the bench as it is at the start of a later step. */
  function prepare(bench, stage) {
    if (stage < 2) return
    const key = stage < 5 ? 'normal' : 'drug'
    slides[key].position.copy(STAGE)
    sheen.intensity = .05
    eye.load(layout(key))
    eye.blur(0)
    eye.show()
    bench.view = { at: CLOSE, fov: 22 }
  }
  async function watchCycle(bench) {
    const film = { hour: 0 }
    eye.film = film
    await bench.timeline.tween(8, t => { film.hour = t * HOURS }, t => t)
  }

  async function run(bench) {
    const { pad, say, ask, step, stoppable, timeline, pick } = bench, name = bench.ctx.store.name || 'Arkadaşım'
    const { interfaz, metafaz } = SAMPLES.normal
    step(0)
    const saved = await bench.comeBack(), from = saved?.stage ?? 0
    // An old page may have no guess: then the end does not mention it.
    let guess = saved ? saved.guess ?? SPEEDS.indexOf(saved.hypothesis) : -1, drugGuess = saved?.drugGuess ?? -1
    if (saved) prepare(bench, from)
    else {
      pad.mission('Görev: bölünmeyi ne durdurdu?', 'Bir ilaç laboratuvarı, soğan kökünü paklitaksel adlı ilaca batırmış. Kök uzamayı bırakmış. Nedenini mikroskopla sen bulacaksın.')
      say(`${name}, kök neden büyümeyi bıraktı? Mikroskopla bakıp ilacın neyi bozduğunu bulalım.`)
      await stoppable(pad.choose('Göreve başla'))
      pad.mission('Konuyu dinle', 'Can önce konuyu anlatıyor. İstersen “Geç” ile hemen başla.')
      await bench.lesson()
      say('Bence iş kolay: mikroskopta en çok hangi evreyi görürsem, en hızlısı odur!', 'thinking')
      guess = await ask({ title: 'Önce tahmin et', stem: 'Can diyor ki: “En çok gördüğüm evre, en hızlı evredir!” Sence en çok görülen evre nasıl bir evredir?', options: SPEEDS, open: true })
      bench.keep({ guess })
    }

    if (from <= 1) {
      step(1)
      pad.mission('Preparatı yerleştir', 'Önce ilaçsız köke bak: karşılaştırmak için bir başlangıç gerekir. Preparata tıkla.', 'Mikroskobun sağındaki pembe preparat.')
      pad.tasks(['İlaçsız kökü mikroskoba koy', 'Görüntüyü netleştir'])
      await pick('normal')
      await place(bench, 'normal')
      pad.tick()
      bench.view = { at: CLOSE, fov: 22 }
      pad.mission('Görüntüyü netleştir', 'Düğmeyi yavaşça çevir. Hücre duvarları keskin görününce bırak.')
      await timeline.wait(.7)
      await focus(bench, 'normal')
      pad.tick()
      say('Vay, tuğla duvar gibi! Her kutu bir hücre.')
    }

    if (from <= 2) {
      step(2)
      const cells = layout('normal')
      for (const phase of FINDS) {
        const { name: title, sign, color } = PHASES[phase]
        pad.mission(`${title} bul`, `Aradığın: <b>${sign.toLocaleLowerCase('tr')}</b>. O hücreye tıkla.`, 'Görüntüyü sürükleyebilir, tekerlekle büyütebilirsin.')
        pad.tasks(FINDS.map(id => PHASES[id].name))
        for (let i = 0; i < FINDS.indexOf(phase); i++) pad.tick()
        let misses = 0
        // Puts a frame around one right cell and brings it to the middle.
        const tell = () => {
          const index = cells.findIndex(cell => cell.phase === phase)
          eye.mark(index, '#14202e')
          eye.look(index)
          return `Söyleyeyim: çerçeve içine aldığım hücre ${title.toLocaleLowerCase('tr')}. Ona tıkla.`
        }
        bench.help(tell, tell)
        await stoppable(new Promise(resolve => {
          eye.onCell = index => {
            const found = cells[index].phase
            if (found === phase) {
              eye.mark(index, color)
              eye.look(null)
              bench.help()
              eye.onCell = null
              return resolve()
            }
            sfx('land')
            say(++misses < 2 ? WRONG[found] + ' Hadi tekrar dene!' : tell(), 'thinking')
          }
        }))
        sfx('take')
        pad.tick()
        await timeline.wait(.5)
        if (phase === 'metafaz') await ask({
          title: 'Neden metafaz?', stem: 'Bu hücrenin metafazda olduğunu hangi özellik gösterdi?',
          options: ['Kromozomlar ortadaki düzlemde dizili', 'Hücrenin duvarı kalın', 'Hücre komşularından büyük', 'Çekirdek bütün duruyor'],
          why: ['Evet. İplikler her kromozomu iki yandan çeker, hepsi ortada dengelenir.', 'Bütün kök hücrelerinin duvarı var.', 'Büyüklük evreyi söylemez.', 'Metafazda çekirdek zarı çoktan dağıldı.'],
          recap: 'Evreyi kromozomlar söyler: nerede duruyorlar, bir arada mı, ayrılıyorlar mı? Duvara ve boya değil, onlara bak.'
        })
        if (phase === 'anafaz') await ask({
          title: 'Neden anafaz?', stem: 'Bu hücrede neler birbirinden ayrılıyor?',
          options: ['Kardeş kromatitler', 'İki ayrı hücre', 'Anne ve babadan gelen kromozomlar', 'Çekirdek zarının iki yarısı'],
          why: ['Doğru. Kopyalar ayrılır, her kutba tam bir takım gider.', 'Hücre henüz bölünmedi; bölme telofazda oluşur.', 'Bu, mayozun ilk bölünmesinde olur.', 'Zar bu evrede zaten yok.'],
          recap: 'Her kromozom bölünmeden önce kopyalanmıştı: iki kopya yan yana duruyordu. Şimdi kopyalar iki yana çekiliyor.'
        })
      }
    }

    if (from <= 3) {
      step(3)
      pad.tasks([])
      await classify(bench)
      pad.mission('Hepsini say', `${COUNT} hücrenin hepsi evresine göre boyanıyor.`)
      await count(bench, 'normal')
      await stoppable(pad.choose('Saydım'))
      say(`${interfaz} interfaz, yalnız ${metafaz} metafaz! Gördün mü, en hızlısı interfaz!`, 'happy')
      await ask({
        title: 'Neden?', stem: `${COUNT} hücrenin ${interfaz}’ü interfazda. Bu tek fotoğraf en çok neyi düşündürür?`,
        options: ['İnterfaz uzun sürüyor, bu yüzden hücreler orada yakalanıyor', 'İnterfaz çok hızlı geçiyor', 'Kökteki hücreler ölmüş', 'Mikroskop yalnız interfazı gösteriyor'],
        why: ['Evet. Hücre en uzun kaldığı evrede en çok görülür. Emin olmak için zaman bilgisi gerekir: şimdi döngüyü izle.', 'Hızlı geçen bir şeyi fotoğrafta yakalamak zordur.', 'Ölü hücreler bölünmezdi; sen dört bölünme evresi buldun.', 'Öteki dört evreyi de aynı mikroskopta buldun.'],
        recap: 'Bir gün içinde rastgele bir anda fotoğrafını çeksek, seni en çok uyurken ya da dersteyken yakalarız; hapşırırken değil.'
      })
      pad.mission('Döngüyü baştan sona izle', 'Dış halka 24 saati gösteriyor. Her evre ne kadar sürüyor?')
      say('Tek bir hücreyi 24 saat izleyelim. Halkaya iyi bak!', 'thinking')
      await watchCycle(bench)
      const hour = value => `${(minutes(value) / 60).toLocaleString('tr', { maximumFractionDigits: 1 })} saat`
      pad.mission('Sayı ile süre aynı şeyi söyledi', `İnterfaz ${hour(interfaz)}, metafaz ${Math.round(minutes(metafaz))} dakika sürdü. Hücrelerin dörtte üçü interfazdaydı, sürenin de dörtte üçü interfaz.`)
      say('Eyvah… Metafaz göz açıp kapayana kadar geçti. O yüzden az gördük!', 'thinking')
      for (;;) {
        if (await stoppable(pad.choose('Devam', 'Bir daha izle')) === 0) break
        pad.root.querySelector('.pd-row')?.remove()
        await watchCycle(bench)
      }
      eye.film = null
    }

    if (from <= 4) {
      step(4)
      // No “tahmin” in the title: the report keeps the first guess as the hypothesis.
      drugGuess = await ask({ title: 'Sence ne oldu?', stem: 'Şimdi ilaçlı köke bakacağız. Kök büyümüyor. Sence hücreler nerede takılmıştır?', options: STUCK, open: true })
      bench.keep({ drugGuess })
      eye.hide()
      bench.view = null
      pad.mission('İlaçlı kökü yerleştir', 'Mor etiketli preparata tıkla.')
      pad.tasks(['Paklitakselli kökü mikroskoba koy', 'Görüntüyü netleştir', 'Hücreleri say'])
      await putBack(bench, 'normal')
      await pick('drug')
      await place(bench, 'drug')
      pad.tick()
      bench.view = { at: CLOSE, fov: 22 }
      pad.mission('Görüntüyü netleştir', 'Bu preparat biraz daha ince. Düğmenin yeri farklı.')
      await timeline.wait(.7)
      await focus(bench, 'drug')
      pad.tick()
      pad.mission('Hepsini say', 'Öncekiyle aynı sayıda hücre var. Neler değişti?')
      await count(bench, 'drug')
      pad.tick()
      say(`Metafaz ${metafaz} iken ${SAMPLES.drug.metafaz} olmuş. Anafaz hiç yok!`, 'thinking')
      await stoppable(pad.choose('Farkı gördüm'))
      await ask({
        title: 'Neden?', stem: `İlaçlı kökte metafaz ${metafaz}’ten ${SAMPLES.drug.metafaz}’e çıktı, anafaz ve telofaz sıfır. İlaç neyi bozmuş olmalı?`,
        options: ['Kardeş kromatitlerin ayrılmasını: hücreler ortada bekliyor', 'Kromozomların kopyalanmasını', 'Hücrenin beslenmesini', 'Metafazı hızlandırmış'],
        why: ['Doğru. Paklitaksel iğ ipliklerini dondurur; iplikler kısalamayınca kromatitler çekilemez.', 'Kopyalanma bozulsaydı hücreler metafaza hiç gelemezdi.', 'Beslenme bozulsaydı her evre birlikte azalırdı.', 'Hızlansaydı metafazda daha az hücre görürdük.'],
        recap: 'Bir yolda arabalar birikmişse sorun hemen ilerisindedir. Hücreler hangi evrede birikmiş, hangi evreye hiç geçememiş?'
      })
    }

    step(5)
    pad.tasks([])
    await ask({
      title: 'Mitoz mu, mayoz mu?', stem: 'Başlangıç hücresinde 2n = 8 kromozom var. Mitoz ve mayoz sonunda her yeni hücrede kaç kromozom olur?',
      options: ['Mitozda 8, mayozda 4', 'Mitozda 4, mayozda 8', 'İkisinde de 8', 'İkisinde de 4'],
      why: ['Evet. Kök büyürken kopya hücre gerekir; üreme hücresinde ise yarısı, çünkü öteki yarı eşten gelir.', 'Tam tersi: kök hücresi eksik kromozomla çalışamaz.', 'O zaman her kuşakta kromozom iki katına çıkardı.', 'Yarı kromozomla kök büyüyemez.'],
      recap: 'Kök uzarken yeni hücre eskisinin aynısı olmalı. Yumurta ve polen ise birleşecek: toplam yine 8 etmeli.'
    })
    eye.clearMarks()
    eye.paint = drawDivisions
    pad.mission('Yan yana bak', 'Kırmızı kromozomlar anneden, maviler babadan. Mitozdaki iki hücre aynı, mayozdaki dört hücrenin karışımı farklı: bazı kollar parça bile değiştirmiş.')
    say('Mayozdaki her hücrenin renk karışımı başka! Kardeşler bu yüzden birbirinin aynısı değil.')
    await stoppable(pad.choose('Devam'))
    sfx('win')
    confetti()
    eye.hide()
    bench.view = null
    await bench.exam(TOPICS.division)
    const tried = await stoppable(pad.home({
      title: 'Evde dene: trafik ışığı sayımı', safe: 'Bunu pencereden ya da kaldırımda, bir yetişkinle yap. Yola yaklaşma.',
      steps: ['Bir trafik ışığı seç. Yoksa evdeki bir kişinin ne yaptığını izle.', 'Gözünü kapat, içinden rastgele bir sayıya kadar say, aç ve rengi yaz. 20 kez yinele.', 'Sonra saatle her rengin kaç saniye yandığını ölç.', 'En çok gördüğün renk, en uzun yanan renk mi?'],
      ask: 'Hangi rengi en çok gördün? Kaç saniye yanıyordu?'
    }))
    step(6)
    const result = {
      experimentId: TOPICS.division, planet: 'earth', g: 9.81,
      measurements: { interphaseCells: interfaz, metaphaseCells: metafaz, drugMetaphaseCells: SAMPLES.drug.metafaz, metaphaseMinutes: Math.round(minutes(metafaz)) }, graphData: []
    }
    pad.finish()
    bench.ctx.bus.emit('experiment:done', result)
    say('Yine de içimde bir şüphe var. Bana kendi cümlenle anlatır mısın?', 'thinking')
    pad.sheet(`<h2>Kökü durduran evreyi buldun! Puanın %${pad.score}</h2><p>İlaç hücreleri metafazda tuttu. ${guess < 0 ? '' : `En çok görülen evre için tahminin “${list([SPEEDS[guess]])}” idi${guess === 1 ? ', kanıtladın' : '; sayım onu değiştirdi'}. `}${drugGuess < 0 ? '' : `İlaç için “${list([STUCK[drugGuess]])}” demiştin. `}${tried ? 'Gözlemin kaydedildi.' : 'Evde denemeyi unutma.'} Süren ${pad.time}.</p>${pad.table}`, [
      ['Can’ı ikna et', () => bench.ctx.bus.emit('teacher:open', { experimentId: result.experimentId, result })],
      ['Tekrar yap', bench.restart], ['Deneylere dön', () => bench.ctx.bus.emit('scene:goto', { to: 'hub' })]
    ])
  }

  return createBench({
    id: 'bio-lab', title: 'Hücre bölünmesini yakala', stages: ['Tahmin', 'Hazırla', 'Bul', 'Say', 'İlaç', 'Karşılaştır'], theory: THEORY, slides: DIVISION_LESSON,
    mission: { from: 'İlaç laboratuvarı', title: 'Kök neden durdu?', goal: 'Paklitaksele batırılan soğan kökü uzamayı bıraktı. Mikroskopla bak ve ilacın hangi evreyi durdurduğunu bul.', facts: ['72 hücre', '4 evre', 'İki preparat'], image: picture },
    columns: ['Evre', 'İlaçsız', 'İlaçlı'], empty: 'Henüz sayım yok. “Say” adımında dolar.',
    where: () => `Hücre bölünmesi: ${eye.open ? 'mikroskopta soğan kökü hücreleri' : 'preparat hazırlama'}`,
    build, start, run,
    stop() {
      carried = null
      eye.hide()
    },
    update(bench, dt) {
      eye.update(dt)
      if (carried) carried.slide.position.copy(bench.hand.root.position).add(carried.from)
    }
  })
}
