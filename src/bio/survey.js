/** Fictional planet for the biodiversity laboratory. Illustrative numbers: 20 animals were counted in every region. */
export const SPECIES = {
  tombik: { name: 'Tombik', color: '#ffb83a' }, pulkanat: { name: 'Pulkanat', color: '#38d6c8' }, uzunbacak: { name: 'Uzunbacak', color: '#ff6f91' }
}
export const REGIONS = {
  ova: { name: 'Ova', counts: { tombik: 18, pulkanat: 1, uzunbacak: 1 } },
  yamac: { name: 'Yamaç', counts: { tombik: 7, pulkanat: 7, uzunbacak: 6 } },
  orman: { name: 'Orman', counts: { tombik: 10, pulkanat: 10, uzunbacak: 0 } }
}
export const total = counts => Object.values(counts).reduce((sum, value) => sum + value, 0)
/** Species richness: how many species were seen. */
export const richness = counts => Object.values(counts).filter(value => value > 0).length
/** Simpson's diversity, 1 − Σp²: the chance that two animals met at random belong to different species. */
export const diversity = counts => 1 - Object.values(counts).reduce((sum, value) => sum + (value / total(counts)) ** 2, 0)
/** Meets an animal by chance: the name of its species. The bigger the share, the more often. */
export function meet(counts, chance = Math.random()) {
  let left = chance * total(counts)
  for (const [species, value] of Object.entries(counts)) if ((left -= value) < 0) return species
}
