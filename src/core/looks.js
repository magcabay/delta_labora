import portrait1 from '../assets/portrait-student.webp'
import portrait2 from '../assets/portrait-student-2.webp'
import portrait3 from '../assets/portrait-student-3.webp'
import portrait4 from '../assets/portrait-student-4.webp'

/**
 * The students to choose from. A model src/assets/models/<id>.glb replaces the drawn
 * body, and <id>-lab.glb the dressed one.
 */
export const LOOKS = [
  { id: 'student', portrait: portrait1, title: 'Kâşif', motto: 'Her şeyi merak eder', hair: 'wavy', hairColor: 0x35241b, skin: 0xd99a72, sweater: 0x22335f, eyes: 0x5a3418 },
  { id: 'student-2', portrait: portrait2, title: 'Mucit', motto: 'Bozar, söker, yeniden yapar', hair: 'ponytail', hairColor: 0x4a2a1c, skin: 0xeab592, sweater: 0x6c3fc4, eyes: 0x3f6b3a, lashes: true },
  { id: 'student-3', portrait: portrait3, title: 'Gözlemci', motto: 'Hiçbir ayrıntıyı kaçırmaz', hair: 'curly', hairColor: 0x1d1512, skin: 0xa86f4c, sweater: 0x14805c, eyes: 0x33200f },
  { id: 'student-4', portrait: portrait4, title: 'Astronom', motto: 'Aklı hep yıldızlarda', hair: 'long', hairColor: 0x8c4a24, skin: 0xf0c3a5, sweater: 0xd9622b, eyes: 0x2f5f8c, lashes: true }
]
export const lookOf = id => LOOKS.find(look => look.id === id) ?? LOOKS[0]
