// The site around the laboratory: pages, navigation and the way into an experiment and back.
import './site.css'
import './pages.css'
import './interface.css'
import './home.css'
import './panel.css'
import './workspace.css'
import { onTravel } from '../chem/study.js'
import { createBus } from '../core/bus.js'
import { SCENE_TITLES } from '../core/contracts.js'
import { hush } from '../core/speech.js'
import { createStore } from '../core/store.js'
import { createAccount } from './account.js'
import { EXPERIMENTS, SOON, find, findPage } from './catalog-data.js'
import { EASE, darkTheme, escape, icon, loadTheme, logo, modal, motionOff, reveal, setMotion, setTheme, still, toast } from './dom.js'
import { snapshot } from './progress.js'
import { createRouter, here, href, match } from './router.js'
import { about, missing, privacy, terms } from './about.js'
import { forgot, login, register, startOf } from './auth.js'
import { catalog, detail } from './catalog.js'
import { home } from './home.js'
import { quiz } from './quiz.js'
import { badgesPage, courses, experiments, notebook, panel, profile, progress, sheet } from './student.js'
import { lessons, openInvite, parent, pupil, pupils, skillMap, teacher } from './watchers.js'
import { frame } from './workspace.js'

/** Every page: { pattern, title, page(app, params) → { html, mount?(root) → cleanup } }. bare: no footer. live: a personal page, drawn again when the account changes. shared: public, but inside the workspace of someone who is known. */
const PAGES = [
  { pattern: '/', title: 'Sanal fen laboratuvarı', page: home },
  { pattern: '/deneyler', title: 'Deneyler', page: catalog, shared: '/deneyler' },
  { pattern: '/deney/:id', title: ({ id }) => find(id)?.title, page: detail, shared: '/deneyler' },
  { pattern: '/test', title: 'Test çöz', page: quiz, shared: '/test' },
  { pattern: '/giris', title: 'Giriş yap', page: login, bare: true },
  { pattern: '/kayit', title: 'Kayıt ol', page: register, bare: true },
  { pattern: '/sifremi-unuttum', title: 'Şifremi unuttum', page: forgot, bare: true },
  { pattern: '/panel', title: 'Panelim', page: panel, live: true },
  { pattern: '/ilerlemem', title: 'İlerlemem', page: progress, live: true },
  { pattern: '/kurslarim', title: 'Kurslarım', page: courses, live: true },
  { pattern: '/deneylerim', title: 'Deneylerim', page: experiments, live: true },
  { pattern: '/defterim', title: 'Defterim', page: notebook, live: true },
  { pattern: '/defterim/:key', title: ({ key }) => findPage(key)?.title ?? 'Defter sayfası', page: sheet, live: true },
  { pattern: '/basarilarim', title: 'Rozetler ve kartlar', page: badgesPage, live: true },
  { pattern: '/profil', title: 'Profilim', page: profile, live: true },
  { pattern: '/ogretmen', title: 'Panelim', page: teacher, live: true },
  { pattern: '/ogretmen/ogrenciler', title: 'Öğrencilerim', page: pupils, live: true },
  { pattern: '/ogretmen/ogrenci/:id', title: 'Öğrenci', page: pupil, live: true },
  { pattern: '/ogretmen/dersler', title: 'Dersler', page: lessons, live: true },
  { pattern: '/ogretmen/beceriler', title: 'Maarif becerileri', page: skillMap, live: true },
  { pattern: '/veli', title: 'Panelim', page: parent.ozet, live: true },
  { pattern: '/veli/kurslar', title: 'Kursları', page: parent.kurslar, live: true },
  { pattern: '/veli/deneyler', title: 'Deneyleri', page: parent.deneyler, live: true },
  { pattern: '/veli/gelisim', title: 'Gelişimi', page: parent.gelisim, live: true },
  { pattern: '/veli/rapor', title: 'Rapor', page: parent.rapor, live: true },
  { pattern: '/hakkinda', title: 'Hakkında', page: about },
  { pattern: '/gizlilik', title: 'Gizlilik politikası', page: privacy },
  { pattern: '/kosullar', title: 'Kullanım koşulları', page: terms }
]
const MENU = [['/deneyler', 'Deneyler'], ['/test', 'Test çöz'], ['/#nasil', 'Nasıl çalışır?'], ['/hakkinda', 'Hakkında']]

function storage() {
  try { return window.localStorage } catch { return null }
}

/** @param {{ createApp: Function, scenes: object, overlays: object }} laboratory Started with the first experiment */
export function startSite({ createApp, scenes, overlays }) {
  const bus = createBus(), store = createStore(storage()), site = document.createElement('div')
  site.className = 'site'
  loadTheme()
  site.innerHTML = `
    <a class="lb-skip" href="#main">İçeriğe geç</a>
    <header class="lb-nav">
      <div class="lb-wrap lb-nav-row">
        <a class="lb-logo" href="${href('/')}" aria-label="Labora ana sayfa">${logo}<span>Labora</span></a>
        <nav class="lb-crumbs" aria-label="Konum"></nav>
        <nav class="lb-menu" id="lb-menu" aria-label="Ana menü">${MENU.map(([path, text]) => `<a href="${href(path)}" data-path="${path}">${text}</a>`).join('')}<i class="lb-menu-line" aria-hidden="true"></i><div class="lb-menu-user"></div></nav>
        <button type="button" class="lb-iconbtn lb-theme"></button>
        <div class="lb-nav-user"></div>
        <button type="button" class="lb-burger" aria-expanded="false" aria-controls="lb-menu" aria-label="Menüyü aç"><i></i><i></i><i></i></button>
      </div>
    </header>
    <main id="main" tabindex="-1"></main>
    <footer class="lb-foot">
      <div class="lb-wrap">
        <p class="lb-foot-say">Laboratuvarı olmayan okulun öğrencisi de gerçek deney yapsın diye.</p>
        <div class="lb-foot-links">
          <nav aria-label="Platform"><a href="${href('/deneyler')}">Deneyler</a><a href="${href('/panel')}">Panelim</a><a href="${href('/ogretmen')}">Öğretmenler</a><a href="${href('/veli')}">Veliler</a></nav>
          <nav aria-label="Proje"><a href="${href('/hakkinda')}">Hakkında</a><a href="${href('/hakkinda#iletisim')}">İletişim</a><a href="${href('/gizlilik')}">Gizlilik</a><a href="${href('/kosullar')}">Koşullar</a><a href="https://github.com/magcabay/sanal-laboratuvar" target="_blank" rel="noopener">GitHub</a></nav>
        </div>
        <div class="lb-foot-end"><a class="lb-logo" href="${href('/')}">${logo}<span>Labora</span></a><button type="button" class="lb-motion" aria-pressed="false"></button></div>
      </div>
    </footer>
    <p class="lb-sr" role="status" id="lb-announce"></p>`
  const $ = selector => site.querySelector(selector), main = $('#main'), nav = $('.lb-nav'), menu = $('.lb-menu'), line = $('.lb-menu-line'), burger = $('.lb-burger')

  // ——— Laboratory ———
  let lab = null, leaving = null, inLab = false, wanted = null
  const loader = document.createElement('div')
  loader.className = 'lb-loader'
  loader.setAttribute('role', 'status')
  loader.hidden = true

  /** Finished pages of the notebook count as completed, also after the experiment is started again. */
  function settle() {
    const { journal } = snapshot(), done = Object.entries(journal).filter(([, page]) => page.done).map(([key]) => findPage(key)?.id).filter(Boolean)
    if (done.some(id => !store.completedExperiments.includes(id))) store.set({ completedExperiments: [...store.completedExperiments, ...done] })
  }
  /** The page side of the laboratory: "Deneyler", H and every "Deneylere dön" lead here. */
  const hub = () => ({
    id: 'hub', covered: true,
    init() {},
    enter() {
      hush()
      document.exitPointerLock?.()
      inLab = false
      wanted = null
      settle()
      account.push()
      document.body.classList.add('on-site')
      loader.hidden = true
      if (here().path.startsWith('/laboratuvar/')) app.go('/deneyler', { replace: true })
      else app.refresh()
    },
    update() { lab.input.enabled = false },
    exit() {},
    dispose() {}
  })
  async function enterLab(id) {
    const choice = find(id), to = choice?.to ?? (Object.hasOwn(scenes, id) ? id : null)
    if (!to) return false
    if (inLab || wanted === id) return true
    wanted = id
    const params = choice ? { play: choice.id } : {}
    loader.innerHTML = `<div>${logo}<strong>${escape(choice?.title ?? SCENE_TITLES[to])}</strong><span>Laboratuvar hazırlanıyor</span><i></i></div>`
    loader.hidden = false
    document.title = (choice?.title ?? SCENE_TITLES[to]) + ' · Labora'
    delete document.body.dataset.scene
    const arrived = new Promise(resolve => {
      const watch = new MutationObserver(() => {
        if (document.body.dataset.scene !== to) return
        watch.disconnect()
        resolve()
      })
      watch.observe(document.body, { attributes: true, attributeFilter: ['data-scene'] })
    })
    arrived.then(() => {
      if (wanted !== id) return
      inLab = true
      wanted = null
      document.body.classList.remove('on-site')
      window.dispatchEvent(new Event('resize'))
      loader.hidden = true
    })
    // Two frames, so that the loading screen is really drawn before the heavy work.
    await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve, 30)))
    if (wanted !== id) return true
    if (lab) bus.emit('scene:goto', { to, params })
    else {
      leaving ??= createApp({ scenes: { ...scenes, hub }, overlays, start: to, params, bus, store })
      try {
        lab = await leaving
        onTravel(openPage) // The laboratory set its own way; from a page of the site the address has to change too.
        // The student went back while the laboratory was still loading.
        if (!here().path.startsWith('/laboratuvar/')) bus.emit('scene:goto', { to: 'hub' })
      } catch (error) {
        console.error('[site] laboratory', error)
        leaving = null
        wanted = null
        loader.hidden = true
        app.go('/deneyler', { replace: true })
        toast('3B laboratuvar açılamadı. Tarayıcında WebGL 2 desteği açık olmalı.', 'error')
      }
    }
    return true
  }
  bus.on('scene:goto', ({ to, params }) => {
    // One experiment can lead to another (Can's challenge). The address follows.
    if (to === 'hub' || !inLab) return
    const next = find(params?.play ?? params?.retry)?.id ?? EXPERIMENTS.find(choice => choice.to === to && to !== 'physics-lab')?.id ?? to
    app.go('/laboratuvar/' + next, { replace: true, quiet: true })
  })
  /** "Deneyde bul" of the study window. */
  const openPage = page => {
    const choice = findPage(page)
    if (!choice) return
    if (choice.soon) return void toast(SOON)
    if (inLab) bus.emit('scene:goto', choice.to === 'physics-lab' ? { to: choice.to, params: { play: choice.id } } : { to: choice.to })
    else app.start(choice.id)
  }
  onTravel(openPage)
  bus.on('experiment:done', () => setTimeout(() => account.push(), 0))

  // ——— Pages ———
  let cleanup = [], current = null
  const app = {
    bus, store, href,
    /** Where the visitor is, in the bar of the workspace: [[path, text], …, ['', text]]. */
    crumbs: list => { $('.lb-crumbs').innerHTML = list.map(([path, text]) => path ? `<a href="${href(path)}">${escape(text)}</a>${icon('next', 14)}` : `<span aria-current="page">${escape(text)}</span>`).join('') },
    go: (path, options) => router.go(path, options),
    /** Draws the current page again, for example after the student came back from an experiment. */
    refresh: () => show(here(), { back: true, y: scrollY, quick: true }),
    get account() { return account },
    /** True once the laboratory runs: it keeps the notebook of the student in memory. */
    get labStarted() { return Boolean(lab || leaving) },
    /** Into the experiment. Can speaks to the student by name, so a guest is asked once. */
    start(id) {
      if (find(id)?.soon) return void toast(SOON)
      if (store.name) return app.go('/laboratuvar/' + id)
      const dialog = modal(`<form class="lb-name"><h2>Sana nasıl seslenelim?</h2><p>Can deney boyunca seninle adınla konuşur. Adın yalnız bu bilgisayarda kalır.</p>
        <label class="lb-field"><span>Adın</span><input name="name" maxlength="24" autocomplete="given-name" required></label>
        <div class="lb-row"><button class="lb-btn">Deneye gir ${icon('right')}</button><button type="button" class="lb-btn ghost">Adımı yazmadan gir</button></div></form>`, { label: 'Adın' })
      const enter = name => {
        store.set({ name })
        dialog.close()
        app.go('/laboratuvar/' + id)
      }
      dialog.querySelector('form').onsubmit = event => {
        event.preventDefault()
        const name = dialog.querySelector('input').value.trim()
        if (name) enter(name)
      }
      dialog.querySelector('.ghost').onclick = () => enter('Öğrenci')
      dialog.querySelector('input').focus()
    }
  }
  const account = createAccount({ store, onChange: () => { 
    drawUser()
    window.dispatchEvent(new Event('labora:account'))
    if (current?.live && !here().path.startsWith('/laboratuvar/')) app.refresh()
  } })

  function show(place, { back, y, quick = false }) {
    const room = match('/laboratuvar/:id', place.path)
    if (room) {
      // An experiment marked soon (src/hub/experiments.js) opens its page, which says "Yakında", not the laboratory.
      const soon = find(room.id)?.soon ? find(room.id) : EXPERIMENTS.find(choice => choice.soon && choice.to === room.id)
      if (soon) {
        toast(SOON)
        return void app.go('/deney/' + soon.id, { replace: true })
      }
      if (find(room.id) || Object.hasOwn(scenes, room.id)) {
        closeMenu()
        return void enterLab(room.id)
      }
    } else if (inLab || wanted) {
      // Back button of the browser inside an experiment.
      wanted = null
      loader.hidden = true
      if (lab) return void bus.emit('scene:goto', { to: 'hub' })
    }
    let found = null, params = null
    for (const page of PAGES) if ((params = match(page.pattern, place.path))) { found = page; break }
    const title = typeof found?.title === 'function' ? found.title(params) : found?.title
    if (!title) found = null
    // The same page again with another #part only scrolls.
    if (found && current?.path === place.path && !quick && !back && place.anchor) return scrollToPart(place.anchor)
    const view = (found?.page ?? missing)(app, { ...params, query: place.query })
    if (view.redirect) return app.go(view.redirect, { replace: true })
    for (const stop of cleanup) stop?.()
    cleanup = []
    document.querySelectorAll('.lb-modal[open]').forEach(dialog => dialog.close())
    main.innerHTML = found?.shared && (account.user || store.name) ? frame(account.user, found.shared, view.html) : view.html
    // A personal page has its own side bar; the menu and the footer of the public site step back.
    const inside = site.classList.toggle('inside', Boolean(main.querySelector('.with-side')))
    app.crumbs(inside ? view.crumbs ?? [['', title]] : [])
    current = { path: place.path, live: found?.live }
    document.title = (title ?? 'Sayfa bulunamadı') + ' · Labora'
    site.dataset.bare = String(Boolean(found?.bare))
    onScroll()
    cleanup.push(view.mount?.(main), quick ? null : reveal(main))
    closeMenu()
    drawMenu()
    if (place.anchor && !back) requestAnimationFrame(() => scrollToPart(place.anchor, true))
    else window.scrollTo(0, y)
    if (quick) return
    if (!still()) (main.querySelector('.side-main') ?? main).animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE })
    if (started) {
      $('#lb-announce').textContent = document.title
      main.focus({ preventScroll: true })
    }
  }
  function scrollToPart(id, jump = false) {
    const part = document.getElementById(id)
    if (!part) return
    part.scrollIntoView({ behavior: jump || still() ? 'auto' : 'smooth', block: 'start' })
    history.replaceState(history.state, '', href(here().path + '#' + id))
    drawMenu()
  }

  // ——— Navigation bar ———
  function drawMenu() {
    const { path, anchor } = here(), key = path === '/' && anchor === 'nasil' ? '/#nasil' : path === '/deneyler' || path.startsWith('/deney/') ? '/deneyler' : path
    let active = null
    for (const link of menu.querySelectorAll('a[data-path]')) {
      const on = link.dataset.path === key
      if (on) { link.setAttribute('aria-current', 'page'); active = link } else link.removeAttribute('aria-current')
    }
    line.style.opacity = active ? 1 : 0
    if (active) line.style.transform = `translateX(${active.offsetLeft + 14}px) scaleX(${Math.max(1, active.offsetWidth - 28)})`
  }
  function drawUser() {
    const { user } = account, name = user?.name || store.name, box = $('.lb-nav-user'), small = $('.lb-menu-user')
    const home = user?.role === 'teacher' ? ['/ogretmen', 'Panelim'] : user?.role === 'parent' ? ['/veli', 'Panelim'] : ['/panel', 'Panelim']
    // The panel is in the bar or the side bar already; only the small menu of the phone needs its link here.
    const items = `<a href="${href('/profil')}">Profilim</a><a class="lb-to-panel" href="${href(home[0])}">${home[1]}</a>`
    const out = user ? `<button type="button" class="lb-logout">${icon('logout', 18)}Çıkış yap</button>` : `<a href="${href('/giris')}">Giriş yap</a>`
    if (!user && !name) {
      box.innerHTML = `<a class="lb-nav-link" href="${href('/giris')}">Giriş yap</a><a class="lb-btn small" href="${href('/kayit')}">Kayıt ol</a>`
      small.innerHTML = box.innerHTML
      return
    }
    box.innerHTML = `<a class="lb-nav-link" href="${href(home[0])}">${home[1]}</a>
      <div class="lb-drop"><button type="button" class="lb-avatar" aria-haspopup="true" aria-expanded="false" aria-label="Kullanıcı menüsü: ${escape(name)}"><b>${escape(name.trim()[0]?.toLocaleUpperCase('tr') ?? 'L')}</b>${icon('down', 16)}</button>
      <div class="lb-drop-menu" hidden><p><strong>${escape(name)}</strong><span>${user ? escape(user.email) : 'Misafir · bu bilgisayarda'}</span></p>${items}${out}</div></div>`
    small.innerHTML = items + out
    const button = box.querySelector('.lb-avatar'), list = box.querySelector('.lb-drop-menu')
    const open = on => { list.hidden = !on; button.setAttribute('aria-expanded', on) }
    button.onclick = () => { open(list.hidden); if (!list.hidden) list.querySelector('a').focus() }
    box.querySelector('.lb-drop').onkeydown = event => { if (event.key === 'Escape' && !list.hidden) { open(false); button.focus() } }
    box.querySelector('.lb-drop').addEventListener('focusout', event => { if (!event.currentTarget.contains(event.relatedTarget)) open(false) })
    for (const button of site.querySelectorAll('.lb-logout')) button.onclick = async () => {
      if (!await account.logout()) return toast('Çıkış yapılamadı: sunucuya ulaşılamıyor. İlerlemen bu bilgisayarda güvende.', 'error')
      app.labStarted ? location.assign(href('/')) : app.go('/')
      toast('Çıkış yapıldı.')
    }
  }
  function closeMenu() {
    nav.classList.remove('open')
    burger.setAttribute('aria-expanded', 'false')
    burger.setAttribute('aria-label', 'Menüyü aç')
  }
  burger.onclick = () => {
    const on = nav.classList.toggle('open')
    burger.setAttribute('aria-expanded', on)
    burger.setAttribute('aria-label', on ? 'Menüyü kapat' : 'Menüyü aç')
  }
  nav.addEventListener('keydown', event => { if (event.key === 'Escape' && nav.classList.contains('open')) { closeMenu(); burger.focus() } })
  // The demo bar on top of every personal page.
  main.addEventListener('click', async event => {
    const role = event.target.closest('[data-demo-role]')?.dataset.demoRole
    if (role && role !== account.user?.role && account.demo(role)) return app.go(startOf({ role }))
    if (event.target.closest('[data-invite]')) return openInvite(account.user)
    if (!event.target.closest('[data-demo-end]')) return
    await account.logout()
    app.labStarted ? location.assign(href('/giris')) : app.go('/giris')
  })
  $('.lb-skip').onclick = event => { event.preventDefault(); main.focus() }
  /** Over a night scene (the Earth, the tank, the covers) the bar has the colours of the night in both themes. */
  function onScroll() {
    nav.classList.toggle('slim', scrollY > 24)
    const scene = main.querySelector('.collection.night')
    nav.classList.toggle('night', Boolean(scene) && scene.getBoundingClientRect().bottom > 40)
  }
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', drawMenu)

  const theme = $('.lb-theme')
  const drawTheme = () => {
    theme.innerHTML = icon(darkTheme() ? 'sun' : 'moon')
    theme.title = darkTheme() ? 'Açık temaya geç' : 'Koyu temaya geç'
    theme.setAttribute('aria-label', theme.title)
  }
  theme.onclick = () => setTheme(!darkTheme())
  window.addEventListener('labora:theme', drawTheme)
  drawTheme()

  const motion = $('.lb-motion')
  const drawMotion = () => {
    motion.innerHTML = motionOff() ? `${icon('play', 16)}Animasyonları başlat` : `${icon('pause', 16)}Animasyonları durdur`
    motion.setAttribute('aria-pressed', motionOff())
  }
  motion.onclick = () => setMotion(motionOff())
  window.addEventListener('labora:motion', drawMotion)
  drawMotion()
  store.subscribe(drawUser)

  document.body.classList.add('on-site')
  document.body.append(site, loader)
  // Far down a long page, one button goes back to the top.
  const top = Object.assign(document.createElement('button'), { type: 'button', className: 'lb-top', innerHTML: '↑<span>Başa dön</span>', hidden: true })
  top.setAttribute('aria-label', 'Sayfanın başına dön')
  top.onclick = () => { window.scrollTo({ top: 0, behavior: motionOff() ? 'auto' : 'smooth' }); document.querySelector('#main')?.focus({ preventScroll: true }) }
  site.append(top)
  const showTop = () => { top.hidden = window.scrollY < 600 }
  window.addEventListener('scroll', showTop, { passive: true })
  let started = false
  const router = createRouter(show)
  drawUser()
  router.start()
  started = true
  account.init()
  document.fonts?.ready.then(drawMenu)
  return app
}
