import { createPhysicsScene } from '../physics/index.js'
import { createDevApp } from './dev-app.js'

createDevApp({ start: 'physics-lab', scenes: { 'physics-lab': createPhysicsScene } })
