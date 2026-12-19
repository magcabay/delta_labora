// Gravity and orbit values: NASA Planetary Fact Sheet (rounded).
// Positions and radii are chosen for the scene and are not to scale.
export const PLANETS = [
  { name: 'Merkür', g: '3,7', year: '88 gün', radius: .8, at: [-6, 5, 8], colors: [0x6f665e, 0xb5aa9c] },
  { name: 'Venüs', g: '8,9', year: '225 gün', radius: 1.3, at: [7, 4.5, 9], colors: [0xb9803a, 0xf0d59a] },
  { name: 'Dünya', g: '9,8', year: '365 gün', radius: 1.5, at: [-4, 4.5, 18], colors: [0x0e3f8a, 0x3f9a58], ocean: true, air: 0x6fc0ff },
  { name: 'Mars', g: '3,7', year: '687 gün', radius: 1.1, at: [5, 5, 20], colors: [0x7a2d14, 0xe08450], air: 0xff9a66 },
  { name: 'Jüpiter', g: '23,1', year: '11,9 yıl', radius: 3.4, at: [-17, 7, 4], colors: [0x9a6644, 0xf2dfc2], bands: true },
  { name: 'Satürn', g: '9,0', year: '29,4 yıl', radius: 2.7, at: [18, 7, 3], colors: [0xb08d55, 0xf3deb0], bands: true, ring: true },
  { name: 'Uranüs', g: '8,7', year: '84 yıl', radius: 1.9, at: [-13, 8, -14], colors: [0x62b8c4, 0xbdeff0], air: 0x9deeff },
  { name: 'Neptün', g: '11,0', year: '165 yıl', radius: 1.8, at: [13, 8, -15], colors: [0x1d3fae, 0x5f90f5], air: 0x6f9dff }
]
