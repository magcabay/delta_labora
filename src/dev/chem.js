import { createChemScene } from '../chem/index.js'
import { createHubScene } from '../hub/index.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'chem-lab', scenes: { 'chem-lab': createChemScene, hub: createHubScene } })
