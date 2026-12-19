// "Kolay erişim": help for students who find reading or a busy screen hard. Everything is kept on this computer.
// It is a reading aid, not a treatment, and no page may promise more.
import './ease.css'
import { hush, readAloud } from './speech.js'

const KEY = 'labora-ease'
const OPTIONS = [
  ['text', 'Kolay okunan yazı', 'Harf, kelime ve satır araları açılır, yazı büyür. Can kısa cümlelerle konuşur.'],
  ['read', 'Sesli okuma', '“Dinle” düğmesi ekrandaki metni ve şıkları okur, okuduğu yeri boyar.'],
  ['calm', 'Sakin ekran', 'Hareketler azalır; puan, yıldız ve yüzde görünmez.'],
  ['slow', 'Yavaş konuşma', 'Can daha yavaş konuşur.']
]
const SPEAKER = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg>'

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { return {} }
}
const saved = load(), state = Object.fromEntries(OPTIONS.map(([id]) => [id, saved[id] === true]))
/** Is this help on? 'text' | 'read' | 'calm' | 'slow' */
export const eased = id => state[id]

function apply() {
  for (const [id] of OPTIONS) document.documentElement.classList.toggle('ease-' + id, state[id])
  for (const button of document.querySelectorAll('.ease-open')) button.classList.toggle('on', Object.values(state).some(Boolean))
}
function set(id, on) {
  state[id] = on
  try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* Private mode: it lasts until the page closes. */ }
  if (id === 'read' && !on) stopReading()
  apply()
}

let dialog = null
export function openEase() {
  if (!dialog) {
    dialog = Object.assign(document.createElement('dialog'), { className: 'ease' })
    dialog.setAttribute('aria-labelledby', 'ease-title')
    dialog.innerHTML = `<header><h2 id="ease-title">Kolay erişim</h2><form method="dialog"><button aria-label="Kapat">×</button></form></header>
      <p>Okumayı ve odaklanmayı kolaylaştırır. İstediğini aç, istediğin an kapat.</p>
      ${OPTIONS.map(([id, title, text]) => `<label><span><b>${title}</b><small>${text}</small></span><input type="checkbox" role="switch" data-ease="${id}"></label>`).join('')}
      <footer><button type="button" class="ease-all"></button></footer>
      <details><summary>Klavyeyle kullanım</summary><ul><li><kbd>1</kbd>–<kbd>5</kbd> şık seçer</li><li><kbd>←</kbd> <kbd>→</kbd> laboratuvardaki nesneler arasında gezer</li><li><kbd>Enter</kbd> seçer</li><li><kbd>L</kbd> metni okur, yeniden basınca susar</li><li><kbd>Esc</kbd> duraklatır</li><li><kbd>H</kbd> deneylere döner</li></ul></details>`
    document.body.append(dialog)
    const boxes = [...dialog.querySelectorAll('[data-ease]')], all = dialog.querySelector('.ease-all')
    dialog.draw = () => {
      for (const box of boxes) box.checked = state[box.dataset.ease]
      all.textContent = boxes.every(box => box.checked) ? 'Hepsini kapat' : 'Hepsini aç'
    }
    for (const box of boxes) box.onchange = () => { set(box.dataset.ease, box.checked); dialog.draw() }
    all.onclick = () => {
      const on = !boxes.every(box => box.checked)
      for (const box of boxes) set(box.dataset.ease, on)
      dialog.draw()
    }
    dialog.onpointerdown = event => { if (event.target === dialog) dialog.close() }
  }
  dialog.draw()
  if (!dialog.open) dialog.showModal()
}

// Reading aloud: one piece after another, and the piece that is read is marked.
let reading = 0
function stopReading() {
  if (!reading) return
  reading = 0
  for (const item of document.querySelectorAll('.ease-now')) item.classList.remove('ease-now')
  for (const button of document.querySelectorAll('.ease-listen')) button.setAttribute('aria-pressed', 'false')
  hush()
}
const PIECES = 'h1, h2, h3, h4, p, li, button, summary, label, td, th, dt, dd, figcaption'
function pieces(root) {
  return [...root.querySelectorAll(PIECES)].filter(item => {
    if (item.closest('header, nav, footer, .ease-listen, [hidden], [aria-hidden="true"]') || !item.checkVisibility()) return false
    const outer = item.parentElement.closest(PIECES) // A paragraph inside a list item is read with the item.
    return !outer || !root.contains(outer)
  })
}
function wordsOf(item) {
  const copy = item.cloneNode(true), mark = copy.querySelector('kbd, b')?.textContent.trim()
  for (const part of copy.querySelectorAll('textarea, svg, [hidden]')) part.remove()
  if (item.matches('button') && /^([1-5]|[A-E])$/.test(mark ?? '')) {
    copy.querySelector('kbd, b').remove()
    return `${mark}. seçenek: ${copy.textContent.trim()}`
  }
  return copy.textContent.replace(/\s+/g, ' ').trim()
}
/** Reads what is on the page of `root`. A second call stops it. */
export async function listen(root, button) {
  if (reading) return stopReading()
  hush()
  const mine = reading = Math.random() + 1
  button?.setAttribute('aria-pressed', 'true')
  for (const item of pieces(root)) {
    const text = wordsOf(item)
    if (!text || !item.isConnected) continue
    item.classList.add('ease-now')
    item.scrollIntoView({ block: 'nearest' })
    const finished = await readAloud(text)
    item.classList.remove('ease-now')
    if (reading !== mine) return
    if (!finished) break // Can started to talk, or something else asked for silence.
  }
  if (reading !== mine) return
  reading = 0
  button?.setAttribute('aria-pressed', 'false')
}
/** "Dinle" for a tablet, sheet or dialog. It shows only while reading aloud is on. */
export function listenButton(root) {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: 'ease-listen', innerHTML: SPEAKER + '<span>Dinle</span>', title: 'Metni oku (L)' })
  button.setAttribute('aria-pressed', 'false')
  button.onclick = () => listen(root(), button)
  return button
}
/** The button that opens the choices. */
export function easeButton(className = '') {
  const button = Object.assign(document.createElement('button'), { type: 'button', className: ('ease-open ' + className).trim(), innerHTML: '<b aria-hidden="true">Aa</b><span>Kolay erişim</span>', title: 'Kolay erişim' })
  button.setAttribute('aria-label', 'Kolay erişim ayarları')
  button.onclick = openEase
  return button
}

window.addEventListener('keydown', event => {
  if (event.code !== 'KeyL' || event.ctrlKey || event.metaKey || event.altKey || !state.read || /TEXTAREA|INPUT|SELECT/.test(event.target.tagName)) return
  const open = [...document.querySelectorAll('dialog[open] .ease-listen')].filter(button => button.checkVisibility()).at(-1)
  open?.click()
}, true)
/** The button of the pages around the laboratory; inside it the top bar has one. */
export const mountEase = () => document.body.append(easeButton('ease-site'))
apply()
