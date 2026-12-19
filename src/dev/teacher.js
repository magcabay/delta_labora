import { SAMPLE_RESULTS } from '../core/sample-results.js'
import { createTeacherOverlay } from '../teacher/index.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'hub', overlays: { 'teacher:open': createTeacherOverlay } }).then(({ ctx, panel }) => {
  for (const [experimentId, result] of Object.entries(SAMPLE_RESULTS)) {
    const button = document.createElement('button')
    button.textContent = 'Hocayı aç: ' + experimentId
    button.onclick = () => ctx.bus.emit('teacher:open', { experimentId, result })
    panel.prepend(button)
  }
})
