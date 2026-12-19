// The story before an experiment: a call for help with moving pictures, a voice and subtitles. About 20 seconds.
import { hud } from '../core/hud.js'
import { hush, speak, voiceRate } from '../core/speech.js'
import './film.css'

/**
 * @typedef {{ image: string, text: string, focus?: string }} Shot focus: the CSS point the camera moves towards, like '70% 40%'.
 * @param {{ from: string, shots: Shot[], accent?: string }} call from: who is calling
 * @returns {Promise<void>} at the end, or when the student skips it or leaves the experiment
 */
export function film({ from, shots, accent = '#ffc845' }) {
  hush()
  const box = document.createElement('dialog')
  box.className = 'fm'
  box.setAttribute('aria-label', 'Görev çağrısı: ' + from)
  box.style.setProperty('--accent', accent)
  box.innerHTML = `<div class="fm-stage"></div>
    <div class="fm-call"><span class="fm-wave" aria-hidden="true">${'<i></i>'.repeat(5)}</span><span><b>Görev çağrısı</b><small></small></span></div>
    <p class="fm-text" aria-live="polite"></p><button type="button" class="fm-skip">Geç</button>`
  const $ = selector => box.querySelector(selector), stage = $('.fm-stage')
  $('small').textContent = from
  const pictures = shots.map(({ image, focus = '50% 50%' }, i) => {
    const picture = Object.assign(new Image(), { src: image, alt: '' })
    picture.style.transformOrigin = picture.style.objectPosition = focus
    if (i % 2) picture.classList.add('out') // Every second shot pulls back instead of moving in.
    stage.append(picture)
    return picture
  })
  document.body.append(box)
  // The scene starts the film while the picture is still dark; its name is set right after that.
  let arriving = !document.body.dataset.scene || Boolean(document.querySelector('.hud-fade.on')), arrive
  const arrived = new Promise(resolve => { arrive = resolve })
  if (!arriving) arrive()
  let open = true, done
  const finished = new Promise(resolve => { done = resolve })
  function close() {
    if (!open) return
    open = false
    hush()
    watch.disconnect()
    window.removeEventListener('keydown', escape)
    box.classList.add('gone')
    setTimeout(() => box.remove(), 500)
    arrive()
    done()
  }
  const escape = event => { if (event.code === 'Escape') { event.preventDefault(); close() } }
  const watch = new MutationObserver(() => {
    if (!arriving) return close()
    arriving = false
    arrive()
  })
  watch.observe(document.body, { attributes: true, attributeFilter: ['data-scene'] })
  window.addEventListener('keydown', escape)
  $('.fm-skip').onclick = close
  box.show() // Not modal: "⌂ Deneyler" stays usable.
  $('.fm-skip').focus()
  hud.say('')
  ;(async () => {
    await arrived
    if (!open) return
    for (const [i, { text }] of shots.entries()) {
      pictures.forEach((picture, k) => picture.classList.toggle('on', k === i))
      $('.fm-text').textContent = text
      box.classList.add('talking')
      // Never faster than one can read, even when the voice fails.
      await Promise.all([speak(text, undefined, .85), new Promise(resolve => setTimeout(resolve, (900 + text.length * 45) / voiceRate()))])
      box.classList.remove('talking')
      if (!open) return
      await new Promise(resolve => setTimeout(resolve, 350))
      if (!open) return
    }
    close()
  })()
  return finished
}
