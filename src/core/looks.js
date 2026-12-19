import portrait1 from '../assets/portrait-student.webp'

/**
 * The student. Everybody plays the same one. A model src/assets/models/<id>.glb replaces the drawn
 * body, and <id>-lab.glb the dressed one.
 */
export const LOOKS = [
  { id: 'student', portrait: portrait1, title: 'Kâşif', motto: 'Her şeyi merak eder', hair: 'wavy', hairColor: 0x35241b, skin: 0xd99a72, sweater: 0x22335f, eyes: 0x5a3418 }
]
export const lookOf = id => LOOKS.find(look => look.id === id) ?? LOOKS[0]
