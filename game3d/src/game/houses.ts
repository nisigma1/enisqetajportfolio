import { buildingByHouse } from './exhibits'
import { districtPlan } from './terrain'

// Front walls follow the block lines. The origins are half a depth behind them.
export const districtHouses = [
  [-22.5, -26.5, 6.2, 5, 8.5, 0],
  [-16, -26.6, 5.8, 5.2, 7.1, 0],
  [-9.5, -26.85, 5.6, 5.7, 7.7, 0],
  [-4, -26.6, 4.4, 5.2, 5.9, 0],
  [1.5, -26.45, 5.4, 4.9, 6.5, 0],
  [7.5, -26.25, 5.9, 4.5, 7.4, 0],
  [14.5, -26.55, 6.6, 5.1, 8.2, 0],
  [21, -26.2, 4.5, 4.4, 7, 0],
  [-21.5, -15.05, 6.1, 5.1, 6.6, 0],
  [-22.4, 1, 6.7, 4.8, 8.5, Math.PI / 2],
  [-22.4, 11.5, 6.8, 4.8, 6.8, Math.PI / 2],
  [-17.5, 20.05, 6.9, 5.1, 6.3, Math.PI],
  [21.5, -15, 6.3, 5, 7.4, 0],
  [22.2, 1, 5.8, 4.4, 6.7, -Math.PI / 2],
  [22.05, 11.5, 6.9, 4.1, 7.3, -Math.PI / 2],
  [8, 19.55, 6.4, 4.1, 6.9, Math.PI],
  [districtPlan.axisX, districtPlan.southFront + 2.2, 6.8, 4.4, 6.5, Math.PI],
  [-8, 20.15, 6.3, 5.3, 7.5, Math.PI],
] as const

export const freskimHouse = 16
export const freskimHouseName = 'Enis’s house'
// Keep stable house IDs for saved links, while constructing only the portfolio buildings.
export const activeHouseIndices = [...buildingByHouse.keys(), freskimHouse].sort((a,b)=>a-b)
export const houseDoorWidth = (index: number) => buildingByHouse.has(index) ? 1.44 : 1.26
export const houseDoorHeight = 2.26

export function houseColumns(width: number) {
  return Math.max(2, Math.floor(width / 1.83))
}

export function houseDoor(index: number, width: number) {
  const cols = houseColumns(width)
  return ((index % cols + .5) / cols - .5) * width
}

export type DoorOpening = { centre: number; width: number; face: number; track: number }
export function projectDoorOpening(index: number): DoorOpening {
  const [, , width, depth] = districtHouses[index]
  const face = depth / 2
  return { centre: houseDoor(index,width), width: houseDoorWidth(index), face, track: face - .325 }
}

export function houseEntrance(index: number, extra: number) {
  const [x, z, width, depth, , yaw] = districtHouses[index]
  const u = houseDoor(index, width), v = depth * .5 + extra
  const c = Math.cos(yaw), s = Math.sin(yaw)
  return { x: x + c * u + s * v, z: z - s * u + c * v }
}

export function houseSideWindow(depth: number, floorHeight: number) {
  const bay = depth / 2
  const width = Math.min(bay - .26, .94)
  const height = Math.min(floorHeight - .58, 1.32)
  const sill = Math.min(.86, (floorHeight - height) / 2)
  return { bay, width, height, sill }
}

const roomPlans = activeHouseIndices.map(index => {
  const [x, z, w, d, , yaw] = districtHouses[index]
  return {
    x, z, yaw, face: d / 2, halfWidth: w / 2 - .23, halfDepth: d / 2 - .23, door: houseDoor(index, w),
    clearance: houseDoorWidth(index) / 2 - .09,
    c: Math.cos(yaw), s: Math.sin(yaw),
  }
})

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value))
  return t * t * (3 - 2 * t)
}

/** Keep the following lens behind the same opening as the visitor's shoulders. */
export function doorwayCamera(x: number, z: number, yaw: number) {
  for (const room of roomPlans) {
    const dx = x - room.x, dz = z - room.z
    if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue
    const offset = dx * room.c - dz * room.s - room.door
    if (Math.abs(offset) >= room.clearance) continue
    const depth = dx * room.s + dz * room.c - room.face
    if (depth < -1.17 || depth > .43) continue
    const difference = yaw - room.yaw, along = Math.cos(difference)
    if (along <= .49) continue
    const reach = Math.max(.16, .39 - depth)
    const across = offset + reach * Math.sin(difference) / along
    const innerEdge = room.clearance - .30
    const edge = Math.max(-innerEdge, Math.min(innerEdge, across))
    const adjust = Math.atan2(edge - offset, reach) - Math.atan2(Math.sin(difference), along)
    const strength = (1 - ease((Math.abs(offset) - (room.clearance - .17)) / .17)) *
      (1 - ease((-depth - .62) / .55)) * (1 - ease((depth - .07) / .36)) *
      ease((along - .49) / .31)
    return { yaw: yaw + Math.max(-.32, Math.min(.32, adjust)) * strength, strength }
  }
}

/** Shorten the arm through an aligned doorway before it reaches the wall. */
export function indoorCameraArm(x: number, z: number, dx: number, dz: number) {
  for (const {x: cx, z: cz, halfWidth, halfDepth, c, s, door, clearance} of roomPlans) {
    const du = x - cx, dv = z - cz
    if (Math.abs(du) > 6 || Math.abs(dv) > 6) continue
    const u = du * c - dv * s, v = du * s + dv * c
    if (Math.abs(u) >= halfWidth || v < -halfDepth) continue
    const along = dx * s + dz * c, across = dx * c - dz * s
    const front = v - halfDepth
    const jambDistance = Math.abs(u - door + across * Math.max(0, .14 - front) / Math.max(.16, along))
    const aimedThroughDoor = (1 - ease((jambDistance - (clearance - .26)) / .20)) * ease((along - .18) / .22)
    const thresholdArm = .64
    if (front >= 0) {
      // Begin the compression before a sprint reaches the step so the lens
      // can pass smoothly from the street to the short shoulder view.
      const doorwayApproach = 2.65
      if (front < doorwayApproach && aimedThroughDoor > 0)
        return 4.95 - (4.95 - thresholdArm) * aimedThroughDoor * (1 - ease(front / doorwayApproach))
      continue
    }
    const departure = (start: number, direction: number, edge: number) =>
      Math.abs(direction) < 1e-5 ? Infinity : (Math.sign(direction) * edge - start) / direction
    const wall = departure(v, along, halfDepth)
    const portal = along > .18 && wall < 2.52
      ? wall + Math.max(0, thresholdArm - wall) * aimedThroughDoor
      : wall
    return Math.max(.18, Math.min(2.52,
      departure(u, across, halfWidth), portal,
    ))
  }
}
