// Small helpers shared by every page of the site.
import {
  Accessibility, ArrowLeft, ArrowRight, Atom, Award, Beaker, BookOpen, Columns3, FileText, Folder, Plus, Table2, Box, Check, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Clock,
  Copy, Dna, Eye, EyeOff, FlaskConical, Gauge, GraduationCap, Heart, House, Info, Languages, LayoutDashboard, Lightbulb, Lock, LogOut, Mail,
  Menu, MessageCircle, Moon, Music, NotebookPen, Orbit, Pause, Play, Printer, RotateCcw, Search, Send, Settings, SlidersHorizontal, ShieldCheck, Star, Sun, Target, Telescope,
  Trash2, TrendingUp, TriangleAlert, Trophy, User, Users, WifiOff, X
} from 'lucide'

const ICONS = {
  access: Accessibility, left: ArrowLeft, right: ArrowRight, atom: Atom, award: Award, beaker: Beaker, book: BookOpen, box: Box, check: Check, down: ChevronDown,
  prev: ChevronLeft, next: ChevronRight, done: CircleCheck, clock: Clock, copy: Copy, dna: Dna, eye: Eye, eyeOff: EyeOff, flask: FlaskConical, gauge: Gauge,
  grade: GraduationCap, heart: Heart, home: House, info: Info, language: Languages, panel: LayoutDashboard, idea: Lightbulb, lock: Lock, logout: LogOut, mail: Mail,
  menu: Menu, chat: MessageCircle, music: Music, notebook: NotebookPen, orbit: Orbit, pause: Pause, play: Play, print: Printer, reset: RotateCcw, search: Search, send: Send,
  filters: SlidersHorizontal, settings: Settings, shield: ShieldCheck, star: Star, target: Target, telescope: Telescope, trash: Trash2, trend: TrendingUp, warning: TriangleAlert, trophy: Trophy,
  board: Columns3, table: Table2, file: FileText, folder: Folder, plus: Plus, sun: Sun, moon: Moon, user: User, users: Users, offline: WifiOff, close: X
}

/** Lucide icon as SVG markup. It is decoration: the text next to it carries the meaning. */
export function icon(name, size = 20) {
  const parts = ICONS[name].map(([tag, attributes]) => `<${tag} ${Object.entries(attributes).map(([key, value]) => `${key}="${value}"`).join(' ')}/>`).join('')
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${parts}</svg>`
}

/** The flask of the Labora logo, the same drawing as in the laboratory. */
export const logo = `<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M12 3.5h8M13.6 3.5v8.4L7.1 24.3a2.6 2.6 0 0 0 2.3 3.9h13.2a2.6 2.6 0 0 0 2.3-3.9l-6.5-12.4V3.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M10.4 19.2c1.9-1.2 3.8-1.2 5.6 0s3.7 1.2 5.6 0l3 5.6a1.6 1.6 0 0 1-1.4 2.4H8.8a1.6 1.6 0 0 1-1.4-2.4z" fill="currentColor"/></svg>`

export const escape = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
export const number = value => String(value).replace('.', ',')

/** Motion curve of the whole site. */
export const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)'
const THEME = 'labora-theme'
/** The colours of the site: light unless the visitor chose dark. */
export const darkTheme = () => document.body.dataset.tone === 'dark'
export function setTheme(dark) {
  document.body.dataset.tone = dark ? 'dark' : 'light'
  try { localStorage.setItem(THEME, document.body.dataset.tone) } catch { /* Private mode: only for this visit. */ }
  window.dispatchEvent(new Event('labora:theme'))
}
export function loadTheme() {
  let saved = null
  try { saved = localStorage.getItem(THEME) } catch { /* Private mode. */ }
  document.body.dataset.tone = saved === 'dark' ? 'dark' : 'light'
}
const MOTION = 'labora-motion', quiet = matchMedia('(prefers-reduced-motion: reduce)')
/** True when the system or the switch of the site asks for little motion. */
export const still = () => quiet.matches || document.documentElement.classList.contains('calm')
export const motionOff = () => document.documentElement.classList.contains('calm')
export function setMotion(on) {
  document.documentElement.classList.toggle('calm', !on)
  try { localStorage.setItem(MOTION, on ? 'on' : 'off') } catch { /* Private mode: only for this visit. */ }
  window.dispatchEvent(new Event('labora:motion'))
}
try { if (localStorage.getItem(MOTION) === 'off') document.documentElement.classList.add('calm') } catch { /* Private mode. */ }

/** Elements with data-reveal rise into view once; data-reveal="80" waits 80 ms. Returns the cleanup. */
export function reveal(root) {
  const items = [...root.querySelectorAll('[data-reveal]')]
  if (still()) return () => {}
  const watcher = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (!isIntersecting) continue
      watcher.unobserve(target)
      target.classList.remove('waiting')
      if (still()) continue
      target.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: +target.dataset.reveal || 0, easing: EASE, fill: 'backwards' })
    }
  }, { rootMargin: '0px 0px -8% 0px' })
  for (const item of items) {
    item.classList.add('waiting')
    watcher.observe(item)
  }
  return () => watcher.disconnect()
}

/** Moves children to their new places after `change` (FLIP). New ones fade in. */
export function rearrange(children, change) {
  const before = new Map(children.map(child => [child, child.hidden ? null : child.getBoundingClientRect()]))
  change()
  if (still()) return
  for (const child of children) {
    if (child.hidden) continue
    const from = before.get(child), to = child.getBoundingClientRect()
    if (!from) child.animate([{ opacity: 0, transform: 'scale(.96)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: EASE })
    else if (from.left !== to.left || from.top !== to.top) child.animate([{ transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)` }, { transform: 'none' }], { duration: 400, easing: EASE })
  }
}

let box = null, timer
/** Short message at the bottom. kind: 'ok' | 'error' | 'info' */
export function toast(text, kind = 'ok') {
  box ??= Object.assign(document.createElement('div'), { className: 'lb-toast' })
  box.setAttribute('role', 'status')
  if (!box.isConnected) document.body.append(box)
  box.innerHTML = `${icon(kind === 'ok' ? 'done' : kind === 'error' ? 'warning' : 'info')}<span>${escape(text)}</span>`
  box.dataset.kind = kind
  box.classList.add('on')
  clearTimeout(timer)
  timer = setTimeout(() => box.classList.remove('on'), 4200)
}

/** Modal window. Esc, the close button and a click outside close it. */
export function modal(html, { label, className = '', onClose = () => {} }) {
  const dialog = document.createElement('dialog')
  dialog.className = 'lb-modal ' + className
  dialog.setAttribute('aria-label', label)
  dialog.innerHTML = `<button type="button" class="lb-iconbtn lb-modal-close" aria-label="Kapat">${icon('close')}</button>${html}`
  dialog.querySelector('.lb-modal-close').onclick = () => dialog.close()
  dialog.addEventListener('pointerdown', event => { if (event.target === dialog) dialog.close() })
  dialog.addEventListener('close', () => {
    onClose()
    dialog.remove()
  })
  document.body.append(dialog)
  dialog.showModal()
  return dialog
}
