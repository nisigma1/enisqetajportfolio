import { districtHouses, freskimHouse } from './houses'
import { groundAt } from './terrain'

export const workspaceDeskOffset = .70
const [houseX, houseZ, , depth, , yaw] = districtHouses[freskimHouse]
const cosine = Math.cos(yaw), sine = Math.sin(yaw)
const deskFront = -depth / 2 + workspaceDeskOffset + .47

/** The clear aisle between the door and the front edge of the desk. */
export function workspaceInReach(x: number, y: number, z: number) {
  const dx = x - houseX, dz = z - houseZ
  const front = dx * sine + dz * cosine
  return front >= deskFront && front <= deskFront + 1.45 &&
    Math.abs(dx * cosine - dz * sine) <= 1.30 &&
    Math.abs(y - groundAt(x,z)) < .60
}
