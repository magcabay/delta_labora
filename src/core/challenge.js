import { EXPERIMENTS } from './contracts.js'
import { sfx } from './sfx.js'
import { hush, speak } from './speech.js'

/** Wrong claims of Can that the student can disprove next. */
const CHALLENGES = [
  { id: EXPERIMENTS.featherBall, to: 'physics-lab', claim: 'Ağır cisim her zaman önce düşer!', place: 'Tüy ve gülle' },
  { id: EXPERIMENTS.gravity, to: 'physics-lab', claim: "Mars'ta top daha hızlı düşer!", place: "Dünya ve Mars" },
  { id: 'weightless', to: 'planet-lab', claim: 'Uzayda itmeyi bırakınca hemen durursun!', place: 'Uzayda eylemsizlik' }
]

/**
 * After a proof card Can dares the student to the next experiment. Waits until
 * the teacher module has closed its own windows.
 * @param {import('./contracts.js').SceneContext} ctx
 */
export function watchChallenges({ bus, store }) {
  const visited = new Set()
  let waiting = 0
  bus.on('scene:goto', ({ to }) => { if (to === 'planet-lab') visited.add('weightless') })
  bus.on('card:unlocked', () => {
    clearInterval(waiting)
    waiting = setInterval(() => {
      if (document.querySelector('dialog[open]')) return
      clearInterval(waiting)
      open()
    }, 400)
  })

  function open() {
    const left = CHALLENGES.filter(({ id }) => !visited.has(id) && !store.completedExperiments.includes(id))
    const id = left.length ? 'challenge-next' : 'challenge-end'
    const dialog = document.createElement('dialog')
    dialog.className = 'challenge'
    dialog.setAttribute('aria-labelledby', 'challenge-title')
    dialog.innerHTML = '<p class="pill"></p><h2 id="challenge-title"></h2><p></p><div class="choices"></div><form method="dialog"><button class="btn ghost">Şimdilik gez</button></form>'
    const [badge, title, text, choices] = dialog.children
    badge.textContent = store.cards.length + '. kanıt kartı kazanıldı'
    title.textContent = left.length ? 'Meydan okuyorum!' : 'Pes ediyorum!'
    text.textContent = left.length
      ? 'Bu sefer beni yendin. Ama sıradaki iddiamı çürütebilir misin?'
      : 'Bütün iddialarımı çürüttün. Artık gerçek bir bilim insanı gibi düşünüyorsun.'
    for (const challenge of left) {
      const button = document.createElement('button')
      button.className = 'choice'
      button.append(Object.assign(document.createElement('strong'), { textContent: `“${challenge.claim}”` }),
        Object.assign(document.createElement('span'), { textContent: challenge.place + ' → Kabul ediyorum' }))
      button.onclick = () => {
        dialog.close()
        bus.emit('scene:goto', { to: challenge.to, params: { experiment: challenge.id } })
      }
      choices.append(button)
    }
    dialog.addEventListener('close', () => {
      hush()
      dialog.remove()
    })
    document.body.append(dialog)
    dialog.showModal()
    sfx('challenge')
    hush()
    speak(title.textContent + ' ' + text.textContent, id)
  }
}
