import './style.css'
import './topbar.css'
import { easeButton } from './ease.js'
import { sfx } from './sfx.js'
import { nextVoiceRate } from './speech.js'
import { createWarp } from './warp.js'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

const STEPS = ['Tahmin', 'Deney', "Can'ı İkna Et", 'Soru']

const markup = `
  <header class="hud-top panel">
    <div class="hud-logo"><svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 3.5h8M13.6 3.5v8.4L7.1 24.3a2.6 2.6 0 0 0 2.3 3.9h13.2a2.6 2.6 0 0 0 2.3-3.9l-6.5-12.4V3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.4 19.2c1.9-1.2 3.8-1.2 5.6 0s3.7 1.2 5.6 0l3 5.6a1.6 1.6 0 0 1-1.4 2.4H8.8a1.6 1.6 0 0 1-1.4-2.4z" fill="currentColor"/><circle cx="15.2" cy="14.6" r="1.2" fill="currentColor"/><circle cx="17.4" cy="9.6" r=".9" fill="currentColor"/></svg>
    <div><strong class="hud-brand">Labora</strong><span class="hud-title pill"></span></div></div>
    <ol class="hud-steps steps" hidden></ol>
    <button type="button" class="hud-name btn ghost" title="Profilim"></button>
    <button type="button" class="hud-book btn ghost" data-tip="Ölçümlerin, cevapların ve evde gözlemlerin burada">Defterim</button>
    <button type="button" class="hud-rate btn ghost" data-tip="Can'ın konuşma hızı: tıkla, değişsin"></button>
    <button type="button" class="hud-home btn" data-tip="Deneyi bırakıp listeye dön">⌂ Deneyler (H)</button>
    <button type="button" class="hud-about btn ghost">Hakkında</button>
  </header>
  <p class="hud-say panel" role="status" hidden><b>Can</b><span></span></p>
  <p class="hud-toast bubble" role="status"></p>
  <p class="hud-headline" role="status"><strong></strong><span></span></p>
  <div class="hud-fade"><canvas></canvas><div class="panel"><span>Işınlanılıyor…</span><strong></strong></div></div>
  <dialog class="about" aria-labelledby="about-title">
    <h2 id="about-title">Hakkında</h2>
    <p><b>Labora</b>, laboratuvarı olmayan okulların öğrencileri için BİLTAG Hackathon 2026'da geliştirildi.</p>
    <p>Altyapı <a href="https://github.com/Mnilax/aegis" target="_blank" rel="noopener">AEGIS</a> by <a href="https://x.com/mnilax" target="_blank" rel="noopener">Mnilax</a> projesinden uyarlandı ve değiştirildi. Oyun içeriği çıkarıldı; yürüyen karakter, laboratuvarlar ve yapay zeka hoca eklendi.</p>
    <p class="links">https://github.com/Mnilax/aegis<br>https://x.com/mnilax</p>
    <p>3B motor: <a href="https://github.com/mrdoob/three.js" target="_blank" rel="noopener">Three.js</a> (MIT). Yazı tipi: Inter (OFL).</p>
    <form method="dialog"><button class="btn">Kapat</button></form>
  </dialog>`

function createHud() {
  const root = document.createElement('div')
  root.className = 'hud'
  root.innerHTML = markup
  const $ = selector => root.querySelector(selector)
  const toast = $('.hud-toast'), fade = $('.hud-fade')
  const warp = createWarp(fade.querySelector('canvas'))
  let toastTimer
  $('.hud-rate').after(easeButton('hud-ease btn ghost'))
  $('.hud-ease')?.setAttribute('data-tip', 'Kolay erişim: büyük yazı, kolay okuma, sessiz mod')
  // In the first laboratory a short note says what the small buttons do; it goes by itself.
  const TIPS = 'labora-hud-tips'
  const firstLab = new MutationObserver(() => {
    const scene = document.body.dataset.scene
    if (!scene || scene === 'hub' || navigator.webdriver) return
    firstLab.disconnect()
    try { if (localStorage.getItem(TIPS)) return; localStorage.setItem(TIPS, '1') } catch { return }
    const note = Object.assign(document.createElement('div'), { className: 'hud-tips panel', role: 'note' })
    note.innerHTML = '<b>Üstteki düğmeler</b><span><b>Defterim</b> ölçümlerin ve cevapların</span><span><b>Ses 1×</b> Can\'ın konuşma hızı</span><span><b>Aa</b> büyük ve kolay okunan yazı</span><span><b>⌂ Deneyler</b> listeye dönüş</span><button type="button" class="btn">Tamam</button>'
    const close = () => note.remove()
    note.querySelector('button').onclick = close
    setTimeout(close, 12000)
    document.body.append(note) // Above the laboratory, which covers the top bar's layer.
  })
  firstLab.observe(document.body, { attributes: true, attributeFilter: ['data-scene'] })
  // The words of a small button, at once on hover or keyboard focus, above everything.
  const tip = Object.assign(document.createElement('p'), { className: 'hud-tipbox', hidden: true })
  tip.setAttribute('role', 'tooltip')
  document.body.append(tip)
  const showTip = event => {
    const button = event.target.closest?.('[data-tip]')
    if (!button) return
    const box = button.getBoundingClientRect()
    tip.textContent = button.dataset.tip
    tip.hidden = false
    tip.style.top = box.bottom + 8 + 'px'
    tip.style.right = Math.max(8, innerWidth - box.right) + 'px'
  }
  const hideTip = () => { tip.hidden = true }
  for (const [kind, action] of [['pointerover', showTip], ['focusin', showTip], ['pointerout', hideTip], ['focusout', hideTip], ['click', hideTip]]) $('.hud-top').addEventListener(kind, action)
  $('.hud-about').onclick = () => $('.about').showModal()
  // speech.js imports this file, so its functions are only called after both have loaded.
  const rate = $('.hud-rate'), drawRate = value => { rate.textContent = `Ses ${String(value).replace('.', ',')}×` }
  rate.onclick = () => drawRate(nextVoiceRate())
  drawRate(+localStorage.getItem('labora-rate') || 1)

  return {
    onProfile(listener) { $('.hud-name').onclick = listener },
    onHome(listener) { $('.hud-home').onclick = listener },
    onJournal(listener) { $('.hud-book').onclick = listener },
    mount: () => document.body.append(root),
    name(text, portrait) {
      $('.hud-name').replaceChildren(Object.assign(document.createElement('img'), { src: portrait, alt: '' }), text || 'Öğrenci')
    },
    title(text) { $('.hud-title').textContent = text },
    /**
     * Shows the learning steps. Cleared on every scene change.
     * @param {number} [current] 0 Tahmin, 1 Deney, 2 Can'ı İkna Et, 3 Soru; leave out to hide
     */
    steps(current) {
      const list = $('.hud-steps')
      list.hidden = current === undefined
      list.replaceChildren(...STEPS.map((text, i) => {
        const item = document.createElement('li')
        item.className = 'pill' + (i < current ? ' done' : i === current ? ' active' : '')
        item.textContent = `${i + 1}. ${text}`
        return item
      }))
    },
    /** Slides the bars and every experiment panel away, for the moment that counts. */
    cinema(on) { document.body.classList.toggle('cinema', on) },
    /** Huge words over the scene for a frozen moment; an empty title hides them. */
    headline(title, note = '') {
      const box = $('.hud-headline')
      if (title) {
        box.children[0].textContent = title
        box.children[1].textContent = note
      }
      box.classList.toggle('on', Boolean(title))
    },
    /** Caption for Can's voice; empty text hides it. */
    say(text) {
      $('.hud-say span').textContent = text
      $('.hud-say').hidden = !text
    },
    toast(text, seconds = 3) {
      clearTimeout(toastTimer)
      toast.textContent = text
      toast.classList.add('visible')
      toastTimer = setTimeout(() => toast.classList.remove('visible'), seconds * 1000)
    },
    /** Covers the screen while scenes change. The journey is only drawn when travel is true. */
    teleport(title, travel) {
      fade.lastElementChild.hidden = !travel
      fade.querySelector('strong').textContent = title
      fade.classList.add('on')
      toast.classList.remove('visible')
      if (travel) {
        warp.start()
        sfx('teleport')
      }
      const shown = travel ? wait(1500) : wait(0)
      return {
        covered: wait(320),
        async finish() {
          await shown
          fade.classList.remove('on')
          await wait(320)
          warp.stop()
        }
      }
    }
  }
}

/** Shared on-screen display, mounted by createApp(). */
export const hud = createHud()
