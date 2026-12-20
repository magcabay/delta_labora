// Can's short illustrated lesson, played like a video: first the topic, then the experiment.
// Each picture stays while Can speaks, then the next comes by itself. A wrong answer opens the topic again.
import { hush, voiceRate } from '../core/speech.js'
import './lesson.css'

/**
 * @typedef {{ title: string, text: string, art: string }} Slide art is an inline SVG that animates by itself.
 * @param {{ slides: Slide[], say: (text: string) => Promise<unknown>, again?: string }} options
 *   again: the recap of a wrong answer; then only one slide shows, with that text.
 * @returns {Promise<void>} when the lesson ends or the student skips it
 */
export function teach({ slides, say, again }) {
  document.querySelectorAll('dialog.ls.again').forEach(old => old.dispatchEvent(new Event('cancel', { cancelable: true })))
  const box = document.createElement('dialog')
  box.className = 'ls' + (again ? ' again' : '')
  box.innerHTML = `<p class="ls-kicker">${again ? 'Konuyu hatırla' : 'Konu anlatımı'}</p>
    <div class="ls-art"></div><h2></h2><p class="ls-text"></p>
    <ol class="ls-bars">${slides.map(() => '<li><i></i></li>').join('')}</ol>
    <div class="ls-row"><button type="button" class="ls-pause" aria-label="Duraklat">❚❚</button><button type="button" class="ls-replay">Baştan izle</button><button type="button" class="ls-next">${again ? 'Hadi tekrar dene' : 'Geç, deneye başla'}</button></div>`
  document.body.append(box)
  const $ = selector => box.querySelector(selector), bars = [...box.querySelectorAll('.ls-bars i')]
  let at = 0, playing = true, run = 0, done
  const finished = new Promise(resolve => { done = resolve })

  function close() {
    run++
    hush()
    box.close()
    box.remove()
    done()
  }
  async function show(i) {
    at = i
    const mine = ++run, slide = slides[i], text = again || slide.text
    $('.ls-art').innerHTML = slide.art
    $('h2').textContent = slide.title
    $('.ls-text').textContent = text
    box.querySelectorAll('.ls-text, h2, .ls-art').forEach(element => { element.style.animation = 'none'; void element.offsetWidth; element.style.animation = '' })
    bars.forEach((bar, k) => { bar.style.transition = 'none'; bar.style.width = k < i ? '100%' : '0' })
    void bars[i].offsetWidth
    // The bar fills over the expected speaking time; the real end of the voice moves on.
    bars[i].style.transition = `width ${(1200 + text.length * 62) / voiceRate()}ms linear`
    bars[i].style.width = '100%'
    await say(again ? `${text} Hadi tekrar dene!` : `${slide.title}. ${text}`)
    if (mine !== run || !playing) return
    await new Promise(resolve => setTimeout(resolve, 700 / voiceRate()))
    if (mine !== run || !playing) return
    // The reminder is a short note, not a lesson: it leaves by itself once Can has said it.
    if (again) return setTimeout(() => { if (mine === run && playing && box.isConnected) close() }, 4000 / voiceRate())
    if (i < slides.length - 1) show(i + 1)
    else {
      $('.ls-next').textContent = 'Anladım, deneye geç'
      $('.ls-next').classList.add('ready')
      $('.ls-next').focus()
    }
  }
  $('.ls-pause').onclick = () => {
    playing = !playing
    box.classList.toggle('paused', !playing)
    $('.ls-pause').textContent = playing ? '❚❚' : '▶'
    $('.ls-pause').setAttribute('aria-label', playing ? 'Duraklat' : 'Oynat')
    if (playing) return show(at)
    run++
    hush()
    bars[at].style.width = getComputedStyle(bars[at]).width
  }
  $('.ls-replay').onclick = () => {
    playing = true
    box.classList.remove('paused')
    $('.ls-pause').textContent = '❚❚'
    show(0)
  }
  $('.ls-next').onclick = close
  box.addEventListener('cancel', event => { event.preventDefault(); close() })
  // Leaving the experiment closes the lesson too.
  const scene = document.body.dataset.scene
  const watch = new MutationObserver(() => { if (document.body.dataset.scene !== scene && box.isConnected) close() })
  watch.observe(document.body, { attributes: true, attributeFilter: ['data-scene'] })
  finished.then(() => watch.disconnect())
  // Not modal: the top bar stays usable, so "⌂ Deneyler" can always leave the experiment.
  const escape = event => { if (event.code === 'Escape') { event.preventDefault(); close() } }
  window.addEventListener('keydown', escape)
  finished.then(() => window.removeEventListener('keydown', escape))
  box.show()
  $('.ls-next').focus()
  show(0)
  return finished
}

/** Picks the slide whose words are closest to the recap, so a wrong answer shows the right picture. */
export function slideFor(slides, recap) {
  const words = new Set(recap.toLocaleLowerCase('tr').match(/[a-zçğıöşü]{4,}/g))
  let best = slides[0], most = -1
  for (const slide of slides) {
    const hits = ((slide.title + ' ' + slide.text).toLocaleLowerCase('tr').match(/[a-zçğıöşü]{4,}/g) || []).filter(word => words.has(word)).length
    if (hits > most) { best = slide; most = hits }
  }
  return best
}

/** For onWrong: Can opens the matching slide again with the recap. */
export const remind = (slides, say) => recap => teach({ slides: [slideFor(slides, recap)], say, again: recap })
