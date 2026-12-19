import { EXPERIMENTS } from '../core/contracts.js'
import orbit from '../assets/choose-orbit.webp'
import alkali from '../assets/choose-alkali.webp'
import free from '../assets/choose-free.webp'
import stepLearn from '../assets/step-learn.webp'
import stepPrepare from '../assets/step-prepare.webp'
import stepDo from '../assets/step-do.webp'
import stepProve from '../assets/step-prove.webp'

/** Subjects the student can choose. One without an experiment says that it is coming. */
export const SUBJECTS = ['Tümü', 'Kimya', 'Fizik', 'Uzay', 'Biyoloji', 'Serbest']

/** How every experiment runs. */
export const STEPS = [
  { title: 'Tanı', text: 'Can deneyi ekranda anlatır. Sen sonucu tahmin edersin.', image: stepLearn },
  { title: 'Hazırlan', text: 'Önlüğünü giy, ellerini yıka, gözlüğünü ve eldivenini tak.', image: stepPrepare },
  { title: 'Dene', text: 'Deneyi kendi ellerinle yap. Takılınca Can’a yazarak ya da sesle sor.', image: stepDo },
  { title: 'Kanıtla', text: 'Nedenini kendi cümlenle anlat. Can anladığına inanana kadar sorar.', image: stepProve }
]

/** The catalog. claim: the mistake Can defends. Only finished experiments belong here. */
export const CHOICES = [
  { id: EXPERIMENTS.alkali, to: 'chem-lab', subject: 'Kimya', minutes: 8, title: 'Suya atılan metaller', text: 'Üç metali suya bırak, mor alevi izle ve atomun içinde nedenini bul.', claim: 'Bütün metaller suda aynı davranır!', image: alkali,
    about: 'Potasyum suda mor alevle yanar ve sıçrar. Bu yüzden okulda denemek güvenli değildir. Burada üç metali sırayla suya bırakır, farkı görür ve nedenini atomun içinde ararsın.',
    goals: ['Suyun neden pembe olduğunu açıklarsın', 'Çıkan gazın ne olduğunu bulursun', 'Aynı ailenin neden farklı davrandığını kanıtlarsın', 'Evde güvenli bir belirteç denersin'], level: 'Lise 9–12' },
  { id: EXPERIMENTS.orbit, to: 'planet-lab', subject: 'Uzay', minutes: 5, title: 'Uyduyu yörüngeye oturt', text: 'Hızı ayarla, uyduyu Dünya’nın çevresinde tut ve yerçekimini kapat.', claim: 'Uzayda yerçekimi yok!', image: orbit,
    about: 'Uyduyu çok yavaş fırlatırsan düşer, çok hızlı fırlatırsan kaçar. Doğru hızı kendin bulur, sonra yerçekimini kapatıp ne olduğuna bakarsın.',
    goals: ['Uydunun neden düşmediğini açıklarsın', 'Yörünge için gereken hızı bulursun', 'Yerçekimi olmasa ne olacağını görürsün'], level: 'Ortaokul ve lise' },
  { id: 'free', to: 'free-lab', subject: 'Serbest', minutes: 10, title: 'Serbest laboratuvar', text: 'Sekiz maddeyi istediğin gibi karıştır. Tehlikeliyse Can durdurur.', claim: 'Her şeyi karıştırabilirsin, bir şey olmaz!', image: free,
    about: 'Mutfaktaki sekiz maddeden ikisini seç, ne olacağını tahmin et ve karıştır. Bir sonuç, ancak nedenini açıklarsan keşif defterine girer.',
    goals: ['On keşfi nedeniyle birlikte kanıtlarsın', 'Fiziksel ve kimyasal değişimi ayırırsın', 'Hangi maddelerin asla karıştırılmadığını öğrenirsin'], level: 'Ortaokul ve lise' }
]
