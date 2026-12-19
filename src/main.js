import { createApp } from './core/app.js'
import { createPlaceholderScene } from './core/placeholder-scene.js'
import { createChemScene } from './chem/index.js'
import { createHubScene } from './hub/index.js'
import { createPhysicsScene } from './physics/index.js'
import { createPlanetScene } from './planet/index.js'
import { createTeacherOverlay } from './teacher/index.js'

createApp({
  start: 'hub',
  scenes: {
    hub: createHubScene,
    'physics-lab': createPhysicsScene,
    'chem-lab': createChemScene,
    'bio-lab': () => createPlaceholderScene('bio-lab'),
    'planet-lab': createPlanetScene
  },
  overlays: { 'teacher:open': createTeacherOverlay }
})
