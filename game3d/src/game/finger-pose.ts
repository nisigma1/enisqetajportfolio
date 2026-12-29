import * as T from 'three'

const fingers = ['Thumb', 'Index', 'Middle', 'Ring', 'Little'] as const
const acrossPalm = new T.Vector3(1, 0, 0)
const { lerp, smoothstep } = T.MathUtils

/** Each fitted finger has independent curl and spread on the existing wrist rig. */
export class FingerPose {
  private readonly joints: {
    proximal: T.Object3D
    distal: T.Object3D
    flexion: T.Vector3
    side: number
    digit: number
  }[] = []
  private readonly spread = new T.Quaternion()

  constructor(model: T.Object3D) {
    for (const [side, name] of ['Left', 'Right'].entries()) {
      for (const [digit, finger] of fingers.entries()) {
        const proximal = model.getObjectByName(name + finger + 'Proximal')
        const distal = model.getObjectByName(name + finger + 'Distal')
        if (!proximal || !distal) continue
        const palm = acrossPalm.clone().multiplyScalar(side === 0 ? 1 : -1)
        const shaft = distal.position.clone().normalize()
        // The thumb opposes the fingers across the hand. Its hinge is rotated
        // away from the four parallel fingers, whose tips close into the palm.
        if (digit === 0) palm.addScaledVector(shaft.clone().cross(palm), side === 0 ? -.54 : .54)
        const flexion = shaft.cross(palm).normalize()
        this.joints.push({ proximal, distal, flexion, side, digit })
      }
    }
  }

  seated(time: number, greeting: number, rise: number) {
    const release = smoothstep(rise, .04, .66)
    const welcome = greeting * (1 - smoothstep(rise, 0, .5))
    for (const joint of this.joints) {
      const { side, digit } = joint
      const thumb = digit === 0
      const wave = side === 1 ? welcome : 0
      const strike = .5 + .5 * Math.sin(time * (11 + digit * .86) + digit * 1.71 + side * 3.1)
      const keypress = strike ** 5 * (1 - welcome) * (1 - release)
      const atKeys = thumb ? .19 + .05 * keypress : .22 + .19 * keypress + digit * .027
      const raised = thumb ? .25 : .10 + digit * .034
      const rest = thumb ? .29 : .34 + digit * .044
      const curl = lerp(lerp(atKeys, raised, wave), rest, release)
      const opening = [0, -.085, -.018, .055, .135][digit]
      const inward = [-.11, -.022, .005, .033, .057][digit]
      this.set(joint, curl, lerp(inward, opening, wave) * (1 - release) + inward * .8 * release)
    }
  }

  locomotion(effort: number, stride = 0, moving = 0) {
    const swing = Math.cos(stride * Math.PI * 2) * moving
    for (const joint of this.joints) {
      const { digit, side } = joint
      const passive = (side === 0 ? swing : -swing) * (digit === 0 ? .016 : .054)
      const curl = digit === 0 ? .29 + .19 * effort : .34 + digit * .044 + effort * (.24 + digit * .021)
      this.set(joint, curl + passive, [-.106, -.018, .006, .036, .071][digit])
    }
  }

  private set(joint: (typeof this.joints)[number], curl: number, fan: number) {
    joint.proximal.quaternion.setFromAxisAngle(joint.flexion, curl)
      .premultiply(this.spread.setFromAxisAngle(acrossPalm, fan))
    joint.distal.quaternion.setFromAxisAngle(joint.flexion, curl * (joint.digit === 0 ? .47 : .91))
  }
}
