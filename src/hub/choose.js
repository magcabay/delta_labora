import { createLookPicker } from '../core/look-picker.js'

/**
 * Second screen: pick a student. The scene shows the choice in 3D behind the cards.
 * @param {string} name
 * @param {string} current
 * @param {(id: string) => void} preview Called for every change
 * @returns {Promise<string>} The id from looks.js
 */
export function chooseLook(name, current, preview) {
  const dialog = document.createElement('dialog'), picker = createLookPicker(current, preview)
  dialog.className = 'choose'
  dialog.setAttribute('aria-labelledby', 'choose-title')
  dialog.innerHTML = '<h2 id="choose-title"></h2><form><button class="btn">Benim karakterim bu →</button></form>'
  dialog.querySelector('h2').textContent = `${name}, laboratuvarda kim olacaksın?`
  picker.root.setAttribute('aria-labelledby', 'choose-title')
  dialog.querySelector('form').prepend(picker.root)
  document.body.append(dialog)
  dialog.show() // Not modal, so that the student stays bright. Any open dialog pauses walking.
  dialog.querySelector('input:checked').focus()
  preview(picker.start)
  return new Promise(resolve => {
    dialog.querySelector('form').onsubmit = event => {
      event.preventDefault()
      dialog.close()
      dialog.remove()
      resolve(picker.value)
    }
  })
}
