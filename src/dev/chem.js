import { createChemScene } from '../chem/index.js'
import { createFreeScene } from '../chem/free.js'
import { createHubScene } from '../hub/index.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'chem-lab', scenes: { 'chem-lab': createChemScene, 'free-lab': createFreeScene, hub: createHubScene } })
