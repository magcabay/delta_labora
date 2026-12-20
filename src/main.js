import { createApp } from './core/app.js'
import { createBiodiversityScene } from './bio/biodiversity.js'
import { createDivisionScene } from './bio/division.js'
import { createPhotosynthesisScene } from './bio/photosynthesis.js'
import { createChemScene } from './chem/index.js'
import { createFreeScene } from './chem/free.js'
import { createPhysicsScene } from './physics/index.js'
import { createGuitarScene, createPianoScene } from './physics/music-lab.js'
import { createRefractionScene } from './physics/refraction.js'
import { createShapeScene } from './planet/shape.js'
import { createOrbitLabScene } from './planet/orbit-lab.js'
import { createTeacherOverlay } from './teacher/index.js'
import { mountEase } from './core/ease.js'
import { startSite } from './web/index.js'

// The site opens first; the laboratory (createApp) starts with the first experiment.
startSite({
  createApp,
  scenes: {
    'physics-lab': createPhysicsScene,
    'chem-lab': createChemScene,
    'free-lab': createFreeScene,
    'bio-lab': createDivisionScene,
    'field-lab': createBiodiversityScene,
    'plant-lab': createPhotosynthesisScene,
    'world-lab': createShapeScene,
    'orbit-lab': createOrbitLabScene,
    'optics-lab': createRefractionScene,
    'piano-lab': createPianoScene,
    'guitar-lab': createGuitarScene
  },
  overlays: { 'teacher:open': createTeacherOverlay }
})
mountEase()
