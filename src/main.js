import { createApp } from './core/app.js'
import { createPlaceholderScene } from './core/placeholder-scene.js'
import { createHubScene } from './hub/index.js'
import { createPhysicsScene } from './physics/index.js'
import { createTeacherOverlay } from './teacher/index.js'

createApp({
  start: 'hub',
  scenes: {
    hub: createHubScene,
    'physics-lab': createPhysicsScene,
    'chem-lab': () => createPlaceholderScene('chem-lab'),
    'bio-lab': () => createPlaceholderScene('bio-lab'),
    'planet-lab': () => createPlaceholderScene('planet-lab')
  },
  overlays: { 'teacher:open': createTeacherOverlay }
})
