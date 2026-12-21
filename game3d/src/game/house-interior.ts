import * as T from 'three'
import type { Masonry } from './world-kit'
import { freskimHouse, freskimHouseName, houseDoor, houseDoorHeight, houseDoorWidth, houseSideWindow } from './houses'
import { buildingByHouse } from './exhibits'
import { createWorkspaceProps } from './workspace-props'

export { setFreskimWorkspace } from './workspace-props'

type Interior = {
  index: number; width: number; depth: number; height: number
  x: number; z: number; yaw: number; base: number; tint: string
  collision(u: number, v: number, w: number, d: number, low: number, high: number, turn?: number): void
}
type Finish = keyof Masonry['finishes']

export function furnishHouse(m: Masonry, scene: T.Group, room: Interior, exterior = scene) {
  const { index, width, depth, height, x, z, yaw, base, tint, collision } = room
  const c = Math.cos(yaw), s = Math.sin(yaw), rear = -depth / 2
  const point = (u: number, y: number, v: number) => new T.Vector3(x + c*u + s*v, base + y, z - s*u + c*v)
  const box = (u: number, v: number, y: number, w: number, h: number, d: number,
    tone: string, finish: Finish = 'wood', turn = 0, pitch = 0) => {
    const p = point(u, y, v)
    m.add('box', tone, p.x, p.y, p.z, w, h, d, yaw + turn, 0, pitch, finish)
  }
  const resources: { dispose(): void }[] = []
  const print = (u: number, v: number, y: number, w: number, h: number, turn: number,
    paint: (ink: CanvasRenderingContext2D) => void, pitch = 0, target = scene,
    mask = false) => {
    const pad = document.createElement('canvas')
    pad.width = mask ? 1024 : 384
    pad.height = Math.round(pad.width * h / w)
    const ink = pad.getContext('2d')!
    paint(ink)
    const map = new T.CanvasTexture(pad)
    map.colorSpace = T.SRGBColorSpace
    const mat = new T.MeshBasicMaterial({map, toneMapped: false, alphaTest: mask ? .4 : 0})
    const geometry = new T.PlaneGeometry(w, h)
    const item = new T.Mesh(geometry, mat)
    item.position.copy(point(u, y, v))
    item.rotation.set(pitch, yaw + turn, 0, 'YXZ')
    target.add(item)
    resources.push(geometry, mat, map)
  }

  const studio = index === freskimHouse
  const project = buildingByHouse.get(index)
  const timber = project?.wood ?? ['#b09573', '#a4805e', '#bb9b79'][index % 3]
  const textile = ['#697e77', '#92746b', '#677384', '#787957'][index % 4]
  const casing = studio ? '#cfb797' : ['#b7a58b', '#b7ad95', '#ad967d'][index % 3]
  const back = rear + .28
  const face = depth / 2, door = houseDoor(index, width)
  box(0, 0, studio ? -.030 : -.025, width - .22, studio ? .072 : .076, depth - .25, timber)
  box(0, 0, height - .10, width - .17, .16, depth - .19,
    studio ? '#e7dccb' : '#e6decc', studio ? 'painted' : 'plaster')
  box(0, back - .042, (height - .18) / 2, width - .37, height - .18, .044,
    studio ? '#c9bba6' : project?.wall ?? tint, studio ? 'painted' : 'plaster')
  // The casing and skirting stop at a clear doorway.
  const doorWidth = houseDoorWidth(index), doorEdge = doorWidth / 2
  for (const side of [-1, 1])
    box(door + side * (doorEdge + .054), face - .274, (houseDoorHeight - .022) / 2,
      .108, houseDoorHeight - .022, .049, casing)
  box(door, face - .274, houseDoorHeight + .029, doorWidth + .217, .102, .049, casing)
  const skirting = studio ? '#a48f76' : '#9e8d76'
  box(0, back, .073, width - .41, .12, .043, skirting)
  for (const [left, right] of [[-width / 2 + .21, door - doorEdge - .11],
    [door + doorEdge + .11, width / 2 - .21]])
    if (right > left)
      box((left + right) / 2, face - .268, .073, right - left, .12, .044, skirting)

  const { bay: sideBay, width: sideWindowWidth, height: sideWindowHeight, sill: sideSill } =
    houseSideWindow(depth, height)
  const sideWindowY = sideSill + sideWindowHeight / 2
  for (const side of [-1, 1]) {
    const edge = side * width / 2
    box(edge - side * .270, 0, .073, .047, .12, depth - .55, skirting)
    for (const v of [-sideBay / 2, sideBay / 2]) {
      const trim = edge - side * .239
      for (const sign of [-1, 1]) {
        box(trim, v + sign * (sideWindowWidth / 2 + .032), sideWindowY,
          .10, sideWindowHeight + .008, .067, casing)
        box(trim, v, sideWindowY + sign * (sideWindowHeight / 2 + .042),
          .10, .072, sideWindowWidth + .13, casing)
        box(edge - side * .225, v + sign * (sideWindowWidth * .25 + .008),
          sideWindowY + sideWindowHeight * .16, .062, .037, sideWindowWidth * .5 - .04, casing)
      }
      box(edge - side * .228, v, sideWindowY, .071, sideWindowHeight - .022, .052, casing)
      box(edge - side * .306, v, sideSill - .052, .22, .093, sideWindowWidth + .21,
        studio ? '#a08763' : timber)
    }
  }
  box(0, 0, height - .208, .52, .060, .28, '#b0a38f', 'neutral')
  box(0, 0, height - .242, .46, .011, .224, '#e5cfa7', 'neutral')
  if (project) return
  // Furniture follows the rear wall and keeps a clear route from the door.
  if (!studio) {
    const side = door < 0 ? 1 : -1
    const u = side * Math.min(width * .26, 1.48)
    if (index % 3 === 0) {
      box(u, back + .42, .24, 1.72, .35, .73, '#6d6353')
      for (const seat of [-1, 1]) {
        box(u + seat * .363, back + .37, .455, .707, .15, .70, textile, 'neutral')
        box(u + seat * .363, back + .10, .712, .705, .35, .188, textile, 'neutral', 0, -.11)
      }
      for (const a of [-.785, .785]) {
        box(u + a, back + .35, .54, .145, .244, .79, textile, 'neutral')
        box(u + a, back + .42, .043, .116, .089, .63, '#635446')
      }
      collision(u, back + .38, 1.77, .85, 0, .92)
    } else if (index % 3 === 1) {
      box(u, back + .12, .79, 1.45, 1.50, .26, '#8e755d')
      for (const side of [-1, 1]) box(u + side * .713, back + .205, .79, .056, 1.53, .43, timber)
      for (const y of [.27, .69, 1.12, 1.54]) {
        box(u, back + .22, y, 1.368, .052, .48, timber)
        for (let j = 0; j < 5; j++)
          box(u + (j - 2) * .15, back + .24, y + .14, .11, .22 + (j % 3) * .038, .18,
            ['#597172', '#aba584', '#8e654f', '#737761', '#a38d78'][j], 'neutral')
      }
      collision(u, back + .14, 1.49, .61, 0, 1.58)
    } else {
      // Leave an actual opening in the worktop for the stainless basin.
      box(u, back + .265, .353, 1.56, .67, .49, '#817d65', 'neutral')
      const sinkX = u + .463, sinkZ = back + .344, sinkWidth = .434, sinkDepth = .353
      const left = u - .8085, right = u + .8085, wall = back + .0045, front = back + .5995
      const cutLeft = sinkX - sinkWidth / 2, cutRight = sinkX + sinkWidth / 2
      const cutBack = sinkZ - sinkDepth / 2, cutFront = sinkZ + sinkDepth / 2
      for (const [a, b, rear, edge] of [
        [left, cutLeft, wall, front], [cutRight, right, wall, front],
        [cutLeft, cutRight, wall, cutBack], [cutLeft, cutRight, cutFront, front],
      ]) box((a + b) / 2, (rear + edge) / 2, .797, b - a, .067, edge - rear, '#c2ab86', 'matte')
      box(u, back + .256, .993, 1.54, .30, .042, '#bca492', 'matte')
      for (const x of [-.508, 0, .508]) {
        box(u + x, back + .52, .384, .48, .647, .044, '#a48a6b')
        box(u + x, back + .547, .619, .147, .023, .025, '#554e3e', 'metal')
      }
      for (const sign of [-1, 1]) {
        box(sinkX + sign * (sinkWidth / 2 - .011), sinkZ, .777, .022, .106, sinkDepth, '#747c76', 'metal')
        box(sinkX, sinkZ + sign * (sinkDepth / 2 - .011), .777, sinkWidth - .044, .106, .022, '#747c76', 'metal')
        box(sinkX + sign * sinkWidth / 2, sinkZ, .833, .032, .010, sinkDepth + .032, '#a09f91', 'metal')
        box(sinkX, sinkZ + sign * sinkDepth / 2, .833, sinkWidth - .032, .010, .032, '#a09f91', 'metal')
      }
      box(sinkX, sinkZ, .728, sinkWidth - .04, .012, sinkDepth - .04, '#6c746d', 'metal')
      const drain = point(sinkX, .736, sinkZ - .028)
      m.add('column', '#343b36', drain.x, drain.y, drain.z, .055, .004, .055, 0, 0, 0, 'metal')
      box(sinkX, back + .128, .910, .023, .155, .023, '#a4a294', 'metal')
      box(sinkX, back + .186, .985, .027, .022, .130, '#a4a294', 'metal')
      box(sinkX, back + .247, .972, .027, .041, .023, '#91968a', 'metal')
      collision(u, back + .302, 1.617, .595, 0, .86)
    }
    box(-u * .43, back + .34, .35, .64, .69, .59, timber)
    box(-u * .43, back + .34, .724, .70, .063, .65, '#b3a385')
    box(-u * .43, back + .34, .829, .23, .16, .22, '#a88365', 'matte')
    collision(-u * .43, back + .34, .70, .65, 0, .76)
    return
  }

  // The painted lining follows the same side openings as the masonry.
  for (const side of [-1, 1]) {
    const wall = side * (width / 2 - .218), col = '#d3c6b1'
    const bottom = sideSill - .055, top = sideSill + sideWindowHeight + .062
    box(wall, 0, bottom / 2, .04, bottom, depth - .342, '#c4b69e', 'painted')
    box(wall, 0, (height - .17 + top) / 2, .04, height - .17 - top,
      depth - .342, col, 'painted')
    const gap = sideBay - sideWindowWidth - .106
    box(wall, 0, (bottom + top) / 2, .04, top - bottom, gap, col, 'painted')
    for (const end of [-1, 1])
      box(wall, end * (sideBay - gap * .25 - .086), (bottom + top) / 2, .04,
        top - bottom, gap * .50 - .17, col, 'painted')
  }
  // Individually laid oak boards keep the surface flat for the rolling chair.
  const boards = 12, span = width - .252, run = (depth - .27) / boards
  const oak = ['#a88f72', '#ad9679', '#9f8468', '#af9375', '#a18c73']
  for (let row = 0; row < boards; row++) {
    const v = (row + .5 - boards / 2) * run
    const cut = span * ([.16, .385, .235][row % 3] - .5)
    const scores = [-span / 2, cut, cut + span * .42, span / 2]
    for (let n = 0; n < 3; n++)
      box((scores[n] + scores[n + 1]) / 2, v, .010, scores[n + 1] - scores[n] - .003,
        .009, run - .004, oak[(row + n * 2) % oak.length])
  }

  // Both sides of the sash have framing. The tinted pane sits in its rebate.
  const glassPad = document.createElement('canvas')
  glassPad.width = 160
  glassPad.height = 224
  const glassInk = glassPad.getContext('2d')!
  const frost = glassInk.createLinearGradient(16, 0, 137, glassPad.height)
  frost.addColorStop(0, '#9daca4')
  frost.addColorStop(.58, '#78877e')
  frost.addColorStop(1, '#5e706a')
  glassInk.fillStyle = frost
  glassInk.fillRect(0, 0, glassPad.width, glassPad.height)
  const reflectedLight = glassInk.createRadialGradient(35, 46, 7, 35, 46, 118)
  reflectedLight.addColorStop(0, 'rgba(234, 227, 202, 0.26)')
  reflectedLight.addColorStop(1, 'rgba(211, 220, 206, 0)')
  glassInk.fillStyle = reflectedLight
  glassInk.fillRect(0, 0, glassPad.width, glassPad.height)
  const reflectedRoof = glassInk.createLinearGradient(0, 127, 0, 204)
  reflectedRoof.addColorStop(0, 'rgba(55, 71, 65, 0)')
  reflectedRoof.addColorStop(.52, 'rgba(55, 71, 65, .18)')
  reflectedRoof.addColorStop(1, 'rgba(55, 71, 65, 0)')
  glassInk.fillStyle = reflectedRoof
  glassInk.fillRect(0, 127, glassPad.width, 77)
  const rakingLight = glassInk.createLinearGradient(13, 36, 105, 91)
  rakingLight.addColorStop(0, 'rgba(237, 241, 224, 0)')
  rakingLight.addColorStop(.46, 'rgba(237, 241, 224, .17)')
  rakingLight.addColorStop(.66, 'rgba(237, 241, 224, 0)')
  glassInk.fillStyle = rakingLight
  glassInk.fillRect(0, 0, glassPad.width, glassPad.height)
  const glassMap = new T.CanvasTexture(glassPad)
  glassMap.colorSpace = T.SRGBColorSpace
  const paneGeometry = new T.PlaneGeometry(sideWindowWidth, sideWindowHeight)
  const paneMaterial = new T.MeshBasicMaterial({ map: glassMap, toneMapped: false })
  const panes = new T.InstancedMesh(paneGeometry, paneMaterial, 4)
  panes.name = 'Freskim workspace frosted sash'
  const pane = new T.Object3D()
  let opening = 0
  for (const side of [-1, 1]) {
    const edge = side * width / 2
    for (const v of [-sideBay / 2, sideBay / 2]) {
      pane.position.copy(point(edge - side * .179, sideWindowY, v))
      pane.rotation.y = yaw - side * Math.PI / 2
      pane.updateMatrix()
      panes.setMatrixAt(opening++, pane.matrix)
    }
  }
  panes.instanceMatrix.needsUpdate = true
  scene.add(panes)
  resources.push(paneGeometry, paneMaterial, glassMap, panes)

  const desktopZ = rear + .70, screenTurn = .27
  const walnut = '#9e7655', charcoal = '#384246', brass = '#a68b61'
  // Three acoustic panels and a continuous desk raceway conceal the wiring.
  for (const centre of [-.98, 0, .98]) {
    box(centre, back + .010, 1.635, .928, 1.145, .067, '#505c57', 'neutral')
    for (let slot = -4; slot <= 4; slot++)
      box(centre + slot * .098, back + .058, 1.635, .041, 1.098, .028,
        ['#b2936c', '#967b59', '#a78a65'][Math.abs(slot) % 3])
    for (const end of [-1, 1])
      box(centre, back + .062, 1.635 + end * .557, .915, .022, .022, '#978157')
  }
  box(0, desktopZ, .778, 2.91, .079, .94, walnut)
  box(0, desktopZ + .461, .775, 2.886, .054, .016, '#72543e')
  box(0, desktopZ - .323, .701, 2.68, .061, .129, '#4b524d', 'metal')
  for (const leg of [-1.31, 1.31]) {
    box(leg, desktopZ, .375, .079, .75, .073, charcoal, 'metal')
    box(leg, desktopZ, .047, .087, .065, .68, charcoal, 'metal')
  }
  const towerX = 1.06, towerFront = desktopZ + .139
  box(towerX, desktopZ - .10, .397, .378, .587, .46, charcoal, 'metal')
  box(towerX, towerFront, .408, .335, .558, .021, '#323b39', 'neutral')
  box(towerX, towerFront + .017, .661, .314, .034, .013, '#4e5852', 'metal')
  box(towerX + .103, towerFront + .025, .661, .027, .012, .009, '#c0c3a2', 'neutral')
  for (const y of [.281, .446]) {
    const p = point(towerX, y, towerFront + .015)
    m.add('rim', '#5f6f60', p.x, p.y, p.z, .139, .139, .042, yaw, 0, 0, 'metal')
    for (const slat of [-.045, -.029, -.013, .013, .029, .045])
      box(towerX, towerFront + .019, y + slat, .116, .005, .013, '#728373', 'neutral')
  }
  for (const offset of [-.128, .128])
    box(towerX + offset, desktopZ -.087, .091, .05, .042, .37, '#343b37', 'neutral')

  box(-.112, -1.157, .821, .87, .007, .240, '#50564d', 'neutral')
  box(-.24, -1.145, .828, .575, .015, .232, '#363e40', 'neutral')
  const keyRows: [string, number][][] = [
    [['Esc', 1], ...'1234567890'.split('').map(letter => [letter, 1] as [string, number]), ['−', 1], ['=', 1], ['Back', 2]],
    [['Tab', 1.5], ...'QWERTYUIOP'.split('').map(letter => [letter, 1] as [string, number]), ['[', 1], [']', 1], ['\\', 1.5]],
    [['Caps', 1.75], ...'ASDFGHJKL'.split('').map(letter => [letter, 1] as [string, number]), [';', 1], ["'", 1], ['Enter', 2.25]],
    [['Shift', 2.25], ...'ZXCVBNM'.split('').map(letter => [letter, 1] as [string, number]), [',', 1], ['.', 1], ['/', 1], ['Shift', 2.75]],
    [['Ctrl', 1.25], ['Win', 1.25], ['Alt', 1.25], ['', 6.25], ['Alt', 1.25], ['Fn', 1.25], ['Menu', 1.25], ['Ctrl', 1.25]],
  ]
  const keyWidth = .550, keyDepth = .205, unit = keyWidth / 15, rowPitch = keyDepth / keyRows.length
  const keyCentre = -.24, keyZ = -1.145
  const keys: {label: string; u: number; v: number; width: number}[] = []
  keyRows.forEach((row, rowIndex) => {
    let left = keyCentre - keyWidth / 2
    for (const [label, width] of row) {
      const wide = width * unit
      const u = left + wide / 2, v = keyZ - keyDepth / 2 + (rowIndex + .5) * rowPitch
      const accent = label === 'Esc' || label === 'Enter'
      box(u, v, .839, wide - .0038, .012, rowPitch - .0045,
        accent ? '#72685b' : width > 1 ? '#41494c' : '#535d60', 'neutral')
      keys.push({label, u, v, width: wide})
      left += wide
    }
  })
  // One printed mask follows the raised keys without obscuring the joints or fingers.
  print(keyCentre, keyZ, .8455, keyWidth, keyDepth, 0, ink => {
    const sw = ink.canvas.width, sh = ink.canvas.height
    ink.textAlign = 'center'
    ink.textBaseline = 'middle'
    ink.fillStyle = '#e6e9e3'
    for (const key of keys) {
      ink.font = (key.label.length > 2 ? '21px' : '27px') + ' Arial, sans-serif'
      ink.fillText(key.label, (key.u - keyCentre + keyWidth / 2) * sw / keyWidth,
        (key.v - keyZ + keyDepth / 2) * sh / keyDepth)
    }
  }, -Math.PI / 2, scene, true)
  const mouse = point(.242, .847, -1.156)
  m.add('ball', '#41494d', mouse.x, mouse.y, mouse.z, .102, .044, .147, yaw, 0, 0, 'neutral')
  box(.242, -1.183, .869, .015, .007, .026, '#798280', 'neutral')
  box(.242, -1.205, .863, .0018, .003, .016, '#242a2d', 'neutral')

  box(-.34, desktopZ - .18, 1.27, .99, .575, .064, '#343839', 'metal', screenTurn)
  box(-.34, desktopZ - .162, .956, .076, .258, .075, '#4b5655', 'metal', screenTurn, -.14)
  box(-.34, desktopZ - .079, .835, .294, .032, .233, charcoal, 'metal', screenTurn)
  box(-1.114, desktopZ - .082, .832, .238, .026, .209, '#555b51', 'metal')
  const elbow = point(-1.113, 1.234, desktopZ - .160)
  const shade = point(-.940, 1.387, desktopZ - .099)
  m.beam(point(-1.113, .848, desktopZ - .082), elbow, .039, brass, 'column', 'metal')
  m.beam(elbow, shade, .034, brass, 'column', 'metal')
  box(-.888, desktopZ - .069, 1.385, .226, .051, .119, '#465148', 'metal')
  box(-.888, desktopZ - .069, 1.356, .193, .009, .092, '#ead498', 'neutral')

  // Low storage, books, a notebook and a planter occupy the service side of the room.
  box(-2.21, back + .31, .0265, .862, .024, .421, '#645745')
  box(-2.21, back + .29, .347, .92, .62, .47, '#68756b', 'neutral')
  box(-2.21, back + .302, .675, .97, .055, .52, walnut)
  for (const side of [-1, 1]) {
    box(-2.21 + side * .217, back + .535, .363, .412, .526, .027, '#988061')
    box(-2.21 + side * .115, back + .554, .412, .023, .120, .025, brass, 'metal')
  }
  const bindings = ['#627a79', '#81705d', '#a49a77', '#888068', '#6b7467']
  for (let i = 0; i < bindings.length; i++) {
    const u = -2.42 + i * .072, h = .215 + (i % 3) * .056, y = .705 + h / 2
    box(u, back + .252, y, .050, h - .012, .157, '#cfbf9e', 'neutral')
    box(u, back + .335, y, .063, h, .027, bindings[i], 'neutral')
    for (const side of [-1, 1])
      box(u + side * .029, back + .255, y, .005, h, .165, bindings[i], 'neutral')
  }
  collision(-2.21, back + .302, .97, .52, 0, .70)
  const plantBase = .0145, plantRim = .469
  const plant = point(-2.76, (plantBase + plantRim) / 2, -.465)
  m.add('tapered', '#a18469', plant.x, plant.y, plant.z, .375, plantRim - plantBase, .375,
    yaw, 0, 0, 'matte')
  const rim = point(-2.76, plantRim, -.465)
  m.add('round', '#50473b', rim.x, rim.y + .004, rim.z, .291, .013, .291,
    yaw, 0, 0, 'neutral')
  m.add('rim', '#a08066', rim.x, rim.y + .012, rim.z, .315, .315, .262,
    yaw, 0, Math.PI / 2, 'quarry')
  const leafShape = new T.PlaneGeometry(2, 1, 4, 8)
  const position = leafShape.attributes.position
  const tints = []
  for (let i = 0; i < position.count; i++) {
    const across = position.getX(i)
    const along = position.getY(i) + .5
    const width = .54 * Math.pow(Math.sin(Math.PI * along), .8) * (1.20 - .40 * along)
    position.setXYZ(i, across * width, along, .25 * along * along + .14 * width * (1 - across * across))
    const shade = .88 + .12 * (1 - Math.abs(across))
    tints.push(shade, shade, shade)
  }
  leafShape.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
  leafShape.computeVertexNormals()
  const leafMaterial = new T.MeshStandardMaterial({side: T.DoubleSide, vertexColors: true, roughness: .72})
  const stems = [[-.21,.10,.96],[-.11,-.13,1.18],[.03,.085,1.22],[.19,.055,1.08],[.14,-.16,.90]]
  const leaves = new T.InstancedMesh(leafShape, leafMaterial, stems.length * 3)
  const placement = new T.Object3D()
  for (const [i, [u, v, y]] of stems.entries()) {
    const start = point(-2.76, .46, -.465), end = point(-2.76 + u, y, -.465 + v)
    m.beam(start, end, .013, '#647250', 'column', 'neutral')
    for (let j = 0; j < 3; j++) {
      placement.position.copy(start).lerp(end, .54 + j * .22)
      placement.rotation.set(.46 + (i + j) % 4 * .21, yaw + i * 1.25 + j * 1.85, (j === 1 ? 1 : -1) * (.92 + j * .09))
      placement.scale.set(.13 + .018 * j, .18 + .025 * i, .17)
      placement.updateMatrix()
      leaves.setMatrixAt(i * 3 + j, placement.matrix)
      leaves.setColorAt(i * 3 + j, new T.Color(['#637d4d', '#70854f', '#52703f'][(i + j) % 3]))
    }
  }
  leaves.name = 'Workspace planter foliage'
  leaves.receiveShadow = true
  scene.add(leaves)
  resources.push(leaves, leafShape, leafMaterial)
  collision(-2.76, -.465, .39, .39, 0, .49)

  const sketchTurn = -.14, sketchPitch = -1.24
  box(.769, desktopZ + .116, .883, .408, .307, .015, '#795e45', 'wood', sketchTurn, sketchPitch)
  box(.769, desktopZ + .003, .854, .36, .066, .16, '#72533e')
  print(.769, desktopZ + .120, .895, .382, .279, sketchTurn, ink => {
    ink.fillStyle = '#e5d7be'
    ink.fillRect(0, 0, 384, 281)
    ink.fillStyle = '#504436'
    ink.font = 'bold 18px Georgia, serif'
    ink.fillText('Canal elevation', 24, 34)
    ink.fillStyle = '#785e4c'
    ink.font = '14px sans-serif'
    ink.fillText('ILLUSTRATIVE STUDY', 24, 56)
    ink.strokeStyle = '#786956'
    ink.lineWidth = 2
    ink.beginPath()
    ink.moveTo(24, 215)
    ink.lineTo(110, 168)
    ink.bezierCurveTo(158, 113, 218, 111, 273, 157)
    ink.lineTo(360, 196)
    ink.moveTo(24, 225)
    ink.lineTo(116, 187)
    ink.bezierCurveTo(163, 134, 225, 131, 275, 176)
    ink.lineTo(360, 207)
    ink.stroke()
    for (let i = 0; i < 11; i++) {
      const x = 77 + i * 23
      const y = 141 + 44 * ((i - 5) / 5) ** 2
      ink.beginPath()
      ink.moveTo(x, y - 34)
      ink.lineTo(x, y + 20)
      ink.stroke()
    }
    ink.strokeStyle = '#b69573'
    ink.lineWidth = 1
    ink.strokeRect(13, 13, 358, 255)
    ink.beginPath()
    ink.moveTo(27, 243)
    ink.bezierCurveTo(112, 231, 202, 251, 359, 227)
    ink.stroke()
  }, sketchPitch)

  collision(0, desktopZ, 2.91, .94, 0, .82)
  collision(-.60, -.42, .61, .64, 0, 1.105, -.40)
  box(-.11, rear + 1.75, .019, 2.15, .011, 1.48, '#5e6e64', 'neutral')
  for (const side of [-1, 1]) {
    box(-.11 + side * 1.015, rear + 1.75, .025, .019, .004, 1.355, '#b2a483', 'neutral')
    box(-.11, rear + 1.75 + side * .687, .025, 2.014, .004, .018, '#b2a483', 'neutral')
  }
  resources.push(createWorkspaceProps(scene, point, yaw, desktopZ, screenTurn))

  m.inLayer(0, () => box(door + .98, depth / 2 + .109, 1.58, .63, .34, .046, '#3c4642', 'metal'))
  print(door + .98, depth / 2 + .136, 1.58, .56, .285, 0, ink => {
    ink.fillStyle = '#35433e'
    ink.fillRect(0, 0, 384, 200)
    ink.textAlign = 'center'
    ink.fillStyle = '#fff0d4'
    ink.font = 'bold 31px sans-serif'
    ink.fillText(freskimHouseName, 192, 91)
    ink.fillStyle = '#dfc398'
    ink.font = '21px sans-serif'
    ink.fillText('WORKSPACE', 192, 129)
  }, 0, exterior)
  return {dispose() { resources.forEach(resource => resource.dispose()) }}
}
