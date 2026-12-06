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
function venue(
  id: string,
  name: string,
  place: string,
  action: string,
  x: number,
  z: number,
  y: number,
  yaw: number,
  color: string,
  footprint: Venue['footprint'],
  openAir?: { interact: number; spawn: number; sideDoor?: number },
): Venue {
  return {
    id,
    name,
    place,
    action,
    x,
    z,
    y,
    yaw,
    color,
    footprint,
    entrance: localPoint(x, z, yaw, openAir?.sideDoor ?? 0, openAir ? 0 : -.16),
    interact: localPoint(x, z, yaw, 0, openAir?.interact ?? -1.45),
    spawn: localPoint(x, z, yaw, 0, openAir?.spawn ?? 2.1),
  }
}
export const ballRadius = 0.11
export const home: XZ = { x: districtPlan.axisX, z: 6.7 }
export const venues: Venue[] = [
  venue('service-hall', 'Service Hall', 'Service Hall', 'Explore hospitality',
    -10.5, districtPlan.northFront, .9, 0, '#d5aa72', [3.65, -5.52, .28]),
  venue('design-house', 'Design House', 'Design House', 'Explore design and engineering',
    12.5, districtPlan.northFront, .9, 0, '#a9c3a6', [3.8, -4.75, .40]),
  venue('client-studios', 'Client Studios', 'Client Studios', 'Explore client studios',
    -14.5, districtPlan.southFront, 0, Math.PI, '#ce9aa3', [3.28, -4.91, .38]),
  venue('atelier', 'Enis Qetaj', 'Malera Atelier', 'Open the atelier',
    -6, districtPlan.southFront, 0, Math.PI, '#bcb1da', [3.38, -5, .72]),
  venue('gallery-court', 'Gallery Court', 'Gallery Court', 'Explore the gallery',
    districtPlan.axisX, districtPlan.northFront, .9, 0, '#afc7c4',
    [2.05, -1.31, .28], { interact: 1.15, spawn: 2.2 }),
  venue('digital-pavilion', 'Digital Pavilion', 'Digital Pavilion', 'Explore the pavilion',
    12.5, districtPlan.southFront, 0, Math.PI, '#a0adc9', [2.62, -3.23, .40]),
]
export const bounds = { left: -27, right: 27, back: -34.8, front: 23 }
