import RAPIER from '@dimforge/rapier3d-compat'
import {
  ballRadius,
  bounds,
  home,
  playerCollisionRadius,
  playerContactOffset,
  type Obstacle,
  type XZ,
} from './level'
import { groundAt, terrainCollision } from './terrain'

export const stepTime = 1 / 60
const radius = playerCollisionRadius,
  halfSegment = 0.605,
  footOffset = radius + halfSegment
export const ballHome = { x: 3.9, y: 0.34, z: 4.35 }
const outsideDistrict = ({x, z}: XZ) =>
  x < bounds.left - 1 || x > bounds.right + 1 || z < bounds.back - 1 || z > bounds.front + 1
let init: Promise<void> | undefined
export async function initPhysics() {
  await (init ??= RAPIER.init())
}

/** Fixed-step capsule, actual walkable surfaces and a light dynamic street football. */
export class DistrictPhysics {
  readonly world = new RAPIER.World({ x: 0, y: -17, z: 0 })
  readonly ball: RAPIER.RigidBody
  private body: RAPIER.RigidBody
  private capsule: RAPIER.Collider
  private controller: RAPIER.KinematicCharacterController
  private doors: {
    def: Obstacle
    collider: RAPIER.Collider
    enabled: boolean
    x: number
    z: number
    yaw: number
  }[] = []
  private grace = 0
  grounded = false
  vy = 0
  vx = 0
  vz = 0
  x = home.x
  y = 0
  z = home.z
  respawned = false
  constructor(obstacles: Obstacle[]) {
    this.world.timestep = stepTime
    const block = (
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      yaw = 0,
    ) => {
      return this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(w / 2, h / 2, d / 2)
          .setTranslation(x, y, z)
          .setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) })
          .setFriction(0.9),
      )
    }
    const { left, right, back, front } = bounds
    const ground = terrainCollision(bounds)
    const flags = RAPIER.TriMeshFlags.FIX_INTERNAL_EDGES | RAPIER.TriMeshFlags.DELETE_DEGENERATE_TRIANGLES
    this.world.createCollider(RAPIER.ColliderDesc.trimesh(ground.positions, ground.indices, flags).setFriction(0.9))
    block(left - 0.21, 1, (back + front) / 2, 0.42, 8, front - back)
    block(right + 0.21, 1, (back + front) / 2, 0.42, 8, front - back)
    block(0, 1, front + 0.21, right - left, 8, 0.42)
    block(0, 1, back - 0.21, right - left, 8, 0.42)
    for (const def of obstacles) {
      if (def.cameraOnly) continue
      const collider = block(
        def.x,
        (def.minY + def.maxY) / 2,
        def.z,
        def.w,
        def.maxY - def.minY,
        def.d,
        def.yaw,
      )
      if (def.enabled !== undefined) {
        collider.setEnabled(def.enabled)
        this.doors.push({
          def,
          collider,
          enabled: def.enabled,
          x: def.x,
          z: def.z,
          yaw: def.yaw ?? 0,
        })
      }
    }
    this.body = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        home.x,
        footOffset + 0.025,
        home.z,
      ),
    )
    this.capsule = this.world.createCollider(
      RAPIER.ColliderDesc.capsule(halfSegment, radius),
      this.body,
    )
    this.controller = this.world.createCharacterController(playerContactOffset)
    this.controller.enableAutostep(0.245, 0.16, true)
    this.controller.enableSnapToGround(0.19)
    this.controller.setMaxSlopeClimbAngle(Math.PI * 0.26)
    this.controller.setMinSlopeSlideAngle(Math.PI * 0.3)
    this.controller.setApplyImpulsesToDynamicBodies(true)
    this.controller.setCharacterMass(56)
    this.ball = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(ballHome.x, ballHome.y, ballHome.z)
        .setLinearDamping(0.66)
        .setAngularDamping(0.48)
        .setCcdEnabled(true),
    )
    this.world.createCollider(
      RAPIER.ColliderDesc.ball(ballRadius)
        .setMass(0.43)
        .setRestitution(0.42)
        .setFriction(0.69),
      this.ball,
    )
    this.world.step()
  }
  stop() {
    this.vx = 0
    this.vz = 0
  }
  warp(p: XZ) {
    this.stop()
    this.vy = 0
    this.grace = 0.09
    this.x = p.x
    this.z = p.z
    this.y = groundAt(p.x, p.z) + 0.022
    this.grounded = true
    const pos = { x: this.x, y: this.y + footOffset, z: this.z }
    this.body.setTranslation(pos, true)
    this.body.setNextKinematicTranslation(pos)
    this.world.step()
  }
  step(dx: number, dz: number, jump: boolean) {
    this.respawned = false
    for (const door of this.doors) {
      const enabled = door.def.enabled !== false
      if (enabled !== door.enabled) {
        door.collider.setEnabled(enabled)
        door.enabled = enabled
      }
      if (
        Math.abs(door.x - door.def.x) + Math.abs(door.z - door.def.z) >
        0.0005
      ) {
        door.x = door.def.x
        door.z = door.def.z
        door.collider.setTranslation({
          x: door.x,
          y: (door.def.minY + door.def.maxY) / 2,
          z: door.z,
        })
      }
      if (door.yaw !== (door.def.yaw ?? 0)) {
        door.yaw = door.def.yaw ?? 0
        door.collider.setRotation({
          x: 0,
          y: Math.sin(door.yaw / 2),
          z: 0,
          w: Math.cos(door.yaw / 2),
        })
      }
    }
    const blend = 1 - Math.exp(-stepTime * (dx || dz ? 17 : 23))
    this.vx += (dx - this.vx) * blend
    this.vz += (dz - this.vz) * blend
    if (this.grounded) this.grace = 0.1
    else this.grace -= stepTime
    if (jump && this.grace > 0) {
      this.vy = 6.0
      this.grounded = false
      this.grace = 0
    }
    this.vy = Math.max(-19, this.vy - 17 * stepTime)
    const request = {
      x: this.vx * stepTime,
      y: this.vy * stepTime,
      z: this.vz * stepTime,
    }
    this.controller.computeColliderMovement(this.capsule, request)
    const m = this.controller.computedMovement(),
      pos = this.body.translation()
    // The ground snap can introduce sub-millimetre sideways corrections on a
    // triangulated flat floor. At rest retain the exact point used by the exhibit.
    if (this.grounded && this.vx === 0 && this.vz === 0 && Math.hypot(m.x,m.z) < .0005) {
      m.x = m.z = 0
    }
    this.body.setNextKinematicTranslation({
      x: pos.x + m.x,
      y: pos.y + m.y,
      z: pos.z + m.z,
    })
    this.grounded = this.controller.computedGrounded() && this.vy <= 0
    if (this.grounded || (this.vy > 0 && m.y < request.y - 0.012)) this.vy = 0
    this.world.step()
    const p = this.body.translation()
    this.x = p.x
    this.y = p.y - footOffset
    this.z = p.z
    if (
      this.y < -1.05 ||
      outsideDistrict(this)
    ) {
      this.warp(home)
      this.respawned = true
    }
    const ball = this.ball.translation()
    if (ball.y < -2 || outsideDistrict(ball)) {
      this.ball.setTranslation(ballHome, true)
      this.ball.setLinvel({ x: 0, y: 0, z: 0 }, true)
      this.ball.setAngvel({ x: 0, y: 0, z: 0 }, true)
    }
    return { vx: m.x / stepTime, vz: m.z / stepTime }
  }
  dispose() {
    this.world.free()
  }
}
