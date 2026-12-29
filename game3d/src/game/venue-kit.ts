import * as T from 'three'
import { displayFace, textFace } from '../type'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import type { MeshGroup } from './baked-mesh'
import type { Obstacle } from './level'
import { cutBlock } from './street-model'
import { specializeSurface, surfaceReflectionBasis } from './surface-light'
import {
  surfaceMaterial,
  metreUV,
  releaseSurface,
  type SurfaceKind,
} from './surfaces'

export type V3 = [number, number, number]
type Finish =
  | Exclude<SurfaceKind, 'bark' | 'asphalt' | 'paving'>
  | 'lamp'
  | 'paint'
type Wall = {
  x: number
  y: number
  z: number
  w: number
  h: number
  d: number
  color: Tint
  finish: Finish
}
type Opening = {
  x: number
  y: number
  z: number
  w: number
  h: number
  side: number
}
type Tint = T.ColorRepresentation
export const bronze = '#aa8763',
  iron = '#384142',
  trim = '#d0c9b9'
export const lamp = '#ffbb75'
const origin = new T.Vector3(),
  axis = new T.Vector3(0, 1, 0)
const unit = new T.Vector3(1, 1, 1),
  rotation = new T.Quaternion()
const boxGeo = new T.BoxGeometry()

// Venue batches are freshly merged, non-indexed Float32 triangles. Compact
// them in place: each write is at or behind the current read cursor. Positions
// select candidates only. All attributes must match, including seam normals.
function indexVenueBatch(geometry: T.BufferGeometry) {
  const attributes = Object.values(geometry.attributes)
  if (attributes.some(attribute => attribute instanceof T.InterleavedBufferAttribute)) return
  const position = geometry.getAttribute('position')
  const buckets = new Map<number, number>()
  const next = new Int32Array(position.count)
  const indices = new Uint32Array(position.count)
  let count = 0
  function matches(a: number, b: number) {
    for (const { array, itemSize } of attributes) {
      for (let j = 0; j < itemSize; ++j) {
        if (array[a * itemSize + j] !== array[b * itemSize + j]) return false
      }
    }
    return true
  }
  for (let i = 0; i < position.count; i++) {
    const key = position.getX(i) + position.getY(i) * 31 + position.getZ(i) * 997
    const first = buckets.get(key) ?? -1
    let match = first
    while (match !== -1 && !matches(i, match)) match = next[match]
    if (match === -1) {
      match = count++
      next[match] = first
      buckets.set(key, match)
      for (const { array, itemSize } of attributes) {
        for (let j = 0; j < itemSize; ++j) array[match * itemSize + j] = array[i * itemSize + j]
      }
    }
    indices[i] = match
  }
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const { array, itemSize } = attribute
    geometry.setAttribute(name, new T.BufferAttribute(array.slice(0, count * itemSize), itemSize, attribute.normalized))
  }
  geometry.setIndex(new T.BufferAttribute(count < 65536 ? new Uint16Array(indices) : indices, 1))
}

const makeCanvas = (w: number, h: number) => {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  // These atlases are painted once and then read into a separate WebGL
  // context. Keep their source raster CPU-backed to avoid a GPU round trip.
  c.getContext('2d', { willReadFrequently: true })
  return c
}
type PrintRecipe = {
  centre: V3; w: number; h: number; rotation: V3; screen: boolean
  draw: (ctx: CanvasRenderingContext2D, tile: number) => void
}
type CompactScreen = { url: string; width: number; height: number; use: (width: number, height: number) => boolean }

/** All venue finishes use per-vertex tints and share the same texture set. */
export class VenuePalette {
  readonly mats = {
    stone: surfaceMaterial('stone', { vertexColors: true }),
    quarry: surfaceMaterial('quarry', { vertexColors: true }),
    plaster: surfaceMaterial('plaster', { vertexColors: true }),
    wood: surfaceMaterial('wood', { vertexColors: true }),
    slate: surfaceMaterial('slate', { vertexColors: true }),
    metal: surfaceMaterial('metal', { vertexColors: true }),
    glass: surfaceMaterial('glass', { vertexColors: true }),
    paint: new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.76 }),
    lamp: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  }

  constructor() {
    // Sign lettering, fittings and painted panels use the same dielectric
    // lighting as the street. Share its per-camera reflection transform.
    const paint = this.mats.paint
    paint.onBeforeCompile = shader => {
      shader.uniforms.surfaceReflectionBasis = surfaceReflectionBasis
      shader.fragmentShader = specializeSurface(shader.fragmentShader, true, true)
    }
    paint.customProgramCacheKey = () => 'venue enamel'
    const glass = this.mats.glass
    glass.opacity = 0.12
    const baseCompile = glass.onBeforeCompile
    glass.onBeforeCompile = (shader, renderer) => {
      baseCompile.call(glass, shader, renderer)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float grazing = 1.0 - abs(dot(normalize(normal),normalize(vViewPosition)));
        diffuseColor.a += 0.55 * pow(clamp(grazing,0.0,1.0), 3.0);
        #include <opaque_fragment>`,
      )
    }
    glass.customProgramCacheKey = () => 'venue architectural glazing'
  }

  dispose() {
    Object.values(this.mats).forEach(releaseSurface)
  }
}

export class VenueKit {
  readonly root = new T.Group()
  printLayer = 0
  readonly owned: T.Material[] = []
  readonly maps: T.Texture[] = []
  private pictureMaterials = new Map<string, {
    material: T.MeshBasicMaterial | T.MeshStandardMaterial
    prepare: () => Promise<T.Texture | undefined>
  }>()
  private walls: Wall[] = []
  private openings: Opening[] = []
  private pictures: (() => Promise<void>)[] = []
  private ready?: Promise<void>
  private disposed = false
  private prints = new Map<string, PrintRecipe>()
  private closePrint?: { id: string; size: number; dispose: () => void }
  private fitScreen?: (width: number, height: number) => Promise<void> | undefined
  private compactScreen = false
  private fitMonitorBanner?: (compact: boolean) => void
  private disposeSpareScreen?: () => void
  readonly atlas: HTMLCanvasElement
  readonly atlasTexture: T.CanvasTexture
  readonly signMat: T.MeshStandardMaterial
  private geometries = new Map<T.Material, T.BufferGeometry[]>()
  private plates?: { canvas: HTMLCanvasElement; material: T.MeshStandardMaterial; count: number }
  private pages?: {
    canvas: HTMLCanvasElement
    map: T.CanvasTexture
    paper: T.MeshStandardMaterial
    screen: T.MeshBasicMaterial
    columns: number
    count: number
    restore: () => void
    paint: (() => void)[]
  }
  private nextBatch = 0
  readonly world: T.Matrix4
  private signSlots: boolean[]
  constructor(
    readonly x: number,
    readonly y: number,
    readonly z: number,
    readonly yaw: number,
    readonly obstacles: Obstacle[],
    private readonly stagePicture: (texture: T.Texture, released: () => boolean) => Promise<void>,
    readonly mats: VenuePalette['mats'],
    private readonly baked?: MeshGroup[],
    signRows = 4,
  ) {
    this.atlas = makeCanvas(2048, signRows * 128)
    this.atlasTexture = new T.CanvasTexture(this.atlas)
    this.signSlots = new Array<boolean>(signRows * 2).fill(false)
    this.signMat = new T.MeshStandardMaterial({ map: this.atlasTexture, roughness: .64, metalness: .16 })
    this.root.position.set(x, y, z)
    this.root.rotation.y = yaw
    this.root.updateMatrix()
    this.world = this.root.matrix.clone()
    this.atlasTexture.colorSpace = T.SRGBColorSpace
    this.atlasTexture.anisotropy = 4
  }
  get hasBakedGeometry() {
    return this.baked !== undefined
  }
  ge(
    g: T.BufferGeometry,
    c: Tint,
    pos: V3,
    scale: V3 = [1, 1, 1],
    rot: V3 = [0, 0, 0],
    finish: Finish = 'paint',
  ) {
    if (this.baked) return
    const mesh = g.index ? g.toNonIndexed() : g.clone()
    rotation.setFromEuler(new T.Euler(...rot))
    mesh.applyMatrix4(
      new T.Matrix4().compose(origin.set(...pos), rotation, unit.set(...scale)),
    )
    // Solid enamel, metal and glass use vertex colour and environment light.
    // No texture samples use the extruder's UVs or a tangent basis here.
    if (finish === 'lamp' || finish === 'paint' || finish === 'metal' || finish === 'glass') {
      mesh.deleteAttribute('uv')
      mesh.deleteAttribute('tangent')
    } else {
      metreUV(mesh, finish)
      this.surfaceTangents(mesh)
    }
    const col = new T.Color(c)
    const colors = new Float32Array(mesh.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) {
      colors[i] = col.r
      colors[i + 1] = col.g
      colors[i + 2] = col.b
    }
    mesh.setAttribute('color', new T.BufferAttribute(colors, 3))
    this.batch(this.mats[finish], mesh)
  }
  // The authored UVs are planar on each triangle. Use their tangent basis
  // directly so the fragment shader does not reconstruct it for every pixel.
  private surfaceTangents(mesh: T.BufferGeometry) {
    const {position, normal, uv} = mesh.attributes
    const tangents = new Float32Array(position.count * 4)
    const p0 = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3()
    const n = new T.Vector3(), s = new T.Vector3(), t = new T.Vector3()
    const basis = new T.Vector3(), cross = new T.Vector3()
    for (let i = 0; i < position.count; i += 3) {
      p0.fromBufferAttribute(position, i)
      e1.fromBufferAttribute(position, i + 1).sub(p0)
      e2.fromBufferAttribute(position, i + 2).sub(p0)
      const du1 = uv.getX(i + 1) - uv.getX(i), dv1 = uv.getY(i + 1) - uv.getY(i)
      const du2 = uv.getX(i + 2) - uv.getX(i), dv2 = uv.getY(i + 2) - uv.getY(i)
      const sign = du1 * dv2 - du2 * dv1 < 0 ? -1 : 1
      s.copy(e1).multiplyScalar(dv2).addScaledVector(e2, -dv1).multiplyScalar(sign)
      t.copy(e2).multiplyScalar(du1).addScaledVector(e1, -du2).multiplyScalar(sign)
      for (let j = i; j < i + 3; j++) {
        n.fromBufferAttribute(normal, j).normalize()
        basis.copy(s).addScaledVector(n, -n.dot(s))
        if (basis.lengthSq() < 1e-12) {
          basis.set(Math.abs(n.x) < .9 ? 1 : 0, Math.abs(n.x) < .9 ? 0 : 1, 0)
          basis.addScaledVector(n, -n.dot(basis))
        }
        basis.normalize()
        tangents.set([basis.x, basis.y, basis.z, cross.crossVectors(n, basis).dot(t) < 0 ? -1 : 1], j * 4)
      }
    }
    mesh.setAttribute('tangent', new T.BufferAttribute(tangents, 4))
  }
  signBacklight(geometry: T.BufferGeometry, map: T.Texture) {
    const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false })
    this.maps.push(map)
    this.owned.push(material)
    this.batch(material, geometry)
  }

  private batch(m: T.Material, g: T.BufferGeometry) {
    let batch = this.geometries.get(m)
    if (!batch) {
      batch = []
      this.geometries.set(m, batch)
    }
    batch.push(g)
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: Tint,
    rot: V3 = [0, 0, 0],
    finish: Finish = 'paint',
  ) {
    this.ge(boxGeo, c, [x, y, z], [w, h, d], rot, finish)
  }
  wall(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: Tint,
    finish: Finish = 'plaster',
  ) {
    if (this.baked) return
    this.walls.push({ x, y, z, w, h, d, color, finish })
  }
  aperture(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    side: number,
  ) {
    if (this.baked) return
    this.openings.push({ x, y, z, w, h, side })
  }
  private buildWalls() {
    for (const wall of this.walls) {
      const { x, y, z, w, h, d, color, finish } = wall
      const side = w < d,
        centre = side ? z : x,
        span = side ? d : w
      const left = centre - span / 2,
        right = centre + span / 2,
        base = y - h / 2,
        top = y + h / 2
      const holes = this.openings
        .filter(
          (o) =>
            !!o.side === side &&
            Math.abs(side ? o.x - x : o.z - z) <= (side ? w : d) / 2 + 0.14 &&
            Math.abs((side ? o.z : o.x) - centre) < (span + o.w) / 2 &&
            Math.abs(o.y - y) < (h + o.h) / 2,
        )
        .map((o) => ({
          l: Math.max(left, (side ? o.z : o.x) - o.w / 2),
          r: Math.min(right, (side ? o.z : o.x) + o.w / 2),
          b: Math.max(base, o.y - o.h / 2),
          t: Math.min(top, o.y + o.h / 2),
        }))
      const cuts = [
        ...new Set([left, right, ...holes.flatMap((o) => [o.l, o.r])]),
      ].sort((a, b) => a - b)
      for (let i = 1; i < cuts.length; i++) {
        const l = cuts[i - 1],
          r = cuts[i],
          u = (l + r) / 2
        const solid = (b: number, t: number) => {
          if (t - b < 0.001 || r - l < 0.001) return
          this.box(
            side ? x : u,
            (b + t) / 2,
            side ? u : z,
            side ? w : r - l,
            t - b,
            side ? r - l : d,
            color,
            [0, 0, 0],
            finish,
          )
        }
        let b = base
        for (const hole of holes
          .filter((o) => u > o.l && u < o.r)
          .sort((a, b) => a.b - b.b)) {
          solid(b, hole.b)
          b = Math.max(b, hole.t)
        }
        solid(b, top)
      }
    }
    this.walls.length = this.openings.length = 0
  }
  cylinder(
    x: number,
    y: number,
    z: number,
    rt: number,
    rb: number,
    h: number,
    c: Tint,
    n = 16,
    finish: Finish = 'metal',
    rot: V3 = [0, 0, 0],
  ) {
    if (this.baked) return
    const geo = new T.CylinderGeometry(rt, rb, h, n)
    this.ge(geo, c, [x, y, z], [1, 1, 1], rot, finish)
    geo.dispose()
  }
  ball(
    x: number,
    y: number,
    z: number,
    r: number,
    c: Tint,
    scale: V3 = [1, 1, 1],
    finish: Finish = 'paint',
  ) {
    if (this.baked) return
    const geo = new T.SphereGeometry(r, 14, 9)
    this.ge(geo, c, [x, y, z], scale, [0, 0, 0], finish)
    geo.dispose()
  }
  rod(
    a: V3,
    b: V3,
    r: number,
    c: Tint,
    finish: Finish = 'metal',
    segments = 7,
  ) {
    if (this.baked) return
    const p = new T.Vector3(...a),
      q = new T.Vector3(...b),
      dir = q.clone().sub(p)
    const e = new T.Euler().setFromQuaternion(
      new T.Quaternion().setFromUnitVectors(axis, dir.clone().normalize()),
    )
    this.cylinder(
      (a[0] + b[0]) / 2,
      (a[1] + b[1]) / 2,
      (a[2] + b[2]) / 2,
      r,
      r,
      dir.length(),
      c,
      segments,
      finish,
      [e.x, e.y, e.z],
    )
  }
  arc(
    x: number,
    y: number,
    z: number,
    r: number,
    tube: number,
    c: Tint,
    rot: V3 = [0, 0, 0],
    sweep = 2 * Math.PI,
    finish: Finish = 'metal',
  ) {
    if (this.baked) return
    const geo = new T.TorusGeometry(r, tube, 6, 40, sweep)
    this.ge(geo, c, [x, y, z], [1, 1, 1], rot, finish)
    geo.dispose()
  }
  /** All collider coordinates are expressed in a venue’s local axes. */
  collider(
    x: number,
    z: number,
    w: number,
    d: number,
    bottom: number,
    top: number,
    angle = 0,
    cameraOnly = false,
  ) {
    const v = new T.Vector3(x, 0, z).applyMatrix4(this.world)
    const o: Obstacle = {
      x: v.x,
      z: v.z,
      w,
      d,
      minY: this.y + bottom,
      maxY: this.y + top,
      yaw: this.yaw + angle,
      cameraOnly,
    }
    this.obstacles.push(o)
    return o
  }
  paint(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void,
    rot: V3 = [0, 0, 0],
    compactBackground?: string,
  ) {
    // Six-metre shop fascias use a full atlas row. Smaller plaques share one row.
    const row = w >= 3 && w / h > 6
      ? this.signSlots.findIndex((used, i) => !used && i % 2 === 0 && !this.signSlots[i + 1]) : -1
    const index = row >= 0 ? row : this.signSlots.indexOf(false)
    if (index < 0) throw Error('Sign atlas full')
    this.signSlots[index] = true
    if (row >= 0) this.signSlots[index + 1] = true
    const printWidth = row >= 0 ? 2048 : 1024
    const sx = (index % 2) * 1024,
      sy = Math.floor(index / 2) * 128
    const ctx = this.atlas.getContext('2d')!
    ctx.save()
    ctx.beginPath()
    ctx.rect(sx, sy, printWidth, 128)
    ctx.clip()
    ctx.translate(sx, sy)
    draw(ctx, printWidth, 128)
    ctx.restore()
    if (compactBackground) {
      let blank = false
      this.fitMonitorBanner = compact => {
        if (compact === blank) return
        blank = compact
        ctx.save()
        ctx.beginPath()
        ctx.rect(sx, sy, printWidth, 128)
        ctx.clip()
        ctx.translate(sx, sy)
        if (compact) { ctx.fillStyle = compactBackground; ctx.fillRect(0, 0, printWidth, 128) }
        else draw(ctx, printWidth, 128)
        ctx.restore()
        this.atlasTexture.needsUpdate = true
      }
      this.fitMonitorBanner(this.compactScreen)
    }
    const geo = new T.PlaneGeometry(w, h).toNonIndexed(),
      uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (sx + 2 + uv.getX(i) * (printWidth - 4)) / 2048,
        1 - (sy + 2 + (1 - uv.getY(i)) * 124) / this.atlas.height,
      )
    rotation.setFromEuler(new T.Euler(...rot))
    geo.applyMatrix4(
      new T.Matrix4().compose(origin.set(x, y, z), rotation, unit.set(1, 1, 1)),
    )
    this.batch(this.signMat, geo)
  }
  /** Four close-reading printed surfaces share one mipmapped texture and material. */
  plate(x: number, y: number, z: number, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    if (!this.plates) {
      const canvas = makeCanvas(1024, 1024)
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 4
      const material = new T.MeshStandardMaterial({ map, roughness: 0.82, envMapIntensity: 0.25 })
      this.maps.push(map)
      this.owned.push(material)
      this.plates = { canvas, material, count: 0 }
    }
    const { canvas, material } = this.plates
    const index = this.plates.count++
    if (index >= 4) throw new Error('Print atlas full')
    const left = (index % 2) * 512, top = Math.floor(index / 2) * 512
    const ctx = canvas.getContext('2d')!
    ctx.save()
    ctx.translate(left, top)
    ctx.beginPath()
    ctx.rect(0, 0, 512, 512)
    ctx.clip()
    draw(ctx)
    ctx.restore()
    material.map!.needsUpdate = true
    const geometry = new T.PlaneGeometry(w, h).toNonIndexed()
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (left + 2 + uv.getX(i) * 508) / 1024, 1 - (top + 2 + (1 - uv.getY(i)) * 508) / 1024)
    }
    geometry.translate(x, y, z)
    this.batch(material, geometry)
  }
  /** A whole venue's close-reading objects use one texture, painted once at construction. */
  stationPage(
    centre: V3, w: number, h: number, rotation: V3, capacity: number, screen: boolean,
    id: string,
    draw: (ctx: CanvasRenderingContext2D, tile: number) => void,
  ) {
    this.prints.set(id, { centre, w, h, rotation, screen, draw })
    const tile = capacity > 1 ? 512 : 768
    // Preserve the raster density along the physical plate, regardless of
    // aspect ratio. A narrow title strip does not need a square texture.
    const tileHeight = capacity === 1 ? Math.ceil(tile * h / w / 16) * 16 : tile
    if (!this.pages) {
      const columns = Math.ceil(Math.sqrt(capacity))
      const canvas = makeCanvas(tile * columns, tileHeight * Math.ceil(capacity / columns))
      const map = new T.CanvasTexture(canvas)
      map.colorSpace = T.SRGBColorSpace
      map.anisotropy = 8
      const paper = new T.MeshStandardMaterial({ map, roughness: 0.84, envMapIntensity: 0.28 })
      const display = new T.MeshBasicMaterial({ map, toneMapped: false })
      paper.name = 'Printed station matter'
      display.name = 'Station screen'
      this.maps.push(map)
      this.owned.push(paper, display)
      // Retain the recipes for close reading and device recovery. Once all
      // pages are on the GPU, the CPU copies cost more than 40 MB on the tour.
      const { width, height } = canvas
      const paint: (() => void)[] = []
      map.onUpdate = () => { canvas.width = canvas.height = 1 }
      const restore = () => {
        if (canvas.width === width) return
        canvas.width = width
        canvas.height = height
        for (const drawTile of paint) drawTile()
        map.needsUpdate = true
      }
      this.pages = { canvas, map, paper, screen: display, columns, count: 0, restore, paint }
    }
    const page = this.pages
    const index = page.count++
    if (index >= capacity) throw new Error('Station atlas full')
    const left = (index % page.columns) * tile, top = Math.floor(index / page.columns) * tileHeight
    const drawTile = () => {
      const ctx = page.canvas.getContext('2d')!
      ctx.save()
      ctx.translate(left, top)
      ctx.beginPath()
      ctx.rect(0, 0, tile, tileHeight)
      ctx.clip()
      ctx.scale(1, tileHeight / tile)
      draw(ctx, tile)
      ctx.restore()
    }
    page.paint.push(drawTile)
    drawTile()
    page.map.needsUpdate = true
    const geometry = new T.PlaneGeometry(w, h).toNonIndexed()
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (left + 2 + uv.getX(i) * (tile - 4)) / page.canvas.width,
        1 - (top + 2 + (1 - uv.getY(i)) * (tileHeight - 4)) / page.canvas.height)
    }
    geometry.rotateX(rotation[0]).rotateY(rotation[1]).translate(...centre)
    this.batch(screen ? page.screen : page.paper, geometry)
  }

  /** Keep the street atlas light. Only the inspected sheet can acquire a larger raster. */
  focusPrint(id: string | undefined, viewportWidth: number, viewportHeight: number) {
    const page = id ? this.prints.get(id) : undefined
    const density = page ? Math.min(viewportWidth * .90 / page.w, viewportHeight * .73 / page.h) : 0
    const size = page ? Math.min(2048, Math.ceil(density * Math.max(page.w, page.h) / 128) * 128) : 0
    if (this.closePrint?.id === id && this.closePrint?.size === size) return
    this.closePrint?.dispose()
    this.closePrint = undefined
    if (!page || !id || size <= 768 || !this.pages) return
    const k = size / Math.max(page.w, page.h)
    const canvas = makeCanvas(Math.round(page.w * k), Math.round(page.h * k))
    const ctx = canvas.getContext('2d')!
    ctx.scale(canvas.width, canvas.height)
    page.draw(ctx, 1)
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 8
    const material = (page.screen ? this.pages.screen : this.pages.paper).clone()
    material.map = map
    material.polygonOffset = true
    material.polygonOffsetFactor = -1
    material.polygonOffsetUnits = -1
    const geometry = new T.PlaneGeometry(page.w, page.h)
    geometry.translate(0,0,.006).rotateX(page.rotation[0]).rotateY(page.rotation[1]).translate(...page.centre)
    const mesh = new T.Mesh(geometry, material)
    mesh.name = 'Inspection print / ' + id
    mesh.receiveShadow = !page.screen
    this.root.add(mesh)
    mesh.layers.set(this.printLayer)
    mesh.updateWorldMatrix(true, false)
    this.closePrint = { id, size, dispose: () => {
      this.root.remove(mesh)
      geometry.dispose()
      material.dispose()
      map.dispose()
    } }
  }

  restorePrints() { this.pages?.restore() }
  resizeScreen(width: number, height: number) { return this.fitScreen?.(width, height) }
  private async loadPicture(url: string) {
    const map = await new T.TextureLoader().loadAsync(url)
    map.colorSpace = T.SRGBColorSpace
    map.anisotropy = 4
    try {
      if (!this.disposed) await this.stagePicture(map, () => this.disposed)
    } catch (error) {
      map.dispose()
      throw error
    }
    if (this.disposed) map.dispose()
    else this.maps.push(map)
    return map
  }
  sign(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    title: string,
    bg: string,
    fg: string,
    subtitle?: string,
    rot: V3 = [0, 0, 0],
    titleInCompactScreen = false,
  ) {
    this.paint(
      x,
      y,
      z,
      w,
      h,
      (ctx, W, H) => {
        ctx.fillStyle = bg
        ctx.fillRect(0, 0, W, H)
        ctx.fillStyle = fg
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.scale(((W / H) * h) / w, 1)
        const width = (H * w) / h
        ctx.font = displayFace(subtitle ? 63 : 77)
        ctx.letterSpacing = '1.8px'
        ctx.fillText(title, width / 2, subtitle ? 48 : 65, width * 0.9)
        if (subtitle) {
          ctx.font = textFace(30, 600)
          ctx.letterSpacing = '1px'
          ctx.fillText(subtitle, width / 2, 99, width * 0.9)
        }
      },
      rot,
      titleInCompactScreen ? bg : undefined,
    )
  }
  screen(x: number, y: number, z: number, w: number, h: number, url: string, compact?: CompactScreen) {
    this.box(x, y, z - 0.1, w + 0.16, h + 0.16, 0.17, iron, [0, 0, 0], 'metal')
    this.box(
      x,
      y - h / 2 - 0.03,
      z + 0.002,
      w * 0.36,
      0.025,
      0.012,
      '#ffbd74',
      [0, 0, 0],
      'lamp',
    )
    if (!compact) { this.picture(x, y, z, w, h, url, true); return }
    // The portrait terminal occupies the middle of the same physical monitor.
    this.box(x, y, z - .007, w, h, .008, '#161c19', [0, 0, 0], 'paint')
    const material = new T.MeshBasicMaterial({ color: 0x18201d, toneMapped: false })
    const fullPlane = new T.PlaneGeometry(w, h)
    const compactPlane = new T.PlaneGeometry(compact.width, compact.height)
    const mesh = new T.Mesh(fullPlane, material)
    this.disposeSpareScreen = () => (mesh.geometry === fullPlane ? compactPlane : fullPlane).dispose()
    mesh.position.set(x, y, z)
    mesh.name = 'Terminal display'
    this.root.add(mesh)
    this.owned.push(material)
    const maps = new Map<string, Promise<T.Texture>>()
    let compactMode = compact.use(window.innerWidth, window.innerHeight), prepared = false
    this.compactScreen = compactMode
    const apply = async (): Promise<void> => {
      const narrow = compactMode, key = narrow ? compact.url : url
      if (!maps.has(key)) maps.set(key, this.loadPicture(key).catch(error => { maps.delete(key); throw error }))
      const map = await maps.get(key)!
      if (this.disposed) return
      if (narrow !== compactMode) return apply()
      // The room's transforms are frozen. Switch physical surfaces without changing its matrix.
      mesh.geometry = narrow ? compactPlane : fullPlane
      const first = !material.map
      material.map = map
      material.color.setHex(0xffffff)
      if (first) material.needsUpdate = true
      mesh.userData.edition = narrow ? 'compact' : 'full'
    }
    this.fitScreen = (width, height) => {
      const next = compact.use(width, height)
      if (next === compactMode) return
      compactMode = next
      this.compactScreen = next
      this.fitMonitorBanner?.(next)
      if (prepared) return apply()
    }
    this.pictures.push(() => { prepared = true; return apply() })
  }
  picture(
    x: number, y: number, z: number, w: number, h: number, url: string,
    display = false, contain = false,
  ) {
    const key = (display ? 'screen:' : 'print:') + (contain ? 'contain:' : '') + url
    let picture = this.pictureMaterials.get(key)
    if (!picture) {
      const material = display
        ? new T.MeshBasicMaterial({ color: 0x364448, toneMapped: false })
        : new T.MeshStandardMaterial({ color: 0x716c62, roughness: .84, envMapIntensity: .3 })
      let pending: Promise<T.Texture | undefined> | undefined
      const prepare = () => {
        if (this.disposed) return Promise.resolve(undefined)
        if (material.map) return Promise.resolve(material.map)
        return pending ??= this.loadPicture(url).then((map) => {
          if (this.disposed) return undefined
          material.map = map
          material.color.setHex(contain ? 0xffffff : 0xf1efe9)
          material.needsUpdate = true
          return map
        }).finally(() => { pending = undefined })
      }
      picture = { material, prepare }
      this.pictureMaterials.set(key, picture)
      this.owned.push(material)
    }
    const { material, prepare } = picture
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material)
    mesh.receiveShadow = !display
    mesh.position.set(x, y, z)
    this.root.add(mesh)
    this.pictures.push(async () => {
      const map = await prepare()
      if (!contain || !map) return
      const source = map.image as HTMLImageElement
      const imageAspect = source.naturalWidth / source.naturalHeight
      if (!Number.isFinite(imageAspect) || imageAspect <= 0) return
      const frameAspect = w / h
      mesh.scale.set(Math.min(1, imageAspect / frameAspect), Math.min(1, frameAspect / imageAspect), 1)
      mesh.updateMatrix()
      // The room normally freezes structural transforms before images load.
      if (mesh.parent && !mesh.matrixWorldAutoUpdate) mesh.matrixWorld.multiplyMatrices(mesh.parent.matrixWorld, mesh.matrix)
    })
    return mesh
  }
  prepare() {
    return (this.ready ??= Promise.all(this.pictures.map((load) => load()))
      .then(() => {})
      .catch((error) => {
        this.ready = undefined
        throw error
      }))
  }
  dynamic(build: () => void) {
    const staticBatches = this.geometries
    this.geometries = new Map()
    const group = new T.Group()
    group.userData.dynamicShadow = true
    build()
    this.flush(group)
    this.root.add(group)
    this.geometries = staticBatches
    return group
  }
  finish() {
    this.buildWalls()
    this.atlasTexture.needsUpdate = true
    this.flush(this.root)
  }
  private flush(target: T.Group) {
    const add = (mat: T.Material, joined: T.BufferGeometry) => {
      const mesh = new T.Mesh(joined, mat)
      mesh.castShadow =
        !mat.transparent && mat !== this.mats.lamp &&
        mat !== this.mats.glass &&
        mat !== this.signMat &&
        mat !== this.plates?.material && mat !== this.pages?.paper && mat !== this.pages?.screen
      mesh.receiveShadow = mesh.castShadow || mat === this.plates?.material || mat === this.pages?.paper
      target.add(mesh)
    }
    if (this.baked) {
      for (const {finish, geometry} of this.baked[this.nextBatch++]) add(this.mats[finish as Finish],geometry)
    }
    for (const [mat, batch] of this.geometries) {
      const joined = mergeGeometries(batch)
      if (!joined) throw new Error('Incompatible venue geometry')
      if (!joined.index && joined.attributes.position.count >= 384) indexVenueBatch(joined)
      add(mat, joined)
      batch.forEach((geo) => geo.dispose())
    }
    this.geometries.clear()
  }
  dispose() {
    this.closePrint?.dispose()
    this.closePrint = undefined
    this.disposeSpareScreen?.()
    this.root.traverse((o) => {
      if (o instanceof T.Mesh) o.geometry.dispose()
    })
    this.disposed = true
    this.owned.forEach((m) => m.dispose())
    this.maps.forEach((t) => t.dispose())
    this.atlasTexture.dispose()
    this.signMat.dispose()
  }
}

/** Recessed sash. The wall is cut through so its reveal and the actual room are visible. */
export function casement(
  k: VenueKit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  _interiorTint?: string,
  side = 0,
) {
  const yaw = (side * Math.PI) / 2,
    cs = Math.cos(yaw),
    sn = Math.sin(yaw)
  k.aperture(x, y, z, w, h, side)
  const piece = (
    u: number,
    v: number,
    n: number,
    width: number,
    height: number,
    depth: number,
    color: string,
    finish: Finish,
  ) =>
    k.box(
      x + u * cs + n * sn,
      y + v,
      z - u * sn + n * cs,
      width,
      height,
      depth,
      color,
      [0, yaw, 0],
      finish,
    )
  for (const sign of [-1, 1]) {
    piece(sign*(w/2+.039),0,-.017,.080,h+.08,.209,'#c5beaa','quarry')
    piece(sign*(w/2+.010),0,.071,.020,h+.025,.034,'#a59c85','quarry')
    piece(sign * (w / 2 - 0.035), 0, -0.14, 0.07, h, 0.095, '#6d6454', 'wood')
    piece(0, sign * (h / 2 - 0.034), -0.14, w, 0.068, 0.1, '#7b7160', 'wood')
    piece(
      sign * (w / 2 - 0.087),
      0,
      -0.105,
      0.025,
      h - 0.13,
      0.028,
      '#746e63',
      'metal',
    )
  }
  piece(0, 0, -0.16, w - 0.13, h - 0.13, 0.012, '#bdc6c4', 'glass')
  piece(0, 0, -0.105, 0.048, h - 0.12, 0.069, '#4d514d', 'metal')
  piece(0, h * 0.22, -0.107, w - 0.12, 0.046, 0.07, '#575b55', 'metal')
  piece(w * 0.052, -0.06, -0.063, 0.015, 0.105, 0.029, '#afa694', 'metal')
  piece(0, -h / 2 - 0.041, 0.004, w + 0.2, 0.082, 0.31, '#d9d4c7', 'stone')
  piece(0, -h / 2 - 0.079, 0.097, w + 0.19, 0.022, 0.053, '#bab5a7', 'stone')
  piece(0, h / 2 + 0.042, -0.018, w + 0.18, 0.08, 0.22, '#c9c2b2', 'stone')
  piece(0,h/2+.10,.045,w+.23,.041,.249,'#c8bfa8','quarry')
}

// A pivoted glazed door, sidelights and transom, all within the existing front opening.
export function entrance(
  k: VenueKit,
  width: number,
  top: number,
  sillZ: number,
  frame = '#444841',
) {
  const clear = 1.62,
    hh = 2.31,
    flank = (width - clear) / 2
  // Layer the reveal outside the clear opening, with a bronze arris and stone plinth.
  for (const side of [-1, 1]) {
    const x = side * (width / 2 - 0.075)
    const block=(u:number,y:number,z:number,w:number,h:number,d:number,color:string)=>{
      const geo=cutBlock(w,h,d,.008)
      k.ge(geo,color,[u,y,z],[1,1,1],[0,0,0],'quarry')
      geo.dispose()
    }
    block(x, .178, sillZ+.102,.225,.356,.337,'#aca792')
    for(let j=0;j<4;j++) {
      const height=(hh-.356)/4
      block(x,.356+(j+.5)*height,sillZ+.086,.189,height-.004,.285,j%2?'#c4bba5':'#c9c1ad')
    }
    block(x,hh-.057,sillZ+.11,.228,.111,.345,'#d6cbb6')
    k.box(x-side*.078,hh/2,sillZ+.192,.019,hh-.04,.023,bronze,[0,0,0],'metal')
  }
  k.box(0, hh + 0.035, sillZ + 0.09, width + 0.04, 0.074, 0.21, '#9e947f', [0, 0, 0], 'stone')
  for (const s of [-1, 1]) {
    const x = (s * (clear + flank)) / 2
    k.box(
      x,
      hh / 2,
      sillZ,
      flank - 0.035,
      hh - 0.1,
      0.025,
      '#c5cec9',
      [0, 0, 0],
      'glass',
    )
    for (const edge of [-1, 1])
      k.box(
        x + (edge * (flank - 0.035)) / 2,
        hh / 2,
        sillZ,
        0.044,
        hh,
        0.09,
        frame,
        [0, 0, 0],
        'metal',
      )
    k.box(x, 0.085, sillZ, flank, 0.13, 0.096, frame, [0, 0, 0], 'metal')
    k.collider(x, sillZ, flank, 0.1, 0, hh)
  }
  k.box(0, hh, sillZ, width, 0.077, 0.11, frame, [0, 0, 0], 'metal')
  if (top > hh + 0.1) {
    k.box(
      0,
      (top + hh) / 2,
      sillZ,
      width - 0.04,
      top - hh - 0.06,
      0.018,
      '#c2ccc8',
      [0, 0, 0],
      'glass',
    )
    k.collider(0, sillZ, width, 0.12, hh, top)
  }
  const x = -clear / 2 + 0.056,
    z = sillZ - 0.48
  k.box(x, 1.12, z, 0.028, 2.14, 0.94, '#c4d0cc', [0, 0, 0], 'glass')
  for (const edge of [-1, 1]) {
    k.box(
      x,
      1.13,
      z + edge * 0.468,
      0.064,
      2.2,
      0.047,
      frame,
      [0, 0, 0],
      'metal',
    )
    k.box(
      x,
      1.13 + edge * 1.075,
      z,
      0.061,
      0.05,
      0.98,
      frame,
      [0, 0, 0],
      'metal',
    )
  }
  k.rod(
    [x + 0.064, 0.87, z - 0.35],
    [x + 0.064, 1.24, z - 0.35],
    0.016,
    '#b5a078',
  )
  k.collider(x, z, 0.075, 0.99, 0, 2.24)
  const sill=cutBlock(width+.12,.05,.49,.008)
  k.ge(sill,'#c5c1af',[0,.025,sillZ+.087],[1,1,1],[0,0,0],'quarry')
  sill.dispose()
  for(const z of [.253,.291])k.box(0,.0505,sillZ+z,clear+.20,.001,.007,'#716d5c',[0,0,0],'metal')
}

export function buildShell(
  k: VenueKit,
  w: number,
  d: number,
  h: number,
  wall: string,
  base: string,
  roof = true,
  floorFinish: 'stone' | 'quarry' | 'wood' = 'stone',
) {
  k.box(
    0,
    -0.05,
    -d / 2,
    w + 0.28,
    0.17,
    d + 0.22,
    floorFinish === 'wood' ? '#e9dfce' : '#d0c6b1',
    [0, 0, 0],
    floorFinish,
  )
  k.wall(0, h / 2, -d, w, h, 0.22, wall)
  k.collider(0, -d, w, 0.26, 0, h)
  for (const s of [-1, 1]) {
    k.wall((s * w) / 2, h / 2, -d / 2, 0.23, h, d, wall)
    k.collider((s * w) / 2, -d / 2, 0.25, d, 0, h)
    k.box(
      (s * w) / 2,
      0.23,
      -d / 2,
      0.36,
      0.42,
      d + 0.13,
      base,
      [0, 0, 0],
      'stone',
    )
    k.box(
      (s * w) / 2,
      h - 0.15,
      -d / 2,
      0.33,
      0.15,
      d + 0.16,
      trim,
      [0, 0, 0],
      'stone',
    )
  }
  k.box(0, 0.24, -d, w + 0.15, 0.4, 0.32, base, [0, 0, 0], 'stone')
  if (roof) {
    k.box(
      0,
      h + 0.04,
      -d / 2,
      w + 0.34,
      0.23,
      d + 0.4,
      base,
      [0, 0, 0],
      'metal',
    )
    k.collider(0, -d / 2, w + 0.34, d + 0.4, h - 0.02, h + 0.23, 0, true)
  }
}

export function desk(k: VenueKit, wood: string, indicator?: string) {
  k.box(0, 0.48, -2.39, 1.32, 0.92, 0.62, wood, [0, 0, 0], 'wood')
  k.box(0, 0.13, -2.39, 1.48, 0.19, 0.78, iron)
  k.box(0, 1, -2.39, 1.54, 0.09, 0.83, '#c3b49e', [0, 0, 0], 'wood')
  if (indicator) {
    k.box(0, 1.09, -2.36, 1.12, 0.075, 0.52, iron, [-0.1, 0, 0])
    for (let i = 0; i < 5; i++)
      k.box(
        -0.34 + i * 0.16, 1.15, -2.34, 0.09, 0.025, 0.125,
        i === 0 ? indicator : '#7b8d90', [-0.1, 0, 0], i === 0 ? 'lamp' : 'metal',
      )
  }
  k.collider(0, -2.39, 1.5, 0.85, 0, 1.2)
}
