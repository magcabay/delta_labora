import { createApp } from './core/app.js'
import { createPlaceholderScene } from './core/placeholder-scene.js'
import { createChemScene } from './chem/index.js'
import { createFreeScene } from './chem/free.js'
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
    'free-lab': createFreeScene,
    'bio-lab': () => createPlaceholderScene('bio-lab'),
    'planet-lab': createPlanetScene
  },
  overlays: { 'teacher:open': createTeacherOverlay }
})
