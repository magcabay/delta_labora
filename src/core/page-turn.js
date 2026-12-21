// One sheet of paper that turns over the spine. It is cut into narrow strips, each hinged on the one before it, so it bends like paper.
const STRIPS = 12, BEND = 70 // BEND: degrees between the spine and the free edge while the sheet is in the air

/** A picture of a page: what the student typed is not part of a cloned node. */
function copy(page) {
  const twin = page.cloneNode(true), typed = page.querySelectorAll('textarea')
  twin.querySelectorAll('textarea').forEach((field, i) => { field.value = typed[i].value })
  return twin
}

/**
 * @param {HTMLElement} book Holds the sheet
 * @param {{ front: HTMLElement, back: HTMLElement, width: number, height: number, spine: number }} options spine: its place in the book, in pixels
 * @returns {{ set: (t: number) => void, remove: () => void }} t: 0 lies on the right, 1 lies on the left
 */
export function createSheet(book, { front, back, width, height, spine }) {
  const wide = width / STRIPS, strips = [], root = document.createElement('div')
  root.className = 'nb-sheet'
  root.inert = true
  root.style.cssText = `left:${spine}px;height:${height}px`
  let parent = root
  for (let i = 0; i < STRIPS; i++) {
    const strip = document.createElement('div')
    const shades = [[front, -i * wide], [back, -(width - (i + 1) * wide)]].map(([page, shift]) => {
      const face = document.createElement('div'), picture = copy(page), shade = document.createElement('i')
      picture.style.transform = `translateX(${shift}px)`
      face.className = 'nb-face'
      face.append(picture, shade)
      strip.append(face)
      return shade
    })
    strip.className = 'nb-strip'
    strip.style.cssText = `left:${i ? wide : 0}px;width:${wide}px`
    parent.append(strip)
    parent = strip
    strips.push({ strip, shades })
  }
  book.append(root)
  return {
    set(t) {
      // The free edge leads while the sheet is lifted and trails while it falls.
      const curl = Math.sin(t * Math.PI * 2) * BEND / STRIPS
      let angle = 180 * t
      strips.forEach(({ strip, shades }, i) => {
        if (i) angle += curl
        strip.style.transform = `rotateY(${-(i ? curl : angle)}deg)`
        const tilt = Math.sin(Math.min(180, Math.max(0, angle)) * Math.PI / 180)
        shades[0].style.opacity = tilt * .34
        shades[1].style.opacity = tilt * .2
      })
    },
    remove: () => root.remove()
  }
}
