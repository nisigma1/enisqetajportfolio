import * as T from 'three'
import { VenueKit, iron, lamp, casement } from './venue-kit'
import type { VenueMotion } from './observatory'
import { projects } from '../content'

function burger(k: VenueKit, x: number, y: number, z: number, scale: number) {
  const cyl = (
    yy: number,
    rt: number,
    rb: number,
    hh: number,
    color: string,
    n = 20,
  ) =>
    k.cylinder(
      x,
      y + yy * scale,
      z,
      rt * scale,
      rb * scale,
      hh * scale,
      color,
      n,
      'paint',
    )
  cyl(0.11, 0.67, 0.58, 0.22, '#d4934e')
  cyl(0.24, 0.69, 0.65, 0.095, '#704537')
  cyl(0.34, 0.66, 0.69, 0.1, '#933f30')
  for (let j = 0; j < 10; j++) {
    const t = (j * Math.PI) / 5
    k.ball(
      x + Math.cos(t) * 0.53 * scale,
      y + 0.42 * scale,
      z + Math.sin(t) * 0.53 * scale,
      0.21 * scale,
      '#8b9c57',
      [1, 0.37, 1],
    )
  }
  const crust = new T.SphereGeometry(
    0.68,
    22,
    8,
    0,
    Math.PI * 2,
    0,
    Math.PI / 2,
  )
  k.ge(crust, '#e7a856', [x, y + 0.43 * scale, z], [scale, 0.58 * scale, scale])
  crust.dispose()
  for (let j = 0; j < 14; j++) {
    const a = j * 2.39996,
      rr = 0.23 + (0.35 * (j % 4)) / 3
    const xx = rr * Math.cos(a),
      zz = rr * Math.sin(a)
    const yy = 0.43 + 0.58 * Math.sqrt(0.68 * 0.68 - xx * xx - zz * zz)
    k.ball(
      x + xx * scale,
      y + yy * scale,
      z + zz * scale,
      0.042 * scale,
      '#f3d59e',
      [0.64, 0.37, 1.48],
    )
  }
}

export function buildKiosk(k: VenueKit): VenueMotion {
  const w = 5.14,
    d = 3.15,
    h = 2.62,
    cream = '#e1dcca',
    green = '#475b50',
    dark = '#4c514d'
  k.box(
    0,
    -0.03,
    -d / 2,
    w + 0.2,
    0.14,
    d + 0.24,
    '#c9c1ac',
    [0, 0, 0],
    'stone',
  )
  k.wall(0, h / 2, -d, w, h, 0.23, cream)
  k.collider(0, -d, w, 0.23, 0, h)
  for (const side of [-1, 1]) {
    k.wall((side * w) / 2, h / 2, -d / 2, 0.22, h, d, '#dcd5bd')
    k.collider((side * w) / 2, -d / 2, 0.22, d, 0, h)
    casement(k, side * (w / 2 + 0.12), 1.63, -1.63, 1.67, 1.12, undefined, side)
    k.box(
      (side * w) / 2,
      0.17,
      -d / 2,
      0.25,
      0.3,
      d,
      '#99998a',
      [0, 0, 0],
      'stone',
    )
  }
  k.box(
    0,
    h + 0.065,
    -d / 2,
    w + 0.29,
    0.14,
    d + 0.32,
    '#8b8d83',
    [0, 0, 0],
    'metal',
  )
  k.collider(0, -d / 2, w + 0.29, d + 0.32, h, h + 0.19, 0, true)
  // Riveted fascia, two enamel signs and a retractable woven-canvas awning.
  k.box(0, 2.86, -0.11, w + 0.12, 0.51, 0.23, green, [0, 0, 0], 'metal')
  for (const y of [2.66, 3.065])
    k.box(0, y, 0.017, w + 0.15, 0.019, 0.031, '#b69b71', [0, 0, 0], 'metal')
  for (const side of [-1, 1])
    k.box(side * (w / 2 + 0.037), 2.86, 0.018, 0.023, 0.41, 0.032, '#b69b71', [0, 0, 0], 'metal')
  k.sign(
    0,
    2.86,
    0.013,
    w - 0.16,
    0.43,
    'FAST FOOD FRIENDS',
    '#344e42',
    '#f0ead5',
  )
  const awningWidth = w + 0.2,
    stripes = 17,
    sw = awningWidth / stripes
  for (let i = 0; i < stripes; i++) {
    const x = -awningWidth / 2 + sw * (i + 0.5),
      color = i % 2 ? '#ddd6c1' : '#738274'
    k.box(x, 2.42, 0.47, sw, 0.024, 1.1, color, [0.21, 0, 0])
    k.box(x, 2.225, 1.005, sw, 0.15, 0.019, color)
    k.box(
      x - sw / 2 + 0.008,
      2.432,
      0.47,
      0.013,
      0.008,
      1.1,
      '#abae99',
      [0.21, 0, 0],
    )
  }
  for (const side of [-1, 1]) {
    const x = side * (w / 2 - 0.09)
    k.box(x, 1.31, -0.09, 0.1, 2.58, 0.12, green, [0, 0, 0], 'metal')
    k.rod([x, 1.92, -0.09], [x, 2.2, 0.98], 0.019, '#90948a')
    k.rod([x, 2.43, 0.02], [x, 2.2, 0.98], 0.015, '#8c9186')
  }
  k.rod([-w / 2, 2.22, 0.995], [w / 2, 2.22, 0.995], 0.023, '#9b9d8e')
  // Contemporary kitchen roof ventilator with louvres, neck flashing and rain cowl.
  k.box(-1.1, 2.81, -2.1, 0.96, 0.19, 0.74, '#777e77', [0, 0, 0], 'metal')
  k.box(-1.1, 3.05, -2.1, 0.77, 0.42, 0.55, '#999e95', [0, 0, 0], 'metal')
  for (let i = 0; i < 7; i++)
    k.box(
      -1.1,
      2.9 + i * 0.044,
      -1.808,
      0.68,
      0.018,
      0.068,
      '#5e665e',
      [0.29, 0, 0],
      'metal',
    )
  k.cylinder(-1.72, 2.98, -2.53, 0.098, 0.123, 0.5, '#959b94', 20)
  k.cylinder(-1.72, 3.251, -2.53, 0.18, 0.18, 0.054, '#838a84', 24)
  // Scalloped canvas valance finishes the projecting service awning.
  const scallop = new T.CylinderGeometry(1, 1, 1, 8, 1, false, -Math.PI / 2, Math.PI)
  for (let i = 0; i < stripes; i++) {
    const x = -awningWidth / 2 + sw * (i + .5)
    k.ge(scallop, i % 2 ? '#ddd6c1' : '#738274', [x, 2.15, 1.005],
      [sw * .5, .019, sw * .46], [Math.PI / 2, 0, 0])
  }
  scallop.dispose()
  // The counter occupies the left two-thirds; the glazed entrance opens on the right.
  const counterX = -0.65,
    cw = 3.67
  k.box(counterX, 0.51, -0.12, cw, 1.0, 0.48, '#8f998c', [0, 0, 0], 'plaster')
  // Square-faced enamel cladding, staggered at half a panel above a
  // recessed graphite kickplate. The body and active collider stay in place.
  const columns = 12
  for (let row = 0; row < 4; row++) {
    const modules = row % 2 ? columns + 1 : columns
    const step = cw / columns
    for (let i = 0; i < modules; i++) {
      const left = Math.max(0,(i - (row % 2) * .5) * step)
      const right = Math.min(cw,(i + 1 - (row % 2) * .5) * step)
      k.box(counterX - cw/2 + (left+right)/2,.229 + row*.215,.134,
        right-left-.007,.206,.024,
        ['#9da893','#adb69f','#a3ad98'][(i + 2*row) % 3],[0,0,0],'metal')
    }
  }
  k.box(counterX,.084,.135,cw,.112,.031,'#4d554e',[0,0,0],'metal')
  for (const x of [counterX-cw*.5,counterX+cw*.5]) {
    k.box(x,.54,.154,.047,.92,.038,'#68756c',[0,0,0],'metal')
  }
  k.box(
    counterX,
    1.046,
    -0.04,
    cw + 0.08,
    0.069,
    0.73,
    '#c5c4b5',
    [0, 0, 0],
    'metal',
  )
  k.collider(counterX, -0.1, cw + 0.07, 0.72, 0, 1.09)
  // A shadow gap and a rolled edge tie the service top into its stainless cabinet.
  k.box(counterX, 1.001, .282, cw - .02, .018, .048, '#515c56', [0, 0, 0], 'metal')
  k.box(counterX, 1.052, .327, cw + .04, .027, .026, '#d1d0c5', [0, 0, 0], 'metal')
  k.box(1.23, 1.3, -0.07, 0.093, 2.57, 0.16, green, [0, 0, 0], 'metal')
  k.collider(1.23, -0.07, 0.093, 0.16, 0, 2.57)
  k.box(2.35, 1.14, -0.53, 0.035, 2.22, 0.88, '#bdc6bd', [0, 0, 0], 'glass')
  for (const edge of [-1, 1]) {
    k.box(
      2.35,
      1.14,
      -0.53 + edge * 0.44,
      0.067,
      2.24,
      0.052,
      green,
      [0, 0, 0],
      'metal',
    )
    k.box(
      2.35,
      1.14 + edge * 1.1,
      -0.53,
      0.067,
      0.056,
      0.92,
      green,
      [0, 0, 0],
      'metal',
    )
  }
  k.collider(2.35, -0.53, 0.083, 0.92, 0, 2.27)
  k.rod([2.28, 0.88, -0.9], [2.28, 1.18, -0.9], 0.013, '#a1a59c')
  k.box(1.88, 0.025, -0.05, 1.21, 0.05, 0.36, '#bcb9a9', [0, 0, 0], 'stone')
  // A compact extractor hood and its grease-filter ribs read through the hatch.
  k.box(-1.16,2.35,-2.40,2.17,.17,.88,'#9fa9a0',[0,0,0],'metal')
  k.box(-1.16,2.258,-2.16,2.19,.058,.48,'#657069',[0,0,0],'metal')
  k.box(-1.14,2.306,-1.948,2.15,.076,.055,'#b9c2b7',[0,0,0],'metal')
  for (let i = 0; i < 10; i++)
    k.box(-2.065 + i * .206,2.22,-2.17,.029,.028,.38,'#a3a99e',[0,0,0],'metal')
  // Refrigerated display cabinet with a pitched glass front, shelves and small trays.
  k.box(-1.43, 1.14, -0.16, 1.56, 0.13, 0.65, '#a8aba1', [0, 0, 0], 'metal')
  k.box(-1.43, 1.4, 0.113, 1.54, 0.43, 0.013, '#cbdbd5', [-0.18, 0, 0], 'glass')
  k.box(-1.43, 1.61, -0.17, 1.56, 0.017, 0.62, '#c3d2d0', [0, 0, 0], 'glass')
  for (const x of [-2.2, -0.66]) {
    k.box(x, 1.4, -0.16, 0.014, 0.42, 0.61, '#c8d5d1', [0, 0, 0], 'glass')
    k.rod([x, 1.18, 0.15], [x, 1.61, 0.071], 0.013, '#878e85')
    k.rod([x, 1.18, -0.46], [x, 1.61, -0.46], 0.014, '#878e85')
  }
  for (const z of [0.11, -0.46])
    k.rod([-2.2, 1.611, z], [-0.66, 1.611, z], 0.012, '#9ca095')
  for (const x of [-1.93, -1.55, -1.17]) {
    k.box(x, 1.222, -0.16, 0.3, 0.022, 0.27, '#bab9a9', [0, 0, 0], 'metal')
    burger(k, x, 1.233, -0.16, 0.128)
  }
  k.screen(
    -0.39,
    1.74,
    -d + 0.147,
    2.05,
    1.29,
    projects.find((p) => p.id === 'fast-food-friends')!.image,
  )
  k.box(1.39, 1.94, -d + 0.17, 0.95, 0.9, 0.072, green, [0, 0, 0], 'wood')
  k.sign(1.39, 2.1, -d + 0.216, 0.84, 0.27, 'FRIENDS', '#34453c', '#e8e4d1')
  k.sign(1.39, 1.82, -d + 0.216, 0.82, 0.17, 'PICK UP', '#34453c', '#e8e4d1')
  k.box(0, 0.92, -2.24, 2.84, 0.084, 0.7, '#acb0a8', [0, 0, 0], 'metal')
  k.collider(0, -2.24, 2.84, 0.7, 0, 0.97)
  for (const x of [-1.27, 1.27])
    for (const z of [-2.51, -1.98])
      k.cylinder(x, 0.47, z, 0.026, 0.026, 0.91, '#858c83', 12)
  for (let i = 0; i < 5; i++)
    k.cylinder(
      -1.1 + i * 0.17,
      1.06,
      -2.22,
      0.06,
      0.044,
      0.18,
      '#dad6bd',
      16,
      'paint',
    )
  k.box(1.15, 2.39, -2.35, 0.94, 0.13, 0.65, '#a6aba3', [0, 0, 0], 'metal')
  k.box(1.15, 2.55, -2.48, 0.31, 0.3, 0.27, '#848e87', [0, 0, 0], 'metal')
  k.box(0, 2.49, -1.42, 2.7, 0.028, 0.04, lamp, [0, 0, 0], 'lamp')
  const shutter = k.dynamic(() => {
    k.box(0, -0.13, 0, cw - 0.05, 0.26, 0.05, '#8a9487', [0, 0, 0], 'metal')
    for (let i = 0; i < 6; i++)
      k.box(
        0,
        -0.028 - i * 0.041,
        0.031,
        cw - 0.075,
        0.014,
        0.022,
        '#a4ac9d',
        [0, 0, 0],
        'metal',
      )
  })
  shutter.position.set(counterX, 2.54, -0.12)
  const shelf = k.dynamic(() => {
    k.box(0, 0, 0, 1.32, 0.052, 0.37, '#c1bcab', [0, 0, 0], 'wood')
  })
  shelf.position.set(0.32, 1.031, 0.12)
  return (_t, _dt, _p, _reduced, a) => {
    shutter.scale.y = 1 - a * 0.92
    shelf.position.z = 0.12 + a * 0.24
  }
}
