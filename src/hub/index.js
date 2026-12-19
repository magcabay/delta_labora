import * as T from 'three'
import { loadKit } from '../chem/kit.js'
import { createLabRoom } from '../chem/lab-room.js'
import { createWater } from '../chem/water.js'
import { createCan } from '../core/can.js'
import { disposeTree } from '../core/room.js'
import { hush } from '../core/speech.js'
import { CHOICES, STEPS, SUBJECTS } from './experiments.js'
import chat from '../assets/land-chat.webp'
import danger from '../assets/land-danger.webp'
import orbit from '../assets/land-orbit.webp'
import venus from '../assets/land-venus.webp'
import why from '../assets/land-why.webp'
import './catalog.css'

// The hero film: real screenshots of the experiments, one after another.
const FILM = [
  { image: orbit, text: 'Uydu deneyi' },
  { image: venus, text: 'Gezegen atölyesi' },
  { image: why, text: 'Serbest laboratuvar' },
  { image: danger, text: 'Can seni durdurur' }
]
/** What makes the lab different, each with a real screenshot. */
const FEATURES = [
  { tag: 'Sorgulama', stat: 'Her gözlemden sonra bir “Neden?” sorusu', tint: 'cream', title: 'Her gözlemden sonra: “Neden?”', image: why, text: 'Sirkeyle karbonat köpürdü. Peki karbondioksitin karbonu nereden geldi? Cevabı seçmek yetmez, nedenini bulursun. Yanlışta Can konuyu özetler ve “Hadi tekrar dene!” der.' },
  { tag: 'Güvenlik', stat: 'Tehlikeli karışımda deney anında durur', tint: 'sand', title: 'Tehlikeliyse Can durdurur', image: danger, text: 'Serbest laboratuvarda istediğini karıştırırsın. Çamaşır suyu ile limon suyu gibi gerçek hayatta zehirli gaz çıkaran bir çift seçersen Can seni durdurur ve nedenini anlatır.' },
  { tag: 'Yapay zekâ', stat: 'Yazarak ya da sesle, Türkçe', tint: 'mint', title: 'Takıldığın yerde Can’a sor', image: chat, text: 'Yazarak ya da sesle sorarsın. Can cevabı hemen vermez: nedenini anlatır, sonra sana küçük bir soru sorar. Anladığını göstermeden geçemezsin.' },
  { tag: 'Gerçek veri', stat: 'Venüs 459 °C · Dünya 15 °C · Mars −58 °C', tint: 'sky', title: 'Gerçek değerler, gerçek bilim', image: venus, text: 'Gezegenini kendin şekillendirirsin: yıldıza uzaklık, sera etkisi, su. Sıcaklık gerçek formülle hesaplanır; Merkür, Venüs, Dünya ve Mars’ı karşılaştırırsın.' }
]
const FOV = 46, EYE = [-.5, 1.62, 1.45], LOOK = [-.5, 1.06, -.3]
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>'

/**
 * Entrance: catalog of the experiments in front of the living laboratory.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createHubScene() {
  const group = new T.Group(), mouse = { x: 0, y: 0 }, at = new T.Vector3(), page = document.createElement('main')
  let wanted = '', ctx, room, water, can, fov, pause = 1.5, time = 0, leaving = false, visited = false
  page.className = 'catalog'
  page.innerHTML = `
    <div class="land">
      <section class="land-hero">
        <div class="land-sky" aria-hidden="true"><i></i><i></i></div>
        <div class="land-copy">
          <p class="land-kicker">Türkçe sanal fen laboratuvarı</p>
          <h1>Deneyi sen yap. Nedenini sen kanıtla.</h1>
          <p class="land-sub">Okulda yapılamayan deneyleri kendi ellerinle yap. Her gözlemden sonra “Neden?” sorusunu cevapla, sonra yapay zekâ arkadaşın Can'ı ikna et.</p>
          <div class="land-cta"><button type="button" class="cat-start">Hadi deney yapalım</button><a class="land-ghost" href="#land-how">Nasıl çalışır? →</a></div>
          <ul class="land-checks"><li>Kayıt gerekmez</li><li>İnternetsiz çalışır</li><li>Sesle de konuşabilirsin</li></ul>
        </div>
        <figure class="land-shot">${FILM.map(({ image, text }, i) => `<img src="${image}" alt="${text}" style="--i:${i}">`).join('')}<figcaption>${FILM.map(({ text }, i) => `<span style="--i:${i}">${text}</span>`).join('')}</figcaption></figure>
      </section>
      <section class="land-intro">
        <h2>Fen, deneyince anlaşılır</h2>
        <p>Labora, okulda yapılamayan deneyleri gerçekçi bir laboratuvara taşır. Öğrenci gözlem yapar, nedenini kanıtlar ve öğrendiğini evde güvenle dener.</p>
        <div class="land-cta"><button type="button" class="cat-start">Deneylere göz at</button><a class="land-soft" href="#land-how">Bir deney nasıl ilerler?</a></div>
      </section>
      <section class="land-stats" aria-label="Rakamlarla">
        <p><b data-count="${CHOICES.length}">0</b>deney</p><p><b data-count="10">0</b>keşif</p><p><b data-count="${STEPS.length}">0</b>adımda kanıt</p><p><b data-count="100" data-pre="%">0</b>Türkçe</p>
      </section>
      <section class="land-cards">${FEATURES.map(({ title, text, image, tag, stat, tint }, i) => `<article class="land-card ${tint}" style="--i:${i}"><div><p class="land-tag">${tag}</p><h2>${title}</h2><p class="land-stat">${stat}</p><p>${text}</p></div><img src="${image}" alt="" loading="lazy"></article>`).join('')}</section>
      <section class="cat-how" id="land-how">
        <h2>Bir deney nasıl ilerler?</h2>
        <ol>${STEPS.map(({ title, text, image }, i) => `<li><img src="${image}" alt="" loading="lazy"><h3><b>${i + 1}</b>${title}</h3><p>${text}</p></li>`).join('')}</ol>
      </section>
      <section class="land-subjects">
        <h2>Dersler</h2>
        <div>${SUBJECTS.slice(1).map(name => { const list = CHOICES.filter(choice => choice.subject === name); return `<button type="button" class="land-subject" data-subject="${name}"><strong>${name}</strong><span>${list.length ? `${list.length} deney` : 'Yakında'}</span><ul>${list.map(({ title }) => `<li>${title}</li>`).join('') || '<li>Hazırlanıyor</li>'}</ul></button>` }).join('')}</div>
      </section>
      <section class="land-band"><h2>Can'ı ikna etmeye hazır mısın?</h2><p>Bir deney 5–10 dakika sürer. Sonunda evde güvenle deneyebileceğin bir görev seni bekler.</p><button type="button" class="cat-start">Hadi deney yapalım</button></section>
      <footer class="land-foot"><strong>Labora</strong><span>BİLTAG Hackathon 2026 için geliştirildi. Altyapı: <a href="https://github.com/Mnilax/aegis" target="_blank" rel="noopener">AEGIS</a> by <a href="https://x.com/mnilax" target="_blank" rel="noopener">Mnilax</a>.</span></footer>
    </div>
    <div class="cat-top">
    <section class="cat-name" aria-label="Tanışma">
      <h2>Seninle tanışalım</h2>
      <p>Can deney boyunca sana adınla seslenecek.</p>
      <form><input name="name" required maxlength="24" autocomplete="off" placeholder="Adın ne?" aria-label="Adın"><button>Devam</button></form>
    </section>
    <h2 class="cat-hello"></h2>
    <p class="cat-say"><b>Can</b> “${CHOICES[0].claim}”</p>
    <div class="cat-bottom">
    <nav class="cat-subjects" aria-label="Ders seç">${SUBJECTS.map((name, i) => `<button type="button" aria-pressed="${!i}">${name}</button>`).join('')}</nav>
    <p class="cat-soon" hidden>Bu dersin deneyi hazırlanıyor. Şimdilik başka bir ders seç.</p>
    <section class="cat-list" aria-label="Deneyler">${CHOICES.map(({ subject, minutes, title, text, image }) => `
      <button type="button" class="cat-card"><img src="${image}" alt=""><span class="cat-body"><strong>${title}</strong><span>${text}</span>
        <span class="cat-tags"><i>${subject}</i><i>${CLOCK}${minutes} dk</i><i class="cat-done" hidden>Tamamlandı</i></span></span></button>`).join('')}
    </section>
    </div>
    </div>
    <section class="cat-detail" hidden></section>`
  const field = page.querySelector('input'), bubble = page.querySelector('.cat-say'), cards = [...page.querySelectorAll('.cat-card')], detail = page.querySelector('.cat-detail')

  /** The page of one experiment: what it is about, what the student learns, how it runs. */
  function open(choice) {
    const { subject, minutes, level, title, about, goals, claim, image, story } = choice
    detail.innerHTML = `
      <button type="button" class="cat-back">← Deneyler</button>
      <div class="cat-sheet">
        <div><img class="cat-cover" src="${image}" alt=""><p class="cat-claim"><b>Can’ın iddiası</b>“${claim}”<span>Deneyi yap ve onu ikna et.</span></p></div>
        <div>
          <h1>${title}</h1>
          <p class="cat-tags"><i>${subject}</i><i>${CLOCK}${minutes} dk</i><i>${level}</i></p>
          <p class="cat-story"><b>Görevin</b>${story}</p>
          <p class="cat-about">${about}</p>
          <h2>Bu deneyin sonunda</h2>
          <ul>${goals.map(goal => `<li>${goal}</li>`).join('')}</ul>
          <form><input name="name" required maxlength="24" autocomplete="off" placeholder="Adın ne?" aria-label="Öğrenci adı"><button class="cat-go">Deneye gir</button></form>
        </div>
      </div>`
    const name = detail.querySelector('input')
    name.value = field.value
    name.oninput = () => { field.value = name.value }
    detail.querySelector('.cat-back').onclick = () => {
      detail.hidden = true
      page.classList.remove('opened')
    }
    detail.querySelector('form').onsubmit = event => {
      event.preventDefault()
      launch(choice)
    }
    detail.hidden = false
    page.classList.add('opened')
    page.scrollTop = 0
    ;(name.value ? detail.querySelector('.cat-go') : name).focus()
  }
  function launch({ to, id }) {
    const name = field.value.trim()
    if (!name) return
    if (leaving) return
    leaving = true
    // Another name means another student: start with an empty profile.
    if (name !== ctx.store.name) ctx.store.reset()
    ctx.store.set({ name })
    ctx.bus.emit('scene:goto', { to, params: { play: id } })
  }
  /** intro → name → list: first what this is, then who you are, then what you want to do. */
  function step(name) {
    page.dataset.step = name
    page.scrollTop = 0
    if (name === 'name') field.focus()
    if (name === 'list') {
      page.querySelector('.cat-hello').textContent = `Merhaba ${field.value.trim()}! Hangi dersi seçiyorsun?`
      const chosen = subjects[Math.max(0, SUBJECTS.indexOf(wanted))]
      wanted = ''
      chosen.click()
      chosen.focus()
    }
  }
  /** Sections slide in as they come into view; the numbers count up. */
  let watcher
  function reveal() {
    watcher?.disconnect()
    watcher = new IntersectionObserver(entries => entries.forEach(({ target, isIntersecting }) => {
      if (!isIntersecting) return
      target.classList.add('seen')
      watcher.unobserve(target)
      target.querySelectorAll('[data-count]').forEach(number => {
        const goal = +number.dataset.count, start = performance.now()
        const tick = now => {
          const t = Math.min(1, (now - start) / 1400)
          number.textContent = (number.dataset.pre || '') + Math.round(goal * (1 - (1 - t) ** 3))
          if (t < 1) requestAnimationFrame(tick)
        }
        requestAnimationFrame(tick)
      })
    }), { root: page, threshold: .2 })
    page.querySelectorAll('.land > :not(.land-hero)').forEach(section => { section.classList.remove('seen'); watcher.observe(section) })
  }
  page.querySelectorAll('.cat-start').forEach(button => { button.onclick = () => step('name') })
  page.querySelectorAll('.land-ghost, .land-soft').forEach(link => { link.onclick = event => {
    event.preventDefault()
    page.querySelector('#land-how').scrollIntoView({ behavior: 'smooth' })
  } })
  // A subject card leads through the name to that subject.
  page.querySelectorAll('.land-subject').forEach(card => { card.onclick = () => { wanted = card.dataset.subject; step('name') } })
  page.querySelector('.cat-name form').onsubmit = event => {
    event.preventDefault()
    const name = field.value.trim()
    if (!name) return
    if (name !== ctx.store.name) ctx.store.reset()
    ctx.store.set({ name })
    step('list')
  }
  cards.forEach((card, i) => {
    card.onclick = () => open(CHOICES[i])
    card.onpointerenter = card.onfocus = () => { bubble.lastChild.textContent = ` “${CHOICES[i].claim}”` }
  })
  const subjects = [...page.querySelectorAll('.cat-subjects button')]
  subjects.forEach((button, i) => {
    button.onclick = () => {
      for (const other of subjects) other.setAttribute('aria-pressed', other === button)
      cards.forEach((card, k) => { card.hidden = i > 0 && CHOICES[k].subject !== SUBJECTS[i] })
      page.querySelector('.cat-soon').hidden = cards.some(card => !card.hidden)
    }
  })
  const pointermove = ({ clientX, clientY }) => {
    mouse.x = clientX / innerWidth - .5
    mouse.y = clientY / innerHeight - .5
  }
  const show = ({ name, completedExperiments }) => {
    field.value = name
    cards.forEach((card, i) => { card.querySelector('.cat-done').hidden = !completedExperiments.includes(CHOICES[i].id) })
  }

  return {
    id: 'hub',
    async init(context) {
      ctx = context
      room = createLabRoom(await loadKit())
      water = createWater()
      water.level = 1
      can = createCan()
      can.root.scale.setScalar(.6)
      group.add(room.group, water.group, can.root)
      ctx.store.subscribe(show)
    },
    enter() {
      leaving = false
      reveal()
      hush() // Nothing from the last experiment keeps talking here.
      ctx.scene.add(group)
      ctx.scene.background = new T.Color(0xc9ced3)
      fov = ctx.camera.fov
      ctx.camera.fov = FOV
      ctx.camera.updateProjectionMatrix()
      document.exitPointerLock?.()
      document.body.append(page)
      detail.hidden = true
      page.classList.remove('opened')
      // Back from an experiment: straight to the list. A fresh visit starts with the introduction.
      step(visited && ctx.store.name ? 'list' : 'intro')
      visited = true
      show(ctx.store)
      window.addEventListener('pointermove', pointermove)
      can.wave(5)
    },
    update(dt) {
      ctx.input.enabled = false // The page has its own keys and does not need the mouse look.
      time += dt
      // Potassium burns again and again behind the headline.
      if (!water.busy && (pause -= dt) < 0) {
        pause = 4.5
        const piece = water.createPiece('potassium')
        piece.scale.setScalar(.0165)
        water.group.add(piece)
        water.react('potassium', piece, () => {}).then(() => setTimeout(() => water.clean(), 1400))
      }
      water.update(dt)
      const { camera } = ctx
      camera.up.set(0, 1, 0)
      camera.position.set(EYE[0] + Math.sin(time * .25) * .05 + mouse.x * .12, EYE[1] - mouse.y * .06, EYE[2])
      camera.lookAt(at.set(...LOOK))
      can.root.position.set(.92, 1.1 + Math.sin(time * 1.2) * .015, -1)
      can.update(dt, camera.position)
      camera.updateMatrixWorld()
      at.set(.66, 1.4, -1).project(camera)
      bubble.style.translate = `calc(${((at.x + 1) / 2 * innerWidth).toFixed(1)}px - 100%) calc(${((1 - at.y) / 2 * innerHeight).toFixed(1)}px - 100%)`
    },
    exit() {
      hush()
      ctx.input.enabled = true
      window.removeEventListener('pointermove', pointermove)
      page.remove()
      water.stop()
      ctx.camera.fov = fov
      ctx.camera.updateProjectionMatrix()
      group.removeFromParent()
    },
    dispose: () => disposeTree(group)
  }
}
