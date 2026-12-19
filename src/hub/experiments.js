import { EXPERIMENTS } from '../core/contracts.js'
import gravity from '../assets/choose-gravity.webp'
import orbit from '../assets/choose-orbit.webp'
import feather from '../assets/choose-feather.webp'

/** What the student can choose in the hall. claim: the mistake Can defends. */
export const CHOICES = [
  { id: EXPERIMENTS.gravity, to: 'physics-lab', subject: 'Fizik', title: 'Üç gezegende düşüş', claim: 'Top her gezegende aynı sürede düşer!', color: '#38a8ff', image: gravity },
  { id: EXPERIMENTS.orbit, to: 'planet-lab', subject: 'Uzay', title: 'Uyduyu yörüngeye oturt', claim: 'Uzayda yerçekimi yok!', color: '#a678ff', image: orbit },
  { id: EXPERIMENTS.featherBall, to: 'physics-lab', subject: 'Fizik', title: 'Tüy ve gülle', claim: 'Ağır cisimler hep daha hızlı düşer!', color: '#2fd79a', image: feather }
]
/** Free visits without a given experiment. */
export const VISITS = [{ to: 'physics-lab', title: 'Fizik salonunu gez' }, { to: 'planet-lab', title: 'Gezegenler arasında uç' }]
