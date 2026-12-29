import { buildingName, projectBuildings } from './exhibits'
import { districtHouses, houseEntrance } from './houses'
import { findCatalogProject } from '../portfolio-projects'
import { districtPlan } from './terrain'

export const playerCollisionRadius = .285
export const playerContactOffset = .018

export type XZ = { x: number; z: number }
export { bridges, canal, groundAt } from './terrain'
export interface Obstacle extends XZ {
  w: number
  d: number
  minY: number
  maxY: number
  yaw?: number
  enabled?: boolean
  cameraOnly?: boolean
  opensOnApproach?: boolean
}
export interface Venue extends XZ {
  id: string
  house?: number
  height: number
  name: string
  place: string
  action: string
  y: number
  yaw: number
  color: string
  footprint: readonly [halfWidth: number, back: number, front: number]
  entrance: XZ
  interact: XZ
  spawn: XZ
}
export function localPoint(
  x: number,
  z: number,
  yaw: number,
  dx: number,
  dz: number,
): XZ {
  return {
    x: x + dx * Math.cos(yaw) + dz * Math.sin(yaw),
    z: z - dx * Math.sin(yaw) + dz * Math.cos(yaw),
  }
}
export const home: XZ = { x: districtPlan.axisX, z: 6.7 }
const atelier: Venue = {
  id: 'atelier', name: 'Enis Qetaj', place: 'Malera Atelier', action: 'Open the atelier',
  x: -6, z: districtPlan.southFront, y: 0, yaw: Math.PI, color: '#bcb1da', height: 3.27,
  footprint: [3.38, -5, .72],
  entrance: localPoint(-6, districtPlan.southFront, Math.PI, 0, -.16),
  interact: localPoint(-6, districtPlan.southFront, Math.PI, 0, -1.45),
  spawn: localPoint(-6, districtPlan.southFront, Math.PI, 0, 2.1),
}

export const venues: Venue[] = [atelier, ...projectBuildings.map((building): Venue => {
  const { id, house, accent } = building
  const [x,z,width,depth,height,yaw] = districtHouses[house]
  const project = findCatalogProject('work/' + id)!
  const place = buildingName(building, project.name)
  return {
    id, house, height, x, z, yaw, color: accent, y: z < -7.5 ? .9 : 0,
    name: project.name, place, action: 'Explore ' + place,
    footprint: [width / 2, -depth / 2, depth / 2],
    entrance: houseEntrance(house, 0),
    interact: localPoint(x,z,yaw,0,-depth*.24),
    spawn: houseEntrance(house, 1.6),
  }
})]

export const bounds = { left: -27, right: 27, back: -34.8, front: 23 }
