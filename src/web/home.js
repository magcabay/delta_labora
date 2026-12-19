import { sky } from './sky.js'
import orbitCover from '../assets/choose-orbit.webp'
import { GUESSES, MIXES, mixOf } from '../chem/mixes.js'
import { card, liveCards } from './cards.js'
import { createCarousel } from './carousel.js'
import { EXPERIMENTS, find, withState } from './catalog-data.js'
import { EASE, escape, icon, modal, motionOff, setMotion, still } from './dom.js'
import { FILM, STEPS, TALK, WHY, art } from './home-data.js'
import { miniLab, mountMiniLab } from './refraction.js'
import { href } from './router.js'
import { benchScene, canScene } from './scenes.js'
import { createStage } from './stage.js'

export function home(app) {
  const list = withState(), minutes = EXPERIMENTS.map(choice => choice.minutes), known = app.account.user || app.store.name
  return {
    html: `
    <section class="hero">
      ${sky()}
      <div class="hero-stage" data-layout="wide"><img class="lb-still" src="${orbitCover}" alt=""><button type="button" class="can-spot" aria-label="Can’a merhaba de"></button><p class="can-bubble" role="status" hidden></p></div>
      <div class="lb-wrap hero-copy">
        <p class="lb-kicker">İnteraktif sanal laboratuvar</p>
        <h1><span>Deneyi sen yap.</span> <span>Nedenini sen <em>kanıtla.</em></span></h1>
        <p class="hero-text">Sanal laboratuvarda deney yap, gözlemlerini topla ve yapay zekâ arkadaşın Can’ı ikna et.</p>
        <div class="lb-row"><a class="lb-btn big" href="${href(known ? '/panel' : location.protocol === 'file:' ? '/deneyler' : '/kayit')}">${known ? 'Devam et' : 'Ücretsiz başla'}${icon('right')}</a><button type="button" class="lb-btn big glass" data-film>${icon('play')}Tanıtımı izle</button></div>
        <ul class="hero-facts"><li>${icon('flask',18)}${EXPERIMENTS.length} deney</li><li>${icon('clock',18)}${Math.min(...minutes)}–${Math.max(...minutes)} dk</li><li>${icon('offline',18)}Çevrimdışı erişim</li></ul>
      </div>
      <button class="scene-toggle" type="button" hidden></button>
    </section>

    <section class="lb-section how" id="nasil"><div class="lb-wrap">
      <div class="lb-head" data-reveal><h2>Labora nasıl çalışır?</h2><p>Her deney aynı dört adımdan geçer. Bir adıma dokun, nasıl olduğunu gör.</p></div>
      <div class="how-row" role="tablist" aria-label="Dört adım"><i class="how-line" aria-hidden="true"></i>${STEPS.map(({ title, short, art: paths }, i) => `<button type="button" role="tab" id="how-${i}" aria-controls="how-panel" aria-selected="${!i}" tabindex="${i ? -1 : 0}" style="--i:${i}"><span class="how-art">${art(paths)}</span><b>0${i + 1}</b><strong>${title}</strong><span>${short}</span></button>`).join('')}</div>
      <div class="how-panel" role="tabpanel" id="how-panel" aria-labelledby="how-0" tabindex="0"></div>
    </div></section>

    <section class="lb-section soft featured" aria-labelledby="featured-title"><div class="lb-wrap carousel">
      <div class="lb-head between" data-reveal><h2 id="featured-title">Öne çıkan deneyler</h2><div class="lb-row"><a class="lb-link" href="${href('/deneyler')}">Tüm deneyler ${icon('right', 18)}</a>
        <button type="button" class="lb-iconbtn" data-pause></button><button type="button" class="lb-iconbtn" data-prev aria-label="Önceki deney">${icon('prev')}</button><button type="button" class="lb-iconbtn" data-next aria-label="Sonraki deney">${icon('next')}</button></div></div>
      <div class="lb-rail" data-reveal="80"><div class="lb-track">${list.map(item => card(item, { heart: false })).join('')}</div></div>
      <div class="lb-progress"></div>
    </div></section>

    <section class="lb-section night meet" aria-labelledby="meet-title"><div class="lb-wrap meet-grid">
      <div class="meet-stage"></div>
      <div class="meet-side">
        <h2 id="meet-title" data-reveal>Bilim yolculuğunda yalnız değilsin.</h2>
        <p data-reveal="60">Can sana hazır cevap vermez. Sorar, itiraz eder, düşündürür. Bir cevap seç, sohbetin nereye gittiğini gör.</p>
        <div class="talk" data-reveal="120"><div class="talk-log" role="log" aria-label="Can ile örnek sohbet" tabindex="0"></div><div class="talk-options"></div></div>
        <p class="meet-note">Bu kısa örnek yazılı bir senaryodur. Deneyde kendi cümlelerinle yazar ya da konuşursun.</p>
      </div>
    </div></section>

    <section class="lb-section why" aria-labelledby="why-title"><div class="lb-wrap">
      <div class="lb-head" data-reveal><h2 id="why-title">Neden Labora?</h2><p>Okulunda laboratuvar olmasa da gerçek deney yapabilmen için.</p></div>
      <div class="why-grid"><ol class="why-list">${WHY.map(({ icon: name, title, text, view }, i) => `<li data-i="${i}"><span class="why-icon">${icon(name, 22)}</span><div><h3>${title}</h3><p>${text}</p><div class="why-inline">${view()}</div></div></li>`).join('')}</ol>
        <div class="why-stick"><div class="why-view">${WHY.map(({ view }, i) => `<div data-view="${i}">${view()}</div>`).join('')}</div></div></div>
    </div></section>

    <section class="lb-section soft" aria-labelledby="mini-head"><div class="lb-wrap">
      <div class="lb-head" data-reveal><h2 id="mini-head">Üye olmadan dene: ışığın kırılması</h2><p>Lazeri sürükle ya da açıyı değiştir. Hesap, optik laboratuvarındakiyle aynı: Snell yasası.</p></div>
      ${miniLab}
    </div></section>

    <section class="lb-section call"><div class="lb-wrap"><h2 data-reveal>Can’ı ikna etmeye hazır mısın?</h2><p data-reveal="60">Bir deney seç; sonunda evde güvenle deneyebileceğin bir görev seni bekliyor.</p><div class="lb-row" data-reveal="120"><a class="lb-btn big" href="${href('/deneyler')}">Deney seç ${icon('right')}</a></div></div></section>`,

    mount(root) {
      const stops = [mountHero(root, app), mountSteps(root), mountTalk(root), mountWhy(root), mountMiniLab(root.querySelector('.lb-mini'), app)]
      liveCards(root.querySelector('.carousel'), app)
      stops.push(createCarousel(root.querySelector('.carousel')))
      return () => stops.forEach(stop => stop())
    }
  }
}

/** Timers that all end with the page. */
function timers() {
  const set = new Set()
  return {
    later(ms, action) {
      const timer = setTimeout(() => { set.delete(timer); action() }, ms)
      set.add(timer)
      return timer
    },
    stop: () => set.forEach(clearTimeout)
  }
}

function mountHero(root, app) {
  const $ = selector => root.querySelector(selector), { later, stop } = timers()
  const spot = $('.can-spot'), bubble = $('.can-bubble'), host = $('.hero-stage'), narrow = matchMedia('(max-width: 1000px)')
  const layout = () => { host.dataset.layout = narrow.matches ? 'narrow' : 'wide' }
  layout()
  narrow.addEventListener('change', layout)
  let actor = null, hello = 0, hide
  const stage = createStage(host, benchScene({
    onCan: made => { actor = made },
    place(x, y, size) {
      spot.style.transform = `translate(${x - size / 2}px, ${y - size / 2}px)`
      spot.style.width = spot.style.height = size + 'px'
      const left = Math.max(150, Math.min(host.clientWidth - 150, x - size * .3))
      bubble.style.transform = `translate(${left}px, ${Math.max(150, y - size * .62)}px) translate(-50%, -100%)`
    }
  }))
  const toggle = $('.scene-toggle')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function controls() {
    toggle.hidden = !stage || reduced.matches || host.classList.contains('no-gl')
    toggle.innerHTML = icon(motionOff() ? 'play' : 'pause', 18)
    toggle.title = motionOff() ? 'Animasyonları başlat' : 'Animasyonları durdur'
    toggle.setAttribute('aria-label', toggle.title)
    stage?.poke()
  }
  toggle.onclick = () => setMotion(motionOff())
  window.addEventListener('labora:motion', controls)
  reduced.addEventListener('change', controls)
  controls()
  if (!stage) spot.hidden = true
  else stage.ready.then(() => {
    spot.hidden = host.classList.contains('no-gl')
    controls()
  })
  spot.onpointerenter = spot.onfocus = () => { actor?.mood('surprised', 1); stage?.poke() }
  spot.onclick = () => {
    const name = app.store.name
    const lines = [`Merhaba${name ? ' ' + name : ''}! Ben Can. Bence uzayda yer çekimi yok. Aksini kanıtlayabilir misin?`, 'Sana bir sır vereyim: Çoğu iddiam yanlış. Bulmak sana kalmış!', 'Deneyler sayfasında seni bekliyorum.']
    bubble.textContent = lines[hello++ % lines.length]
    bubble.hidden = false
    actor?.wave(2.5)
    actor?.talk(true)
    stage?.poke()
    clearTimeout(hide)
    hide = later(1800, () => { actor?.talk(false); stage?.poke(); hide = later(4200, () => { bubble.hidden = true }) })
  }
  $('[data-film]').onclick = () => openFilm(app)
  return () => {
    stop()
    stage?.dispose()
    window.removeEventListener('labora:motion', controls)
    reduced.removeEventListener('change', controls)
    narrow.removeEventListener('change', layout)
  }
}

function mountSteps(root) {
  const row = root.querySelector('.how-row'), tabs = [...row.querySelectorAll('[role=tab]')], panel = root.querySelector('.how-panel')
  function demoOf({ demo }) {
    if (demo.options) return `<div class="how-ask"><p>${demo.ask}</p>${demo.options.map((option, k) => `<button type="button" aria-pressed="false" data-k="${k}">${option}</button>`).join('')}<p class="how-reply" role="status"></p></div>`
    if (demo.table) return `<figure><table>${demo.table.map((cells, r) => `<tr>${cells.map(cell => r ? `<td>${cell}</td>` : `<th>${cell}</th>`).join('')}</tr>`).join('')}</table><figcaption>${demo.caption}</figcaption></figure>`
    return `<figure><img src="${demo.image}" alt="" loading="lazy"><figcaption>${demo.caption}</figcaption></figure>`
  }
  function choose(i, focus) {
    const step = STEPS[i], { title, text, demo } = step
    tabs.forEach((tab, k) => { tab.setAttribute('aria-selected', k === i); tab.tabIndex = k === i ? 0 : -1 })
    if (focus) tabs[i].focus()
    panel.setAttribute('aria-labelledby', 'how-' + i)
    panel.innerHTML = `<div><h3>${title}</h3><p>${text}</p><a class="lb-link" href="${href('/deney/' + demo.id)}">${escape(find(demo.id)?.title ?? 'Deneyi gör')} ${icon('right', 18)}</a></div><div class="how-demo">${demoOf(step)}</div>`
    for (const button of panel.querySelectorAll('[data-k]')) button.onclick = () => {
      panel.querySelectorAll('[data-k]').forEach(other => other.setAttribute('aria-pressed', other === button))
      panel.querySelector('.how-reply').textContent = demo.reply[button.dataset.k]
    }
    if (!still()) panel.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE })
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => choose(i)
    tab.onkeydown = event => {
      const to = { ArrowRight: i + 1, ArrowDown: i + 1, ArrowLeft: i - 1, ArrowUp: i - 1, Home: 0, End: 3 }[event.key]
      if (to === undefined) return
      event.preventDefault()
      choose((to + 4) % 4, true)
    }
  })
  choose(0)
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    row.classList.add('seen')
    watcher.disconnect()
  }, { threshold: .3 })
  watcher.observe(row)
  return () => watcher.disconnect()
}

function mountTalk(root) {
  const host = root.querySelector('.meet-stage'), log = root.querySelector('.talk-log'), options = root.querySelector('.talk-options'), { later, stop } = timers()
  let buddy = null, stage = null, turn = 0
  const act = (mood, talking) => { if (mood) buddy?.mood(mood); buddy?.talk(talking); stage?.poke() }
  // The second 3D picture is only made when it comes near the screen.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    near.disconnect()
    stage = createStage(host, canScene({ onCan: made => { buddy = made; made.mood('stubborn') } }), { fov: 26 })
  }, { rootMargin: '300px' })
  near.observe(host)

  function say(who, text) {
    const line = Object.assign(document.createElement('p'), { className: who, innerHTML: `<b>${who === 'can' ? 'Can' : 'Sen'}</b><span>${escape(text)}</span>` })
    log.append(line)
    if (!still()) line.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE })
    log.scrollTop = log.scrollHeight
  }
  function answer(text, next) {
    say('me', text)
    log.focus({ preventScroll: true })
    speak(next)
  }
  function speak(name) {
    const { can, mood, options: answers } = TALK[name], mine = ++turn, then = (ms, action) => later(ms, () => { if (mine === turn) action() })
    options.replaceChildren()
    act('thinking', false)
    const typing = Object.assign(document.createElement('p'), { className: 'can typing', innerHTML: '<b>Can</b><span aria-label="Can yazıyor"><i></i><i></i><i></i></span>' })
    log.append(typing)
    log.scrollTop = log.scrollHeight
    then(still() ? 200 : 900, () => {
      typing.remove()
      say('can', can)
      act(mood, true)
      then(Math.min(2600, can.length * 32), () => act('', false))
      if (answers.length) {
        options.replaceChildren(...answers.map(([text, next]) => Object.assign(document.createElement('button'), { type: 'button', textContent: text, onclick: () => answer(text, next) })))
        return
      }
      options.innerHTML = `<a class="lb-btn small" href="${href('/deney/orbit')}">Uydu deneyinde kanıtla ${icon('right', 18)}</a><button type="button">Baştan başla</button>`
      options.querySelector('button').onclick = () => { log.replaceChildren(); speak('start') }
    })
  }
  const begin = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return
    begin.disconnect()
    speak('start')
  }, { threshold: .3 })
  begin.observe(log.parentElement)
  return () => {
    stop()
    near.disconnect()
    begin.disconnect()
    stage?.dispose()
  }
}

/** The previews exist twice: beside the list on a wide screen, inside it on a small one. */
function mountWhy(root) {
  const points = [...root.querySelectorAll('.why-list > li')], views = [...root.querySelectorAll('.why-view > [data-view]')]
  const activate = i => {
    points.forEach((point, k) => point.classList.toggle('on', k === i))
    views.forEach((view, k) => { view.classList.toggle('on', k === i); view.inert = k !== i })
  }
  activate(0)
  // The point in the middle of the screen decides which preview is shown. The page itself scrolls as always.
  const watcher = new IntersectionObserver(entries => { for (const { target, isIntersecting } of entries) if (isIntersecting) activate(+target.dataset.i) }, { rootMargin: '-45% 0px -50% 0px' })
  points.forEach(point => watcher.observe(point))

  for (const word of root.querySelectorAll('.why-words button')) word.onclick = () => {
    const on = word.getAttribute('aria-pressed') !== 'true'
    word.setAttribute('aria-pressed', on)
    word.textContent = on ? word.dataset.tr : word.dataset.en
    word.lang = on ? 'tr' : 'en'
  }
  for (const box of root.querySelectorAll('.why-mix')) {
    const [a, b] = box.querySelectorAll('select'), out = box.querySelector('.why-mix-out')
    const draw = () => {
      if (a.value === b.value) {
        out.className = 'why-mix-out'
        out.innerHTML = '<span>İki farklı madde seç.</span>'
        return
      }
      const { title, text, result, home } = MIXES[mixOf(a.value, b.value)], danger = result === GUESSES.length - 1
      out.className = 'why-mix-out ' + (danger ? 'danger' : 'safe')
      out.innerHTML = `${icon(danger ? 'warning' : 'done', 22)}<strong>${title}</strong><span>${text}</span><small>${home}</small>`
    }
    a.onchange = b.onchange = draw
    draw()
  }
  for (const box of root.querySelectorAll('.why-ask')) {
    const out = box.querySelector('[role=status]'), { why, recap } = MIXES.layers
    for (const button of box.querySelectorAll('button')) button.onclick = () => {
      const i = +button.dataset.i
      button.classList.add(i ? 'wrong' : 'right')
      out.innerHTML = `<b>Can</b> ${why[i]}${i ? ` ${recap} Hadi tekrar dene!` : ''}`
    }
  }
  for (const image of root.querySelectorAll('[data-tilt]')) {
    image.onpointermove = event => {
      if (still() || event.pointerType !== 'mouse') return
      const box = image.getBoundingClientRect()
      image.style.transform = `perspective(900px) rotateY(${((event.clientX - box.left) / box.width - .5) * 5}deg) rotateX(${(.5 - (event.clientY - box.top) / box.height) * 5}deg)`
    }
    image.onpointerleave = () => { image.style.transform = '' }
  }
  const switches = root.querySelectorAll('[data-motion]')
  switches.forEach(button => { button.onclick = () => setMotion(motionOff()) })
  const motion = () => switches.forEach(button => button.setAttribute('aria-checked', motionOff()))
  const net = () => root.querySelectorAll('.why-net').forEach(text => { text.textContent = navigator.onLine ? 'Şu an internete bağlısın.' : 'Şu an internete bağlı değilsin, ama sayfa çalışıyor.' })
  net()
  const events = [['labora:motion', motion], ['online', net], ['offline', net]]
  events.forEach(([name, listener]) => window.addEventListener(name, listener))
  return () => {
    watcher.disconnect()
    events.forEach(([name, listener]) => window.removeEventListener(name, listener))
  }
}

const PART = 6500
/** "Tanıtımı izle": pictures of the real experiments with captions, like a short film. */
function openFilm(app) {
  let at = 0, used = 0, last = performance.now(), playing = true, raf = 0
  const dialog = modal(`<div class="lb-film"><div class="lb-film-view">${FILM.map(({ image }) => `<img src="${image}" alt="">`).join('')}<p class="lb-film-text" role="status"></p></div>
    <div class="lb-film-bar"><button type="button" class="lb-iconbtn" data-play></button><div class="lb-film-parts">${FILM.map((_, i) => `<button type="button" aria-label="${i + 1}. bölüm"><i></i></button>`).join('')}</div><button type="button" class="lb-btn small" data-begin>Deneylere git</button></div></div>`,
  { label: 'Labora tanıtımı', className: 'film', onClose: () => cancelAnimationFrame(raf) })
  const images = [...dialog.querySelectorAll('img')], parts = [...dialog.querySelectorAll('.lb-film-parts button')], text = dialog.querySelector('.lb-film-text'), play = dialog.querySelector('[data-play]')
  const over = () => at === FILM.length - 1 && used >= PART
  function drawPlay() {
    play.innerHTML = icon(over() ? 'reset' : playing ? 'pause' : 'play')
    play.setAttribute('aria-label', over() ? 'Baştan izle' : playing ? 'Duraklat' : 'Oynat')
  }
  function show(i) {
    at = i
    used = 0
    images.forEach((image, k) => image.classList.toggle('on', k === i))
    text.textContent = FILM[i].text
    drawPlay()
  }
  function loop(now) {
    raf = requestAnimationFrame(loop)
    if (playing && !over()) {
      used += now - last
      if (over()) { playing = false; drawPlay() } else if (used >= PART) show(at + 1)
    }
    last = now
    parts.forEach((part, i) => part.style.setProperty('--share', i < at ? 1 : i > at ? 0 : Math.min(1, used / PART)))
  }
  play.onclick = () => {
    if (over()) {
      playing = true
      return show(0)
    }
    playing = !playing
    drawPlay()
  }
  parts.forEach((part, i) => { part.onclick = () => show(i) })
  dialog.querySelector('[data-begin]').onclick = () => { dialog.close(); app.go('/deneyler') }
  show(0)
  raf = requestAnimationFrame(loop)
}
