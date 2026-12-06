import * as T from 'three'
import { bounds, bridges, canal, groundAt, localPoint, venues, type XZ } from './level'
import { districtPlan, walkPads } from './terrain'
import type { Obstacle } from './level'
import { walkingRoute } from './walking-route'
import { mapDestinations } from './atlas'
import { directoryFaces, nearestDirectory } from './directory'
import { compactNovrix, novrixPrint } from './novrix-layout'
import { stations, type Station } from './stations'

type ScreenPoint = { x: number; y: number }
export interface MapView {
  pins: (ScreenPoint & { id: string; roof: ScreenPoint; ring: ScreenPoint[] })[]
  landmarks: (ScreenPoint & { id: string; name: string })[]
  routes: ScreenPoint[][]
  channel: ScreenPoint[][]
  player: ScreenPoint & { angle: number; bearing: number; cameraAngle: number; cameraBearing: number }
  trail: ScreenPoint[]
  destination?: { id: string; stop?: string; walkingMetres?: number }
  north: number
  metresPerPixel: number
}

const atlasEye = new T.Vector3(0, 68, 20)
const atlasCentre = new T.Vector3(0, 0, -3)
const observatory = venues.find(v => v.id === 'novrix')!
const terminal = stations.find(s => s.id === 'work/novrix')!
function novrixPoint(x: number, y: number, z: number) {
  const point = localPoint(observatory.x, observatory.z, observatory.yaw, x, z)
  return new T.Vector3(point.x, observatory.y + y, point.z)
}
const screenCentre = novrixPoint(0, novrixPrint.centerY, novrixPrint.localZ)
const screenFacing = new T.Vector3(Math.sin(observatory.yaw), 0, Math.cos(observatory.yaw))
const screenRight = new T.Vector3(screenFacing.z, 0, -screenFacing.x)
const screenPlane = new T.Plane().setFromNormalAndCoplanarPoint(screenFacing, screenCentre)
const controlBox = new T.Box3().setFromPoints(
  [-.64,.64].flatMap(x => [-2.67,-2.05].flatMap(z => [.60,1.27].map(y => novrixPoint(x,y,z)))),
)
const groundDistance = Math.hypot(atlasEye.x, atlasEye.z)
const rightX = atlasEye.z / groundDistance,
  rightZ = -atlasEye.x / groundDistance
const upX = -atlasEye.x / groundDistance,
  upZ = -atlasEye.z / groundDistance
const tiltCorrection = atlasEye.length() / atlasEye.y
const arrivalCircle = Array.from({ length: 28 }, (_, i) => {
  const t = (i / 28) * Math.PI * 2
  return { x: 0.85 * Math.cos(t), z: 0.85 * Math.sin(t) }
})

export class WorldView {
  readonly inspection = new T.PerspectiveCamera(42, 1, 0.028, 155)
  readonly atlas = new T.OrthographicCamera(-22, 22, 22, -22, 0.1, 155)
  mode: 'walk' | 'inspect' | 'map' | 'reveal' = 'walk'
  station?: Station
  private notes = false
  private projected?: { x: number; z: number; yaw: number; cameraYaw: number; view: MapView }
  private w = 1
  private h = 1
  private zoom = 1
  constructor(private obstacles: Obstacle[]) {}
  private destination?: XZ
  private destinationId?: string
  private walkingMetres?: number
  private trail: XZ[] = []
  private trailFrom?: XZ
  private atlasStop?: Station
  private center = atlasCentre.clone()
  private point = new T.Vector3()
  private target = new T.Vector3()
  private direction = new T.Vector3()
  private hit = new T.Vector3()
  private normal = new T.Vector3()
  private plane = new T.Plane()
  private pointer = new T.Vector2()
  private raycaster = new T.Raycaster()

  resize(width: number, height: number) {
    this.w = width
    this.h = height
    if (this.mode === 'inspect' && this.station) this.frameStation(this.station)
    if (this.mode === 'reveal') this.previewNovrix()
    if (this.mode === 'map') this.updateAtlas()
  }

  focus(s: Station) {
    this.mode = 'inspect'
    this.station = s
    this.notes = false
    this.frameStation(s)
  }

  novrixNotes(value: boolean) {
    if (this.mode !== 'inspect' || this.station !== terminal) return
    this.notes = value
    this.frameStation(terminal)
  }

  previewNovrix() {
    this.mode = 'reveal'
    this.station = undefined
    this.novrixShot(false)
  }

  private novrixShot(open: boolean) {
    const c = this.inspection
    const aspect = this.w / this.h
    if (open && compactNovrix(this.w, this.h)) {
      // Look squarely at the responsive print, beyond the folio's frame.
      // Reserve room for the navigation and the physical station controls.
      const top = 66
      // On a narrow phone the instrument's actions occupy two touch rows.
      const bottom = this.w <= 365 ? 140 : 92
      const maxHeight = Math.max(this.h * 0.45, this.h - top - bottom - 8)
      const pixelsPerMetre = Math.min(this.w * 0.91 / novrixPrint.width, maxHeight / novrixPrint.height)
      c.position.copy(novrixPoint(0, novrixPrint.centerY, -3.85))
      this.target.copy(screenCentre)
      this.frameLens(this.h / pixelsPerMetre, 145, (bottom - top) / 2)
      return
    }
    // The two lenses stay inside the shell and clear the field-note stand.
    if (open) {
      c.position.copy(novrixPoint(.16, 2.01, -2.85))
      this.target.copy(novrixPoint(0, 1.92, -5.264))
    } else {
      c.position.copy(novrixPoint(.60, 1.98, -1.02))
      this.target.copy(novrixPoint(.24, 1.78, -4.33))
    }
    const width = open ? 3.68 : 4.70
    const height = open ? 2.95 : 2.92
    const frame = Math.max(height, width / (aspect * 0.92))
    this.frameLens(frame, 119)
  }

  private frameStation(s: Station) {
    if (s === terminal && !this.notes) {
      this.novrixShot(true)
      return
    }
    const c = this.inspection
    const aspect = this.w / this.h
    c.position.fromArray(s.eye)
    this.target.fromArray(s.look)
    if (s.launch && this.w >= 620 && this.h <= 480 && aspect > 1) {
      const panelWidth = T.MathUtils.clamp(this.w * 0.31, 196, 264)
      const room = this.w - panelWidth - 38
      const frame = Math.max(s.height / 0.7, s.width * this.h / room)
      this.frameLens(frame, 106, 4, (panelWidth + 12) / 2)
      return
    }
    if (this.w <= 700 && aspect < 0.85) {
      // Station dimensions include the edge of the mount. Use that margin once
      // and reserve the real phone controls above and below the object.
      const top = this.w <= 365 ? 92 : 76, bottom = 105
      const allowedHeight = Math.max(this.h * 0.46, this.h - top - bottom - 10)
      const frame = Math.max(s.height * this.h / allowedHeight, s.width / (aspect * 1.01))
      this.frameLens(frame, 125, (bottom - top) / 2)
      return
    }
    // Keep the authored eye inside the room. Reframe the lens when the phone turns.
    const frame = Math.max(
      (s.height ?? s.width * 0.72) / 0.65,
      s.width / (aspect * 0.83),
    )
    this.frameLens(frame, 106)
  }

  private frameLens(frame: number, maxFov: number, offsetY?: number, offsetX = 0) {
    const c = this.inspection, aspect = this.w / this.h
    const distance = Math.max(0.08, c.position.distanceTo(this.target))
    c.aspect = aspect
    c.fov = T.MathUtils.clamp(
      T.MathUtils.radToDeg(2 * Math.atan(frame / (2 * distance))),
      23,
      maxFov,
    )
    c.lookAt(this.target)
    c.setViewOffset(
      this.w,
      this.h,
      Math.round(offsetX),
      Math.round(offsetY ?? this.h * (aspect < 0.9 ? 0.052 : 0.018)),
      this.w,
      this.h,
    )
    c.updateMatrixWorld()
  }

  openAtlas() {
    this.station = undefined
    this.destination = this.trailFrom = undefined
    this.destinationId = this.walkingMetres = undefined
    this.trail = []
    this.atlasStop = undefined
    this.atlas.userData.originAtlas = true
    this.mode = 'map'
    this.center.copy(atlasCentre)
    this.zoom = 1
    this.updateAtlas()
  }

  private updateAtlas() {
    this.projected = undefined
    const c = this.atlas
    const aspect = this.w / this.h
    const half = Math.max(21, 22.7 / aspect) / this.zoom
    c.left = -half * aspect
    c.right = -c.left
    c.top = half
    c.bottom = -half
    // North stays up while the mild tilt retains the buildings' volume.
    c.position.copy(this.center).add(atlasEye)
    c.lookAt(this.center)
    c.updateProjectionMatrix()
    c.updateMatrixWorld()
  }

  mapZoom(factor: number, anchor?: ScreenPoint) {
    if (this.mode !== 'map' || !Number.isFinite(factor) || factor <= 0) return
    const previous = this.zoom
    this.zoom = T.MathUtils.clamp(previous * factor, 0.72, 3.2)
    if (this.zoom === previous) return
    this.updateAtlas()
    if (anchor) {
      // Hold the map coordinate under the pointer, including at a zoom limit.
      const offset = 1 - this.zoom / previous
      this.mapPan(
        (anchor.x - this.w / 2) * offset,
        (anchor.y - this.h / 2) * offset,
      )
    }
  }

  mapPan(dx: number, dy: number) {
    if (this.mode !== 'map' || !Number.isFinite(dx + dy)) return
    const metresPerPixel = (this.atlas.top - this.atlas.bottom) / this.h
    this.center.x = T.MathUtils.clamp(
      this.center.x +
        (-rightX * dx + upX * dy * tiltCorrection) * metresPerPixel,
      bounds.left,
      bounds.right,
    )
    this.center.z = T.MathUtils.clamp(
      this.center.z +
        (-rightZ * dx + upZ * dy * tiltCorrection) * metresPerPixel,
      bounds.back,
      bounds.front,
    )
    this.updateAtlas()
  }

  recenter(p: XZ) {
    if (this.mode !== 'map') return
    this.center.set(p.x, 0, p.z)
    this.updateAtlas()
  }

  reveal(id: string, station?: Station) {
    if (this.mode !== 'map') return
    const place = mapDestinations.find((item) => item.id === id)
    if (!place) {
      this.destination = this.trailFrom = this.projected = undefined
      this.destinationId = this.walkingMetres = undefined
      this.atlasStop = undefined
      this.trail = []
      return
    }
    this.destinationId = place.id
    const nextStop = station?.venueId === place.venue.id ? station : undefined
    if (nextStop !== this.atlasStop) this.projected = undefined
    this.atlasStop = nextStop
    const pos = this.atlasStop?.spawn ?? place.position
    if (pos !== this.destination) {
      this.destination=pos
      this.trailFrom=this.projected=undefined
    }
    const p = this.point
      .set(pos.x, groundAt(pos.x, pos.z), pos.z)
      .project(this.atlas)
    if (Math.abs(p.x) > 0.98 || Math.abs(p.y) > 0.96) this.recenter(pos)
  }

  projectMap(player: XZ, yaw: number, cameraYaw = yaw): MapView {
    const previous = this.projected
    if (previous && previous.x === player.x && previous.z === player.z &&
      previous.yaw === yaw && previous.cameraYaw === cameraYaw) return previous.view
    const project = (x: number, z: number, h: number): ScreenPoint => {
      const n = this.point.set(x, h, z).project(this.atlas)
      return { x: (n.x + 1) * 50, y: (1 - n.y) * 50 }
    }
    const ground = (x: number, z: number) =>
      project(x, z, groundAt(x, z) + 0.06)
    const angle = (a: ScreenPoint, b: ScreenPoint) =>
      T.MathUtils.radToDeg(
        Math.atan2((b.x - a.x) * this.w, (a.y - b.y) * this.h),
      )
    const h = groundAt(player.x, player.z) + 0.32
    const p = project(player.x, player.z, h)
    const lead = project(player.x - Math.sin(yaw), player.z - Math.cos(yaw), h)
    const sight = project(player.x - Math.sin(cameraYaw), player.z - Math.cos(cameraYaw), h)
    const box = (x: number, z: number, w: number, d: number) => [
      ground(x - w / 2, z - d / 2),
      ground(x + w / 2, z - d / 2),
      ground(x + w / 2, z + d / 2),
      ground(x - w / 2, z + d / 2),
    ]
    if(this.destination && (this.trailFrom?.x!==player.x || this.trailFrom.z!==player.z)){
      this.trail=walkingRoute(player,this.destination,this.obstacles)
      this.trailFrom={x:player.x,z:player.z}
      this.walkingMetres = this.trail.length < 2 ? undefined : this.trail.reduce((distance, point, index) => {
        if (index === 0) return distance
        const previous = this.trail[index - 1]
        return distance + Math.hypot(point.x - previous.x, point.z - previous.z,
          groundAt(point.x, point.z) - groundAt(previous.x, previous.z))
      }, 0)
    }
    const view: MapView = {
      trail:this.trail.map(q=>ground(q.x,q.z)),
      destination: this.destinationId ? {
        id: this.destinationId,
        stop: this.atlasStop?.id,
        walkingMetres: this.walkingMetres,
      } : undefined,
      pins: mapDestinations.map((place) => {
        const { x, z } =
          this.atlasStop?.venueId === place.venue.id
            ? this.atlasStop.spawn
            : place.position
        return {
          id: place.id,
          ...ground(x, z),
          roof: project(
            place.roof.x,
            place.roof.z,
            place.venue.y +
              (place.venue.id === 'vrapo' ? 2.36 : place.venue.id === 'fast-food-friends' ? 2.45 : 3.25),
          ),
          ring: arrivalCircle.map((q) =>
            project(x + q.x, z + q.z, groundAt(x, z) + 0.065),
          ),
        }
      }),
      channel: [
        [bounds.left, bridges[1].x-bridges[1].width*.5],
        [bridges[1].x+bridges[1].width*.5, bridges[0].x-bridges[0].width*.5],
        [bridges[0].x+bridges[0].width*.5, bounds.right],
      ].map(([left,right]) => [[left,canal.north],[right,canal.north],
        [right,canal.south],[left,canal.south]].map(([x,z]) => project(x,z,-.84))),
      routes: [
        ...bridges.map(({x, width}) => box(x, (canal.north + canal.rampStart) * .5, width, canal.rampStart - canal.north)),
        ...walkPads.map(({x, z, w, d}) => box(x, z, w, d)),
      ],
      landmarks: [
        { id: 'square', name: 'Lantern Square', ...ground(districtPlan.axisX, districtPlan.square.z) },
        { id: 'canal', name: 'Canal Walk', ...ground(-15.6, -8.25) },
      ],
      player: {
        ...p,
        angle: angle(p, lead),
        bearing: T.MathUtils.euclideanModulo(-T.MathUtils.radToDeg(yaw), 360),
        cameraAngle: angle(p, sight),
        cameraBearing: T.MathUtils.euclideanModulo(-T.MathUtils.radToDeg(cameraYaw), 360),
      },
      north: angle(p, project(player.x, player.z - 1, h)),
      metresPerPixel: (this.atlas.right - this.atlas.left) / this.w,
    }
    this.projected = {x: player.x, z: player.z, yaw, cameraYaw, view}
    return view
  }

  explore() {
    this.mode = 'walk'
    this.station = undefined
  }

  camera(follow: T.PerspectiveCamera) {
    return this.mode === 'walk' ? follow : this.mode === 'map' ? this.atlas : this.inspection
  }

  pickDirectory(u: number, v: number, camera: T.PerspectiveCamera, player: XZ & {y: number}) {
    if (this.mode !== 'walk' || !nearestDirectory(player.x, player.y, player.z)) return
    this.pointer.set(2 * u - 1, 1 - 2 * v)
    this.raycaster.setFromCamera(this.pointer, camera)
    for (const face of directoryFaces) {
      this.plane.set(this.normal.set(0, 0, 1), -face.z)
      if (this.raycaster.ray.direction.z >= 0 || !this.raycaster.ray.intersectPlane(this.plane, this.hit)) continue
      if (Math.abs(this.hit.x - face.x) <= face.w * 0.52 && Math.abs(this.hit.y - face.y) <= face.h * 0.52)
        return face.id
    }
  }

  /** A few authored faces in reach, independent of scene size. A drag is handled by orbit. */
  pick(u: number, v: number, follow: T.PerspectiveCamera, player: XZ) {
    if (this.mode === 'map' || this.mode === 'reveal') return
    this.pointer.set(2 * u - 1, 1 - 2 * v)
    this.raycaster.setFromCamera(this.pointer, this.camera(follow))
    const ray = this.raycaster.ray
    if (this.station === terminal && !this.notes) {
      const compact = compactNovrix(this.w, this.h)
      const width = compact ? novrixPrint.width : 3.52
      const height = compact ? novrixPrint.height : 2.20
      if (ray.direction.dot(screenFacing) < 0 && ray.intersectPlane(screenPlane, this.hit)) {
        this.hit.sub(screenCentre)
        if (Math.abs(this.hit.dot(screenRight)) <= width / 2 && Math.abs(this.hit.y) <= height / 2) return terminal
      }
      return
    }
    if (this.mode === 'walk' && Math.hypot(player.x - terminal.spawn.x, player.z - terminal.spawn.z) <= terminal.radius + 0.55 &&
      ray.intersectBox(controlBox, this.hit)) return terminal
    let best: Station | undefined
    let bestDepth = Infinity
    for (const s of stations) {
      if (this.station && s !== this.station) continue
      if (
        !this.station &&
        Math.hypot(player.x - s.spawn.x, player.z - s.spawn.z) > s.radius + 0.55
      )
        continue
      this.target.fromArray(s.look)
      this.normal.fromArray(s.eye).sub(this.target).normalize()
      if (this.raycaster.ray.direction.dot(this.normal) >= -0.12) continue
      this.plane.setFromNormalAndCoplanarPoint(this.normal, this.target)
      if (!this.raycaster.ray.intersectPlane(this.plane, this.hit)) continue
      const depth = this.hit.distanceTo(this.raycaster.ray.origin)
      this.hit.sub(this.target)
      this.direction.set(0, 1, 0).cross(this.normal).normalize()
      if (Math.abs(this.hit.dot(this.direction)) > s.width * 0.58 + 0.035)
        continue
      this.direction.crossVectors(this.normal, this.direction)
      if (
        Math.abs(this.hit.dot(this.direction)) >
        (s.height ?? s.width * 0.72) * 0.6 + 0.035
      )
        continue
      if (depth < bestDepth) {
        bestDepth = depth
        best = s
      }
    }
    return best
  }
}

export function closestAtelierStation(x: number, y: number, z: number) {
  const atelier = venues.find((v) => v.id === 'atelier')!
  if (
    Math.abs(y - atelier.y) > 0.95 ||
    Math.hypot(x - atelier.x, z - atelier.z) > 7.2
  )
    return
  let result: Station | undefined
  let distance = Infinity
  for (const s of stations) {
    if (s.venueId !== 'atelier') continue
    const d = Math.hypot(x - s.spawn.x, z - s.spawn.z)
    if (d <= s.radius && d < distance) {
      result = s
      distance = d
    }
  }
  return result
}
