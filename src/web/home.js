import refractionVideo from '../assets/study-refraction.webm'
import springVideo from '../assets/study-spring.webm'
import divisionVideo from '../assets/study-division.webm'
import freeVideo from '../assets/study-free.webm'
import orbitVideo from '../assets/study-orbit.webm'
import { mountStudies } from './studies.js'
import orbitCover from '../assets/choose-orbit.webp'
import { cover } from './cards.js'
import { createCarousel } from './carousel.js'
import { withState } from './catalog-data.js'
import { icon, modal, motionOff, setMotion, still } from './dom.js'
import { FILM, WHY } from './home-data.js'
import { labHtml, mountJourney } from './journey.js'
import { href } from './router.js'
import { mountEarth } from './scenes.js'

// The music clip (study-music.webm) waits with the music experiments, which are "Yakında" for now. A station without a clip shows a picture.
const clips = { refraction: refractionVideo, spring: springVideo, division: divisionVideo, free: freeVideo, orbit: orbitVideo }, stills = { orbit: orbitCover }

// Fictional lab assignments, with real city coordinates in degrees.
const stations = [
  ['division', 'Hücre bölünmesi', 'Lizbon', 38.72, -9.14],
  ['refraction', 'Işığın kırılması', 'İstanbul', 41.01, 28.98],
  ['spring', 'Yay ve kütle', 'Taşkent', 41.3, 69.24],
  ['orbit', 'Uydu yörüngesi', 'Kano', 12, 8.52],
  ['free', 'Serbest laboratuvar', 'Cibuti', 11.57, 43.15]
]

export function home(app) {
  const known = app.account.user || app.store.name
  return {
    html: `
    <section class="journey night"><i id="nasil" aria-hidden="true"></i><div class="journey-view">
      <div class="showcase">
        <div class="hero-stage" role="group" tabindex="0" aria-label="Deney haritası. Dünya’yı sürükle veya yön tuşlarıyla döndür.">
          <img class="lb-still" src="${orbitCover}" alt="Dünya">
        </div>
        <div class="veil"></div>
        <span class="city" aria-hidden="true">İstanbul</span>
      </div>
      <div class="intro">
        <div class="studies">${stations.map(([id, title, city, lat, lon], i) => `
          <a class="study study-${i}" data-lat="${lat}" data-lon="${lon}" href="${href('/deney/' + id)}" aria-label="${city}, ${title} deneyini incele">
            <figure>${clips[id] ? `<video data-study="${id}" src="${clips[id]}" muted loop playsinline preload="auto" aria-hidden="true"></video>` : `<img src="${stills[id]}" alt="" aria-hidden="true">`}
            <figcaption><small>${city}</small>${title}</figcaption></figure>
          </a>`).join('')}</div>
        <div class="lb-wrap discovery-copy">
          <h1>Dünya senin laboratuvarın.</h1>
          <p>Bir şehir seç, deneyini yap ve bulgularını Can’la tartış.</p>
          <div class="lb-row">
            <a class="lb-btn" href="${href(known ? '/panel' : '/deneyler')}">${known ? 'Devam et' : 'Deneylere başla'} ${icon('right', 18)}</a>
            <button type="button" class="lb-btn ghost" data-film>${icon('play', 16)}Tanıtımı izle</button>
          </div>
        </div>
        <div class="globe-actions">
          <button type="button" class="atlas-reset" hidden>Haritayı sıfırla</button>
          <button type="button" class="explore-more">İstanbul’a in ${icon('down', 20)}</button>
          <button class="scene-toggle" type="button" hidden></button>
        </div>
      </div>
      ${labHtml}
    </div></section>

    <section class="collection carousel night" aria-labelledby="collection-title">
      <div class="lb-wrap collection-head"><h2 id="collection-title">Başka bir deney seç</h2><div class="lb-row"><a class="lb-link" href="${href('/deneyler')}">Tüm deneyler ${icon('right', 18)}</a>
        <button type="button" class="lb-iconbtn" data-pause></button><button type="button" class="lb-iconbtn" data-prev aria-label="Önceki deney">${icon('left')}</button><button type="button" class="lb-iconbtn" data-next aria-label="Sonraki deney">${icon('right')}</button></div></div>
      <div class="lb-rail"><div class="lb-track">${withState().map(cover).join('')}</div></div>
      <div class="lb-wrap"><div class="lb-progress"></div></div>
    </section>

    <section class="why" aria-labelledby="why-title"><div class="lb-wrap why-grid">
      <div><h2 id="why-title" data-reveal>Neden Labora?</h2>
        <ol class="why-list">${WHY.map(({ title, text, view }, i) => `<li data-i="${i}"><h3>${title}</h3><p>${text}</p><div class="why-inline">${view()}</div></li>`).join('')}</ol></div>
      <div class="why-stick"><div class="why-view">${WHY.map(({ view }, i) => `<div data-view="${i}">${view()}</div>`).join('')}</div></div>
    </div></section>

    <section class="call"><div class="lb-wrap"><h2 data-reveal>Can’ı ikna etmeye hazır mısın?</h2><a class="lb-btn big" href="${href('/deneyler')}" data-reveal="80">Deneyini seç ${icon('right')}</a></div></section>`,

    mount(root) {
      const stops = [mountHero(root, app), mountWhy(root), createCarousel(root.querySelector('.carousel'))]
      return () => stops.forEach(stop => stop())
    }
  }
}

function mountHero(root, app) {
  const $ = selector => root.querySelector(selector)
  $('.explore-more').onclick = () => $('#nasil').scrollIntoView({ behavior: still() ? 'auto' : 'smooth' })
  const globe = mountEarth($('.hero-stage'))
  const journey = mountJourney(root.querySelector('.journey'), globe)
  const studies = mountStudies($('.intro'))
  const toggle = $('.scene-toggle'), reduced = matchMedia('(prefers-reduced-motion: reduce)')
  function controls() {
    toggle.hidden = reduced.matches
    toggle.innerHTML = icon(motionOff() ? 'play' : 'pause', 16)
    toggle.title = motionOff() ? 'Animasyonları başlat' : 'Animasyonları durdur'
    toggle.setAttribute('aria-label', toggle.title)
  }
  toggle.onclick = () => setMotion(motionOff())
  window.addEventListener('labora:motion', controls)
  reduced.addEventListener('change', controls)
  controls()
  $('[data-film]').onclick = () => openFilm(app)
  return () => {
    journey()
    globe.dispose()
    studies()
    window.removeEventListener('labora:motion', controls)
    reduced.removeEventListener('change', controls)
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

  for (const image of root.querySelectorAll('[data-tilt]')) {
    image.onpointermove = event => {
      if (still() || event.pointerType !== 'mouse') return
      const box = image.getBoundingClientRect()
      image.style.transform = `perspective(900px) rotateY(${((event.clientX - box.left) / box.width - .5) * 5}deg) rotateX(${(.5 - (event.clientY - box.top) / box.height) * 5}deg)`
    }
    image.onpointerleave = () => { image.style.transform = '' }
  }
  const net = () => root.querySelectorAll('.why-net').forEach(text => { text.textContent = navigator.onLine ? 'Şu an internete bağlısın.' : 'Şu an internete bağlı değilsin, ama sayfa çalışıyor.' })
  net()
  const events = [['online', net], ['offline', net]]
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
  { label: 'Labora tanıtımı', className: 'film night', onClose: () => cancelAnimationFrame(raf) })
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
