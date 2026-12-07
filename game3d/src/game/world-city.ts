import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { spatialInstances } from './street-depth'
import { installDistantSky } from './distant-sky'
import { readReflection } from './reflections'
import { Masonry, seeded } from './world-kit'
import { surfaceMaterial, releaseSurface } from './surfaces'
import { districtHouses, freskimHouse, houseColumns, houseDoor, houseDoorHeight, houseDoorWidth, houseSideWindow } from './houses'
import { furnishHouse } from './house-interior'
import { buildingByHouse } from './exhibits'
import { architecture } from './project-architecture'
import { residentialLayer } from './house-visibility'

type Joinery = 'single' | 'double'
export const outlyingStreetY = { north: .83, south: -.067 }

function buildOutskirts(m: Masonry) {
  const long = [[-26.4, -10.7], [-7, 9], [12.8, 26.3]] as const
  const sides = [[-35.4, -21.6], [-18.5, -8.6], [-3.2, 9.1], [12.4, 24.5]] as const
  const west = sides.map(([from, to]) => [-to, -from] as const)
  const frontage = [
    [0, 28.4, Math.PI, long], [0, -39.4, 0, long],
    [32.25, 0, -Math.PI / 2, sides], [-32.25, 0, Math.PI / 2, west],
  ] as const
  const colors = ['#a99a85', '#ada592', '#978d7e', '#b3a591', '#a29989']
  const slate = ['#777b73', '#887266', '#767977', '#9c8070']
  const random = seeded(52019)
  for (const [row, [x, z, yaw, blocks]] of frontage.entries()) {
    const c = Math.cos(yaw), s = Math.sin(yaw)
    const point = (u: number, v: number) => [x + c * u + s * v, z - s * u + c * v]
    for (const [block, [start, end]] of blocks.entries()) {
      const span = end - start, centre = (start + end) / 2
      const [, streetZ] = point(centre, .7)
      const base = streetZ < -7.5 ? outlyingStreetY.north : outlyingStreetY.south
      const blockBox = (u: number, v: number, y: number, w: number, h: number, d: number,
        color: string, finish: keyof Masonry['finishes']) => {
        const [bx, bz] = point(u,v)
        m.box(bx, base + y, bz, w, h, d, color, yaw, finish)
      }
      // One low stone pavement follows each complete street frontage.
      blockBox(centre, .36, .032, span + .6, .064, 1.62, '#8a897c', 'matte')
      const units = span > 13 ? 3 : 2
      let left = start
      for (let i = 0; i < units; i++) {
        const width = i === units - 1 ? end - left : span / units * (.89 + random() * .19)
        const u = left + width / 2, depth = 5.6 + random() * 2.8
        const v = (i + block) % 4 === 2 ? -.24 : 0
        const height = 4.62 + random() * 2.38
        const wall = colors[(row + i + block * 2) % colors.length]
        blockBox(u, v - depth/2, (height - .04) / 2, width - .001, height + .04, depth, wall, 'plaster')
        blockBox(u, v - .025, .27, width, .54, .117, '#77756a', 'matte')
        for (let floor = 0; floor < Math.floor(height / 2.25); floor++) {
          const y = 1.43 + floor * 2.26
          for (const bay of [-1, 1])
            blockBox(u + bay * width * .218, v + .019, y, Math.min(.83,width*.165), 1.16, .043,
              ['#454a46', '#4f4e46', '#444e49'][(block + i + floor) % 3], 'neutral')
        }
        const roof = slate[(row * 2 + block + i) % slate.length]
        const profile = (row + block + i * 2) % 5
        if (profile === 2) {
          blockBox(u, v - depth/2, height + .101, width + .14, .214, depth + .16, '#77786c', 'slate')
          blockBox(u, v + .017, height + .26, width + .11, .23, .148, '#9b8e7b', 'matte')
        } else {
          const rise = 1.14 + random() * .72, [rx,rz] = point(u,v-depth/2)
          m.add(profile === 0 ? 'pyramid' : 'gable', roof, rx, base + height + rise/2, rz,
            width+.14, rise, depth+.17, yaw, 0, 0, 'slate')
          if (profile === 3) blockBox(u - width*.23, v - depth*.52, height + rise + .06,
            .37, .76, .42, '#a58672', 'plaster')
        }
        left += width
      }
    }
  }
}

export function cityBuildings(
  m: Masonry,
  obstruct: (
    x: number,
    z: number,
    w: number,
    d: number,
    minY: number,
    maxY: number,
    yaw: number,
  ) => void,
  blocks: boolean,
) {
  const openings = new Map<Joinery, T.Matrix4[]>(),
    disposables: { dispose(): void }[] = []
  const group = new T.Group()
  m.group.add(group)
  const glazing = surfaceMaterial('glass', { color: '#e0e6e1' })
  glazing.opacity = .22
  glazing.roughness = .24
  let sideGlazing: T.MeshStandardMaterial | undefined
  const sideGlazingPoses: T.Matrix4[] = []
  const sidePane = new T.Object3D()
  let dead = false
  const rng = seeded(22078)
  const plaster = [
    '#f1e4ce',
    '#d7ae8d',
    '#e8ddc8',
    '#b7b8aa',
    '#d6c5a4',
    '#e4e1d4',
    '#d4aaa1',
  ]
  for (let b = 0; b < districtHouses.length; b++) {
    const [x, z, w, d, h, yaw] = districtHouses[b],
      base = z < -7.5 ? 0.9 : 0,
      cs = Math.cos(yaw),
      sn = Math.sin(yaw)
    const X = (u: number, v: number) => x + cs * u + sn * v,
      Z = (u: number, v: number) => z - sn * u + cs * v
    type Finish = keyof Masonry['finishes']
    const box = (
      u: number,
      v: number,
      cy: number,
      bw: number,
      bh: number,
      bd: number,
      tone: string,
      finish: Finish = 'plaster',
      rx = 0,
      turn = 0,
    ) =>
      m.add(
        'box',
        tone,
        X(u, v),
        base + cy,
        Z(u, v),
        bw,
        bh,
        bd,
        yaw + turn,
        0,
        rx,
        finish,
      )
    const project = buildingByHouse.get(b)
    const style = project && architecture[project.kind]
    const tint = style?.wall ?? plaster[(b * 3 + Math.floor(b / 3)) % plaster.length],
      face = d / 2,
      t = 0.26,
      stone = ['#c8c2b3', '#d8cbb6', '#bdb8a7'][b % 3],
      dark = '#605c51'
    const shutterPaint = style?.frame ?? ['#606d60', '#786858', '#575f65'][b % 3]
    const collision = (u: number, v: number, width: number, depth: number, low: number, high: number, turn = 0) =>
      obstruct(X(u, v), Z(u, v), width, depth, base + low, base + high, yaw + turn)
    const cols = houseColumns(w),
      floors = Math.max(2, Math.round(h / 2.9)),
      fw = w / cols,
      fh = h / floors
    const doorWidth = houseDoorWidth(b)
    const doorCenter = houseDoor(b, w), doorHalf = doorWidth / 2
    // The ground floor is a hollow shell. The collision jambs share the
    // rendered opening and the upper building starts above the room.
    box(0, -.20, (fh + h) / 2, w - .38, h - fh, d - .98, '#c1b7a4')
    collision(0, 0, w - .12, d - .08, fh, h + d * .34)
    for (const side of [-1, 1]) collision(side * (w / 2 - .105), 0, .21, d, 0, fh)
    collision(0, -face + .105, w, .21, 0, fh)
    for (const [left, right] of [[-w / 2, doorCenter - doorHalf], [doorCenter + doorHalf, w / 2]])
      collision((left + right) / 2, face - .118, right - left, .263, 0, fh)
    collision(doorCenter, face - .118, doorWidth, .263, houseDoorHeight, fh)
    const roomProps = new T.Group()
    group.add(roomProps)
    const layer = residentialLayer(b)
    const furnishings = m.inLayer(layer, () => furnishHouse(m, roomProps, {
      index: b, width: w, depth: d, height: fh, x, z, yaw, base, tint, collision,
    }, group))
    roomProps.traverse(node => node.layers.set(layer))
    if (furnishings) disposables.push(furnishings)
    const upperProjection = b % 4 === 1 ? 0.19 : 0
    const rise = d * (.22 + (b % 3) * .034)
    const ridge = h + rise
    const frontRun = face + upperProjection
    const eaveOverhang = .22
    const frontEaveY = h - eaveOverhang * rise / frontRun
    for (let f = project ? 1 : 0; f < floors; f++) {
      const streetFace = face + (f ? upperProjection : 0)
      for (let i = 0; i < cols; i++) {
        const center = (i + 0.5) * fw - w / 2,
          startY = f * fh
        const entry = f === 0 && i === b % cols
        const wide = fw > 2.14 && !entry && (i + b + f) % 3 === 0
        const ww = entry ? doorWidth : wide ? 1.52 : b % 5 === 1 ? 1.01 : 1.12,
          wh = entry ? houseDoorHeight : f === floors - 1 && b % 3 === 1 ? 1.27 : 1.47,
          sill = entry ? 0 : Math.max(.27, Math.min(b % 4 === 2 ? .88 : .76, fh - wh - .20))
        const pi = (fw - ww) / 2,
          jamb = streetFace - 0.12,
          cap = fh - sill - wh
        box(center - (ww + pi) / 2, jamb, startY + fh / 2, pi, fh, t, tint)
        box(center + (ww + pi) / 2, jamb, startY + fh / 2, pi, fh, t, tint)
        if (sill > 0.01) box(center, jamb, startY + sill / 2, ww, sill, t, tint)
        box(center, jamb, startY + sill + wh + cap / 2, ww, cap, t, tint)
        if (!entry) {
          const cy = startY + sill + wh / 2
          const recess = ['#4c5246', '#62574a', '#46504d'][(i + f + b) % 3]
          // The two scan panes sit .204–.255 m behind the outside face.
          // The backing overlaps the jambs enough to close their oblique angles.
          box(center, streetFace - .341, cy, ww + .24, wh + .18, .046, recess, 'neutral')
          const linen = ['#938774', '#8d9a8a', '#ab9e83']
          for (let p = 0; p < 2; p++) {
            const width = (0.20 + rng() * 0.12) * ww
            const offset = (p ? 1 : -1) * (ww - width) * .5
            box(
              center + offset,
              streetFace - .278,
              cy,
              width,
              wh - .058,
              .025,
              linen[(i + f + b + p) % linen.length],
              'neutral',
            )
          }
          box(
            center,
            streetFace + 0.043,
            startY + sill - 0.036,
            ww + 0.19,
            0.088,
            0.4,
            stone,
            'matte',
          )
          // The underside return forms a drip line below the projecting sill.
          box(center, streetFace + .116, startY + sill - .089,
            ww + .117, .019, .218, '#aaa28f', 'quarry')
          if (pi > .24 && (f === 0 || b % 3 === 2))
            box(center, streetFace + .028, startY + sill + wh + .040,
              ww + .232, .092, .110, stone, 'quarry')
        }
        if (!entry && f > 0 && (b % 4 === 1 || b % 4 === 3) && !wide && pi >= .27) {
          // A partly opened outer shutter leaves the glass and window reveal visible.
          const leaf = Math.min(.38, pi - .035), x = center + ww / 2 + leaf / 2 + .025
          const cy = startY + sill + wh / 2
          box(x, streetFace + .048, cy, leaf, wh - .04, .07, shutterPaint, 'wood')
          for (let slat = 1; slat <= 7; slat++)
            box(x, streetFace + .087, cy + (slat / 8 - .5) * (wh - .10),
              leaf - .066, .025, .027, '#aaa091', 'wood', -.18)
        }
        if (!entry && f > 0 && (b % 4 === 0 || b % 5 === 2) && i === 0) {
          const bottom=startY+sill+.075
          box(center, streetFace+.165, bottom, ww*.80, .16, .265, '#916e54', 'wood')
          box(center, streetFace+.188, bottom+.075, ww*.85, .035, .29, '#b08b63', 'wood')
          for(let j=0;j<7;j++){
            const u=center+(j-3)*ww*.103
            for(const [y,depth,lean] of [[.142,.19,.31],[.174,.23,-.32]])
              m.add('leaf', j%2?'#6b7744':'#808650', X(u,streetFace+depth), base+bottom+y,
                Z(u,streetFace+depth), .17, .19, .15, yaw, lean, -.31, 'neutral')
          }
        }
        if (entry && b % 3 === 1) {
          // Deep stone jambs and a sloped hood distinguish the older corner entries.
          for (const side of [-1, 1]) {
            box(center + side*(ww*.5+.066), streetFace+.032, 1.21, .115, 2.33, .117, stone, 'quarry')
            box(center + side*(ww*.5+.067), streetFace+.095, 2.25, .102, .17, .226, '#71654f', 'wood')
          }
          box(center, streetFace+.17, 2.40, ww+.33, .095, .43, '#6f735d', 'metal', -.18)
        }
        if (entry) {
          const doorTone = b === freskimHouse ? '#39534c' : shutterPaint
          for (const side of [-1, 1]) {
            box(center + side * (ww / 2 + .039), face + .027, 1.108, .078, 2.216, .19, doorTone, 'wood')
            box(center + side * (ww / 2 + .012), face - .147, 1.106, .024, 2.188, .212, '#8c7966', 'wood')
          }
          box(center, face + .027, houseDoorHeight, ww + .155, .086, .21, doorTone, 'wood')
          // Each leaf is held back past ninety degrees by its floor stop.
          const wallEdge = w / 2 - .254, hingeInset = ww / 2 - .014,
            nearest = center > .2 ? 1 : -1,
            hingeSide = wallEdge - Math.abs(center + nearest * hingeInset) >= .115 ? nearest : -nearest,
            hinge = center + hingeSide * hingeInset, pivot = face - .184,
            leafWidth = ww - .084, half = -hingeSide * leafWidth / 2
          const jambToWall = wallEdge - Math.abs(hinge)
          const spareSwing = Math.asin(Math.max(0, Math.min(.304, (jambToWall - .098) / leafWidth)))
          const turn = -hingeSide * (Math.PI / 2 + spareSwing), c = Math.cos(turn), s = Math.sin(turn),
            u = hinge + half * c, v = pivot - half * s
          const part = (along: number, normal: number, y: number, w: number, h: number, d: number,
            color: string, finish: Finish = 'wood') =>
            box(u + along * c + normal * s, v - along * s + normal * c, y, w, h, d, color, finish, 0, turn)
          part(0, 0, 1.094, leafWidth, 2.122, .058, doorTone)
          const hardware = b === freskimHouse ? '#b49a66' : '#a09077'
          for (const side of [-1, 1]) {
            for (const y of [.598, 1.568])
              part(0, side * .033, y, .818, .820, .011, b === freskimHouse ? '#58675a' : '#63554a')
            part(-hingeSide * .466, side * .039, 1.077, .062, .187, .024, '#6a6757', 'metal')
            part(-hingeSide * .415, side * .074, 1.075, .114, .026, .039, hardware, 'metal')
          }
          for (const y of [.331, 1.145, 1.921])
            m.add('column', hardware, X(hinge, pivot), base + y, Z(hinge, pivot), .046, .139, .046, 0, 0, 0, 'metal')
          box(u - hingeSide * c * .437, v + hingeSide * s * .437, .026, .063, .046, .063, '#5e5d51', 'metal')
          collision(u, v, leafWidth, .084, .025, 2.155, turn)
          if (b === freskimHouse) {
            const signSide = center - .96
            box(signSide, face + .065, 1.96, .12, .25, .10, '#474c48', 'metal')
            box(signSide, face + .166, 1.93, .162, .229, .16, '#5b574c', 'metal')
            box(signSide, face + .250, 1.93, .121, .167, .02, '#d6ba86', 'neutral')
          }
          continue
        }
        const key: Joinery = wide ? 'double' : 'single'
        const pose = new T.Object3D()
        pose.position.set(
          X(center, streetFace - 0.12),
          base + startY + sill,
          Z(center, streetFace - 0.12),
        )
        pose.rotation.y = yaw
        pose.scale.set(ww, wh, 1)
        pose.updateMatrix()
        if (!openings.has(key)) openings.set(key, [])
        openings.get(key)!.push(pose.matrix)
        if (!entry && f > 0 && (i + f + b) % 4 === 0) {
          box(
            center,
            streetFace + 0.28,
            startY + 0.33,
            ww + 0.31,
            0.105,
            0.66,
            stone,
            'matte',
          )
          box(
            center,
            streetFace + 0.56,
            startY + 0.97,
            ww + 0.31,
            0.039,
            0.044,
            '#363f38',
            'metal',
          )
          for (let j = 0; j < 8; j++)
            box(
              center + ((j - 3.5) * ww) / 7,
              streetFace + 0.57,
              startY + 0.65,
              0.019,
              0.65,
              0.019,
              '#4b5047',
              'metal',
            )
        }
      }
      if (f && (b % 4 !== 2 || f === floors - 1))
        box(
          0,
          streetFace + 0.011,
          f * fh + 0.06,
          w + 0.06,
          0.12,
          0.16,
          stone,
          'matte',
        )
    }
    if (upperProjection) {
      box(0, face + .09, fh - .07, w + .055, .14, .245, '#726256', 'wood')
      for (const u of [-w * .41, -w * .18, w * .18, w * .41])
        box(u, face + .09, fh - .22, .15, .35, .28, '#6a594d', 'wood', -.24)
    }
    // Brick plinths and rainwater hardware are tied to the footprint and eaves.
    const brickTones = ['#928477', '#a09384', '#857d71', '#9c8879', '#a3917f']
    for (let row = 0; row < 3; row++) {
      for (let i = 0; i < cols; i++) {
        if (i === b % cols) continue
        const centre = (i + .5) * fw - w / 2
        const pieces = row === 1 ? 3 : 4
        for (let brick = 0; brick < pieces; brick++) {
          const length = fw / pieces
          const u = centre - fw / 2 + (brick + .5) * length
          box(u, face + .017, .052 + row * .102, length - .012, .092, .083,
            brickTones[(b + row * 2 + i + brick * 3) % brickTones.length], 'quarry')
        }
      }
    }
    const pipeX = (b % 2 ? 1 : -1) * (w / 2 - .18)
    const pipeColor = b % 3 ? '#69665a' : '#7d6a52'
    const pipePoint = (u: number, v: number, y: number) => new T.Vector3(X(u, v), base + y, Z(u, v))
    const pipe = (from: T.Vector3, to: T.Vector3) => m.beam(from, to, .077, pipeColor, 'column', 'metal')
    const upperPipe = face + .23 + upperProjection
    const neck = pipePoint(pipeX, upperPipe, frontEaveY - .22)
    pipe(neck, pipePoint(pipeX, frontRun + eaveOverhang + .028, frontEaveY - .026))
    if (upperProjection) {
      const returnStart = pipePoint(pipeX, upperPipe, fh + .02)
      pipe(neck, returnStart)
      pipe(returnStart, pipePoint(pipeX, face + .23, fh - .29))
      pipe(pipePoint(pipeX, face + .23, fh - .29), pipePoint(pipeX, face + .23, .33))
    } else {
      pipe(neck, pipePoint(pipeX, face + .23, .33))
    }
    pipe(pipePoint(pipeX, face + .23, .33), pipePoint(pipeX, face + .34, .18))
    for (let y = 1.16; y < h - .35; y += 1.66)
      box(pipeX, face + .184 + (y > fh ? upperProjection : 0), y, .126, .045, .162, pipeColor, 'metal')
    box(0, -d * 0.5 + 0.105, h * 0.5, w, h, 0.21, tint)
    for (const side of [-1, 1]) {
      const edge = side * w * .5
      const wallX = edge - side * .105
      // Build the sidewall around each opening so reveals remain visible at oblique angles.
      for (let f = 0; f < floors; f++) {
        const y = f * fh
        const rowDepth = d + (f ? upperProjection : 0)
        const { bay, width: ww, height: wh, sill } = houseSideWindow(rowDepth, fh)
        const finish = style?.frame ?? (b % 3 ? '#7a7868' : '#5b6251')
        const pier = (bay - ww) / 2
        for (let i = 0; i < 2; i++) {
          const centre = -face + (i + .5) * bay
          const cy = y + sill + wh / 2
          for (const end of [-1, 1])
            box(wallX, centre + end * (ww + pier) / 2, y + fh / 2, .21, fh, pier, tint)
          box(wallX, centre, y + sill / 2, .21, sill, ww, tint)
          const cap = fh - sill - wh
          box(wallX, centre, y + sill + wh + cap / 2, .21, cap, ww, tint)
          if (project && f === 0) {
            // Fit one pane through the rabbet, with an open reveal on either side.
            // The wall collider still keeps the visitor on the floor and behind glass.
            sidePane.position.set(X(edge - side * .133, centre), base + cy,
              Z(edge - side * .133, centre))
            sidePane.rotation.y = yaw + side * Math.PI / 2
            sidePane.scale.set(ww + .008, wh + .008, 1)
            sidePane.updateMatrix()
            sideGlazingPoses.push(sidePane.matrix.clone())
          } else {
            box(edge - side * .158, centre, cy, .024, wh, ww, '#424a42', 'neutral')
          }
          const frame = edge - side * .075
          const betweenStiles = ww - .158
          for (const end of [-1, 1]) {
            box(frame, centre + end * (ww * .5 - .042), cy, .071, wh, .074, finish, 'wood')
            box(frame, centre, cy + end * (wh * .5 - .041), .071, .077, betweenStiles, finish, 'wood')
            box(frame - side * .005, centre + end * (betweenStiles * .25 + .012),
              cy + wh * .16, .061, .045, betweenStiles * .5 - .025, finish, 'wood')
          }
          box(frame - side * .003, centre, cy, .065, wh - .166, .048, finish, 'wood')
          box(edge + side * .039, centre, y + sill - .034, .285, .087, ww + .23, stone, 'matte')
        }
      }
    }
    for (let f = 0; f < floors; f++) {
      for (let i = 0; i < cols; i++) {
        const u = (i + 0.5) * fw - w / 2,
          cy = f * fh + 1.44
        box(u, -face - .029, cy, .933, 1.26, .049, '#64716b', 'neutral')
        for (const side of [-1, 1]) {
          box(u + side * .478, -face - .063, cy, .081, 1.36, .074, '#6d6858', 'wood')
          box(u, -face - .063, cy + side * .64, .875, .076, .074, '#6d6858', 'wood')
        }
        box(u, -face - .069, cy, .042, 1.202, .060, '#8e8574', 'wood')
        box(u, -face - 0.104, cy - 0.72, 1.16, 0.1, 0.25, stone, 'matte')
      }
    }
    if (!project) for (const [left, right] of [
      [-w / 2, doorCenter - doorHalf - .023],
      [doorCenter + doorHalf + .023, w / 2],
    ]) {
      if (right - left > 0.03)
        box(
          (left + right) / 2,
          face - 0.014,
          0.17,
          right - left,
          0.34,
          0.12,
          '#c2bbae',
          'matte',
        )
    }
    if (!project) box(doorCenter - doorHalf - .04, face + .029, .375, .08, .075, .14, '#a29987', 'matte')
    if (!project) box(doorCenter + doorHalf + .04, face + .029, .375, .08, .075, .14, '#a29987', 'matte')
    box(doorCenter, face + .110, -.025, doorWidth + .10, .082, .47, stone, 'quarry')
    box(doorCenter, face - .074, .017, doorWidth - .065, .004, .024, '#81765f', 'metal')
    box(0, 0, h - 0.05, w + 0.27, 0.18, d + 0.22, stone, 'matte')
    // The coping covers the actual masonry courses without hiding the joints.
    if (!project) for (const [left, right] of [[-w / 2, doorCenter - doorHalf - .015], [doorCenter + doorHalf + .015, w / 2]]) {
      if (right > left) box((left + right) / 2, face + .071, .32, right - left, .065, .127, stone, 'matte')
    }
    for (const side of [-1, 1]) {
      const gableZ = upperProjection / 2
      m.add(
        upperProjection ? 'offsetGable' : 'gable',
        tint,
        X(side * (w * 0.5 - 0.082), gableZ),
        base + h + rise * 0.5,
        Z(side * (w * 0.5 - 0.082), gableZ),
        0.16,
        rise,
        d + upperProjection,
        yaw,
        0,
        0,
        'plaster',
      )
    }
    for (const side of [-1, 1]) {
      const wall = side > 0 ? frontRun : face
      const run = wall + eaveOverhang
      const angle = Math.atan2(rise, wall)
      const eave = ridge - run * Math.tan(angle)
      box(
        0,
        side * run / 2,
        (ridge + eave) / 2,
        w + .30,
        .121,
        run / Math.cos(angle),
        ['#ac8371', '#999d99', '#8d9294', '#b48c77', '#93978d'][b % 5],
        'slate',
        side * angle,
      )
      box(0, side * (run - .028), eave - .038, w + .27, .128, .086, '#8f7d68', 'wood')
    }
    const capColor = b % 3 === 0 ? '#966f5b' : '#858477'
    for (let i = 0, count = Math.ceil(w / .56); i < count; i++) {
      const span = (w+.32)/count
      box((i + .5) * span - (w + .32) * .5, 0, ridge + .053, span - .009, .114, .169, capColor, 'slate')
    }
    box(0, frontRun + eaveOverhang + .013, frontEaveY - .020, w + .28, .077, .127, '#726d60', 'metal')
    box(
      -w * 0.3,
      -d * 0.17,
      h + rise + 0.13,
      0.48,
      1.17,
      0.53,
      '#bb9c88',
      'plaster',
    )
    box(-w * 0.3, -d * 0.17, h + rise + 0.76, 0.61, 0.14, 0.65, stone, 'matte')
    for (const shift of [-0.12, 0.12])
      m.add(
        'round',
        '#826b58',
        X(-w * 0.3 + shift, -d * 0.17),
        base + h + rise + 0.96,
        Z(-w * 0.3 + shift, -d * 0.17),
        0.18,
        0.38,
        0.18,
        yaw,
        0,
        0,
        'neutral',
      )
    if (b % 3 !== 1) {
      const u = w * .18, v = d * .22
      const sill = ridge - (v + .32) * rise / frontRun
      box(u, v, sill + .26, .92, .77, .64, '#c1b9a8', 'plaster')
      box(
        u,
        v + .331,
        sill + .33,
        .65,
        .48,
        .026,
        '#8f9b98',
        'glass',
      )
      for (const side of [-1, 1]) {
        box(u + side * .326, v + .346, sill + .33, .050, .53, .048, dark, 'wood')
        box(u, v + .346, sill + .33 + side * .248, .65, .046, .048, dark, 'wood')
      }
      box(u, v + .349, sill + .33, .039, .52, .05, dark, 'wood')
      m.add(
        'pyramid',
        '#aca49d',
        X(u, v),
        base + sill + .825,
        Z(u, v),
        1.12,
        0.42,
        0.91,
        yaw,
        0,
        0,
        'slate',
      )
    }
  }
  m.box(-17.3, 5.4, -33, 3.2, 10.8, 3.35, '#ded2be', 0, 'plaster')
  obstruct(-17.3, -33, 3.2, 3.35, 0, 11.2, 0)
  m.box(-17.3, 11, -33, 3.54, 0.35, 3.65, '#c4b8a8')
  m.box(-17.3, 12.19, -33, 2.69, 2.1, 2.75, '#ccbfa7', 0, 'plaster')
  for (const dx of [-0.55, 0.55])
    m.box(-17.3 + dx, 12.15, -31.6, 0.67, 1.24, 0.056, '#403e35', 0, 'wood')
  m.add(
    'pyramid',
    '#8d9390',
    -17.3,
    15.05,
    -33,
    3.52,
    4.14,
    3.56,
    0,
    0,
    0,
    'slate',
  )
  m.add(
    'column',
    '#615d50',
    -17.3,
    17.34,
    -33,
    0.065,
    1.0,
    0.065,
    0,
    0,
    0,
    'metal',
  )
  buildOutskirts(m)
  if (sideGlazingPoses.length) {
    const glass = surfaceMaterial('glass', { color: '#c5d2cc' })
    glass.opacity = .24
    glass.roughness = .24
    glass.side = T.DoubleSide
    glass.forceSinglePass = true
    const pane = new T.PlaneGeometry(1, 1)
    for (const mesh of spatialInstances(sideGlazingPoses, pane, glass)) {
      mesh.name = 'Gallery side glazing'
      group.add(mesh)
      disposables.push(mesh)
    }
    disposables.push(pane, { dispose: () => releaseSurface(glass) })
    sideGlazing = glass
  }
  const tl = new T.TextureLoader()
  const ready = Promise.all([
    new GLTFLoader().loadAsync('/materials/joinery.glb'),
    ...['albedo', 'normal', 'arm'].map((t) =>
      tl.loadAsync('/materials/joinery-' + t + '.webp'),
    ),
  ] as const).then(([asset, ...maps]) => {
    const [albedo, normal, arm] = maps as T.Texture[]
    albedo.colorSpace = T.SRGBColorSpace
    maps.forEach((t) => {
      t.flipY = false
      t.anisotropy = 4
    })
    const metal = new T.MeshStandardMaterial({
      map: albedo,
      normalMap: normal,
      roughnessMap: arm,
      metalnessMap: arm,
      roughness: 1,
      metalness: 1,
    })
    const cleanup = new Set<T.Material>()
    for (const child of asset.scene.children) {
      const poses = openings.get(child.name as Joinery)
      if (!poses?.length) continue
      const bounds = new T.Box3().setFromObject(child),
        mid = bounds.getCenter(new T.Vector3()),
        size = bounds.getSize(new T.Vector3())
      child.traverse((node) => {
        if (!(node instanceof T.Mesh)) return
        const src = node.geometry as T.BufferGeometry
        src.translate(-mid.x, -bounds.min.y, 0)
        src.scale(1 / size.x, 1 / size.y, 1)
        const mat = node.material as T.Material
        cleanup.add(mat)
        disposables.push(src)
        for (const mesh of spatialInstances(poses, src, mat.name === 'glazing' ? glazing : metal)) {
          mesh.castShadow = mat.name !== 'glazing'
          mesh.receiveShadow = true
          if (!dead) group.add(mesh)
          disposables.push(mesh)
        }
      })
    }
    cleanup.forEach((mat) => mat.dispose())
    disposables.push(metal, ...maps)
    if (dead) disposables.splice(0).forEach((d) => d.dispose())
  })
  async function prepareGlass() {
    const reflection = await readReflection('street-glass', blocks)
    if (dead) { reflection.dispose(); return }
    glazing.envMap = reflection
    glazing.envMapIntensity = 0.7
    glazing.needsUpdate = true
    if (sideGlazing) {
      sideGlazing.envMap = reflection
      sideGlazing.envMapIntensity = .7
      sideGlazing.needsUpdate = true
    }
    disposables.push(reflection)
  }
  return {
    ready,
    prepareGlass,
    dispose() {
      dead = true
      releaseSurface(glazing)
      disposables.splice(0).forEach((d) => d.dispose())
    },
  }
}

export function sky(scene: T.Scene, blocks: boolean) {
  scene.background = new T.Color('#b7d1dc')
  let dead = false
  const owned: T.Texture[] = []
  let removeSky: (() => void) | undefined
  const yaw = -1.88
  scene.backgroundRotation.y = scene.environmentRotation.y = yaw
  scene.environmentIntensity = 1.04
  scene.backgroundIntensity = 0.94
  const background = new HDRLoader().setDataType(T.HalfFloatType)
    .loadAsync('/materials/late-afternoon.hdr').then((tex) => {
      if (dead) { tex.dispose(); return }
      tex.mapping = T.EquirectangularReflectionMapping
      removeSky = installDistantSky(scene, tex)
      owned.push(tex)
    })
  const illumination = readReflection('sky-light', blocks).then((tex) => {
    if (dead) { tex.dispose(); return }
    scene.environment = tex
    owned.push(tex)
  })
  const ready = Promise.allSettled([background, illumination])
  const sunDirection = new T.Vector3(0.76706, 0.31659, 0.55802).applyAxisAngle(
    new T.Vector3(0, 1, 0),
    yaw,
  )
  return {
    ready,
    sunDirection,
    dispose() {
      dead = true
      removeSky?.()
      scene.background = null
      scene.environment = null
      owned.forEach((t) => t.dispose())
    },
  }
}
