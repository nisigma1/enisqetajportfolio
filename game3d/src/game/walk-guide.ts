import { groundAt, type Obstacle, type XZ } from './level'
import { walkingRoute } from './walking-route'

export type WalkHint =
  | { kind: 'turn'; angle: number; metres: number }
  | { kind: 'arrived' | 'unavailable' }

const flatDistance = (a: XZ, b: XZ) => Math.hypot(b.x - a.x, b.z - a.z)
const groundDistance = (a: XZ, b: XZ) => Math.hypot(
  b.x - a.x, b.z - a.z, groundAt(b.x, b.z) - groundAt(a.x, a.z),
)

function projectOnLeg(player: XZ, from: XZ, to: XZ) {
  const x = to.x - from.x, z = to.z - from.z
  const length = x * x + z * z
  if (!length) return { past: true, offset: flatDistance(player, from) }
  const fraction = ((player.x - from.x) * x + (player.z - from.z) * z) / length
  const along = Math.max(0, Math.min(1, fraction))
  return {
    past: fraction >= 1,
    offset: Math.hypot(player.x - from.x - x * along, player.z - from.z - z * along),
  }
}

/** Follow the traversable atlas route. Search again only after leaving it. */
export class WalkGuide {
  private path: XZ[] = []
  private remaining: number[] = []
  private leg = 1
  private nextSearch = 0
  private readonly searchFrom: XZ = { x: 0, z: 0 }
  private lastProgress: XZ
  private progressTime = performance.now()

  constructor(from: XZ, private readonly destination: XZ, private readonly obstacles: Obstacle[]) {
    this.lastProgress = { x: from.x, z: from.z }
    this.findRoute(from)
  }

  get available() {
    return this.path.length >= 2
  }

  private findRoute(from: XZ) {
    this.path = walkingRoute(from, this.destination, this.obstacles)
    this.remaining = new Array<number>(this.path.length).fill(0)
    for (let i = this.path.length - 2; i >= 0; i--)
      this.remaining[i] = this.remaining[i + 1] + groundDistance(this.path[i], this.path[i + 1])
    this.leg = 1
    this.searchFrom.x = from.x
    this.searchFrom.z = from.z
    this.nextSearch = performance.now() + 625
  }

  private nextLeg(player: XZ) {
    while (this.leg < this.path.length - 1) {
      const waypoint = this.path[this.leg]
      const { past, offset } = projectOnLeg(player, this.path[this.leg - 1], waypoint)
      const reach = this.leg === 1 ? .43 : .27
      if (flatDistance(player, waypoint) > reach && (!past || offset > .48)) break
      this.leg++
    }
  }

  update(player: XZ, bearing: number, tryingToMove: boolean): WalkHint {
    if (flatDistance(player, this.destination) <= .78) return { kind: 'arrived' }
    this.nextLeg(player)
    const now = performance.now()
    const moved = flatDistance(player, this.lastProgress) >= .22
    if (moved || !tryingToMove) {
      this.lastProgress.x = player.x
      this.lastProgress.z = player.z
      this.progressTime = now
    }
    const offset = this.available
      ? projectOnLeg(player, this.path[this.leg - 1], this.path[this.leg]).offset
      : Infinity
    const stuck = tryingToMove && now - this.progressTime > 750
    const offRoute = this.available ? offset > 1.05 : flatDistance(player, this.searchFrom) >= .22
    if (now >= this.nextSearch && (stuck || offRoute)) {
      this.findRoute(player)
      this.nextLeg(player)
      this.progressTime = now
    }
    if (!this.available) return { kind: 'unavailable' }
    const waypoint = this.path[this.leg]
    const absolute = Math.atan2(waypoint.x - player.x, player.z - waypoint.z) + bearing
    const angle = Math.atan2(Math.sin(absolute), Math.cos(absolute)) * 180 / Math.PI
    return {
      kind: 'turn',
      angle: Math.round(angle / 3) * 3,
      metres: Math.max(1, Math.ceil(this.remaining[this.leg] + groundDistance(player, waypoint))),
    }
  }
}
