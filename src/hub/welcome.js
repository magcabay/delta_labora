import './welcome.css'

const wait = ms => new Promise(resolve => setTimeout(resolve, ms))

/**
 * First screen: slogan and name. The click that closes it also lets the browser play sound.
 * @returns {Promise<string>} The student's name
 */
export function askName(current) {
  const dialog = document.createElement('dialog')
  dialog.className = 'welcome'
  dialog.setAttribute('aria-labelledby', 'welcome-title')
  dialog.innerHTML = `
    <h2 id="welcome-title">Sana cevabı vermiyoruz.<br><em>Kanıtlamanı sağlıyoruz.</em></h2>
    <p>3B laboratuvarda dene, yapay zekâ arkadaşın Can'ı ikna et.</p>
    <form><input name="name" required maxlength="24" autocomplete="off" placeholder="Adın ne?" aria-label="Adın">
    <button class="btn">Laboratuvara gir →</button></form>`
  const input = dialog.querySelector('input')
  input.value = current
  document.body.append(dialog)
  dialog.showModal()
  input.select()
  return new Promise(resolve => {
    dialog.addEventListener('cancel', event => event.preventDefault())
    dialog.querySelector('form').onsubmit = async event => {
      event.preventDefault()
      if (dialog.classList.contains('leaving')) return
      const name = input.value.trim()
      if (!name) return input.focus()
      dialog.classList.add('leaving')
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) await wait(450)
      dialog.close()
      dialog.remove()
      resolve(name)
    }
  })
}
