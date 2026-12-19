// Fixed seed keeps the sky still when navigating between pages.
export function sky() {
  let seed = 46
  const random = () => ((seed = seed * 16807 % 2147483647) / 2147483647)
  const stars = Array.from({ length: 380 }, () => {
    const x = Math.round(1440 * random()), y = Math.round(720 * random())
    const r = (.25 + random() ** 4 * 1.15).toFixed(2)
    const opacity = ((.18 + random() * .72) * (x < 600 ? .24 : 1)).toFixed(2)
    return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" opacity="' + opacity + '"/>'
  }).join('')
  return '<svg class="sky" viewBox="0 0 1440 720" preserveAspectRatio="xMidYMid slice" fill="#bfddff" aria-hidden="true">' + stars + '</svg>'
}
