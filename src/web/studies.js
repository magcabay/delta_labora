import { still } from './dom.js'

export function mountStudies(host) {
  const videos = [...host.querySelectorAll('video[data-study]')]
  const media = matchMedia('(prefers-reduced-motion: reduce)')
  const narrow = matchMedia('(max-width: 780px)')
  let visible = false
  function sync() {
    const play = visible && !host.inert && !document.hidden && !still() && !narrow.matches
    for (const video of videos) {
      if (play) video.play().catch(() => {}) // Leave the first frame visible if autoplay is blocked.
      else video.pause()
    }
  }
  const watch = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
  watch.observe(host)
  // Farther down the page the host is inert and invisible: no need to decode video there.
  const inert = new MutationObserver(sync)
  inert.observe(host, { attributeFilter: ['inert'] })
  media.addEventListener('change', sync)
  narrow.addEventListener('change', sync)
  window.addEventListener('labora:motion', sync)
  document.addEventListener('visibilitychange', sync)
  return () => {
    watch.disconnect()
    inert.disconnect()
    videos.forEach(video => video.pause())
    media.removeEventListener('change', sync)
    narrow.removeEventListener('change', sync)
    window.removeEventListener('labora:motion', sync)
    document.removeEventListener('visibilitychange', sync)
  }
}
