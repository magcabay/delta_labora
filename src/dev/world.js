import { createHubScene } from '../hub/index.js'
import { createShapeScene } from '../planet/shape.js'
import { createOrbitLabScene } from '../planet/orbit-lab.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'world-lab', scenes: { 'world-lab': createShapeScene, 'orbit-lab': createOrbitLabScene, hub: createHubScene } })
