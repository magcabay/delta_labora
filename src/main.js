import { createApp } from './core/app.js'
import { createBiodiversityScene } from './bio/biodiversity.js'
import { createDivisionScene } from './bio/division.js'
import { createChemScene } from './chem/index.js'
import { createFreeScene } from './chem/free.js'
import { createHubScene } from './hub/index.js'
import { createPhysicsScene } from './physics/index.js'
import { createGuitarScene, createPianoScene } from './physics/music-lab.js'
import { createGuitarRoom, createPianoRoom } from './physics/music-room.js'
import { createRefractionScene } from './physics/refraction.js'
import { createPlanetScene } from './planet/index.js'
import { createShapeScene } from './planet/shape.js'
import { createOrbitLabScene } from './planet/orbit-lab.js'
import { createTeacherOverlay } from './teacher/index.js'

createApp({
  start: 'hub',
  scenes: {
    hub: createHubScene,
    'physics-lab': createPhysicsScene,
    'chem-lab': createChemScene,
    'free-lab': createFreeScene,
    'bio-lab': createDivisionScene,
    'field-lab': createBiodiversityScene,
    'planet-lab': createPlanetScene,
    'world-lab': createShapeScene,
    'orbit-lab': createOrbitLabScene,
    'optics-lab': createRefractionScene,
    'piano-lab': createPianoScene,
    'guitar-lab': createGuitarScene,
    'piano-room': createPianoRoom,
    'guitar-room': createGuitarRoom
  },
  overlays: { 'teacher:open': createTeacherOverlay }
})
