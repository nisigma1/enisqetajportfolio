import { districtPlan, groundAt } from './terrain'

const x = districtPlan.axisX + 5.2, z = 3.0
export const directoryMast = { x, z, y: groundAt(x, z) }
export const directoryFaces = [
  { id: 'map', x: x - .335, y: directoryMast.y + 1.11, z: z + .149, w: 0.8, h: 0.62 },
  { id: 'settings', x: x + .448, y: directoryMast.y + 1.11, z: z + .152, w: 0.53, h: 0.62 },
] as const
export type DirectoryAction = (typeof directoryFaces)[number]['id']

/** The directory is read from the south side of the Lantern Square sign. */
export function nearestDirectory(x: number, y: number, z: number) {
  if (y > directoryMast.y + .7 || z < directoryMast.z + .09 || z > directoryMast.z + 1.74 ||
    x < directoryMast.x - 1.85 || x > directoryMast.x + 1.96) return
  let closest: DirectoryAction | undefined
  let limit = 1.6 * 1.6
  for (const face of directoryFaces) {
    const d = (face.x - x) ** 2 + (face.z - z) ** 2
    if (d < limit) {
      closest = face.id
      limit = d
    }
  }
  return closest
}
