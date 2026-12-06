import * as T from 'three'
import { ballRadius } from './level'

/** Twelve dark pentagons and twenty pale hexagons cut from an icosahedron. */
export function createFootball() {
  const seed = new T.IcosahedronGeometry(1, 0),
    p = seed.attributes.position,
    points: T.Vector3[] = [],
    faces: number[][] = []
  for (let i = 0; i < p.count; i += 3) {
    const ids: number[] = []
    for (let j = 0; j < 3; j++) {
      const v = new T.Vector3().fromBufferAttribute(p, i + j)
      let ix = points.findIndex((q) => q.distanceToSquared(v) < 1e-8)
      if (ix < 0) {
        ix = points.length
        points.push(v)
      }
      ids.push(ix)
    }
    faces.push(ids)
  }
  seed.dispose()
  const pos: number[] = [],
    colors: number[] = [],
    point = (a: number, b: number) =>
      points[a]
        .clone()
        .lerp(points[b], 1 / 3)
        .normalize()
        .multiplyScalar(ballRadius)
  function face(vertices: T.Vector3[], color: T.Color) {
    const center = vertices
      .reduce((s, v) => s.add(v), new T.Vector3())
      .divideScalar(vertices.length)
    center.normalize().multiplyScalar(ballRadius)
    const inner = vertices.map((v) =>
      v.clone().lerp(center, 0.028).normalize().multiplyScalar(ballRadius),
    )
    const edge = vertices.map((v) => v.clone().multiplyScalar(0.991))
    function triangle(a: T.Vector3, b: T.Vector3, c: T.Vector3, col: T.Color) {
      const normal = b.clone().sub(a).cross(c.clone().sub(a))
      for (const v of normal.dot(a) > 0 ? [a, b, c] : [a, c, b]) {
        pos.push(v.x, v.y, v.z)
        colors.push(col.r, col.g, col.b)
      }
    }
    const seam = color.clone().multiplyScalar(0.53)
    for (let i = 0; i < vertices.length; i++) {
      const j = (i + 1) % vertices.length
      triangle(center, inner[i], inner[j], color)
      triangle(inner[i], edge[i], edge[j], seam)
      triangle(inner[i], edge[j], inner[j], seam)
    }
  }
  for (const [a, b, c] of faces)
    face(
      [
        point(a, b),
        point(b, a),
        point(b, c),
        point(c, b),
        point(c, a),
        point(a, c),
      ],
      new T.Color('#c4c3af'),
    )
  points.forEach((axis, i) => {
    const neighbors = [
      ...new Set(
        faces
          .filter((f) => f.includes(i))
          .flat()
          .filter((j) => j !== i),
      ),
    ]
    const basis = point(i, neighbors[0]).projectOnPlane(axis).normalize()
    const up = new T.Vector3().crossVectors(axis, basis)
    const vs = neighbors
      .map((j) => point(i, j))
      .sort(
        (a, b) =>
          Math.atan2(a.dot(up), a.dot(basis)) -
          Math.atan2(b.dot(up), b.dot(basis)),
      )
    face(vs, new T.Color(i % 4 === 0 ? '#675d51' : '#393d3c'))
  })
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  g.setAttribute(
    'normal',
    new T.Float32BufferAttribute(
      pos.map((v) => v / ballRadius),
      3,
    ),
  )
  const m = new T.Mesh(
    g,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.88 }),
  )
  m.castShadow = m.receiveShadow = true
  return m
}
