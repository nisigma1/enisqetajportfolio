import * as T from 'three'
import { localPoint } from './level'
import { VenueKit, trim, bronze, casement, buildShell, desk } from './venue-kit'
import type { VenueMotion } from './observatory'
import { projects } from '../content'

/** A sawtooth gable with a solid tympanum, slates and projecting eaves. */
export function gable(
  k: VenueKit,
  x: number,
  y: number,
  z: number,
  w: number,
  rise: number,
  depth: number,
  wall: string,
  roof: string,
) {
  const shape = new T.Shape()
  shape.moveTo(-w / 2, 0)
  shape.lineTo(w / 2, 0)
  shape.lineTo(0, rise)
  shape.closePath()
  const g = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: false })
  k.ge(g, wall, [x, y, z - depth], [1, 1, 1], [0, 0, 0], 'plaster')
  g.dispose()
  const pitch = Math.atan2(rise, w / 2),
    len = Math.hypot(rise, w / 2)
  for (const s of [-1, 1]) {
    k.box(
      x + (s * w) / 4,
      y + rise / 2 + 0.07,
      z - depth / 2,
      len + 0.19,
      0.14,
      depth + 0.42,
      roof,
      [0, 0, -s * pitch],
      'slate',
    )
    for (let i = 1; i <= 3; i++) {
      k.box(
        x + (s * w * (1 - i / 4)) / 2,
        y + (rise * i) / 4 + 0.155,
        z - depth / 2,
        0.044,
        0.035,
        depth + 0.39,
        '#6e7779',
        [0, 0, -s * pitch],
      )
    }
  }
  k.box(x, y + rise + 0.12, z - depth / 2, 0.15, 0.13, depth + 0.5, roof)
}
export function buildTownhouse(k: VenueKit): VenueMotion {
  const w = 7.45,
    d = 4.59,
    wall = '#d0c9b4',
    roof = '#b3b6b3',
    base = '#aaa99b'
  // The oriel has a timber frame, three glazed elevations and a flashing
  // return to the wall. Leave a shadowed interior behind the narrow mullions.
  const bayX = -2.51, frontGlass = .71, bayZ = .38, bayWidth = 1.67
  const frame = '#515c50', lead = '#716d5e', panes = '#a9b8ad'
  k.box(bayX, 2.92, bayZ, bayWidth + .16, .155, .82, '#aaa18d', [0,0,0], 'quarry')
  k.box(bayX, 2.99, bayZ, bayWidth + .07, .045, .77, '#d0c6b1', [0,0,0], 'stone')
  k.box(bayX, 3.45, .12, bayWidth - .16, .86, .09, '#465146', [0,0,0], 'wood')
  for (const side of [-1, 1]) {
    const edge = bayX + side * (bayWidth / 2 - .048)
    k.rod([edge,2.42,.08],[edge,2.86,.66],.055,frame,'metal',6)
    k.box(edge, 3.45, .43, .026, .79, .53, panes, [0,0,0], 'glass')
    k.box(edge, 3.45, .143, .083, .94, .066, frame, [0,0,0], 'wood')
    for (const y of [3.03, 3.53, 3.88])
      k.box(edge, y, .425, .071, .045, .61, frame, [0,0,0], 'wood')
  }
  k.box(bayX,3.45,frontGlass,bayWidth - .13,.82,.023,panes,[0,0,0],'glass')
  for (const offset of [-.5,-.1667,.1667,.5])
    k.box(bayX+offset*(bayWidth-.04),3.45,frontGlass,.065,.94,.083,frame,[0,0,0],'wood')
  for (const y of [3.01,3.54,3.89])
    k.box(bayX,y,frontGlass,bayWidth+.059,.049,.089,frame,[0,0,0],'wood')
  k.box(bayX,3.99,bayZ,bayWidth+.17,.086,.82,lead,[-.15,0,0],'metal')
  k.box(bayX,4.045,.025,bayWidth+.08,.075,.08,'#8b8371',[0,0,0],'metal')
  buildShell(k, w, d, 3.29, wall, base)
  // A pair of differently proportioned town houses frames a recessed moving entrance.
  for (const side of [-1, 1]) {
    const x = side * 2.62,
      front = side > 0 ? 0.34 : 0.02,
      ww = side < 0 ? 2.24 : 2.35
    const HH = side < 0 ? 4.39 : 4.91,
      cream = side < 0 ? '#d6d9c7' : '#ebd1b3'
    k.wall(x, HH / 2, front - 0.14, ww, HH, 0.32, cream)
    k.collider(x, front - 0.14, ww, 0.33, 0, HH)
    for (const edge of [-1, 1])
      k.wall(
        x + (edge * (ww - 0.18)) / 2,
        (HH + 3.27) / 2,
        front - d / 2,
        0.18,
        HH - 3.27,
        d,
        cream,
      )
    k.wall(x, (HH + 3.27) / 2, front - d, ww, HH - 3.27, 0.18, cream)
    k.box(x, 3.31, front - d / 2, ww, 0.1, d, '#c9c3ad', [0, 0, 0], 'wood')
    gable(k, x, HH, front, ww + 0.15, 0.75, d + 0.18, cream, roof)
    // The exposed roof edge feeds a dressed dropper clear of the window bay.
    const eave = x + side * (ww / 2 + .14), gutter = '#6b7776'
    k.box(eave, HH + .035, front - (d + .13) / 2, .098, .079, d + .48, gutter, [0, 0, 0], 'metal')
    k.box(eave + side * .04, HH + .078, front - (d + .13) / 2,
      .023, .039, d + .47, '#848c86', [0, 0, 0], 'metal')
    const pipeX = x + side * (ww / 2 - .12), pipeZ = front + .116
    k.rod([eave, HH + .01, front + .08], [pipeX, HH - .22, pipeZ], .052, gutter, 'metal', 8)
    k.rod([pipeX, HH - .22, pipeZ], [pipeX, .26, pipeZ], .049, gutter, 'metal', 8)
    for (const y of [.67, 1.78, 3.02])
      k.box(pipeX, y, pipeZ, .085, .027, .096, '#a2a297', [0, 0, 0], 'metal')
    k.box(x, .133, front + .032, ww - .03, .25, .1, '#9e9a8b', [0, 0, 0], 'quarry')
    k.box(x, .264, front + .031, ww + .01, .037, .138, '#c2bbaa', [0, 0, 0], 'stone')
    for (const yy of side < 0 ? [1.44] : [1.44, HH - 1.04]) {
      casement(
        k,
        x,
        yy,
        front + 0.04,
        1.11,
        1.08,
        side < 0 ? '#ffd08b' : '#f6ba81',
      )
      for (const ss of [-1, 1]) {
        k.box(
          x + ss * 0.75,
          yy,
          front + 0.12,
          0.23,
          1.15,
          0.09,
          '#a1ab96',
          [0, 0, 0],
          'wood',
        )
        for (let i = 0; i < 5; i++)
          k.box(
            x + ss * 0.75,
            yy - 0.4 + i * 0.2,
            front + 0.173,
            0.195,
            0.027,
            0.013,
            '#a5ad98',
            [-0.25, 0, 0],
            'wood',
          )
      }
    }
    k.box(x, 2.39, front + 0.024, ww + 0.025, 0.092, 0.107, trim, [0, 0, 0], 'stone')
    for (let j = 0; j < 4; j++) {
      k.box(
        x + side * (ww / 2 - 0.13),
        0.39 + j * 0.44,
        front + 0.003,
        j % 2 ? .27 : .21,
        0.24,
        0.075,
        j % 2 ? '#a09583' : '#b0a694',
        [0, 0, 0],
        'stone',
      )
    }
    for (const zz of [-1.18, -3.4])
      casement(k, side * (w / 2 + 0.13), 1.54, zz, 1.03, 1.29, '#f3bc79', side)
  }
  const archR = 1.53
  // Radially cut voussoirs expose an actual arch intrados and deep stone reveals.
  const blocks = 17
  for (let i = 0; i < blocks; i++) {
    const a = (i * Math.PI) / blocks + 0.004,
      b = ((i + 1) * Math.PI) / blocks - 0.004
    const outer = archR + (i === 8 ? 0.29 : 0.235),
      shape = new T.Shape()
    shape.moveTo(archR * Math.cos(a), archR * Math.sin(a))
    shape.lineTo(outer * Math.cos(a), outer * Math.sin(a))
    shape.absarc(0, 0, outer, a, b, false)
    shape.lineTo(archR * Math.cos(b), archR * Math.sin(b))
    shape.absarc(0, 0, archR, b, a, true)
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape, {
      depth: 0.29,
      bevelEnabled: false,
      curveSegments: 8,
    })
    k.ge(
      g,
      i % 3 ? '#ded9c8' : '#cec8b6',
      [0, 1.94, -0.14],
      [1, 1, 1],
      [0, 0, 0],
      'stone',
    )
    g.dispose()
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 5; j++)
      k.box(side * archR, 0.224 + 0.388 * j, 0.02, 0.29, 0.377, 0.31, j % 2 ? '#cfbf9f' : '#d9cdb8', [0, 0, 0], 'stone')
    k.box(side * archR, 0.27, 0.04, 0.42, 0.42, 0.43, base, [0, 0, 0], 'stone')
    k.box(side * archR, 1.932, 0.026, 0.37, 0.082, 0.36, '#967e60', [0, 0, 0], 'metal')
  }
  k.box(0, 3.92, 0.01, 3.16, 0.43, 0.24, '#5f665a', [0, 0, 0], 'metal')
  k.sign(0, 3.92, 0.139, 3.04, 0.33, 'BLEJE PRONËN', '#48564c', '#ece5d2')
  k.box(0, .026, -.16, 3.02, .038, .48, '#b8b29f', [0, 0, 0], 'quarry')
  for (const z of [-.231, -.168])
    k.box(0, .047, z, 2.94, .004, .018, '#857c68', [0, 0, 0], 'metal')
  // Glazed pocket doors slide behind the front walls when the visitor approaches.
  const doors = [-1, 1].map((s) => {
    const group = k.dynamic(() => {
      k.box(0, 0.39, 0, 1.42, 0.72, 0.09, '#8b9b87', [0, 0, 0], 'wood')
      for (const edge of [-1, 1])
        k.box(
          edge * 0.671,
          1.44,
          0,
          0.078,
          1.5,
          0.107,
          '#56655b',
          [0, 0, 0],
          'metal',
        )
      for (const yy of [0.755, 1.61, 2.15])
        k.box(0, yy, 0, 1.42, 0.062, 0.108, '#56655b', [0, 0, 0], 'metal')
      k.box(0, 1.45, 0, 1.275, 1.39, 0.016, '#b9c8bc', [0, 0, 0], 'glass')
      k.box(-s * 0.55, 0.99, 0.098, 0.04, 0.28, 0.073, bronze)
    })
    group.position.set(s * 0.72, 0, -0.2)
    const bounds = k.collider(s * 0.72, -0.2, 1.42, 0.15, 0, 2.23)
    bounds.enabled = true
    bounds.opensOnApproach = true
    return { s, group, bounds }
  })
  // Survey drawings, brass rails, and a section model that rises on its plinth.
  k.screen(
    -0.48,
    1.79,
    -d + 0.14,
    3.23,
    2.02,
    projects.find((p) => p.id === 'bleje-pronen')!.image,
  )
  desk(k, '#78897c', '#bad3a2')
  k.box(2.44, 0.53, -2.91, 1.46, 1.02, 1.02, '#6f7f74')
  k.collider(2.44, -2.91, 1.48, 1.04, 0, 1.94)
  k.box(2.44, 1.07, -2.91, 1.65, 0.13, 1.2, trim)
  k.sign(
    2.44,
    0.78,
    -2.387,
    1.22,
    0.23,
    'MASSING STUDY • DEMO',
    '#43594f',
    '#f5dbb3',
  )
  const model = k.dynamic(() => {
    const blocks = [
      [-0.52, 0.11, 0.31, 0.51, 0.28],
      [-0.03, -0.15, 0.38, 0.77, 0.32],
      [0.43, 0.12, 0.33, 0.59, 0.38],
      [-0.03, 0.24, 0.26, 0.27, 0.23],
    ]
    for (const [x, z, ww, hh, dd] of blocks) {
      k.box(x, hh / 2, z, ww, hh, dd, '#d2d9bd')
      for (let i = 1; i <= 3; i++)
        k.box(
          x,
          (hh * i) / 4,
          z + dd / 2 + 0.005,
          ww * 0.74,
          0.021,
          0.012,
          '#8e9f8a',
        )
    }
  })
  model.position.set(2.44, 1.15, -2.92)
  let opening = 0
  return (_t, dt, p, reduced, a) => {
    const local = localPoint(0, 0, -k.yaw, p.x - k.x, p.z - k.z)
    const nearby = Math.abs(local.x) < 2.1 && local.z < 3.8 && local.z > -6.0
    opening = reduced
      ? Number(nearby)
      : T.MathUtils.damp(opening, Number(nearby), 6, Math.min(dt, 0.1))
    for (const { group, s, bounds } of doors) {
      group.position.x = s * (0.72 + 1.46 * opening)
      const wp = localPoint(k.x, k.z, k.yaw, group.position.x, -0.2)
      bounds.x = wp.x
      bounds.z = wp.z
    }
    model.scale.y = 0.25 + a * 1.18
  }
}
