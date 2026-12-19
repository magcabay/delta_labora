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
  // Five clips at once are sometimes too many for the video hardware: the failed ones are loaded again, one at a time.
  let repairing = false, tries = 0
  async function repair() {
    if (repairing) return
    repairing = true
    for (let video; tries < 20 && host.isConnected && (video = videos.find(item => item.error)); tries++) {
      await new Promise(resolve => setTimeout(resolve, 300))
      await new Promise(resolve => {
        for (const type of ['loadeddata', 'error']) video.addEventListener(type, resolve, { once: true })
        setTimeout(resolve, 3000)
        video.load()
      })
    }
    repairing = false
    sync()
  }
  for (const video of videos) video.addEventListener('error', repair)
  repair() // A clip may have failed before this code ran.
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
