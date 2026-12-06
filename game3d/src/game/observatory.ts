import * as T from 'three'
import { textFace } from '../type'
import { compactNovrix, novrixPrint } from './novrix-layout'
import {
  VenueKit,
  bronze,
  iron,
  trim,
  casement,
  desk,
  buildShell,
  entrance,
} from './venue-kit'
import { projects } from '../content'

export type VenueMotion = (
  time: number,
  dt: number,
  player: { x: number; z: number },
  reduced: boolean,
  active: number,
  sincePress: number,
  sketchProgress?: number,
) => void
const tau = 2 * Math.PI

function etchCover(ctx: CanvasRenderingContext2D, side: number) {
  ctx.scale(512 / 400, 512 / 522)
  const centre = side < 0 ? 414 : -14
  const middle = 256
  ctx.fillStyle = '#2c4343'
  ctx.fillRect(0, 0, 400, 522)
  ctx.strokeStyle = '#61716a'
  ctx.lineWidth = 0.9
  for (let x = centre - 408; x < 800; x += 34) {
    ctx.beginPath()
    ctx.moveTo(x, 21)
    ctx.lineTo(x, 499)
    ctx.stroke()
  }
  for (let y = middle - 238; y <= middle + 238; y += 34) {
    ctx.beginPath()
    ctx.moveTo(8, y)
    ctx.lineTo(392, y)
    ctx.stroke()
  }
  ctx.strokeStyle = '#ddc69b'
  ctx.lineWidth = 3.3
  for (const r of [154, 170]) {
    ctx.beginPath()
    ctx.arc(centre, middle, r, 0, tau)
    ctx.stroke()
  }
  for (const [tilt, ellipse] of [[-0.42, 51], [0.85, 92]]) {
    ctx.beginPath()
    ctx.ellipse(centre, middle, 149, ellipse, tilt, 0, tau)
    ctx.stroke()
  }
  for (let i = 0; i < 48; i++) {
    const a = i * tau / 48
    const r = i % 4 ? 165 : 158
    ctx.beginPath()
    ctx.moveTo(centre + r * Math.cos(a), middle + r * Math.sin(a))
    ctx.lineTo(centre + 170 * Math.cos(a), middle + 170 * Math.sin(a))
    ctx.stroke()
  }
  ctx.lineWidth = 1.7
  ctx.strokeStyle = '#ad9271'
  ctx.setLineDash([12, 6, 2, 6])
  ctx.beginPath()
  ctx.moveTo(0, middle)
  ctx.lineTo(400, middle)
  ctx.stroke()
  ctx.setLineDash([])
  ctx.fillStyle = '#e2d3b1'
  ctx.font = textFace(17, 600)
  ctx.fillText(side < 0 ? 'ORRERY' : 'ASSEMBLY STUDY', 27, 48)
  ctx.font = textFace(15)
  ctx.fillText(side < 0 ? 'MERIDIAN' : 'EQUATOR', 27, 487)
}

export function buildObservatory(k: VenueKit): VenueMotion {
  const w = 7.3,
    d = 5.4,
    h = 3.65,
    stone = '#d8d2c3',
    base = '#858b83',
    copper = '#a77f61'
  buildShell(k, w, d, h, stone, base, true, 'quarry')
  entrance(k, 3.55, 3.18, -0.16, '#545952')
  // A freestanding transit frame projects beyond the shallow street façade.
  // The visible bearings and brass meridian belong to the instrument inside.
  for (const side of [-1,1]) {
    const x=side*2.65
    k.box(x,.21,1.04,.81,.42,.88,'#878e87',[0,0,0],'quarry')
    k.box(x,1.60,1.04,.49,2.49,.54,'#c6baa3',[0,0,0],'quarry')
    k.box(x,1.67,1.325,.18,2.21,.044,'#425958',[0,0,0],'metal')
    k.box(x,2.93,1.04,.69,.28,.73,'#88928a',[0,0,0],'quarry')
    k.collider(x,1.04,.81,.88,0,3.1)
    k.box(x,3.14,.59,.41,.24,1.88,'#54675f',[0,0,0],'metal')
    const edge=[x,3.13,1.12] as [number,number,number]
    k.rod(edge,[side*1.40,4.13,1.12],.13,'#748678','metal',6)
    k.rod([side*1.40,4.13,1.12],[0,4.35,1.12],.13,'#748678','metal',6)
    k.rod([x,3.2,.30],[side*1.40,4.13,1.12],.05,'#b39269','metal')
  }
  for(let i=0;i<11;i++){
    const x=(i-5)*.255, y=4.21-Math.abs(x)*.15
    k.rod([x,y,1.12],[x*.74,3.76,1.12],.026,'#ae9268','metal')
  }
  // Steel glazing bars connect the transit frame to the masonry.
  // The roof sits above the door transom and keeps the central passage clear.
  const glassPitch = Math.atan2(.27, 1.19)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .81
    k.box(x,3.354,.76,.774,.025,1.20,'#abbfc0',[glassPitch,0,0],'glass')
  }
  for (const x of [-1.65,-.81,0,.81,1.65]) {
    k.rod([x,3.50,.16],[x,3.23,1.35],.026,'#485650','metal',6)
  }
  k.box(0,3.223,1.35,3.36,.084,.071,'#59665f',[0,0,0],'metal')
  // The canopy is glazed into a wall rail and drains into the front channel.
  k.box(0, 3.497, .139, 3.38, .09, .072, '#54635b', [0, 0, 0], 'metal')
  for (const side of [-1, 1]) {
    const x = side * 1.635
    k.box(x, 3.356, .747, .032, .055, 1.204, '#5c6c63', [glassPitch, 0, 0], 'metal')
    k.box(side * 1.684, 3.225, 1.346, .034, .088, .082, '#59665f', [0, 0, 0], 'metal')
    k.rod([side * 1.68, 3.226, 1.35], [side * 2.65, 3.172, 1.26], .035, '#728177', 'metal', 6)
  }
  k.box(0,.007,.47,1.60,.014,.66,'#a6a69a',[0,0,0],'quarry')
  for (const x of [-.59,.59])
    k.box(x,.016,.49,.021,.015,.56,'#9c7955',[0,0,0],'metal')
  // Front colonnade. The broad central opening affords entry with the follow camera.
  for (const side of [-1, 1]) {
    const x = side * 2.72
    k.wall(x, 1.65, -0.06, 1.82, 3.28, 0.34, stone)
    k.collider(x, -0.06, 1.82, 0.36, 0, 3.3)
    casement(k, x, 1.79, 0.15, 1.13, 1.77, '#ffc989')
    k.box(x, 0.38, 0.154, 1.70, 0.60, 0.10, base, [0, 0, 0], 'quarry')
    k.box(x, 0.69, 0.19, 1.72, 0.075, 0.17, '#c9c0aa', [0, 0, 0], 'quarry')
    for (const dx of [-0.82, 0.82]) {
      k.box(x + dx, 1.72, 0.146, 0.276, 2.79, 0.322, '#9b9c8d', [0, 0, 0], 'quarry')
      for (const [y, tone] of [[0.756, '#d2c9b5'], [1.302, '#d6cbb7'], [1.848, '#cec5b1'], [2.394, '#d5cab6'], [2.940, '#ccc2ad']] as const)
        k.box(x + dx, y, 0.202, 0.266, 0.540, 0.234, tone, [0, 0, 0], 'quarry')
      k.box(x + dx, 0.244, 0.2, 0.376, 0.42, 0.42, base, [0, 0, 0], 'quarry')
      k.box(x + dx, 0.474, 0.20, 0.36, 0.06, 0.411, '#d4c9b3', [0, 0, 0], 'quarry')
      k.box(x + dx, 3.176, 0.19, 0.38, 0.146, 0.42, '#e1d7c3', [0, 0, 0], 'quarry')
    }
    for (let i = 0; i < 2; i++)
      casement(
        k,
        side * (w / 2 + 0.13),
        1.77,
        -1.48 - i * 2.48,
        1.5,
        1.78,
        '#eeb174',
        side,
      )
    // Small shielded architectural sconces, wired into the column.
    const lx = x - side * 0.71
    k.box(lx, 2.38, 0.3, 0.16, 0.23, 0.1, '#4c514a', [0, 0, 0], 'metal')
    k.cylinder(lx, 2.38, 0.38, 0.091, 0.091, 0.29, '#6a6960', 22)
    k.cylinder(lx, 2.235, 0.38, 0.072, 0.065, 0.012, '#e6d1ab', 20, 'lamp')
  }
  k.box(0, 3.415, 0.224, w + 0.28, 0.407, 0.448, '#c1b9a5', [0, 0, 0], 'quarry')
  k.box(0, 3.602, 0.242, w + 0.43, 0.061, 0.515, '#e1d6bd', [0, 0, 0], 'quarry')
  k.box(0, 3.688, 0.25, w + 0.56, 0.127, 0.604, '#747e79', [0, 0, 0], 'metal')
  k.box(0, 3.71, 0.56, w + 0.54, 0.048, 0.035, '#bac0aa', [0, 0, 0], 'metal')
  k.box(0, 3.1, 0.46, 3.70, 0.56, 0.105, '#927c60', [0, 0, 0], 'metal')
  k.sign(0, 3.1, 0.519, 3.59, 0.46, 'N O V R I X', '#2c3f3e', '#efe3c8')
  k.arc(-1.48, 3.10, 0.531, 0.115, 0.012, '#d5b684', [0, 0, 0])
  k.arc(-1.48, 3.10, 0.542, 0.117, 0.009, '#c6a271', [0.85, 0, -0.42])
  for (const side of [-1, 1]) {
    for (const y of [2.92, 3.28])
      k.cylinder(side * 1.72, y, 0.532, 0.019, 0.019, 0.019, bronze, 8, 'metal', [Math.PI / 2, 0, 0])
  }
  k.box(-2.72, 0.537, 0.245, 1.63, 0.305, 0.044, '#76684e', [0, 0, 0], 'metal')
  k.sign(
    -2.72,
    0.537,
    0.270,
    1.54,
    0.27,
    'DATA OBSERVATORY',
    '#344958',
    '#ffdfb0',
  )
  // Riveted copper dome. The meridian seams follow its true ellipsoid rather than flat chords.
  const radius = 2.77,
    rise = 2.16,
    cz = -2.76,
    cy = 4.13
  k.cylinder(0, 3.86, cz, 2.86, 2.98, 0.33, base, 32)
  k.cylinder(0, 4.09, cz, 2.9, 2.9, 0.19, bronze, 32)
  const colors = ['#a38d72', '#a89075', '#a08b72', '#a48d71']
  const inside = new T.SphereGeometry(1, 40, 14, 0, tau, 0, Math.PI / 2)
  k.ge(
    inside,
    '#343a38',
    [0, cy - 0.04, cz],
    [radius * 0.79, rise * 0.76, radius * 0.79],
    [0, 0, 0],
    'metal',
  )
  inside.dispose()
  for (let j = 0; j < 18; j++) {
    const a = (j * tau) / 18
    const g = new T.SphereGeometry(1, 4, 10, a, tau / 18, 0, Math.PI / 2)
    if (j !== 4 && j !== 5)
      k.ge(
        g,
        colors[j % colors.length],
        [0, cy, cz],
        [radius, rise, radius],
        [0, 0, 0],
        'metal',
      )
    g.dispose()
    const points: T.Vector3[] = []
    for (let i = 0; i <= 14; i++) {
      const t = (i * Math.PI) / 28
      points.push(
        new T.Vector3(
          -radius * Math.cos(a) * Math.sin(t),
          cy + rise * Math.cos(t),
          cz + radius * Math.sin(a) * Math.sin(t),
        ),
      )
    }
    const seam = new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      15,
      0.018,
      5,
      false,
    )
    if (j !== 5) k.ge(seam, '#897960', [0, 0, 0], [1, 1, 1], [0, 0, 0], 'metal')
    seam.dispose()
  }
  // The roof’s open meridian reveals the telescope barrel and rolled shutter tracks.
  const tilt = 1.06,
    axis: [number, number, number] = [tilt, 0, -0.13]
  k.cylinder(
    0.31,
    4.98,
    cz + 1.14,
    0.285,
    0.235,
    2.25,
    '#d7d4c8',
    32,
    'metal',
    axis,
  )
  for (const along of [0.6, 0.93, 1.13]) {
    const yy = 4.98 + Math.cos(tilt) * along,
      zz = cz + 1.14 + Math.sin(tilt) * along
    k.cylinder(
      0.31 + 0.1 * along,
      yy,
      zz,
      0.311,
      0.311,
      0.085,
      '#4d534e',
      32,
      'metal',
      axis,
    )
  }
  k.cylinder(
    0.42,
    5.55,
    cz + 2.15,
    0.265,
    0.265,
    0.016,
    '#30484a',
    32,
    'glass',
    axis,
  )
  k.box(0.27, 4.65, cz + 0.75, 1.02, 0.16, 0.38, bronze, [0, 0, 0], 'metal')
  for (const x of [-0.13, 0.67])
    k.rod([x, 4.19, cz + 0.63], [x, 4.85, cz + 0.82], 0.073, '#616762')
  k.cylinder(0, 6.27, cz, 0.21, 0.29, 0.12, copper, 28)
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.12)
    k.rod([x, 0.16, -d + 0.29], [x, 3.72, -d + 0.29], 0.055, '#868579')
    for (const y of [0.44, 1.73, 3.04])
      k.cylinder(x, y, -d + 0.29, 0.067, 0.067, 0.044, '#64645d')
  }
  // Slatted work floor, screen wall and copper service conduits.
  for (let i = 0; i < 10; i++)
    k.box(0, 0.041, -0.3 - i * 0.5, w - 0.42, 0.012, 0.027, '#54636a')
  k.screen(
    0,
    1.9,
    -d + 0.136,
    3.52,
    2.2,
    projects.find((p) => p.id === 'novrix')!.image,
    { url: '/media/novrix-compact.webp', width: novrixPrint.width, height: novrixPrint.height, use: compactNovrix },
  )
  // A split engraved elevation rides on two rigid carriages. Their bearings
  // move into the side pockets, exposing the real Novrix product capture.
  for (const railY of [0.755, 3.045]) {
    k.box(0, railY, -d + 0.2, 6.98, 0.072, 0.10, '#7c7970', [0, 0, 0], 'metal')
    for (const x of [-3.43, -1.79, 1.79, 3.43])
      k.box(x, railY, -d + 0.22, 0.085, 0.118, 0.12, bronze, [0, 0, 0], 'metal')
  }
  const covers = [-1, 1].map((side) => {
    const wing = k.dynamic(() => {
      k.box(0, 0, 0, 1.696, 2.23, 0.082, '#897456', [0, 0, 0], 'metal')
      k.plate(0, 0, 0.043, 1.635, 2.17, (ctx) => etchCover(ctx, side))
      for (const end of [-1, 1]) {
        for (const x of [-0.68, 0.68])
          k.cylinder(x, end * 1.12, 0.022, 0.065, 0.065, 0.055, '#66645a', 12, 'metal', [Math.PI / 2, 0, 0])
        k.box(end * 0.813, 0, 0.055, 0.017, 2.105, 0.018, '#c1a57c', [0, 0, 0], 'metal')
      }
    })
    wing.name = side < 0 ? 'Left instrument carriage' : 'Right instrument carriage'
    wing.position.set(side * 0.921, 1.90, -d + 0.267)
    return { side, wing }
  })
  k.sign(
    0,
    3.23,
    -d + 0.14,
    3.7,
    0.34,
    'BITCOIN NETWORK  /  MACRO LIQUIDITY',
    '#293a44',
    '#efcfa0',
    undefined, [0, 0, 0], true,
  )
  for (const side of [-1, 1]) {
    k.rod(
      [side * 3.47, 0.14, -d + 0.19],
      [side * 3.47, 3.21, -d + 0.19],
      0.072,
      bronze,
    )
    for (const yy of [0.59, 1.92, 2.95])
      k.cylinder(side * 3.47, yy, -d + 0.19, 0.103, 0.103, 0.1, trim)
  }
  desk(k, '#8e9286')
  k.box(0, 1.085, -2.39, 1.26, 0.086, 0.51, iron, [-0.09, 0, 0], 'metal')
  k.sign(0, 0.81, -2.067, 1.19, 0.23, 'PRESS TO REVEAL', '#293d3a', '#ffe5a9')
  // Single sprung key and a needle whose position is mechanically linked to the carriage.
  k.cylinder(0.355, 1.144, -2.35, 0.139, 0.162, 0.071, bronze, 24)
  const key = k.dynamic(() => {
    k.cylinder(0, 0, 0, 0.105, 0.114, 0.052, '#da9e5e', 24)
    k.cylinder(0, 0.027, 0, 0.078, 0.078, 0.006, '#ffe2a4', 24, 'lamp')
  })
  key.name = 'Orrery plunger'
  key.position.set(0.355, 1.19, -2.35)
  k.cylinder(-0.255, 1.166, -2.41, 0.19, 0.205, 0.055, bronze, 28)
  k.cylinder(-0.255, 1.197, -2.41, 0.163, 0.163, 0.01, '#e2ceac', 28, 'paint')
  for (let i = 0; i <= 8; i++) {
    const angle = -1.98 + i * 0.495
    k.box(-0.255 + Math.sin(angle) * 0.136, 1.206, -2.41 - Math.cos(angle) * 0.136,
      0.012, 0.006, 0.021, iron, [0, -angle, 0])
  }
  const needle = k.dynamic(() => {
    k.box(0, 0, -0.062, 0.012, 0.008, 0.128, '#914d33')
    k.cylinder(0, 0, 0, 0.018, 0.018, 0.013, iron, 10)
  })
  needle.position.set(-0.255, 1.214, -2.41)
  // A stationary meridian and a separately geared equatorial ring share an axle.
  const ox = 1.65,
    oz = -3.05
  k.cylinder(ox, 0.24, oz, 0.46, 0.62, 0.42, base, 12)
  k.cylinder(ox, 0.74, oz, 0.14, 0.27, 0.67, bronze, 12)
  k.cylinder(ox, 1.12, oz, 0.44, 0.33, 0.15, trim, 16)
  k.collider(ox, oz, 1.64, 1.60, 0, 2.70)
  const axleY = 1.89
  k.arc(ox, axleY, oz, 0.763, 0.044, '#a57e59', [0.04, -0.26, 0.0])
  k.rod([ox, 1.1, oz], [ox, 1.36, oz], 0.063, bronze)
  for (const sign of [-1, 1]) {
    k.cylinder(ox + sign * 0.72, axleY, oz + sign * 0.19, 0.092, 0.092, 0.13, bronze, 16, 'metal', [0, 0, Math.PI / 2])
  }
  const orbit = k.dynamic(() => {
    k.arc(0, 0, 0, 0.66, 0.032, '#dfb77c', [0.29, 0.58, -0.34])
    k.arc(0, 0, 0, 0.665, 0.026, '#c49a65', [1.18, -0.18, 0.14])
    k.arc(0, 0, 0, 0.50, 0.025, '#c7a479', [-0.43, 0.78, 0.20])
    k.rod([0, -0.675, 0], [0, 0.675, 0], 0.028, '#d1af7e')
    k.rod([-0.54, -0.10, 0.15], [0.50, 0.1, -0.14], 0.024, '#c9a974')
    k.ball(0, 0, 0, 0.163, '#c1a271', [1, 1, 1], 'metal')
    k.ball(0.50, 0.1, -0.14, 0.096, '#78a09b', [1, 1, 1], 'metal')
    k.ball(-0.54, -0.10, 0.15, 0.063, '#b27850', [1, 1, 1], 'metal')
  })
  orbit.name = 'Orrery carrier'
  orbit.position.set(ox, axleY, oz)
  const gear = k.dynamic(() => {
    k.arc(0, 0, 0, 0.218, 0.033, '#ba9467', [0, 0, 0])
    k.cylinder(0, 0, 0, 0.065, 0.065, 0.091, '#9f8567', 16, 'metal', [Math.PI / 2, 0, 0])
    for (let n = 0; n < 16; n++) {
      const angle = n * tau / 16
      k.box(0.251 * Math.cos(angle), 0.251 * Math.sin(angle), 0, 0.048, 0.035, 0.066, bronze, [0, 0, angle], 'metal')
      if (n % 4 === 0) k.rod([0, 0, 0], [0.21 * Math.cos(angle), 0.21 * Math.sin(angle), 0], 0.012, bronze)
    }
  })
  gear.position.set(ox, 1.12, oz + 0.31)
  let lastActive = -1, lastDepression = -1
  return (_t, _dt, _p, reduced, a, sincePress) => {
    const depression = reduced || sincePress >= 0.34 ? 0 :
      T.MathUtils.smootherstep(sincePress, 0, 0.075) * (1 - T.MathUtils.smootherstep(sincePress, 0.18, 0.34))
    if (a === lastActive && depression === lastDepression) return
    lastActive = a
    lastDepression = depression
    // The key takes up the drive before the two carriages travel in opposite directions.
    const traverse = T.MathUtils.smootherstep(a, 0.15, 0.94)
    const drive = 0.12 * T.MathUtils.smootherstep(a, 0, 0.15) + 0.88 * traverse
    key.position.y = 1.19 - 0.043 * depression
    needle.rotation.y = 1.89 - traverse * 3.78
    gear.rotation.z = -drive * Math.PI * 1.6
    orbit.rotation.set(0.48 + drive * 1.24, -0.26, 0.25)
    for (const { side, wing } of covers) {
      wing.position.x = side * (0.921 + 1.716 * traverse)
    }
  }
}
