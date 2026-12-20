import { createBiodiversityScene } from '../bio/biodiversity.js'
import { createDivisionScene } from '../bio/division.js'
import { createPhotosynthesisScene } from '../bio/photosynthesis.js'
import { createFreeScene } from '../chem/free.js'
import { createHubScene } from '../hub/index.js'
import { createOrbitLabScene } from '../planet/orbit-lab.js'
import { createPhysicsScene } from '../physics/index.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'hub', scenes: { 'free-lab': createFreeScene, 'orbit-lab': createOrbitLabScene, hub: createHubScene, 'physics-lab': createPhysicsScene, 'bio-lab': createDivisionScene, 'field-lab': createBiodiversityScene, 'plant-lab': createPhotosynthesisScene } })
