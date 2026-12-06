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
  venue(
    'novrix',
    'Novrix',
    'Data Observatory',
    'Power the orrery',
    -10.5,
    districtPlan.northFront,
    0.9,
    0,
    '#8ecbd4',
    [3.65, -5.52, .28],
  ),
  venue('vrapo', 'Vrapo', 'Canal Trail Station', 'Explore Vrapo',
    districtPlan.axisX, districtPlan.northFront, 0.9, 0, '#e46b59',
    [2.05, -.51, .28], { interact: 1.15, spawn: 2.2 }),
  venue(
    'bleje-pronen',
    'Bleje Pronën',
    'Architecture Lane',
    'Raise the model',
    12.5,
    districtPlan.northFront,
    0.9,
    0,
    '#b9cfa4',
    [3.8, -4.75, .40],
  ),
  venue(
    'radio-fontana',
    'Radio Fontana',
    'Broadcast Studio',
    'Go on air',
    -14.5,
    districtPlan.southFront,
    0,
    Math.PI,
    '#ec958a',
    [3.28, -4.91, .38],
  ),
  venue(
    'atelier',
    'Enis Qetaj',
    'Malera Atelier',
    'Open the atelier',
    -6.0,
    districtPlan.southFront,
    0,
    Math.PI,
    '#bcb1da',
    [3.38, -5.0, .72],
  ),
  venue(
    'fast-food-friends',
    'Fast Food Friends',
    'Friends Kiosk',
    'Open the counter',
    12.5,
    districtPlan.southFront,
    0,
    Math.PI,
    '#edc276',
    [2.62, -3.23, .40],
    { interact: 0.65, spawn: 2.4, sideDoor: 1.8 },
  ),
]
export const bounds = { left: -27, right: 27, back: -34.8, front: 23 }
