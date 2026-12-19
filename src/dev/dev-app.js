import { createApp } from '../core/app.js'
import { SCENE_TITLES } from '../core/contracts.js'
import { createPlaceholderScene } from '../core/placeholder-scene.js'

/** Runs one module alone: other scenes are empty rooms and events are logged. */
export async function createDevApp({ scenes = {}, overlays, start }) {
  const empty = Object.fromEntries(Object.keys(SCENE_TITLES).map(id => [id, () => createPlaceholderScene(id)]))
  const ctx = await createApp({ scenes: { ...empty, ...scenes }, overlays, start })
  const panel = document.createElement('aside')
  panel.className = 'dev-log'
  panel.innerHTML = 'Olaylar<ol></ol>'
  document.body.append(panel)
  ctx.bus.on('*', (event, payload) => {
    console.log('[bus]', event, payload)
    const item = document.createElement('li')
    item.textContent = event + ' ' + JSON.stringify(payload).slice(0, 160)
    panel.lastElementChild.prepend(item)
  })
  window.lab = ctx // Try lab.bus.emit('scene:goto', { to: 'hub' }) in the console.
  return { ctx, panel }
}
