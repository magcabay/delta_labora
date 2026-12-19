import './style.css'

const markup = `
  <div class="hud-top">
    <div class="hud-place"><span class="hud-name"></span><strong class="hud-title"></strong></div>
    <button type="button" class="hud-about">Hakkında</button>
  </div>
  <button type="button" class="hud-prompt" hidden><kbd>E</kbd><span></span></button>
  <p class="hud-toast" role="status"></p>
  <p class="hud-help"><span class="for-mouse">WASD yürü · Fare bak (sahneye tıkla) · Shift koş · Boşluk zıpla · V kamera</span><span class="for-touch">Solda sürükle: yürü · Sağda sürükle: bak</span></p>
  <div class="hud-fade"></div>
  <dialog class="about" aria-labelledby="about-title">
    <h2 id="about-title">Hakkında</h2>
    <p><b>Sanal Laboratuvar</b>, laboratuvarı olmayan okulların öğrencileri için BİLTAG Hackathon 2026'da geliştirildi.</p>
    <p>Altyapı <a href="https://github.com/Mnilax/aegis" target="_blank" rel="noopener">AEGIS</a> by <a href="https://x.com/mnilax" target="_blank" rel="noopener">Mnilax</a> projesinden uyarlandı ve değiştirildi. Oyun içeriği çıkarıldı; yürüyen karakter, laboratuvarlar ve yapay zeka hoca eklendi.</p>
    <p class="links">https://github.com/Mnilax/aegis<br>https://x.com/mnilax</p>
    <p>3B motor: <a href="https://github.com/mrdoob/three.js" target="_blank" rel="noopener">Three.js</a> (MIT). Yazı tipleri: Oxanium ve Barlow Condensed (OFL). Gökyüzü: <a href="https://polyhaven.com/a/kloofendal_48d_partly_cloudy_puresky" target="_blank" rel="noopener">Poly Haven</a> (CC0).</p>
    <form method="dialog"><button>Kapat</button></form>
  </dialog>`

function createHud() {
  const root = document.createElement('div')
  root.className = 'hud'
  root.innerHTML = markup
  const $ = selector => root.querySelector(selector)
  const prompt = $('.hud-prompt'), toast = $('.hud-toast'), fade = $('.hud-fade')
  let onPrompt = null, toastTimer
  prompt.onclick = () => onPrompt?.()
  $('.hud-about').onclick = () => $('.about').showModal()

  return {
    mount: () => document.body.append(root),
    name(text) { $('.hud-name').textContent = text || 'Öğrenci' },
    title(text) { $('.hud-title').textContent = text },
    /** Shows "E <label>"; an empty label hides it. */
    prompt(label, onPress) {
      onPrompt = onPress
      if (prompt.lastElementChild.textContent !== label) prompt.lastElementChild.textContent = label
      prompt.hidden = !label
    },
    toast(text, seconds = 3) {
      clearTimeout(toastTimer)
      toast.textContent = text
      toast.classList.add('visible')
      toastTimer = setTimeout(() => toast.classList.remove('visible'), seconds * 1000)
    },
    /** Teleport flash. Resolves when the transition has finished. */
    async fade(on) {
      fade.classList.toggle('on', on)
      await new Promise(resolve => setTimeout(resolve, 320))
    }
  }
}

/** Shared on-screen display, mounted by createApp(). */
export const hud = createHud()
