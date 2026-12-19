import { createHubScene } from '../hub/index.js'
import { createPlanetScene } from '../planet/index.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'hub', scenes: { hub: createHubScene, 'planet-lab': createPlanetScene } })
