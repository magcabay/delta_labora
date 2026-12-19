import './style.css'
import './topbar.css'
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
    <button type="button" class="hud-book btn ghost" title="Ölçümlerin, cevapların, evde gözlemlerin">Defterim</button>
    <button type="button" class="hud-rate btn ghost" title="Can'ın konuşma hızı"></button>
    <button type="button" class="hud-home btn">⌂ Deneyler (H)</button>
    <button type="button" class="hud-about btn ghost">Hakkında</button>
  </header>
  <button type="button" class="hud-prompt btn" hidden><kbd>E</kbd><span></span></button>
  <p class="hud-say panel" role="status" hidden><b>Can</b><span></span></p>
  <p class="hud-toast bubble" role="status"></p>
  <p class="hud-headline" role="status"><strong></strong><span></span></p>
  <p class="hud-speed panel"><strong></strong><span></span></p>
  <p class="hud-help pill"><span class="for-mouse walk">WASD yürü · Fareyle bak · Shift koş · Boşluk zıpla · V kamera · Esc fareyi serbest bırakır, tıklayınca geri alır</span><span class="for-mouse fly">WASD baktığın yöne uç · Boşluk yüksel · C alçal · X fren · Shift hızlan · V kamera</span><span class="for-touch">Solda sürükle: yürü · Sağda sürükle: bak</span></p>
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
  const prompt = $('.hud-prompt'), toast = $('.hud-toast'), fade = $('.hud-fade')
  const warp = createWarp(fade.querySelector('canvas'))
  let onPrompt = null, toastTimer
  prompt.onclick = () => onPrompt?.()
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
    /** Switches the help line between walking and weightless flight. */
    flying(on) { root.classList.toggle('flying', on) },
    /** Speed gauge of the weightless flight. */
    speed(value, state) {
      const [number, note] = $('.hud-speed').children
      if (number.textContent !== value) number.textContent = value
      if (note.textContent !== state) note.textContent = state
    },
    /** Shows what can be used here; an empty label hides it. progress 0 to 1 fills the button. */
    prompt(label, onPress, progress = 0) {
      onPrompt = onPress
      if (prompt.lastElementChild.textContent !== label) prompt.lastElementChild.textContent = label
      prompt.hidden = !label
      prompt.style.setProperty('--progress', progress * 100 + '%')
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
