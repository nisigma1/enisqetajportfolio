import * as T from 'three'
import { paintedPlaster, surfaceMaterial, releaseSurface } from './surfaces'

export function seeded(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
/** Box UVs in surfaceMaterial are measured in metres on each face, even on scaled copies. */
function metricBox() {
  const box = new T.BoxGeometry(1, 1, 1)
  const normals = box.attributes.normal
  const tangents = new Float32Array(normals.count * 4)
  for (let i = 0; i < normals.count; i++) {
    const x = normals.getX(i), y = normals.getY(i), z = normals.getZ(i)
    const side = Math.abs(x) > 0.5
    tangents.set([side ? 0 : 1, 0, side ? -1 : 0, Math.sign(x || y || z)], 4 * i)
  }
  box.setAttribute('tangent', new T.BufferAttribute(tangents, 4))
  return box
}
function gableEnd(apex = 0) {
  const profile = new T.Shape()
  profile.moveTo(-0.5, -0.5)
  profile.lineTo(0.5, -0.5)
  profile.lineTo(apex, 0.5)
  profile.closePath()
  const g = new T.ExtrudeGeometry(profile, { depth: 1, bevelEnabled: false })
  g.translate(0, 0, -0.5)
  g.rotateY(Math.PI / 2)
  return g
}

function pitchedStone(topRadius: number) {
  const source = new T.CylinderGeometry(topRadius, Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4)
  const stone = source.toNonIndexed()
  source.dispose()
  // Flat faces keep the metric projection on one plane across each hip.
  stone.computeVertexNormals()
  return stone
}
/** A single instanced draw per primitive and surface finish. */
export class Masonry {
  group = new T.Group()
  readonly shapes = {
    box: metricBox(),
    gable: gableEnd(),
    offsetGable: gableEnd(.019),
    tapered: new T.CylinderGeometry(0.4, 0.5, 1, 8),
    round: new T.CylinderGeometry(0.5, 0.5, 1, 12),
    column: new T.CylinderGeometry(0.5, 0.5, 1, 8),
    cone: new T.ConeGeometry(0.5, 1, 8),
    pyramid: pitchedStone(0),
    coping: pitchedStone(.30),
    orb: new T.IcosahedronGeometry(0.5, 1),
    leaf: new T.IcosahedronGeometry(0.5, 0),
    ball: new T.SphereGeometry(0.5, 12, 8),
    rim: new T.TorusGeometry(0.5, 0.035, 6, 24),
  }
  readonly finishes = {
    matte: surfaceMaterial('stone'),
    plaster: surfaceMaterial('plaster'),
    painted: paintedPlaster(),
    wood: surfaceMaterial('wood'),
    quarry: surfaceMaterial('quarry'),
    metal: surfaceMaterial('metal'),
    slate: surfaceMaterial('slate'),
    glass: surfaceMaterial('glass'),
    bark: surfaceMaterial('bark'),
    neutral: new T.MeshStandardMaterial({ roughness: 0.91 }),
  }
  private batches = new Map<string, { matrix: T.Matrix4; color: T.Color }[]>()
  private meshes: T.InstancedMesh[] = []
  private layer = 0
  private occlusion = new T.MeshBasicMaterial({ colorWrite: false })
  private temp = new T.Object3D()
  inLayer<TValue>(layer: number, build: () => TValue): TValue {
    const previous = this.layer
    this.layer = layer
    try {
      return build()
    } finally {
      this.layer = previous
    }
  }
  add(
    shape: keyof Masonry['shapes'],
    tone: string | number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    ry = 0,
    rz = 0,
    rx = 0,
    finish: keyof Masonry['finishes'] = 'matte',
  ) {
    const o = this.temp
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(rx, ry, rz, 'YXZ')
    o.updateMatrix()
    this.insert(shape, finish, tone, o.matrix)
  }
  private insert(
    shape: keyof Masonry['shapes'],
    finish: keyof Masonry['finishes'],
    color: string | number,
    m: T.Matrix4,
  ) {
    const key = shape + '|' + finish + '|' + this.layer
    if (!this.batches.has(key)) this.batches.set(key, [])
    this.batches
      .get(key)!
      .push({ matrix: m.clone(), color: new T.Color(color) })
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string | number,
    yaw = 0,
    finish: keyof Masonry['finishes'] = 'matte',
  ) {
    this.add('box', c, x, y, z, w, h, d, yaw, 0, 0, finish)
  }
  beam(
    a: T.Vector3,
    b: T.Vector3,
    r: number,
    c: string | number,
    kind: 'box' | 'column' = 'column',
    finish: keyof Masonry['finishes'] = 'metal',
  ) {
    const v = b.clone().sub(a),
      o = this.temp
    o.position.copy(a).lerp(b, 0.5)
    o.quaternion.setFromUnitVectors(
      new T.Vector3(0, 1, 0),
      v.clone().normalize(),
    )
    o.scale.set(r, v.length(), r)
    o.updateMatrix()
    this.insert(kind, finish, c, o.matrix)
  }
  finish() {
    for (const [key, data] of this.batches) {
      const [shape, finish, layer] = key.split('|')
      const g = this.shapes[shape as keyof Masonry['shapes']],
        m = this.finishes[finish as keyof Masonry['finishes']]
      // A few large opaque wall and roof surfaces reject hidden fragments before
      // the street's normal maps, reflection samples and PCF are evaluated.
      if ((shape === 'box' || shape === 'gable' || shape === 'offsetGable' || shape === 'pyramid') && finish !== 'glass') {
        const large = data.filter(({ matrix }) => {
          const e = matrix.elements
          const x = Math.hypot(e[0], e[1], e[2]), y = Math.hypot(e[4], e[5], e[6]), z = Math.hypot(e[8], e[9], e[10])
          return Math.max(x * y, y * z, x * z) > 9
        })
        if (large.length) {
          const depth = new T.InstancedMesh(g, this.occlusion, large.length)
          large.forEach((item, i) => depth.setMatrixAt(i, item.matrix))
          depth.renderOrder = -10
          depth.layers.set(Number(layer))
          depth.name = 'Opaque building depth'
          this.group.add(depth)
          this.meshes.push(depth)
        }
      }
      // A single world-sized instance bound submits every distant window and
      // roof on every draw. Split only populated opaque batches into cells.
      const cells = new Map<string, typeof data>()
      for (const item of data) {
        const { elements } = item.matrix
        const key = data.length < 112 || finish === 'glass' ? '' :
          Math.floor(elements[12] / 16) + ':' + Math.floor(elements[14] / 16)
        let cell = cells.get(key)
        if (!cell) cells.set(key, cell = [])
        cell.push(item)
      }
      for (const cell of cells.values()) {
        const mesh = new T.InstancedMesh(g, m, cell.length)
        mesh.layers.set(Number(layer))
        cell.forEach((item, i) => {
          mesh.setMatrixAt(i, item.matrix)
          mesh.setColorAt(i, item.color)
        })
        mesh.castShadow = finish !== 'glass'
        mesh.receiveShadow = finish !== 'glass'
        mesh.computeBoundingSphere()
        this.group.add(mesh)
        this.meshes.push(mesh)
      }
    }
    this.batches.clear()
  }
  dispose() {
    this.meshes.forEach((m) => m.dispose())
    this.occlusion.dispose()
    Object.values(this.shapes).forEach((g) => g.dispose())
    Object.values(this.finishes).forEach(releaseSurface)
  }
}
export function glowTexture() {
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const ctx = c.getContext('2d')!
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.24, 'rgba(255,255,255,.68)')
  grad.addColorStop(0.53, 'rgba(255,255,255,.25)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 128, 128)
  return new T.CanvasTexture(c)
}
export const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z)
