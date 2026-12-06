import * as T from 'three'
import { bentBar, StreetModel } from './street-model'
import { Masonry, V } from './world-kit'

const cast = '#354442',
  shadow = '#293834',
  brass = '#b4976b',
  board = '#d7c4a4'
/** The side stands carry both the reclining back and the bent, returned armrest. */
export function makeBench() {
  const s = new StreetModel(),
    cross = [-0.8, 0.8]
  for (const u of cross) {
    for (const v of [-0.265, 0.232]) {
      s.block([u, 0.02, v], 0.143, 0.04, 0.145, 'metal', cast, 0.006)
      for (const b of [-0.045, 0.045])
        s.turned(
          [u + b, 0.037, v],
          [
            [0.014, 0],
            [0.015, 0.007],
            [0.011, 0.011],
            [0, 0.011],
          ],
          'metal',
          brass,
          6,
        )
    }
    s.add(
      bentBar(
        [
          [0.035, 0.228],
          [0.095, 0.232],
          [0.27, 0.174],
          [0.37, 0.139],
          [0.409, 0.095],
          [0.421, -0.06],
          [0.447, -0.178],
          [0.522, -0.22],
          [0.74, -0.264],
          [0.967, -0.308],
        ],
        0.052,
        0.046,
      ),
      'metal',
      cast,
      [u, 0, 0],
    )
    s.add(
      bentBar(
        [
          [0.036, -0.267],
          [0.11, -0.276],
          [0.224, -0.241],
          [0.315, -0.19],
          [0.409, -0.12],
        ],
        0.052,
        0.044,
      ),
      'metal',
      cast,
      [u, 0, 0],
    )
    s.add(
      bentBar(
        [
          [0.394, 0.134],
          [0.454, 0.162],
          [0.568, 0.179],
          [0.622, 0.171],
          [0.654, 0.144],
          [0.675, 0.098],
          [0.68, -0.047],
          [0.667, -0.124],
          [0.612, -0.207],
        ],
        0.044,
        0.038,
      ),
      'metal',
      cast,
      [u, 0, 0],
    )
    s.block(
      [u, 0.687, 0.015],
      0.061,
      0.027,
      0.247,
      'wood',
      board,
      0.008,
      [-0.035, 0, 0],
    )
  }
  const seats: [[number, number, number], ...Array<[number, number, number]>] =
    [
      [0.235, 0.445, -0.095],
      [0.13, 0.449, -0.015],
      [0.024, 0.45, 0.035],
      [-0.083, 0.455, 0.065],
      [-0.186, 0.467, 0.12],
    ]
  seats.forEach(([z, y, tilt], i) => {
    s.block(
      [0, y, z],
      2.24,
      0.047,
      0.094,
      'wood',
      ['#d6c1a0', '#d9c6a9', '#cdb99a'][i % 3],
      0.007,
      [tilt, 0, 0],
    )
    for (const x of cross)
      s.turned(
        [x, y + 0.022, z],
        [
          [0.008, 0],
          [0.009, 0.002],
          [0.006, 0.004],
          [0, 0.004],
        ],
        'metal',
        brass,
        8,
      )
  })
  for (let i = 0; i < 3; i++) {
    const y = 0.595 + i * 0.145,
      z = -0.219 - i * 0.029
    s.block(
      [0, y, z],
      2.24,
      0.113,
      0.042,
      'wood',
      i === 1 ? '#cdbc9c' : board,
      0.008,
      [-0.192, 0, 0],
    )
    for (const x of cross)
      s.rod(
        [x, y, z + 0.016],
        [x, y + 0.001, z + 0.029],
        0.009,
        'metal',
        brass,
        8,
      )
  }
  s.rod([-0.82, 0.297, -0.164], [0.82, 0.297, -0.164], 0.019, 'metal', shadow)
  return s
}

/** Cast standard, six-sided opaline lantern, ventilated spun cap and keeper ring. */
export function makeLamp() {
  const s = new StreetModel(),
    at: [number, number, number] = [0, 0, 0]
  s.block([0, 0.044, 0], 0.405, 0.088, 0.405, 'quarry', '#b7b5ab', 0.011)
  s.turned(
    at,
    [
      [0.164, 0.078],
      [0.165, 0.119],
      [0.144, 0.139],
      [0.143, 0.177],
      [0.119, 0.193],
      [0.115, 0.438],
      [0.103, 0.493],
      [0.091, 0.52],
      [0.092, 0.548],
      [0.075, 0.561],
      [0.069, 0.676],
      [0.059, 2.56],
      [0.074, 2.59],
      [0.079, 2.63],
      [0.073, 2.65],
      [0.073, 2.72],
      [0.105, 2.75],
    ],
    'metal',
    cast,
    16,
  )
  s.turned(
    at,
    [
      [0.111, 0.196],
      [0.122, 0.203],
      [0.122, 0.211],
      [0.114, 0.219],
    ],
    'metal',
    brass,
  )
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = Math.sin(a),
      z = Math.cos(a)
    s.rod(
      [x * 0.106, 0.228, z * 0.106],
      [x * 0.093, 0.454, z * 0.093],
      0.008,
      'metal',
      '#505c54',
      5,
    )
  }
  for (const x of [-0.125, 0.125])
    for (const z of [-0.125, 0.125])
      s.turned(
        [x, 0.081, z],
        [
          [0.018, 0],
          [0.019, 0.012],
          [0.014, 0.018],
          [0, 0.018],
        ],
        'metal',
        brass,
        6,
      )
  s.turned(
    at,
    [
      [0, 2.704],
      [0.104, 2.712],
      [0.124, 2.747],
      [0.156, 2.774],
      [0.206, 2.814],
      [0.213, 2.84],
      [0.194, 2.863],
      [0, 2.863],
    ],
    'metal',
    cast,
    12,
  )
  // Fluted milk glass is opaque. The modest daylight emission comes from its diffuser.
  const pts: T.Vector3[] = []
  for (const [r, y] of [
    [0.169, 2.845],
    [0.179, 2.905],
    [0.245, 3.21],
    [0.25, 3.278],
  ]) {
    for (let j = 0; j < 24; j++) {
      const a = (Math.PI * 2 * j) / 24,
        rr = r * (j % 2 ? 0.986 : 1.016)
      pts.push(new T.Vector3(Math.sin(a) * rr, y, Math.cos(a) * rr))
    }
  }
  const g = new T.BufferGeometry(),
    indices: number[] = []
  for (let row = 0; row < 3; row++)
    for (let j = 0; j < 24; j++) {
      const i = row * 24 + j,
        k = row * 24 + ((j + 1) % 24)
      indices.push(i, k, k + 24, i, k + 24, i + 24)
    }
  g.setFromPoints(pts)
  g.setIndex(indices)
  g.computeVertexNormals()
  s.add(g, 'opal', '#d9d6bd')
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3,
      x = Math.sin(a),
      z = Math.cos(a)
    s.rod(
      [x * 0.19, 2.842, z * 0.19],
      [x * 0.265, 3.28, z * 0.265],
      0.013,
      'metal',
      cast,
    )
  }
  s.turned(
    at,
    [
      [0.184, 2.842],
      [0.208, 2.847],
      [0.207, 2.862],
      [0.188, 2.869],
    ],
    'metal',
    brass,
    12,
  )
  s.turned(
    at,
    [
      [0.249, 3.249],
      [0.271, 3.25],
      [0.272, 3.277],
      [0.263, 3.283],
      [0.301, 3.305],
      [0.319, 3.315],
      [0.321, 3.334],
      [0.284, 3.347],
      [0.244, 3.382],
      [0.185, 3.434],
      [0.128, 3.479],
      [0.078, 3.501],
      [0.074, 3.529],
      [0.074, 3.583],
      [0.046, 3.594],
      [0.042, 3.622],
      [0.021, 3.643],
      [0, 3.645],
    ],
    'metal',
    cast,
    18,
  )
  s.turned(
    at,
    [
      [0.077, 3.522],
      [0.083, 3.529],
      [0.079, 3.54],
    ],
    'metal',
    brass,
  )
  const keeper = new T.TorusGeometry(0.039, 0.008, 6, 14)
  s.add(keeper, 'metal', brass, [0, 3.671, 0], [0, 0.35, 0])
  return s
}

type RailEnd = { x: number; z: number; y: number }
/** Quay panel with a continuous rake. Joined panels share the first post. */
export function guard(
  m: Masonry,
  a: RailEnd,
  b: RailEnd,
  floor: (x: number, z: number) => number,
  sharedStart = false,
) {
  const length = Math.hypot(a.x - b.x, a.z - b.z),
    panels = Math.max(1, Math.round(length / 1.45))
  const at = (t: number, h: number) =>
    V(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t + h, a.z + (b.z - a.z) * t)
  const fit = (
    t: number,
    h: number,
    u: number,
    k: number,
    r: number,
    c: string,
  ) => m.beam(at(t, h), at(u, k), r, c)
  fit(0, 0.989, 1, 0.989, 0.058, brass)
  fit(0, 0.824, 1, 0.824, 0.035, cast)
  fit(0, 0.244, 1, 0.244, 0.036, cast)
  const alongX = Math.abs(b.x - a.x) > Math.abs(b.z - a.z)
  for (let i = 0; i <= panels; i++) {
    if (i !== 0 || !sharedStart) {
      const pt = at(i / panels, 0),
        foot = floor(pt.x, pt.z),
        top = pt.y + 0.991,
        h = top - foot
      m.box(pt.x, foot + 0.023, pt.z, 0.146, 0.046, 0.146, '#485653', 0, 'metal')
      m.add(
        'tapered',
        cast,
        pt.x,
        foot + 0.091,
        pt.z,
        0.102,
        0.112,
        0.102,
        0,
        0,
        0,
        'metal',
      )
      m.add(
        'column',
        cast,
        pt.x,
        foot + 0.143 + (h - 0.143) / 2,
        pt.z,
        0.055,
        h - 0.143,
        0.055,
        0,
        0,
        0,
        'metal',
      )
      m.add(
        'column',
        brass,
        pt.x,
        top - 0.052,
        pt.z,
        0.087,
        0.049,
        0.087,
        0,
        0,
        0,
        'metal',
      )
    }
    if (i === panels) continue
    const mid = (i + 0.5) / panels
    for (const v of [0.22, 0.5, 0.78]) {
      const u = (i + v) / panels
      fit(u, 0.249, u, 0.824, 0.023, cast)
    }
    // A pressed fan sits beneath the upper rail, riveted at the shoulder and centre.
    fit((i + 0.14) / panels, 0.822, mid, 0.486, 0.025, cast)
    fit(mid, 0.486, (i + 0.86) / panels, 0.822, 0.025, cast)
    const hub = at(mid, 0.493)
    m.box(
      hub.x,
      hub.y,
      hub.z,
      alongX ? 0.062 : 0.032,
      0.062,
      alongX ? 0.032 : 0.062,
      brass,
      0,
      'metal',
    )
  }
}
