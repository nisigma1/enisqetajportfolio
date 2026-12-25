import { streetSurfaceLayer } from './house-visibility'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { metreUV, releaseSurface, surfaceMaterial } from './surfaces'

type Finish = 'wood' | 'metal' | 'quarry' | 'opal'
type Point = [number, number, number]
export type StreetPose = {
  x: number
  y: number
  z: number
  yaw?: number
  scale?: number
}

type BlockBase = 'closed' | 'bedded' | 'jointed'

/** Jointed paving ends at the exposed arris; mortar conceals the rest. */
export function cutBlock(
  w: number,
  h: number,
  d: number,
  bevel: number,
  base: BlockBase = 'closed',
) {
  const b = Math.min(bevel, h * 0.32, w * 0.14, d * 0.14)
  const c = Math.min(bevel * 1.6, w * 0.2, d * 0.2)
  const out: number[] = []
  const ring = (inset: number, y: number): Point[] => {
    const x = w / 2 - inset,
      z = d / 2 - inset,
      k = Math.max(0.0004, c - inset * 0.4)
    return [
      [-x + k, y, -z],
      [-x, y, -z + k],
      [-x, y, z - k],
      [-x + k, y, z],
      [x - k, y, z],
      [x, y, z - k],
      [x, y, -z + k],
      [x - k, y, -z],
    ]
  }
  const foot = base === 'closed' ? [ring(b, -h / 2), ring(0, -h / 2 + b)]
    : base === 'bedded' ? [ring(0, -h / 2)] : []
  const top = ring(b, h / 2)
  const rings = [...foot, ring(0, h / 2 - b), top]
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < 8; k++) {
      const j = (k + 1) % 8,
        lo = rings[i],
        hi = rings[i + 1]
      out.push(...lo[k], ...lo[j], ...hi[j], ...lo[k], ...hi[j], ...hi[k])
    }
  for (let k = 1; k < 7; k++) {
    out.push(...top[0], ...top[k], ...top[k+1])
    if (base === 'closed') out.push(...foot[0][0], ...foot[0][k+1], ...foot[0][k])
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(out, 3))
  g.computeVertexNormals()
  return g
}

/** Pressed flat bar swept around an open side-frame section in the YZ plane. */
export function bentBar(
  path: [number, number][],
  width: number,
  thickness: number,
) {
  const rings = path.map(([y, z], i): Point[] => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)]
    const dy = b[0] - a[0],
      dz = b[1] - a[1],
      len = Math.hypot(dy, dz)
    const ny = (-dz * thickness) / (2 * len),
      nz = (dy * thickness) / (2 * len)
    return [
      [-width / 2, y + ny, z + nz],
      [width / 2, y + ny, z + nz],
      [width / 2, y - ny, z - nz],
      [-width / 2, y - ny, z - nz],
    ]
  })
  const pos = rings.flat(2),
    index: number[] = []
  for (let i = 0; i < rings.length - 1; i++)
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4,
        base = i * 4
      index.push(
        base + k,
        base + j,
        base + 4 + j,
        base + k,
        base + 4 + j,
        base + 4 + k,
      )
    }
  index.push(0, 2, 1, 0, 3, 2)
  const end = (rings.length - 1) * 4
  index.push(end, end + 1, end + 2, end, end + 2, end + 3)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

export class StreetModel {
  static fromBaked(group: import('./baked-mesh').MeshGroup) {
    const model = new StreetModel()
    group.forEach(({ finish, geometry }, index) =>
      model.pieces.set(String(index), { finish: finish as Finish, geos: [geometry] }),
    )
    return model
  }
  private pieces = new Map<string, { finish: Finish; geos: T.BufferGeometry[] }>()
  constructor(private readonly cellSize = 0) {}
  add(
    g: T.BufferGeometry,
    finish: Finish,
    tint: string,
    at: Point = [0, 0, 0],
    rot: Point = [0, 0, 0],
    frontFaceMultiplier?: T.Color,
    textureOffset?: readonly [number, number],
  ) {
    const geo = g.index ? g.toNonIndexed() : g
    if (g !== geo) g.dispose()
    const color = new T.Color(tint),
      n = geo.getAttribute('position').count
    const colors = new Float32Array(n * 3)
    const riser = frontFaceMultiplier && color.clone().multiply(frontFaceMultiplier)
    const normals = geo.getAttribute('normal')
    for (let i = 0; i < n; i++) {
      const faceColor = riser && normals.getZ(i) > .98 ? riser : color
      colors[i * 3] = faceColor.r
      colors[i * 3 + 1] = faceColor.g
      colors[i * 3 + 2] = faceColor.b
    }
    geo.setAttribute('color', new T.BufferAttribute(colors, 3))
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(...rot)))
    geo.translate(...at)
    metreUV(geo, finish === 'opal' ? 'glass' : finish)
    if (textureOffset) {
      const uv = geo.attributes.uv
      for (let i = 0; i < uv.count; i++)
        uv.setXY(i, uv.getX(i) + textureOffset[0], uv.getY(i) + textureOffset[1])
    }
    const key = this.cellSize
      ? finish + ':' + Math.floor(at[0] / this.cellSize) + ':' + Math.floor(at[2] / this.cellSize)
      : finish
    let batch = this.pieces.get(key)
    if (!batch) this.pieces.set(key, batch = { finish, geos: [] })
    batch.geos.push(geo)
  }
  block(
    at: Point,
    w: number,
    h: number,
    d: number,
    finish: Finish,
    tint: string,
    bevel = 0.005,
    rot: Point = [0, 0, 0],
  ) {
    this.add(cutBlock(w, h, d, bevel), finish, tint, at, rot)
  }
  turned(
    at: Point,
    profile: [number, number][],
    finish: Finish,
    tint: string,
    segments = 16,
  ) {
    this.add(
      new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        segments,
      ),
      finish,
      tint,
      at,
    )
  }
  rod(a: Point, b: Point, r: number, finish: Finish, tint: string, sides = 8) {
    const av = new T.Vector3(...a),
      bv = new T.Vector3(...b),
      axis = bv.clone().sub(av)
    const g = new T.CylinderGeometry(r, r, axis.length(), sides)
    g.applyQuaternion(
      new T.Quaternion().setFromUnitVectors(
        new T.Vector3(0, 1, 0),
        axis.normalize(),
      ),
    )
    av.lerp(bv, 0.5)
    this.add(g, finish, tint, [av.x, av.y, av.z])
  }
  finish(parent: T.Group, poses: StreetPose[], name: string) {
    const owned: (() => void)[] = []
    const materials = new Map<Finish, T.MeshStandardMaterial>()
    for (const { finish, geos } of this.pieces.values()) {
      const geo = geos.length === 1 ? geos[0] : mergeGeometries(geos)!
      if (geos.length > 1) geos.forEach((g) => g.dispose())
      const mat = materials.get(finish) ?? (
        finish === 'opal'
          ? new T.MeshStandardMaterial({
              vertexColors: true,
              roughness: 0.31,
              metalness: 0.035,
              emissive: '#d7b78a',
              emissiveIntensity: 0.13,
            })
          : surfaceMaterial(finish, { vertexColors: true })
      )
      materials.set(finish, mat)
      if (finish === 'metal') mat.roughness = 0.46
      if (finish === 'wood') mat.roughness = 0.72
      let mesh: T.Mesh
      if (poses.length === 0) mesh = new T.Mesh(geo, mat)
      else {
        const inst = new T.InstancedMesh(geo, mat, poses.length),
          o = new T.Object3D()
        poses.forEach((p, i) => {
          o.position.set(p.x, p.y, p.z)
          o.rotation.y = p.yaw ?? 0
          o.scale.setScalar(p.scale ?? 1)
          o.updateMatrix()
          inst.setMatrixAt(i, o.matrix)
        })
        inst.computeBoundingSphere()
        inst.userData.fixedInstances = true
        mesh = inst
        owned.push(() => inst.dispose())
      }
      mesh.name = name + ' / ' + finish
      mesh.castShadow = true
      mesh.receiveShadow = true
      if (name.startsWith('Quay paving')) {
        mesh.castShadow = false
        mesh.layers.set(streetSurfaceLayer)
        mesh.renderOrder = 4
      }
      parent.add(mesh)
      owned.push(() => geo.dispose())
    }
    this.pieces.clear()
    return {
      dispose: () => {
        for (const release of owned) release()
        for (const material of materials.values()) releaseSurface(material)
      },
    }
  }
}
