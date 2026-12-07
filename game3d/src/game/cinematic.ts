import * as T from 'three'
import { districtHouses, freskimHouse, houseDoor } from './houses'
import { groundAt, type XZ } from './level'
import { districtPlan } from './terrain'
import type { Player } from './player'

export type IntroPhase = 'overview' | 'approach' | 'working' | 'welcome' | 'exit' | 'handoff'
export type IntroIntent = 'play' | 'skip'
export type IntroOutcome = 'complete' | 'skipped' | 'navigation' | 'unavailable'

const [houseX, houseZ, width, , , yaw] = districtHouses[freskimHouse]
const door = houseDoor(freskimHouse, width)
const c = Math.cos(yaw), s = Math.sin(yaw)
function house(u: number, y: number, v: number) {
  return new T.Vector3(houseX + c * u + s * v, y, houseZ - s * u + c * v)
}

const outside = house(door, 0, 7.65)
export const introExit: XZ = { x: outside.x, z: outside.z }
export const introHeading = yaw - Math.PI
export const introDuration = 20.8

const overviewEnd = 3.3, workStart = 8.6, welcomeStart = 11.25,
  standStart = 13.45, standEnd = 14.61, walkStart = 15.12, walkEnd = 20.1,
  handoffStart = 19.35

const blend = (value: number, a: number, b: number) => T.MathUtils.smoothstep(value, a, b)
const inverse = (value: number, a: number, b: number) => T.MathUtils.clamp((value - a) / (b - a), 0, 1)

function rail(points: T.Vector3[]) {
  return new T.CatmullRomCurve3(points)
}
// The last exterior lens and the first interior lens share the clear doorway.
const flight = rail([
  new T.Vector3(17.4, 26.8, -25.6), new T.Vector3(13.6, 23.8, -21.7),
  new T.Vector3(9.2, 21, -14.2), new T.Vector3(4.1, 9.1, -3.0),
  new T.Vector3(districtPlan.axisX, 4.75, 4.0), house(door, 2.4, 5.1),
  house(door, 1.65, 3.05), house(door + .06, 1.62, 1.36),
  house(.78, 1.61, .28), house(1.53, 1.57, -.78),
])
const flightKeyTimes = [0, 1.55, 3.3, 4.25, 5.45, 6.19, 6.78, 7.33, 7.97, workStart]
const approachAim = rail([
  new T.Vector3(.35, .72, -4.75), new T.Vector3(.15, .72, -1.45),
  new T.Vector3(districtPlan.axisX, 1.06, districtPlan.southFront), house(door, 1.41, 2.34),
  house(door, 1.53, 2.1), house(door, 1.48, 1.15),
  house(door - .08, 1.38, -.58), house(-.14, 1.28, -.94),
  house(-.27, 1.23, -1.04), house(-.36, 1.22, -1.03),
])
const studioEye = house(1.53, 1.57, -.78), studioAim = house(-.36, 1.22, -1.03)
const greetingEye = house(1.41, 1.44, -1.12), greetingAim = house(-.27, 1.24, -.87)
const leaveLens = rail([
  greetingEye, house(1.55, 1.65, -.69), house(1.25, 1.72, -.52),
  house(.30, 1.70, -.17), house(.09, 1.72, .95), house(door, 1.72, 2.27),
  house(door, 1.82, 3.18),
])
const exitKeyTimes = [standStart, walkStart, 16.05, 16.95, 17.65, 18.55, handoffStart]
const walkPath = rail([
  house(-.16, 0, -.86), house(.19, 0, -.06), house(.11, 0, 1.28),
  house(door, 0, 2.22), house(door, 0, 4.10), outside,
])
const keyboard = house(-.24, .845, -1.145)
const houseRight = new T.Vector3(c, 0, -s)
const towardsDesk = new T.Vector3(-s, 0, -c)

function railAt(time: number, keys: readonly number[], easeEnds = false) {
  const last = keys.length - 1
  if (time >= keys[last]) return 1
  let index = 0
  while (time > keys[index + 1]) index++
  let part = inverse(time, keys[index], keys[index + 1])
  const ease = (n: number) => n * n * (2 - n)
  if (easeEnds && index === 0) part = ease(part)
  if (easeEnds && index === last - 1) part = 1 - ease(1 - part)
  return (index + part) / last
}

function walkProgress(t: number) {
  const normalized = inverse(t, walkStart, walkEnd)
  const ramp = .08
  if (normalized < ramp) return normalized * normalized / (2 * ramp * (1 - ramp))
  if (normalized > 1 - ramp) return 1 - (1 - normalized) ** 2 / (2 * ramp * (1 - ramp))
  return (normalized - ramp / 2) / (1 - ramp)
}

function phaseAt(t: number): IntroPhase {
  if (t < overviewEnd) return 'overview'
  if (t < workStart) return 'approach'
  if (t < welcomeStart) return 'working'
  if (t < standStart) return 'welcome'
  return t < handoffStart ? 'exit' : 'handoff'
}

/** Samples one authored clock. The same Player is posed, walked, then returned to the controller. */
export class DistrictCinematic {
  readonly camera = new T.PerspectiveCamera(55, 1, .07, 160)
  time = 0
  private readonly target = new T.Vector3()
  private readonly position = new T.Vector3()
  private readonly previous = new T.Vector3()
  private readonly next = new T.Vector3()
  private readonly aim = new T.Quaternion()

  constructor() {
    this.camera.name = 'Freskim introduction'
  }

  resize(width: number, height: number) {
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  drawPose(avatar: Player, follow: T.PerspectiveCamera, dt: number) {
    const t = this.time
    const phase = phaseAt(t)
    const portrait = 1 - T.MathUtils.smoothstep(this.camera.aspect, .62, 1.08)
    const stand = inverse(t, standStart, standEnd)
    if (t < workStart) {
      const trip = railAt(t, flightKeyTimes, true)
      flight.getPoint(trip, this.camera.position)
      approachAim.getPoint(trip, this.target)
      // Widen the opening on phones by moving back in space. Bring the two
      // compositions together before the lens passes through the doorway.
      this.camera.position.addScaledVector(this.previous.copy(this.camera.position).sub(this.target),
        portrait * .26 * (1 - blend(t, overviewEnd, 6.6)))
      const establishing = 1 - blend(t, 2.6, 7.8)
      this.camera.fov = T.MathUtils.lerp(48 + portrait * 15, 54 + portrait * 12, establishing)
    } else if (t <= standStart) {
      const glide = blend(t, workStart, standStart)
      this.camera.position.copy(studioEye).lerp(greetingEye, glide)
      this.target.copy(studioAim).lerp(greetingAim, glide)
      this.camera.fov = T.MathUtils.lerp(48, 44, glide) + portrait * 15
    } else {
      const depart = blend(t, standStart, handoffStart)
      leaveLens.getPoint(railAt(t, exitKeyTimes), this.camera.position)
      const actor = t < walkStart ? this.position.copy(walkPath.points[0]) :
        walkPath.getPointAt(walkProgress(t), this.position)
      this.next.copy(actor)
      this.next.y += 1.02
      this.target.copy(greetingAim).lerp(this.next, blend(t, standStart, walkStart + .65))
      this.camera.fov = T.MathUtils.lerp(44 + portrait * 15, 55 + portrait * 7, depart)
    }
    const roomFraming = portrait * blend(t, 6.95, workStart) * (1 - blend(t, standStart, 16.75))
    this.camera.position.addScaledVector(houseRight, roomFraming * .72)
    this.target.addScaledVector(towardsDesk, roomFraming * .16)
    this.camera.fov += roomFraming * 4
    this.camera.lookAt(this.target)
    const settle = blend(t, handoffStart, introDuration)
    if (t >= handoffStart) {
      this.aim.copy(this.camera.quaternion).slerp(follow.quaternion, settle)
      this.camera.quaternion.copy(this.aim)
      this.camera.position.lerp(follow.position, settle)
      this.camera.fov = T.MathUtils.lerp(this.camera.fov, follow.fov, settle)
      this.camera.far = T.MathUtils.lerp(160, follow.far, settle)
    } else this.camera.far = 160
    this.camera.updateProjectionMatrix()
    this.camera.updateMatrixWorld()

    if (t < walkStart) {
      const standTravel = blend(t, standStart, standEnd)
      const pivot = blend(t, standEnd, walkStart)
      this.position.copy(house(-.24 + .08 * standTravel, .018, -.77 - .09 * standTravel))
      const greet = blend(t, welcomeStart - .25, welcomeStart + .52) *
        (1 - blend(t, standStart - .36, standStart + .18))
      avatar.introPose({
        x: this.position.x, y: this.position.y, z: this.position.z,
        heading: yaw - Math.PI * pivot, seatHeight: .515, keyboard, viewer: this.camera.position,
        time: t, greeting: greet, stand, pivot,
      })
    } else {
      walkPath.getPointAt(walkProgress(t), this.position)
      walkPath.getPointAt(walkProgress(t - .03125), this.previous)
      walkPath.getPointAt(walkProgress(t + .03125), this.next)
      const floor = groundAt(this.position.x, this.position.z)
      avatar.update(this.position.x, floor + .022, this.position.z,
        (this.next.x - this.previous.x) * 16, (this.next.z - this.previous.z) * 16,
        true, dt, false, floor)
    }
    return {
      phase,
      screen: t < welcomeStart ? Math.min(3, Math.floor(Math.max(0, t - workStart) / .62)) : 3,
      chair: stand,
    }
  }
}
