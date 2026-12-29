import * as T from 'three'
import { home, type Obstacle } from './level'
import { bridgeApproaches, canal, groundAt } from './terrain'
import { doorwayCamera, indoorCameraArm } from './houses'

const localOrigin = new T.Vector3()
const localDirection = new T.Vector3()
const half = new T.Vector3()

/** Keep a nearly lengthwise view inside the raised rail as it climbs into the arm. */
function bridgeCamera(x: number, z: number, yaw: number, padding: number, reach: number) {
  const along = Math.cos(yaw)
  if (Math.abs(along) < .82) return
  const end = z + along * reach
  // The lens can still be above the ramp while the avatar reaches the street.
  const railOverlap = Math.min(Math.max(z, end), canal.rampStart + .12) -
    Math.max(Math.min(z, end), canal.north - .5)
  if (railOverlap <= 0) return
  for (const bridge of bridgeApproaches) {
    const lateral = x - bridge.x, edge = bridge.width / 2
    if (Math.abs(lateral) >= edge) continue
    const strength = T.MathUtils.smoothstep(railOverlap, 0, .7) * T.MathUtils.smoothstep(Math.abs(along), .82, .94)
    const margin = edge - (.34 + padding)
    const desired = lateral + Math.sin(yaw) * reach
    const clear = T.MathUtils.clamp(desired, -margin, margin)
    const adjusted = Math.atan2(clear - lateral, reach * along)
    const delta = Math.atan2(Math.sin(adjusted - yaw), Math.cos(adjusted - yaw))
    return { yaw: yaw + delta * strength, strength }
  }
}

const armGuidance = (x: number, z: number, yaw: number, padding: number, reach: number) =>
  doorwayCamera(x, z, yaw) ?? bridgeCamera(x, z, yaw, padding, reach)

/** Sweep a camera-sized box along a segment in each obstacle's local space. */
function hitDistance(
  origin: T.Vector3,
  dir: T.Vector3,
  limit: number,
  b: Obstacle,
  padding: number,
  skipContaining = false,
) {
  if (b.enabled === false) return limit
  const yaw = b.yaw ?? 0,
    c = Math.cos(yaw),
    s = Math.sin(yaw),
    x = origin.x - b.x,
    z = origin.z - b.z
  localOrigin.set(x * c - z * s, origin.y - (b.minY + b.maxY) / 2, x * s + z * c)
  localDirection.set(dir.x * c - dir.z * s, dir.y, dir.x * s + dir.z * c)
  half.set(
    b.w * 0.5 + padding,
    (b.maxY - b.minY) * 0.5 + padding,
    b.d * 0.5 + padding,
  )
  // A shoulder beside a wall may already be inside the wider warning band.
  // Only the hard sweep can retract the arm from a volume containing its pivot.
  if (skipContaining && Math.abs(localOrigin.x) <= half.x &&
      Math.abs(localOrigin.y) <= half.y && Math.abs(localOrigin.z) <= half.z) return limit
  let lo = 0,
    hi = limit
  for (let i = 0; i < 3; i++) {
    const originAxis = localOrigin.getComponent(i)
    const directionAxis = localDirection.getComponent(i)
    const radius = half.getComponent(i)
    if (Math.abs(directionAxis) < 0.00001) {
      if (Math.abs(originAxis) > radius) return limit
      continue
    }
    const a = (-radius - originAxis) / directionAxis, v = (radius - originAxis) / directionAxis
    lo = Math.max(lo, Math.min(a, v))
    hi = Math.min(hi, Math.max(a, v))
    if (hi < lo) return limit
  }
  return Math.max(0.12, lo - 0.055)
}
/** The world is fixed except for the interactive doors. Index the fixed
 * camera obstacles once; always query moving leaves at their live positions. */
class CameraObstacles {
  private readonly cells = new Map<number, number[]>()
  private readonly moving: number[] = []
  private readonly seen: Uint32Array
  private readonly result: number[] = []
  private stamp = 0
  private readonly cellSize = 4

  constructor(private readonly obstacles: Obstacle[]) {
    this.seen = new Uint32Array(obstacles.length)
    obstacles.forEach((box, id) => {
      if (box.enabled !== undefined || box.opensOnApproach) {
        this.moving.push(id)
        return
      }
      const extent = (box.w + box.d) * .5
      this.visit(box.x - extent, box.z - extent, box.x + extent, box.z + extent, key => {
        const cell = this.cells.get(key)
        if (cell) cell.push(id)
        else this.cells.set(key, [id])
      })
    })
  }

  private visit(left: number, back: number, right: number, front: number, cb: (key: number) => void) {
    for (let z = Math.floor(back / this.cellSize); z <= Math.floor(front / this.cellSize); z++)
      for (let x = Math.floor(left / this.cellSize); x <= Math.floor(right / this.cellSize); x++)
        cb(z * 65536 + x)
  }

  query(left: number, back: number, right: number, front: number) {
    this.result.length = 0
    if (++this.stamp === 0xffffffff) {
      this.seen.fill(0)
      this.stamp = 1
    }
    this.visit(left, back, right, front, key => {
      const cell = this.cells.get(key)
      if (!cell) return
      for (const id of cell) {
        if (this.seen[id] === this.stamp) continue
        this.seen[id] = this.stamp
        this.result.push(id)
      }
    })
    this.result.push(...this.moving)
    return this.result.sort((a, b) => a - b).map(id => this.obstacles[id])
  }
}
export class FollowCamera {
  private collisionIndex?: CameraObstacles
  private indexedObstacles?: Obstacle[]
  private indexedCount = 0

  private nearby(obstacles: Obstacle[], left: number, back: number, right: number, front: number) {
    if (this.indexedObstacles !== obstacles || this.indexedCount !== obstacles.length) {
      this.indexedObstacles = obstacles
      this.indexedCount = obstacles.length
      this.collisionIndex = new CameraObstacles(obstacles)
    }
    return this.collisionIndex!.query(left, back, right, front)
  }

  readonly camera = new T.PerspectiveCamera(55, 1, 0.045, 155)
  yaw = 0
  pitch = 0.163
  distance = 6.05
  private currentYaw = 0
  private currentPitch = 0.163
  private anchor = new T.Vector3()
  private aim = new T.Vector3()
  private direction = new T.Vector3()
  private ahead = new T.Vector3()
  private turning = new T.Vector3()
  private orbitChanged = false
  private first = true
  private nearGuard = 0.12
  private freeDistance = 4.9
  private walkFov = 49
  private portraitFov = 39
  private pace = 0
  private desiredArm = 4.9
  private portraitYaw: number | undefined
  private portraitPitch = 0.26
  private savedWalk?: {
    yaw: number; pitch: number; distance: number; desiredArm: number
    releaseDelay: number; clearance: number; anchor: T.Vector3
    fov: number; pace: number
  }
  private releaseDelay = 0
  private lastClearance = 4.9
  resize(w: number, h: number) {
    if (w <= 0 || h <= 0) return
    this.camera.aspect = w / h
    const narrow = 1 - T.MathUtils.smoothstep(this.camera.aspect, 0.78, 1.0)
    const walkFov = 49 + 12 * narrow, portraitFov = 39 + 13 * narrow
    this.camera.fov += this.isPortrait ? portraitFov - this.portraitFov : walkFov - this.walkFov
    if (this.savedWalk) this.savedWalk.fov += walkFov - this.walkFov
    this.walkFov = walkFov
    this.portraitFov = portraitFov
    this.freeDistance = 4.65 - 0.15 * narrow
    const halfHeight =
      this.camera.near * Math.tan(T.MathUtils.degToRad((this.walkFov + 8) / 2))
    this.nearGuard =
      0.065 +
      Math.hypot(halfHeight, halfHeight * this.camera.aspect, this.camera.near)
    this.camera.updateProjectionMatrix()
  }
  reset(yaw = 0) {
    this.savedWalk = undefined
    this.orbitChanged = false
    this.portraitYaw = undefined
    this.yaw = this.currentYaw = yaw
    this.pitch = this.currentPitch = 0.163
    this.releaseDelay = 0
    this.lastClearance = this.freeDistance
    this.pace = 0
    this.first = true
  }
  orbit(dx: number, dy: number) {
    this.orbitChanged = true
    if (this.portraitYaw === undefined) {
      this.yaw -= dx * 0.0052
      this.pitch = T.MathUtils.clamp(this.pitch + dy * 0.004, -0.085, 0.99)
    } else {
      this.portraitYaw -= dx * 0.0052
      this.portraitPitch = T.MathUtils.clamp(this.portraitPitch + dy * 0.004, -0.085, 0.99)
    }
  }
  togglePortrait(heading: number) {
    if (this.savedWalk) {
      this.resumeFollow()
      return
    }
    this.holdView()
    this.savedWalk = {
      yaw: this.currentYaw, pitch: this.currentPitch, distance: this.distance,
      desiredArm: this.desiredArm, releaseDelay: this.releaseDelay,
      clearance: this.lastClearance, anchor: this.anchor.clone(),
      fov: this.camera.fov, pace: this.pace,
    }
    // A portrait is a separate lens. Its azimuth never drives the walking arm.
    this.portraitYaw = this.currentYaw = heading + Math.PI + 0.34
    this.portraitPitch = this.currentPitch = 0.19
    this.first = true
  }
  get isPortrait() {
    return this.portraitYaw !== undefined
  }
  get movementYaw() {
    return this.savedWalk?.yaw ?? this.currentYaw
  }
  holdView() {
    // Cancel any unpresented drag when a different view or window takes input.
    this.orbitChanged = false
    if (this.isPortrait) {
      this.portraitYaw = this.currentYaw
      this.portraitPitch = this.currentPitch
    } else {
      this.yaw = this.currentYaw
      this.pitch = this.currentPitch
    }
  }
  resumeFollow() {
    const previous = this.savedWalk
    if (!previous) return
    this.savedWalk = undefined
    this.portraitYaw = undefined
    this.yaw = this.currentYaw = previous.yaw
    this.pitch = this.currentPitch = previous.pitch
    this.distance = previous.distance
    this.desiredArm = previous.desiredArm
    this.releaseDelay = previous.releaseDelay
    this.lastClearance = previous.clearance
    this.anchor.copy(previous.anchor)
    this.pace = previous.pace
    this.camera.fov = previous.fov
    this.camera.updateProjectionMatrix()
    this.first = false
    this.orbitChanged = false
  }

  private clearPortraitHeading(preferred: number, obstacles: Obstacle[]) {
    const limit = 1.59, pitch = this.currentPitch, padding = this.nearGuard + .17
    const fit = (yaw: number) => {
      this.turning.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      const { x, y, z } = this.anchor
      const endY = y + limit * this.turning.y
      const minY = Math.min(y, endY) - padding, maxY = Math.max(y, endY) + padding
      let arm = limit
      const reach = limit + padding * 1.42
      for (const box of this.nearby(obstacles, x - reach, z - reach, x + reach, z + reach)) {
        const extent = (box.w + box.d) * .5 + padding * 1.42 + limit
        if (Math.abs(box.x - x) > extent || Math.abs(box.z - z) > extent ||
            box.maxY < minY || box.minY > maxY) continue
        arm = hitDistance(this.anchor, this.turning, arm, box, this.nearGuard)
        arm = hitDistance(this.anchor, this.turning, arm, box, padding, true)
      }
      return arm
    }
    const standard = fit(preferred)
    // Keep the usual three-quarter view when the lens can fit through it.
    if (standard >= 1.23) return preferred
    const front = preferred - .34
    let best = preferred, score = standard - .34 * .21
    for (const angle of [-.34, 0, .68, -.68, 1.03, -1.03, 1.38, -1.38]) {
      const yaw = front + angle
      const candidate = fit(yaw) - Math.abs(angle) * .21
      if (candidate > score + .04) {
        best = yaw
        score = candidate
      }
    }
    return best
  }
  update(
    x: number,
    y: number,
    z: number,
    dt: number,
    obstacles: Obstacle[],
    reduced: boolean,
    grounded = true,
    velocityX = 0,
    velocityZ = 0,
  ) {
    const immediate = this.first || reduced,
      factor = immediate ? 1 : 1 - Math.exp(-dt * 17)
    const portrait = this.portraitYaw !== undefined
    const requested = (this.portraitYaw ?? this.yaw) - this.currentYaw
    const angle = Math.atan2(Math.sin(requested), Math.cos(requested))
    const yawStep = immediate ? angle : T.MathUtils.clamp(angle * factor, -6.3 * dt, 6.3 * dt)
    this.currentYaw += yawStep
    this.currentPitch += ((portrait ? this.portraitPitch : this.pitch) - this.currentPitch) * factor
    // The pivot sits above the shoulders; a lifted look target keeps the avatar in the lower field.
    let height = y
    if (grounded && z <= canal.rampStart && z >= canal.south) {
      const stairs = bridgeApproaches.find(({ x: centre, width, steps }) =>
        steps > 0 && Math.abs(x - centre) < width / 2,
      )
      if (stairs) {
        // The feet follow discrete treads. Use their interpolated profile
        // for the lens, limited to half a riser at the edge of each tread.
        const h = (canal.northHeight - stairs.base) / stairs.steps
        const rise = (canal.rampStart - z) / (canal.rampStart - canal.south)
        const profile = Math.min(canal.northHeight, stairs.base + rise * (canal.northHeight - stairs.base) + h * .5)
        height += T.MathUtils.clamp(profile - groundAt(x, z), -h * .5, h * .5)
      }
    }
    const target = this.aim.set(x, height + 1.49, z)
    if (this.first) this.anchor.copy(target)
    else {
      // Stair treads step upward independently of the horizontal stride.
      // Keep the pivot inside the capsule at doors while absorbing a single riser.
      const lag = this.direction.set(this.anchor.x - x, 0, this.anchor.z - z)
        .multiplyScalar(1 - factor).clampLength(0, 0.2)
      const height = T.MathUtils.damp(this.anchor.y, target.y, grounded ? 9.5 : 16, dt)
      this.anchor.set(x + lag.x, T.MathUtils.clamp(height, target.y - 0.17, target.y + 0.17), z + lag.z)
    }
    if (this.first && this.portraitYaw !== undefined)
      this.portraitYaw = this.currentYaw = this.clearPortraitHeading(this.portraitYaw, obstacles)
    const pitch = this.currentPitch, yaw = this.currentYaw
    const reach = this.freeDistance * Math.cos(pitch)
    const guide = portrait ? undefined : armGuidance(this.anchor.x, this.anchor.z, yaw, this.nearGuard, reach)
    const armYaw = guide?.yaw ?? yaw
    this.direction.set(
      Math.sin(armYaw) * Math.cos(pitch),
      Math.sin(pitch),
      Math.cos(armYaw) * Math.cos(pitch),
    )
    // Test the turning arc ahead while the visitor is dragging near a jamb or a pole.
    // The live sweep remains authoritative when a new obstacle arrives in a slow frame.
    const anticipating = !portrait && !immediate && this.orbitChanged && Math.abs(yawStep) > 0.001
    this.orbitChanged = false
    if (anticipating) {
      const lead = T.MathUtils.clamp(yawStep * 0.23 / Math.max(dt, 0.004), -0.60, 0.60)
      const forecastYaw = armGuidance(this.anchor.x, this.anchor.z, yaw + lead, this.nearGuard, reach)?.yaw ?? yaw + lead
      this.ahead.set(Math.sin(forecastYaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(forecastYaw) * Math.cos(pitch))
      this.turning.addVectors(this.direction, this.ahead).normalize()
    }
    // The follow lens stays inside the room composition. A fixed portrait
    // can use open doorway space past that framing limit, with collision intact.
    const roomArm = portrait ? undefined : indoorCameraArm(x, z, this.direction.x, this.direction.z)
    const nextRoomArm = !portrait && grounded && Math.hypot(velocityX, velocityZ) > .25
      ? indoorCameraArm(x + velocityX * .17, z + velocityZ * .17, this.direction.x, this.direction.z)
      : undefined
    const requestedArm = portrait ? 1.59 : this.freeDistance
    const instantViewChange = reduced && Math.abs(requestedArm - this.desiredArm) > 0.3
    this.desiredArm = immediate ? requestedArm : T.MathUtils.damp(this.desiredArm, requestedArm, 6, dt)
    const limit = this.desiredArm
    // Keep the full near-plane sweep while the arm follows the clear corridor.
    const caution = this.nearGuard + T.MathUtils.lerp(.17, .027, guide?.strength ?? 0)
    const endX = this.anchor.x + this.direction.x * limit
    const endY = this.anchor.y + this.direction.y * limit
    const endZ = this.anchor.z + this.direction.z * limit
    const aheadX = anticipating ? this.anchor.x + this.ahead.x * limit : endX
    const aheadZ = anticipating ? this.anchor.z + this.ahead.z * limit : endZ
    const minX = Math.min(this.anchor.x, endX, aheadX), maxX = Math.max(this.anchor.x, endX, aheadX)
    const minY = Math.min(this.anchor.y, endY) - caution, maxY = Math.max(this.anchor.y, endY) + caution
    const minZ = Math.min(this.anchor.z, endZ, aheadZ), maxZ = Math.max(this.anchor.z, endZ, aheadZ)
    // Pull in gently before reaching the tight framing at the doorway.
    // The current sweep still limits the camera against the actual walls.
    let hard = Math.min(limit, roomArm ?? limit), soft = Math.min(limit, nextRoomArm ?? limit), forecast = limit
    const margin = caution * 1.42
    for (const box of this.nearby(obstacles, minX - margin, minZ - margin, maxX + margin, maxZ + margin)) {
      // Conservative world-space rejection also works for the sliding gallery doors.
      const extent = (box.w + box.d) * 0.5 + caution * 1.42
      if (box.enabled === false || box.x + extent < minX || box.x - extent > maxX ||
          box.z + extent < minZ || box.z - extent > maxZ || box.maxY < minY || box.minY > maxY) continue
      hard = hitDistance(this.anchor, this.direction, hard, box, this.nearGuard)
      soft = hitDistance(this.anchor, this.direction, soft, box, caution, true)
      if (anticipating) {
        forecast = hitDistance(this.anchor, this.ahead, forecast, box, caution, true)
        forecast = hitDistance(this.anchor, this.turning, forecast, box, caution, true)
      }
    }
    if (this.first || instantViewChange) {
      this.distance = hard
      this.lastClearance = hard
      this.releaseDelay = 0
    }
    else {
      const targetArm = Math.min(hard, soft + 0.045, forecast + 0.045)
      // Hold a shortening arm briefly even when the next jamb is also in view.
      // New obstructions always retract immediately to the hard guard.
      if (hard < this.distance || targetArm < this.lastClearance - 0.045) this.releaseDelay = 0.115
      else this.releaseDelay = Math.max(0, this.releaseDelay - dt)
      this.lastClearance = targetArm
      this.distance = Math.min(this.distance, hard)
      const clearCorridor = (guide?.strength ?? 0) > .7 && this.distance < .60 && targetArm >= .60
      if (targetArm < this.distance || this.releaseDelay === 0 || clearCorridor) {
        const response = clearCorridor || (targetArm < this.distance && soft <= forecast) ? 16 : 7
        this.distance = T.MathUtils.damp(this.distance, targetArm, response, dt)
      }
    }
    this.camera.position
      .copy(this.anchor)
      .addScaledVector(this.direction, this.distance)
    const lift = Math.min(1, this.distance / 5.3)
    this.aim.copy(this.anchor)
    this.aim.y += portrait ? 0.16 : 0.32 * lift
    if (!portrait) {
      // Open a little room in the direction of motion while keeping the
      // collision arm centred on the player. Narrow views need less lead.
      const lead = immediate ? 0 : T.MathUtils.smoothstep(this.distance, 1.65, 4.1)
      const narrow = T.MathUtils.smoothstep(this.camera.aspect, .5, 1.36)
      this.aim.x += T.MathUtils.clamp(velocityX * .047, -.20, .20) * lead * (.45 + narrow * .55)
      this.aim.z += T.MathUtils.clamp(velocityZ * .047, -.20, .20) * lead
      const entry = 1 - T.MathUtils.smoothstep(Math.hypot(x - home.x, z - home.z), .12, 2.25)
      const forward = 1 - T.MathUtils.smoothstep(Math.abs(Math.sin(yaw / 2)), .02, .19)
      const sceneWidth = T.MathUtils.smoothstep(this.camera.aspect, .60, 1.32)
      this.aim.x += (.16 + .83 * sceneWidth) * entry * forward * lift
    }
    const desiredPace = reduced || portrait ? 0 : T.MathUtils.smoothstep(Math.hypot(velocityX, velocityZ), 2.1, 5.0)
      * T.MathUtils.smoothstep(this.distance, 1.6, 4.1)
    this.pace = immediate ? desiredPace : T.MathUtils.damp(this.pace, desiredPace, 5, dt)
    const portraitFocus = portrait ? T.MathUtils.smoothstep(this.distance, 1.12, 1.58) : 0
    const roomFocus = 1 - T.MathUtils.smoothstep(roomArm ?? this.freeDistance, 2.52, this.freeDistance)
    const fov = portrait ? T.MathUtils.lerp(this.walkFov, this.portraitFov, portraitFocus)
      : this.walkFov + T.MathUtils.lerp(3.1 * this.pace, 8, roomFocus)
    const nextFov = immediate ? fov : T.MathUtils.damp(this.camera.fov, fov, 11, dt)
    if (Math.abs(nextFov - this.camera.fov) > .015) {
      this.camera.fov = nextFov
      this.camera.updateProjectionMatrix()
    }
    this.camera.lookAt(this.aim)
    this.camera.updateMatrixWorld()
    this.first = false
  }
}
