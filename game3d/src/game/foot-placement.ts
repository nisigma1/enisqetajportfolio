import * as T from 'three'
import { bridgeApproaches, canal, groundAt } from './terrain'

type Foot = { heel: T.Object3D; toe: T.Object3D }
type SoleSample = {
  index: number
  influences?: { bone: T.Bone; offset: T.Vector3; weight: number }[]
}
type Leg = {
  body: T.SkinnedMesh
  thigh: T.Object3D
  shin: T.Object3D
  ankle: T.Object3D
  samples: SoleSample[]
  rotation: T.Quaternion[]
  lift: number
  contact: T.Vector3
  pinPoint: T.Vector3
  pin?: SoleSample
  closest?: SoleSample
  gap: number
  airborne: boolean
  sinceStrike: number
}

const soleGap = 0.005
const maximumLift = 0.2

/** Match the tread to the skinned boot, including heel/toe roll from the clip. */
export class FootPlacement {
  private legs: Leg[] = []
  private readonly probe = new T.Vector3()
  private readonly skinPoint = new T.Vector3()
  private readonly hip = new T.Vector3()
  private readonly knee = new T.Vector3()
  private readonly ankle = new T.Vector3()
  private readonly target = new T.Vector3()
  private readonly line = new T.Vector3()
  private readonly bend = new T.Vector3()
  private readonly wantedKnee = new T.Vector3()
  private readonly from = new T.Vector3()
  private readonly to = new T.Vector3()
  private readonly delta = new T.Quaternion()
  private readonly original = new T.Quaternion()
  private readonly parent = new T.Quaternion()
  private readonly boot = new T.Quaternion()
  private readonly worldScale = new T.Vector3()
  private posing = false
  private planted?: Leg
  private readonly plant = new T.Vector3()
  private previousSpeed = 0
  private readonly strike = new T.Vector3()

  constructor(private root: T.Object3D, feet: Foot[]) {
    const skins: T.SkinnedMesh[] = []
    root.traverse(node => {
      if (node instanceof T.SkinnedMesh) skins.push(node)
    })
    root.updateMatrixWorld(true)
    for (const foot of feet) {
      const shin = foot.heel.parent, thigh = shin?.parent
      if (!shin || !thigh) continue
      // The avatar can contain a densely modelled head, hair, trousers and
      // shoes as separate primitives. Find the actual lowest weighted sole
      // for each foot, independently of the number of vertices in a mesh.
      let body: T.SkinnedMesh | undefined
      let samples: SoleSample[] = []
      let lowest = Infinity
      for (const skin of skins) {
        const candidate = this.soleSamples(skin, foot)
        if (!candidate.length) continue
        const floor = Math.min(...candidate.map(sample => this.solePosition(skin, sample).y))
        if (floor < lowest) {
          lowest = floor
          body = skin
          samples = candidate
        }
      }
      if (!body) continue
      this.legs.push({
        body, thigh, shin, ankle: foot.heel, samples, lift: 0,
        contact: new T.Vector3(), pinPoint: new T.Vector3(), gap: Infinity, airborne: false, sinceStrike: Infinity,
        rotation: [thigh.quaternion.clone(), shin.quaternion.clone(), foot.heel.quaternion.clone()],
      })
    }
  }

  get poseReady() { return this.posing }

  /** Restore the authored joints before the next mixer evaluation. */
  restore(reset = false) {
    if (this.posing) {
      for (const { thigh, shin, ankle, rotation } of this.legs) {
        thigh.quaternion.copy(rotation[0])
        shin.quaternion.copy(rotation[1])
        ankle.quaternion.copy(rotation[2])
      }
      this.posing = false
    }
    if (reset) {
      this.previousSpeed = 0
      this.planted = undefined
      for (const leg of this.legs) {
        leg.pin = undefined
        leg.lift = 0
        leg.gap = Infinity
        leg.airborne = false
        leg.sinceStrike = Infinity
      }
    }
  }

  update(dt: number, grounded: boolean, floor: number, verticalVelocity: number, speed: number) {
    const slowing = speed < .72 && this.previousSpeed >= .72
    this.previousSpeed = speed
    for (const leg of this.legs) leg.sinceStrike += dt
    if (!grounded || speed >= 1.45 || floor < -.6) this.planted = undefined
    if (grounded && slowing) {
      let stance: Leg | undefined
      for (const leg of this.legs)
        if (leg.gap <= .045 && (!stance || leg.gap < stance.gap)) stance = leg
      if (stance && Math.abs(groundAt(stance.contact.x, stance.contact.z) - floor) < .04) {
        this.planted = stance
        this.plant.copy(stance.contact)
      }
    }
    if (!this.legs.length || floor < -0.6) return
    if (!grounded && (verticalVelocity > 0.05 || this.root.position.y - floor > 0.33)) {
      for (const leg of this.legs) {
        leg.pin = undefined
        leg.lift = 0
        leg.gap = Infinity
        leg.airborne = true
      }
      return
    }
    // Update AttachedBindMode and the animated joints before reading the skin.
    this.root.updateMatrixWorld(true)
    this.posing = true
    const pinWeight = grounded
      ? T.MathUtils.smoothstep(speed, .42, .80) * (1 - .12 * T.MathUtils.smoothstep(speed, 3.4, 5.05))
      : 0
    const running = T.MathUtils.smoothstep(speed, 2.9, 4.65)
    const captureHeight = T.MathUtils.lerp(.032, .030, running)
    const releaseHeight = T.MathUtils.lerp(.064, .077, running)
    const releaseDistance = T.MathUtils.lerp(.185, .192, running)
    let struck = false
    for (const leg of this.legs) {
      const { body } = leg
      leg.rotation[0].copy(leg.thigh.quaternion)
      leg.rotation[1].copy(leg.shin.quaternion)
      leg.rotation[2].copy(leg.ankle.quaternion)
      const clearance = this.clearance(body, leg)
      const lift = Math.min(maximumLift, Math.max(0, soleGap - clearance))
      // The bottom of the capsule sits above the collider by its skin width.
      // Take up a little of that gap when the actual sole is already near stance.
      const settle = grounded && clearance < 0.037
        ? -Math.min(0.018, Math.max(0, clearance - soleGap))
        : 0
      const next = T.MathUtils.damp(leg.lift, lift + settle, lift > leg.lift ? 30 : 42, dt)
      leg.lift = Math.max(lift > 0 ? lift : -0.018, next)
      leg.contact.setFromMatrixPosition(leg.ankle.matrixWorld)
      let raise = leg.lift
      let dx = 0, dz = 0
      if (this.planted === leg) {
        leg.pin = undefined
        dx = this.plant.x - leg.contact.x
        dz = this.plant.z - leg.contact.z
        const drift = Math.hypot(dx, dz)
        // Stay within the leg's ordinary range and let it go at a tread edge.
        if (drift > .19 || Math.abs(groundAt(this.plant.x, this.plant.z) - floor) >= .04) {
          this.planted = undefined
          dx = dz = 0
        }
      } else if (pinWeight) {
        // Keep the same point on the sole through the weight-bearing part
        // of the step. Free the heel as it lifts so the boot can roll.
        if (!leg.pin && clearance < captureHeight &&
            (leg.gap < .039 || (dt > .045 && leg.airborne && clearance < .015)) && leg.closest) {
          leg.pin = leg.closest
          leg.pinPoint.copy(this.solePosition(body, leg.pin))
          leg.pinPoint.y = groundAt(leg.pinPoint.x, leg.pinPoint.z)
        }
        if (leg.pin) {
          const { x, y, z } = this.solePosition(body, leg.pin)
          const step = leg.pinPoint.z >= canal.south && leg.pinPoint.z < canal.rampStart &&
            bridgeApproaches.some(approach => approach.steps > 0 && Math.abs(leg.pinPoint.x - approach.x) < approach.width / 2)
          const support = step ? leg.pinPoint.y : groundAt(x, z)
          dx = leg.pinPoint.x - x
          dz = leg.pinPoint.z - z
          const drift = Math.hypot(dx, dz), height = y - support
          if (height > releaseHeight || drift > releaseDistance || Math.abs(support - leg.pinPoint.y) > .027) {
            leg.pin = undefined
            dx = dz = 0
          } else {
            const weight = pinWeight * (1 - T.MathUtils.smoothstep(height, captureHeight, releaseHeight))
              * (1 - T.MathUtils.smoothstep(drift, releaseDistance * .58, releaseDistance))
            dx *= weight
            dz *= weight
            // Judge the hip rise against the tread that supports the boot.
            // Using the height under the drifting animation point made both
            // feet lift when just one crossed a stair edge.
            if (step) raise = T.MathUtils.lerp(raise, T.MathUtils.clamp(soleGap - height, -.045, maximumLift), weight)
          }
        }
      } else {
        leg.pin = undefined
      }
      const adjusted = Math.abs(raise) >= .001 || dx * dx + dz * dz > .000001
      if (adjusted) this.solve(leg, raise, dx, dz)
      // A small number of sole vertices blend into the shin. Resolve the
      // residual gap after the first solve with the same reach limit.
      let resolved = adjusted ? this.clearance(body, leg) : clearance
      const residual = Math.min(maximumLift - Math.max(raise, 0), soleGap - resolved)
      if (adjusted && residual > .002) {
        this.solve(leg, residual)
        resolved = this.clearance(body, leg)
      }
      leg.gap = resolved
      if (adjusted) leg.contact.setFromMatrixPosition(leg.ankle.matrixWorld)
      if (!grounded || leg.gap > .074) leg.airborne = true
      else if (leg.gap < .042 && leg.airborne) {
        leg.airborne = false
        // A lifted heel can bring a different part of the same sole through
        // contact a few frames later. It still belongs to the same step.
        if (dt > 0 && speed > .47 && leg.sinceStrike > .235) {
          this.strike.copy(leg.contact)
          struck = true
          leg.sinceStrike = 0
        }
      }
    }
    return struck ? this.strike : undefined
  }

  private soleSamples(body: T.SkinnedMesh, foot: Foot) {
    const { position, skinIndex, skinWeight } = body.geometry.attributes
    const heel = body.skeleton.bones.indexOf(foot.heel as T.Bone)
    const toe = body.skeleton.bones.indexOf(foot.toe as T.Bone)
    if (heel < 0 || toe < 0) return []
    const vertices: { index: number; x: number; y: number; z: number }[] = []
    let low = Infinity
    for (let i = 0; i < position.count; i++) {
      let strongest = 0
      for (let j = 1; j < 4; j++)
        if (skinWeight.getComponent(i, j) > skinWeight.getComponent(i, strongest)) strongest = j
      const joint = skinIndex.getComponent(i, strongest)
      if (joint !== heel && joint !== toe) continue
      const { x, y, z } = body.getVertexPosition(i, this.probe).applyMatrix4(body.matrixWorld)
      vertices.push({ index: i, x, y, z })
      low = Math.min(low, y)
    }
    const sole = vertices.filter(vertex => vertex.y < low + 0.04)
    if (!sole.length) return []
    const box = new T.Box3()
    for (const { x, y, z } of sole) box.expandByPoint(this.probe.set(x, y, z))
    const cells = new Map<number, (typeof sole)[number]>()
    for (const vertex of sole) {
      const col = Math.min(3, Math.floor(4 * (vertex.x - box.min.x) / Math.max(0.001, box.max.x - box.min.x)))
      const row = Math.min(6, Math.floor(7 * (vertex.z - box.min.z) / Math.max(0.001, box.max.z - box.min.z)))
      const key = row * 4 + col
      const previous = cells.get(key)
      if (!previous || vertex.y < previous.y) cells.set(key, vertex)
    }
    const attached = body.bindMode === T.AttachedBindMode && !body.morphTargetInfluences?.length
    return [...cells.values()].map(({ index }): SoleSample => {
      if (!attached) return { index }
      // In attached skinning the mesh world matrix cancels its inverse bind
      // matrix. Bake the unchanging part of each sole probe into its joints.
      const bind = new T.Vector3().fromBufferAttribute(position, index).applyMatrix4(body.bindMatrix)
      const influences: NonNullable<SoleSample['influences']> = []
      for (let i = 0; i < 4; i++) {
        const weight = skinWeight.getComponent(index, i)
        if (!weight) continue
        const boneIndex = skinIndex.getComponent(index, i)
        influences.push({
          bone: body.skeleton.bones[boneIndex],
          offset: bind.clone().applyMatrix4(body.skeleton.boneInverses[boneIndex]),
          weight,
        })
      }
      return { index, influences }
    })
  }

  private clearance(body: T.SkinnedMesh, leg: Leg) {
    let result = Infinity
    for (const sample of leg.samples) {
      const { x, y, z } = this.solePosition(body, sample)
      const gap = y - groundAt(x, z)
      if (gap < result) {
        result = gap
        leg.closest = sample
      }
    }
    return result
  }

  private solePosition(body: T.SkinnedMesh, { index, influences }: SoleSample) {
    if (!influences) return body.getVertexPosition(index, this.probe).applyMatrix4(body.matrixWorld)
    this.probe.set(0, 0, 0)
    for (const { bone, offset, weight } of influences)
      this.probe.addScaledVector(this.skinPoint.copy(offset).applyMatrix4(bone.matrixWorld), weight)
    return this.probe
  }

  private turnBone(bone: T.Object3D, from: T.Vector3, to: T.Vector3) {
    this.delta.setFromUnitVectors(from.normalize(), to.normalize())
    bone.matrixWorld.decompose(this.probe, this.original, this.worldScale)
    bone.parent!.matrixWorld.decompose(this.probe, this.parent, this.worldScale)
    bone.quaternion.copy(this.parent.invert()).multiply(this.delta).multiply(this.original)
    bone.updateWorldMatrix(false, true)
  }

  private solve({ thigh, shin, ankle }: Leg, lift: number, dx = 0, dz = 0) {
    this.hip.setFromMatrixPosition(thigh.matrixWorld)
    this.knee.setFromMatrixPosition(shin.matrixWorld)
    this.ankle.setFromMatrixPosition(ankle.matrixWorld)
    const upper = this.hip.distanceTo(this.knee), lower = this.knee.distanceTo(this.ankle)
    this.target.copy(this.ankle)
    this.target.x += dx
    this.target.y += lift
    this.target.z += dz
    this.line.subVectors(this.target, this.hip)
    const length = this.line.length()
    if (length < 0.001 || upper < 0.001 || lower < 0.001) return
    this.line.multiplyScalar(1 / length)
    const reach = T.MathUtils.clamp(length, Math.abs(upper - lower) + 0.002, upper + lower - 0.001)
    this.target.copy(this.hip).addScaledVector(this.line, reach)
    this.bend.subVectors(this.knee, this.hip)
    this.bend.addScaledVector(this.line, -this.bend.dot(this.line))
    if (this.bend.lengthSq() < 1e-6) {
      this.bend.set(-Math.sin(this.root.rotation.y), 0, -Math.cos(this.root.rotation.y))
      this.bend.addScaledVector(this.line, -this.bend.dot(this.line))
    }
    this.bend.normalize()
    const along = (upper * upper - lower * lower + reach * reach) / (2 * reach)
    this.wantedKnee.copy(this.hip).addScaledVector(this.line, along)
      .addScaledVector(this.bend, Math.sqrt(Math.max(0, upper * upper - along * along)))
    ankle.matrixWorld.decompose(this.probe, this.boot, this.worldScale)
    this.turnBone(thigh, this.from.subVectors(this.knee, this.hip), this.to.subVectors(this.wantedKnee, this.hip))
    this.knee.setFromMatrixPosition(shin.matrixWorld)
    this.ankle.setFromMatrixPosition(ankle.matrixWorld)
    this.turnBone(shin, this.from.subVectors(this.ankle, this.knee), this.to.subVectors(this.target, this.knee))
    shin.matrixWorld.decompose(this.probe, this.parent, this.worldScale)
    ankle.quaternion.copy(this.parent.invert()).multiply(this.boot)
    ankle.updateWorldMatrix(false, true)
  }
}
