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
        const flexion = distal.position.clone().cross(acrossPalm).normalize().multiplyScalar(side === 0 ? 1 : -1)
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
      const atKeys = thumb ? .16 + .05 * keypress : .24 + .16 * keypress + digit * .027
      const raised = thumb ? .22 : .14 + digit * .046
      const rest = thumb ? .26 : .29 + digit * .057
      const curl = lerp(lerp(atKeys, raised, wave), rest, release)
      const opening = [0, -.085, -.018, .055, .135][digit]
      const inward = [-.19, -.09, .034, .13, .21][digit]
      this.set(joint, curl, lerp(inward, opening, wave) * (1 - release) + inward * .8 * release)
    }
  }

  locomotion(effort: number) {
    for (const joint of this.joints) {
      const { digit } = joint
      const curl = digit === 0 ? .26 + .11 * effort : .29 + digit * .057 + effort * (.29 + digit * .015)
      this.set(joint, curl, [-.152, -.072, .027, .104, .168][digit])
    }
  }

  private set(joint: (typeof this.joints)[number], curl: number, fan: number) {
    joint.proximal.quaternion.setFromAxisAngle(joint.flexion, curl)
      .premultiply(this.spread.setFromAxisAngle(acrossPalm, fan))
    joint.distal.quaternion.setFromAxisAngle(joint.flexion, curl * (joint.digit === 0 ? .67 : .72))
  }
}
