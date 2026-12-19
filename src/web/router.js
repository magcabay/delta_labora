// Addresses of the site. Served: real paths (/deneyler). Opened as a file: the part after # (#/deneyler).
const FILE = typeof location !== 'undefined' && location.protocol === 'file:'

/** Splits "/deney/orbit?x=1#nasil". */
export function parse(raw) {
  const [rest, anchor = ''] = raw.split('#'), [path, query = ''] = rest.split('?')
  return { path: path.replace(/\/index\.html$/, '').replace(/\/+$/, '') || '/', query: new URLSearchParams(query), anchor }
}
/** Matches "/deney/:id" and returns { id }, or null. */
export function match(pattern, path) {
  const a = pattern.split('/'), b = path.split('/'), params = {}
  if (a.length !== b.length) return null
  for (let i = 0; i < a.length; i++) {
    if (a[i].startsWith(':')) {
      try { params[a[i].slice(1)] = decodeURIComponent(b[i]) } catch { return null }
    } else if (a[i] !== b[i]) return null
  }
  return params
}

/** Address for an <a>. */
export const href = path => FILE ? '#' + path : path
export const here = () => parse(FILE ? location.hash.slice(1) || '/' : location.pathname + location.search + location.hash)

/** @param {(place: ReturnType<typeof parse>, how: { back: boolean, y: number }) => void} show */
export function createRouter(show) {
  const places = new Map()
  let key = 0, current = FILE ? location.hash : location.pathname
  history.scrollRestoration = 'manual'
  if (!FILE) history.replaceState({ key }, '')
  const remember = () => places.set(FILE ? current : key, scrollY)

  function go(path, { replace = false, quiet = false } = {}) {
    remember()
    if (FILE) {
      current = '#' + path
      history[replace ? 'replaceState' : 'pushState'](null, '', current)
    } else {
      if (!replace) key = Date.now() + Math.random()
      history[replace ? 'replaceState' : 'pushState']({ key }, '', path)
    }
    if (!quiet) show(parse(path), { back: false, y: 0 })
  }
  window.addEventListener('popstate', event => {
    remember()
    if (FILE) current = location.hash
    else key = event.state?.key ?? 0
    show(here(), { back: true, y: places.get(FILE ? current : key) ?? 0 })
  })
  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = event.target.closest?.('a[href]')
    if (!link || link.target || link.hasAttribute('download')) return
    const raw = link.getAttribute('href'), path = raw.startsWith('#/') ? raw.slice(1) : raw
    if (!path.startsWith('/') || path.startsWith('//') || path.startsWith('/api/')) return
    event.preventDefault()
    go(path)
  })
  return { go, start: () => show(here(), { back: false, y: 0 }) }
}
