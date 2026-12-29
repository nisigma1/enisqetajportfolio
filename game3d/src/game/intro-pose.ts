import * as T from 'three'

export type IntroPlayerPose = {
  x: number
  y: number
  z: number
  heading: number
  seatHeight: number
  keyboard: T.Vector3
  viewer: T.Vector3
  time: number
  greeting: number
  stand: number
  pivot?: number
}

type Limb = {
  side: number
  first: T.Object3D
  second: T.Object3D
  end: T.Object3D
  idlePosition: T.Vector3
  idleRotation: T.Quaternion
}

const up = new T.Vector3(0, 1, 0)
const { clamp, lerp, smoothstep } = T.MathUtils

/** The shared avatar's seated motion. All offsets and contact targets are in metres. */
export class IntroPose {
  private readonly hips: T.Object3D
  private readonly lowerSpine: T.Object3D
  private readonly chest: T.Object3D
  private readonly neck: T.Object3D
  private readonly head: T.Object3D
  private readonly headFront: T.Object3D
  private readonly headTop: T.Object3D
  private readonly arms: Limb[]
  private readonly legs: Limb[]
  private readonly limbs: Limb[]
  private readonly joints: { bone: T.Object3D; rotation: T.Quaternion }[]
  private readonly originalHips = new T.Vector3()
  private readonly seatedOrigin = new T.Vector3()
  private hasSeatedOrigin = false
  private readonly right = new T.Vector3()
  private readonly forward = new T.Vector3()
  private readonly look = new T.Vector3()
  private readonly target = new T.Vector3()
  private readonly pole = new T.Vector3()
  private readonly hint = new T.Vector3()
  private readonly first = new T.Vector3()
  private readonly mid = new T.Vector3()
  private readonly last = new T.Vector3()
  private readonly from = new T.Vector3()
  private readonly to = new T.Vector3()
  private readonly line = new T.Vector3()
  private readonly bend = new T.Vector3()
  private readonly joint = new T.Vector3()
  private readonly reached = new T.Vector3()
  private readonly handX = new T.Vector3()
  private readonly handY = new T.Vector3()
  private readonly handZ = new T.Vector3()
  private readonly rotation = new T.Quaternion()
  private readonly world = new T.Quaternion()
  private readonly parent = new T.Quaternion()
  private readonly matrix = new T.Matrix4()
  active = false

  constructor(private readonly root: T.Object3D, model: T.Object3D) {
    const find = (name: string) => {
      const bone = model.getObjectByName(name)
      if (!bone) throw new Error('Missing introduction joint: ' + name)
      return bone
    }
    this.hips = find('Hips')
    this.lowerSpine = find('Spine02')
    this.chest = find('Spine01')
    this.neck = find('neck')
    this.head = find('Head')
    this.headFront = find('headfront')
    this.headTop = find('head_end')
    const limbs = (first: string, second: string, end: string) =>
      ['Left', 'Right'].map((name, i): Limb => ({
        side: i === 0 ? -1 : 1,
        first: find(name + first),
        second: find(name + second),
        end: find(name + end),
        idlePosition: new T.Vector3(),
        idleRotation: new T.Quaternion(),
      }))
    this.arms = limbs('Arm', 'ForeArm', 'Hand')
    this.legs = limbs('UpLeg', 'Leg', 'Foot')
    this.limbs = [...this.arms, ...this.legs]
    this.joints = [
      this.lowerSpine, this.chest, this.neck, this.head,
      ...this.limbs.flatMap(({ first, second, end }) => [first, second, end]),
    ].map(bone => ({ bone, rotation: new T.Quaternion() }))
  }

  restore() {
    if (!this.active) return
    this.hips.position.copy(this.originalHips)
    for (const { bone, rotation } of this.joints) bone.quaternion.copy(rotation)
    this.active = false
  }

  apply(p: IntroPlayerPose) {
    const pivot = p.pivot ?? 0
    const turning = p.stand >= 1 && pivot > 0 && pivot < 1
    if (p.stand >= 1) this.hasSeatedOrigin = false
    if (p.stand >= 1 && !turning) {
      return
    }
    if (!turning && (p.stand <= 0 || !this.hasSeatedOrigin)) {
      this.seatedOrigin.set(p.x, p.y, p.z)
      this.hasSeatedOrigin = true
    }
    this.active = true
    this.originalHips.copy(this.hips.position)
    for (const { bone, rotation } of this.joints) rotation.copy(bone.quaternion)
    for (const limb of this.limbs) {
      limb.end.getWorldPosition(limb.idlePosition)
      limb.end.getWorldQuaternion(limb.idleRotation)
    }
    this.right.set(Math.cos(p.heading), 0, -Math.sin(p.heading))
    this.forward.set(-Math.sin(p.heading), 0, -Math.cos(p.heading))
    if (turning) {
      this.turningFeet(pivot)
      return
    }
    const rise = smoothstep(p.stand, .06, .93)
    const settle = smoothstep(p.stand, .76, 1)
    const greet = p.greeting * (1 - smoothstep(p.stand, 0, .5))
    const effort = Math.sin(Math.PI * rise)
    const hipHeight = p.seatHeight + .208
    this.target.set(0, hipHeight, -.012)
    this.hips.parent!.worldToLocal(this.root.localToWorld(this.target))
    this.hips.position.copy(this.target).lerp(this.originalHips, rise)

    this.head.getWorldPosition(this.look)
    this.look.subVectors(p.viewer, this.look).normalize()
    const wantedYaw = Math.atan2(-this.look.dot(this.right), this.look.dot(this.forward))
    const yaw = clamp(wantedYaw, -1.42, 1.42) * greet * (1 - settle)
    this.turn(this.lowerSpine, this.right, -(.17 * (1 - rise) + .12 * effort))
    this.turn(this.chest, up, yaw * .28)
    this.turn(this.chest, this.right, -(.075 * (1 - rise) + .33 * effort))
    this.turn(this.neck, up, yaw * .24)
    this.turn(this.head, up, yaw * .48)
    this.turn(this.head, this.right, -.045 * (1 - greet) * (1 - rise) + .12 * effort)
    if (greet > .001) this.eyesToViewer(p.viewer, greet * (1 - rise), p.time)

    for (const leg of this.legs) {
      // Keep the boot planted as the hips rise. Place one foot at a time
      // during the final shift into the standing position.
      const step = leg.side < 0 ? smoothstep(p.stand, .72, .86) : smoothstep(p.stand, .86, .998)
      this.target.copy(this.seatedOrigin)
        .addScaledVector(this.right, leg.side * .139)
        .addScaledVector(this.forward, .267)
      this.target.y += leg.idlePosition.y - p.y
      this.target.lerp(leg.idlePosition, step)
      this.target.y += .025 * Math.sin(step * Math.PI)
      this.inRoot(this.pole, leg.side * .24, .45, -.84)
      this.solve(leg, this.target, this.pole)
      this.setWorld(leg.end, leg.idleRotation)
    }

    const withdraw = smoothstep(p.stand, .01, .37)
    const relax = smoothstep(p.stand, .36, .94)
    for (const arm of this.arms) {
      const typing = 1 - greet
      const beat = Math.sin(p.time * 13 + 1.75 * arm.side)
      this.target.copy(p.keyboard)
        .addScaledVector(this.right, arm.side * .101 + typing * .009 * Math.sin(p.time * 3 + arm.side))
        .addScaledVector(this.forward, -.108 + typing * beat * .009)
      this.target.y += .049 + typing * (.003 + beat * .003)
      if (arm.side > 0) {
        this.inRoot(this.hint, .273 + .018 * Math.sin(p.time * 5.4), hipHeight + .311, -.195)
        this.target.lerp(this.hint, greet)
      } else {
        this.target.addScaledVector(this.forward, -.045 * greet)
        this.target.y += .013 * greet
      }
      // Lift and draw the wrists back over the front edge of the desk
      // before the fingers turn down to follow the rising body.
      this.inRoot(this.hint, arm.side * .258, .942, .034)
      this.target.lerp(this.hint, withdraw)
      this.target.y += .023 * Math.sin(Math.PI * withdraw)
      this.target.lerp(arm.idlePosition, relax)
      this.inRoot(this.pole, arm.side * .37, hipHeight + .055, -.02)
      this.solve(arm, this.target, this.pole)
      this.wrist(arm, arm.side > 0 ? greet : 0, Math.max(relax, smoothstep(withdraw, .18, 1)), p.time)
    }
    const idleBlend = smoothstep(p.stand, .96, 1)
    for (const { bone, rotation } of this.joints) bone.quaternion.slerp(rotation, idleBlend)
  }

  private inRoot(out: T.Vector3, x: number, y: number, z: number) {
    return this.root.localToWorld(out.set(x, y, z))
  }

  private eyesToViewer(viewer: T.Vector3, weight: number, time: number) {
    this.head.getWorldPosition(this.first)
    this.headFront.getWorldPosition(this.line).sub(this.first).normalize()
    this.look.subVectors(viewer, this.first).normalize()
    // Aim using the turned face's horizontal axis, then take the seated lean out of its roll.
    this.pole.crossVectors(this.line, up).normalize()
    const lift = Math.asin(this.look.y) - Math.asin(this.line.y)
    const nod = .026 * Math.sin(time * 5.5)
    this.turn(this.head, this.pole, (clamp(lift, -.44, .44) + nod) * weight)
    this.headFront.getWorldPosition(this.line).sub(this.first).normalize()
    this.headTop.getWorldPosition(this.mid).sub(this.first)
    this.mid.addScaledVector(this.line, -this.mid.dot(this.line)).normalize()
    this.pole.copy(up).addScaledVector(this.line, -this.line.y).normalize()
    const roll = Math.atan2(this.bend.crossVectors(this.mid, this.pole).dot(this.line),
      this.mid.dot(this.pole))
    this.turn(this.head, this.line, clamp(roll, -.36, .36) * weight * .82)
  }

  private turningFeet(progress: number) {
    const first = smoothstep(progress, .03, .32)
    const second = smoothstep(progress, .34, .71)
    const finish = smoothstep(progress, .72, .99)
    this.root.getWorldPosition(this.hint)
    for (const leg of this.legs) {
      const opposite = leg.side < 0
      const stepHeading = opposite ? .55 * first + .45 * finish : second
      const turn = Math.PI * (progress - stepHeading)
      const lift = opposite ? Math.sin(Math.PI * first) + Math.sin(Math.PI * finish) : Math.sin(Math.PI * second)
      this.target.copy(leg.idlePosition).sub(this.hint).applyAxisAngle(up, turn).add(this.hint)
      this.target.y += .034 * lift
      this.inRoot(this.pole, leg.side * .24, .45, -.84)
      this.solve(leg, this.target, this.pole)
      this.rotation.setFromAxisAngle(up, turn).multiply(leg.idleRotation)
      this.setWorld(leg.end, this.rotation)
    }
    const idleBlend = smoothstep(progress, .98, 1)
    for (const { bone, rotation } of this.joints) bone.quaternion.slerp(rotation, idleBlend)
  }

  private wrist(arm: Limb, greet: number, relax: number, time: number) {
    this.handY.copy(this.forward).addScaledVector(up, -.055)
    this.hint.copy(up).addScaledVector(this.forward, .145)
      .addScaledVector(this.right, .21 + Math.sin(time * 5.4) * .205)
    this.handY.lerp(this.hint, greet).normalize()
    // The wrist's local X points to the back of the right palm and the front of the left.
    this.hint.copy(this.look).negate().addScaledVector(this.right, -.21)
    this.handX.copy(up).multiplyScalar(arm.side).lerp(this.hint, greet)
    this.handX.addScaledVector(this.handY, -this.handX.dot(this.handY)).normalize()
    this.handZ.crossVectors(this.handX, this.handY).normalize()
    this.matrix.makeBasis(this.handX, this.handY, this.handZ)
    this.rotation.setFromRotationMatrix(this.matrix).slerp(arm.idleRotation, relax)
    // The interpolated palm still has to follow the forearm. Limit wrist
    // flexion after mixing the keyboard, greeting and standing orientations.
    arm.end.getWorldPosition(this.from)
    arm.second.getWorldPosition(this.to)
    this.from.sub(this.to).normalize()
    this.handY.copy(up).applyQuaternion(this.rotation)
    const bend = this.from.angleTo(this.handY)
    const limit = lerp(.94, 1.1, greet)
    if (bend > limit) {
      this.handZ.crossVectors(this.from, this.handY).normalize()
      this.world.setFromAxisAngle(this.handZ, limit - bend)
      this.rotation.premultiply(this.world)
    }
    this.setWorld(arm.end, this.rotation)
  }

  private solve(limb: Limb, end: T.Vector3, pole: T.Vector3) {
    limb.first.getWorldPosition(this.first)
    limb.second.getWorldPosition(this.mid)
    limb.end.getWorldPosition(this.last)
    const upper = this.first.distanceTo(this.mid)
    const lower = this.mid.distanceTo(this.last)
    this.line.subVectors(end, this.first)
    const raw = this.line.length()
    if (raw < .0001) return
    const reach = clamp(raw, Math.abs(upper - lower) + .001, upper + lower - .001)
    this.line.divideScalar(raw)
    this.bend.subVectors(pole, this.first)
    this.bend.addScaledVector(this.line, -this.bend.dot(this.line)).normalize()
    const along = (upper * upper + reach * reach - lower * lower) / (2 * reach)
    this.joint.copy(this.first).addScaledVector(this.line, along)
      .addScaledVector(this.bend, Math.sqrt(Math.max(0, upper * upper - along * along)))
    this.reached.copy(this.first).addScaledVector(this.line, reach)
    this.aim(limb.first, limb.second, this.joint)
    this.aim(limb.second, limb.end, this.reached)
  }

  private aim(bone: T.Object3D, child: T.Object3D, target: T.Vector3) {
    bone.getWorldPosition(this.from)
    child.getWorldPosition(this.to)
    this.to.sub(this.from).normalize()
    this.from.subVectors(target, this.from).normalize()
    this.rotation.setFromUnitVectors(this.to, this.from)
    bone.getWorldQuaternion(this.world).premultiply(this.rotation)
    this.setWorld(bone, this.world)
  }

  private turn(bone: T.Object3D, axis: T.Vector3, angle: number) {
    this.rotation.setFromAxisAngle(axis, angle)
    bone.getWorldQuaternion(this.world).premultiply(this.rotation)
    this.setWorld(bone, this.world)
  }

  private setWorld(bone: T.Object3D, q: T.Quaternion) {
    bone.parent!.getWorldQuaternion(this.parent).invert()
    bone.quaternion.copy(this.parent).multiply(q)
  }
}
