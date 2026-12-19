import { EXPERIMENTS } from '../core/contracts.js'
import orbit from '../assets/choose-orbit.webp'
import alkali from '../assets/choose-alkali.webp'

/** The catalog. claim: the mistake Can defends. Only finished experiments belong here. */
export const CHOICES = [
  { id: EXPERIMENTS.alkali, to: 'chem-lab', subject: 'Kimya', minutes: 8, title: 'Suya atılan metaller', text: 'Üç metali suya bırak, mor alevi izle ve atomun içinde nedenini bul.', claim: 'Bütün metaller suda aynı davranır!', image: alkali },
  { id: EXPERIMENTS.orbit, to: 'planet-lab', subject: 'Uzay', minutes: 5, title: 'Uyduyu yörüngeye oturt', text: 'Hızı ayarla, uyduyu Dünya’nın çevresinde tut ve yerçekimini kapat.', claim: 'Uzayda yerçekimi yok!', image: orbit }
]
