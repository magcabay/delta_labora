import * as T from 'three'
import { loadKit } from '../chem/kit.js'
import { createLabRoom } from '../chem/lab-room.js'
import { createWater } from '../chem/water.js'
import { createCan } from '../core/can.js'
import { disposeTree } from '../core/room.js'
import { hush } from '../core/speech.js'
import { CHOICES, STEPS, SUBJECTS } from './experiments.js'
import './catalog.css'

const FOV = 46, EYE = [-.5, 1.62, 1.45], LOOK = [-.5, 1.06, -.3]
const CLOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.5 2"/></svg>'

/**
 * Entrance: catalog of the experiments in front of the living laboratory.
 * @returns {import('../core/contracts.js').LabScene}
 */
export function createHubScene() {
  const group = new T.Group(), mouse = { x: 0, y: 0 }, at = new T.Vector3(), page = document.createElement('main')
  let ctx, room, water, can, fov, pause = 1.5, time = 0, leaving = false, visited = false
  page.className = 'catalog'
  page.innerHTML = `
    <div class="cat-top">
    <section class="cat-hero">
      <p class="cat-kicker">Sanal laboratuvar · Kimya, fizik, uzay</p>
      <h1><span>Sana cevabı vermiyoruz.</span><br><span><em>Kanıtlamanı</em> sağlıyoruz.</span></h1>
      <p>Tehlikeli ya da okulda yapılamayan deneyleri kendi ellerinle yap. Her gözlemden sonra “Neden?” diye sor, sonra yapay zekâ arkadaşın Can'ı ikna et.</p>
      <button type="button" class="cat-start">Hadi deney yapalım</button>
    </section>
    <div class="cat-orbs">${CHOICES.map(({ image, tease, title }) => `<button type="button" class="cat-orb" aria-label="${title}"><img src="${image}" alt=""><span>${tease}</span></button>`).join('')}</div>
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
    <section class="cat-how">
      <h2>Bir deney nasıl ilerler?</h2>
      <ol>${STEPS.map(({ title, text, image }, i) => `<li><img src="${image}" alt="" loading="lazy"><h3><b>${i + 1}</b>${title}</h3><p>${text}</p></li>`).join('')}</ol>
    </section>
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
      subjects[0].focus()
    }
  }
  page.querySelector('.cat-start').onclick = () => step('name')
  page.querySelectorAll('.cat-orb').forEach((orb, i) => { orb.onclick = () => open(CHOICES[i]) })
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
