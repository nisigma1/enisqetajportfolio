import { venues, canal, type Venue } from './level'
export function interactionAt(
  x: number,
  y: number,
  z: number,
): Venue | undefined {
  return venues.find((v) => {
    if (Math.abs(y - v.y) > 0.8) return false
    const c = Math.cos(v.yaw),
      s = Math.sin(v.yaw)
    const lateral = (x - v.x) * c - (z - v.z) * s,
      depth = (x - v.x) * s + (z - v.z) * c
    const reachable =
      v.id === 'vrapo' ? depth > 0.35 :
      v.id === 'fast-food-friends' ? depth > -0.25 : depth < 0.15
    return (
      reachable &&
      Math.abs(lateral) < 1.6 &&
      Math.hypot(x - v.interact.x, z - v.interact.z) < 1.9
    )
  })
}
export function currentPlace(x: number, z: number): string {
  let place: Venue | undefined,
    shortest = Infinity
  for (const v of venues) {
    const d = Math.hypot(x - v.interact.x, z - v.interact.z)
    if (d < shortest) {
      shortest = d
      place = v
    }
  }
  if (place && shortest < 4.65) return place.place
  if (z < canal.rampStart && z > canal.north - 0.9) return 'Canal Walk'
  if (z < canal.north) return 'North Promenade'
  return 'Lantern Square'
}
