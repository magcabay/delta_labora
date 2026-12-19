import { LOOKS } from './looks.js'

const hex = color => '#' + color.toString(16).padStart(6, '0')

/**
 * Radio cards for the students in looks.js.
 * @param {string} current
 * @param {(id: string) => void} preview Called for every change
 */
export function createLookPicker(current, preview) {
  const root = document.createElement('div')
  root.className = 'looks'
  root.setAttribute('role', 'radiogroup')
  const start = LOOKS.some(({ id }) => id === current) ? current : LOOKS[0].id
  root.append(...LOOKS.map(({ id, title, motto, sweater, portrait }) => {
    const label = document.createElement('label'), input = document.createElement('input')
    Object.assign(input, { type: 'radio', name: 'look', value: id, checked: id === start })
    input.onchange = () => preview(id)
    label.style.setProperty('--look', hex(sweater))
    label.append(input, Object.assign(document.createElement('img'), { src: portrait, alt: '' }),
      Object.assign(document.createElement('strong'), { textContent: title }),
      Object.assign(document.createElement('span'), { textContent: motto }))
    return label
  }))
  return { root, start, get value() { return root.querySelector('input:checked').value } }
}
