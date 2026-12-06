import { CylinderGeometry } from 'three'
import {
  VenueKit,
  iron,
  lamp,
  entrance,
  casement,
  buildShell,
  desk,
} from './venue-kit'
import type { VenueMotion } from './observatory'
import { projects } from '../content'

export function buildBroadcast(k: VenueKit): VenueMotion {
  const w = 6.45,
    d = 4.8,
    h = 3.29,
    wall = '#e2c8aa',
    back = '#556760',
    wood = '#d2c0a6'
  buildShell(k, w, d, h, wall, back)
  entrance(k, 3.42, 2.68, -0.16, back)
  for (const side of [-1, 1]) {
    const x = side * 2.46
    k.wall(x, 1.53, -0.06, 1.44, 3.02, 0.32, wall)
    k.collider(x, -0.06, 1.44, 0.34, 0, 3.1)
    casement(k, x, 1.68, 0.13, 1.07, 1.4, '#ffb979')
    // Visible acoustic lining and the stone plinth give the glazed studio
    // a believable depth without putting geometry into the doorway.
    k.box(x,.32,.118,1.43,.56,.09,'#98978a',[0,0,0],'quarry')
    k.box(x,.621,.145,1.46,.062,.151,'#c3b8a1',[0,0,0],'stone')
    for (let lining = 0; lining < 6; lining++) {
      k.box(x-.44+lining*.176,1.81,-.371,.080,1.01,.034,
        lining % 2 ? '#534a3f' : '#776454',[0,0,0],'wood')
    }
    // A sound diffuser over each front window echoes the faders inside.
    k.box(x, 2.55, 0.116, 1.34, 0.39, 0.055, back, [0, 0, 0], 'metal')
    for (let j = 0; j < 13; j++) {
      const length = 0.075 + 0.25 * Math.abs(Math.sin(j * 1.31) * Math.cos(j * 0.28))
      k.box(x - 0.56 + j * 0.094, 2.55, 0.156, 0.048, length, 0.052, '#bca27b', [0, 0, 0], 'metal')
    }
    for (const dz of [-1.42, -3.64])
      casement(k, side * (w / 2 + 0.13), 1.66, dz, 1.28, 1.37, '#ffc481', side)
    for (const yy of [2.73, 2.83])
      k.box(
        side * (w / 2 + 0.13),
        yy,
        -d / 2,
        0.05,
        0.031,
        d,
        '#96765c',
        [0, 0, 0],
        'metal',
      )
  }
  // Cantilevered broadcasting booth. The rounded canopy ends in a vertical
  // illuminated blade that can be spotted from the opposite bank.
  const canopyReturn = new CylinderGeometry(1, 1, 1, 18, 1, false, Math.PI, Math.PI)
  k.ge(canopyReturn, '#65786d', [-1.83, 3.05, .81], [.85, .21, .85], [0, 0, 0], 'metal')
  canopyReturn.dispose()
  k.box(-.28, 3.05, .81, 3.10, .21, 1.70, '#65786d', [0, 0, 0], 'metal')
  // A hem covers the edge of the straight run. The semicircle and straight
  // canopy meet edge-to-edge rather than sharing overlapping roof faces.
  k.box(-.28, 3.122, 1.664, 3.10, .034, .018, '#a5977e', [0, 0, 0], 'metal')
  k.box(-.26,2.93,1.59,3.12,.045,.07,'#e7caaa',[0,0,0],'lamp')
  for(const x of [-2.35,-1.38,.55]) k.rod([x,3.42,.03],[x,3.15,1.45],.034,'#766952','metal')
  k.box(2.60,3.41,.78,.24,2.18,.49,'#995b4c',[0,0,0],'metal')
  for (let i=0;i<5;i++) k.box(2.60,2.63+i*.32,1.035,.15,.072,.024,'#f6c9a5',[0,0,0],'lamp')
  // The underside is finished with shallow, regularly spaced timber slats.
  for (let i = 0; i < 11; i++) {
    k.box(-1.76 + i * .283, 2.928, .85, .078, .038, 1.43,
      '#a28465', [0,0,0], 'wood')
  }
  // Rounded bullnose marquee made of a faceted slab and rolled metal trim.
  k.box(0, 3.05, 0.24, w + 0.2, 0.59, 0.6, back, [0, 0, 0], 'metal')
  k.box(0, 3.39, 0.24, w + 0.46, 0.12, 0.79, '#9faeab')
  k.box(0, 2.73, 0.25, w + 0.32, 0.09, 0.7, '#dbab8b')
  k.sign(0, 3.06, 0.55, 5.4, 0.52, 'RADIO FONTANA', '#34453e', '#e5e2ce')
  k.box(-0.12, 3.56, -2.7, 3.48, 0.33, 2.65, wood)
  k.box(-0.12, 3.83, -2.72, 3.04, 0.24, 2.23, back)
  // Triangular lattice transmission mast with real diagonal bracing.
  const tx = -1.87,
    tz = -2.38
  const vertices = (level: number) => {
    const r = 0.71 - (level / 4) * 0.49,
      y = h + 0.2 + level * 0.78
    return Array.from({ length: 3 }, (_, i) => {
      const a = (i * 2 * Math.PI) / 3 + 0.48
      return [tx + r * Math.cos(a), y, tz + r * Math.sin(a)] as [
        number,
        number,
        number,
      ]
    })
  }
  for (let j = 0; j < 4; j++) {
    const lo = vertices(j),
      hi = vertices(j + 1)
    for (let i = 0; i < 3; i++) {
      const next = (i + 1) % 3
      if (j === 0) {
        const [x, y, z] = lo[i]
        k.box(x, y - .014, z, .206, .076, .196, '#605f58', [0, 0, 0], 'metal')
        k.box(x, y - .064, z, .27, .061, .25, '#aaa99b', [0, 0, 0], 'quarry')
      }
      k.rod(lo[i], hi[i], 0.046, '#525e62')
      k.rod(lo[i], lo[next], 0.046, '#d7b99f')
      k.rod(lo[i], hi[next], 0.032, j % 2 ? '#d5b098' : '#927b6f')
      k.rod(lo[next], hi[i], 0.023, '#a99180')
    }
  }
  k.rod([tx, 6.55, tz], [tx, 7.75, tz], 0.043, '#c1a394')
  k.rod([tx - 0.46, 7.12, tz], [tx + 0.46, 7.12, tz], 0.04, '#756b68')
  k.ball(tx, 7.79, tz, 0.13, '#ff7059', [1, 1, 1], 'lamp')
  // Roof call sign and deco wings.
  k.box(1.18, 4.13, -2.56, 2.02, 1.01, 0.27, '#b9866c')
  k.sign(
    1.18,
    4.14,
    -2.407,
    1.95,
    0.91,
    '98.8 FM',
    '#624749',
    '#ffcf9b',
    'ISTOG • KOSOVO',
  )
  for (const x of [0.36, 1.95])
    k.rod([x, 3.47, -2.57], [x, 3.86, -2.57], 0.07, iron)
  k.screen(
    -0.23,
    1.74,
    -d + 0.14,
    3.34,
    2.09,
    projects.find((p) => p.id === 'radio-fontana')!.image,
  )
  // Acoustic baffles and a jointed boom reach over the visitor's desk.
  for (let i = 0; i < 7; i++) {
    k.box(
      -2.85 + i * 0.115,
      1.86,
      -d + 0.19,
      0.062,
      1.98,
      0.14,
      '#c3aa8c',
      [0, 0, 0],
      'wood',
    )
    k.box(
      1.83 + i * 0.115,
      1.86,
      -d + 0.19,
      0.062,
      1.98,
      0.14,
      '#c3aa8c',
      [0, 0, 0],
      'wood',
    )
  }
  desk(k, wood, '#e9aa81')
  k.rod([0.6, 1.05, -2.52], [0.62, 1.72, -2.53], 0.04, iron)
  k.rod([0.62, 1.72, -2.53], [0.18, 1.85, -2.46], 0.037, '#9c8d79')
  // Capacitor microphone, suspended yoke and a small eight-channel mixing console.
  k.cylinder(0.14, 1.73, -2.45, 0.054, 0.061, 0.17, '#485052', 20)
  k.ball(0.14, 1.83, -2.45, 0.063, '#9e9f96', [1, 1.18, 1], 'metal')
  for (let i = 0; i < 7; i++)
    k.arc(0.14, 1.79 + i * 0.013, -2.45, 0.058, 0.0035, '#5c6260', [
      Math.PI / 2,
      0,
      0,
    ])
  k.arc(0.14, 1.76, -2.45, 0.1, 0.012, '#6d726e', [0, 0, Math.PI], Math.PI)
  k.box(0, 1.149, -2.34, 0.98, 0.07, 0.51, '#303836', [-0.1, 0, 0], 'metal')
  for (let i = 0; i < 8; i++) {
    const x = (i - 3.5) * 0.105
    k.box(x, 1.18, -2.25, 0.014, 0.009, 0.147, '#141a1b')
    k.box(x, 1.19, -2.21 - (i % 3) * 0.035, 0.062, 0.023, 0.039, '#c1beb1')
    for (let j = 0; j < 2; j++)
      k.cylinder(
        x,
        1.211,
        -2.44 - j * 0.068,
        0.023,
        0.025,
        0.025,
        j ? '#9b8372' : '#838f86',
        12,
      )
  }
  for (const x of [1.5, 2.29]) k.rod([x, 2.72, -2], [x, 3.19, -2], 0.014, iron)
  k.box(-1.98, 0.48, -2.75, 0.95, 0.89, 0.54, back)
  k.collider(-1.98, -2.75, 0.95, 0.54, 0, 1)
  for (let i = 0; i < 3; i++)
    k.box(-1.98, 0.3 + i * 0.18, -2.465, 0.72, 0.06, 0.055, '#ad9c87')
  k.box(1.9, 2.46, -2.0, 1.41, 0.56, 0.18, iron)
  k.sign(1.9, 2.46, -1.895, 1.29, 0.43, 'ON AIR', '#42353a', '#b69c95')
  const lampSign = k.dynamic(() => {
    k.sign(0, 0, 0, 1.29, 0.43, 'ON AIR', '#d44435', '#ffebc7')
  })
  lampSign.position.set(1.9, 2.46, -1.89)
  lampSign.visible = false
  // A tangible bank of level meters lifts when the station is switched on.
  const meters = k.dynamic(() => {
    for (let i = 0; i < 10; i++) {
      const hh = 0.21 + 0.58 * Math.abs(Math.sin(i * 1.12))
      k.box(
        (i - 4.5) * 0.105,
        hh / 2,
        0,
        0.055,
        hh,
        0.085,
        i > 6 ? '#ffc884' : '#f48f71',
        [0, 0, 0],
        'lamp',
      )
    }
  })
  meters.position.set(1.9, 1.22, -2.0)
  return (t, _dt, _p, reduced, a) => {
    lampSign.visible = a > 0.22
    meters.scale.y = 0.18 + a * (reduced ? 0.76 : 0.78 + 0.21 * Math.sin(t * 6))
  }
}
