import { createFreeScene } from '../chem/free.js'
import { createHubScene } from '../hub/index.js'
import { createPlanetScene } from '../planet/index.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'hub', scenes: { 'free-lab': createFreeScene, hub: createHubScene, 'planet-lab': createPlanetScene } })
