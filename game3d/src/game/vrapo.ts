import * as T from 'three'
import { displayFace, textFace } from '../type'
import type { VenueMotion } from './observatory'
import type { VenueKit } from './venue-kit'

const brick = '#c7352c', chalk = '#f5f2ea', asphalt = '#222521', canalBlue = '#c9deeb'
const timber = '#ad8260', frame = '#514941', stone = '#b5aa97'
const board = { x: -.65, y: 1.33, z: .089, width: 1.49, height: 1.14 }
const routeOrigin = .012
const routePoints = [
  [-.47, -.26], [-.36, -.29], [-.21, -.22], [-.105, -.25], [.11, -.16],
  [.27, -.035], [.31, .08], [.22, .21], [.06, .25], [-.10, .14], [-.31, .16], [-.42, .07],
]
const phone = { x: .76, y: 1.33, z: .134, width: .61 }

function handset(w: number, h: number, radius: number, depth: number) {
  const x = w / 2, y = h / 2
  const shape = new T.Shape()
  shape.moveTo(-x + radius, -y)
  shape.lineTo(x - radius, -y)
  shape.quadraticCurveTo(x, -y, x, -y + radius)
  shape.lineTo(x, y - radius)
  shape.quadraticCurveTo(x, y, x - radius, y)
  shape.lineTo(-x + radius, y)
  shape.quadraticCurveTo(-x, y, -x, y - radius)
  shape.lineTo(-x, -y + radius)
  shape.quadraticCurveTo(-x, -y, -x + radius, -y)
  return new T.ExtrudeGeometry(shape, {
    depth, bevelThickness: .003, bevelSize: .004, bevelSegments: 2, curveSegments: 5,
  }).translate(0, 0, -depth / 2)
}

function paintTrail(ctx: CanvasRenderingContext2D, size: number, curve: T.CatmullRomCurve3) {
  ctx.save()
  ctx.scale(size / 540, size / 414)
  ctx.fillStyle = chalk
  ctx.fillRect(0, 0, 540, 414)
  // Shaded banks and contour lines give the route a printed topographic context.
  ctx.fillStyle = '#e3dfcf'
  ctx.fillRect(16, 58, 508, 298)
  ctx.save()
  ctx.beginPath()
  ctx.rect(16, 58, 508, 298)
  ctx.clip()
  ctx.strokeStyle = '#c2bb9f'
  ctx.lineWidth = 1
  for (let contour = 0; contour < 14; contour++) {
    ctx.beginPath()
    for (let i = 0; i <= 96; i++) {
      const a = (i * Math.PI) / 48
      const r = 20 + 14 * contour + 6 * Math.cos(3 * a) + 8 * Math.sin(2 * a + .5)
      const x = 340 + 1.19 * r * Math.cos(a), y = 148 + .82 * r * Math.sin(a)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.moveTo(136, 45)
  ctx.bezierCurveTo(83, 107, 180, 133, 96, 195)
  ctx.bezierCurveTo(23, 247, 151, 271, 60, 365)
  ctx.strokeStyle = '#a1bac4'
  ctx.lineWidth = 30
  ctx.stroke()
  ctx.strokeStyle = canalBlue
  ctx.lineWidth = 26
  ctx.stroke()
  ctx.beginPath()
  const point = new T.Vector3()
  for (let i = 0; i <= 64; i++) {
    curve.getPointAt(i / 64, point)
    const x = 270 + (point.x - board.x) * 540 / board.width
    const y = 207 - (point.y - board.y) * 414 / board.height
    if (i === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  ctx.strokeStyle = chalk
  ctx.lineWidth = 7
  ctx.stroke()
  ctx.strokeStyle = '#795f53'
  ctx.lineWidth = 3
  ctx.setLineDash([3, 5])
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = asphalt
  ctx.font = displayFace(27)
  ctx.fillText('Shtegu demonstrues', 19, 39)
  ctx.font = textFace(16, 600)
  ctx.fillText('Ilustrim i konceptit', 19, 389)
  ctx.fillStyle = '#66564b'
  ctx.font = textFace(14, 600)
  ctx.textAlign = 'right'
  ctx.fillText('Nisja → Mbërritja', 520, 389)
  ctx.restore()
}

export const vrapoDemoSeconds = 5.4

export function buildVrapo(k: VenueKit): VenueMotion {
  // Slim steel posts on individual cut-stone feet, with a slatted rest bench.
  for (const x of [-1.49, 1.19]) {
    k.box(x, .029, -.26, .29, .17, .37, stone, [0, 0, 0], 'quarry')
    k.box(x, .128, -.26, .248, .041, .32, frame, [0, 0, 0], 'metal')
    k.box(x, 1.145, -.26, .101, 2.02, .106, frame, [0, 0, 0], 'metal')
    k.collider(x, -.26, .30, .38, 0, 2.2)
  }
  k.box(-.15, 1.11, -.23, 2.78, .12, .078, frame, [0, 0, 0], 'metal')
  k.box(-.15, 1.77, -.23, 2.78, .096, .075, frame, [0, 0, 0], 'metal')
  k.box(-.15, 2.095, -.145, 2.82, .31, .24, timber, [0, 0, 0], 'wood')
  // Pressed metal weather cap with a turned drip edge over the display.
  k.box(-.15, 2.298, -.06, 2.94, .036, .49, frame, [.09, 0, 0], 'metal')
  k.box(-.15, 2.267, .178, 2.94, .035, .024, '#686459', [0, 0, 0], 'metal')
  for (const x of [-1.47, -.15, 1.17])
    k.box(x, 2.272, -.051, .061, .035, .401, '#605a50', [.09, 0, 0], 'metal')
  k.box(-.15, 1.933, -.058, 2.80, .013, .069, brick)
  // A matte enamel fascia carries the official mark and trail sign.
  k.box(-.15, 2.093, -.012, 2.71, .248, .018, chalk, [0, 0, 0], 'lamp')
  k.sign(.39, 2.092, .001, 1.42, .21, 'VRAPO · PIKA E SHTEGUT', chalk, asphalt)
  const logo = k.picture(-.83, 2.094, .001, .793, .203, '/media/vrapo-wordmark.webp', true)
  const logoMaterial = logo.material as T.MeshBasicMaterial
  logoMaterial.alphaTest = .42
  logoMaterial.color.set(chalk)
  logo.name = 'Vrapo / official wordmark'

  k.box(board.x, board.y, -.073, 1.66, 1.27, .30, timber, [0, 0, 0], 'wood')
  k.box(board.x, board.y, .073, 1.55, 1.196, .026, frame, [0, 0, 0], 'metal')
  const curve = new T.CatmullRomCurve3(routePoints.map(([x, y]) =>
    new T.Vector3(board.x + x, board.y + y, board.z + routeOrigin)),
  )
  k.stationPage([board.x, board.y, board.z], board.width, board.height, [0, 0, 0], 1, false,
    'vrapo-map', (ctx, tile) => paintTrail(ctx, tile, curve))
  for (const x of [-1, 1]) for (const y of [-1, 1]) {
    k.cylinder(board.x + x * .785, board.y + y * .606, .084, .013, .013, .018, '#9b9588', 8,
      'metal', [Math.PI / 2, 0, 0])
  }
  k.collider(board.x, -.073, 1.66, .34, .67, 1.98)

  k.box(phone.x, phone.y, -.08, .83, 1.29, .31, timber, [0, 0, 0], 'wood')
  const casework = handset(.686, 1.208, .088, .09), face = handset(.657, 1.179, .076, .015)
  k.ge(casework, '#68625b', [phone.x, phone.y, .073], [1, 1, 1], [0, 0, 0], 'metal')
  k.ge(face, asphalt, [phone.x, phone.y, .121])
  casework.dispose()
  face.dispose()
  k.box(phone.x + .349, phone.y + .27, .08, .016, .14, .035, frame, [0, 0, 0], 'metal')
  k.box(phone.x - .349, phone.y + .296, .08, .016, .078, .035, frame, [0, 0, 0], 'metal')
  k.box(phone.x - .349, phone.y + .183, .08, .016, .075, .035, frame, [0, 0, 0], 'metal')
  k.box(phone.x, phone.y + .5, phone.z, .134, .022, .01, '#444a46')
  k.box(phone.x, phone.y - .51, phone.z, .17, .012, .01, '#b7baaf')
  const shot = k.picture(phone.x, phone.y + .018, phone.z, phone.width, phone.width * 940 / 780,
    '/media/vrapo-saved-walk.webp', true)
  shot.name = 'Vrapo / official development screenshot'
  k.sign(phone.x, .914, phone.z, .588, .11, 'Shembull sintetik', asphalt, chalk)
  k.collider(phone.x, -.08, .83, .41, .68, 2)

  const seatX = 1.49, seatZ = -.035
  for (const x of [1.19, 1.79]) {
    k.box(x, .18, -.16, .10, .33, .315, stone, [0, 0, 0], 'quarry')
    k.box(x, .329, seatZ, .074, .094, .59, frame, [0, 0, 0], 'metal')
  }
  for (let i = 0; i < 4; i++) {
    k.box(seatX, .39, seatZ + (i - 1.5) * .143, .92, .066, .126,
      i % 2 ? '#a57754' : '#b08561', [0, 0, 0], 'wood')
  }
  k.collider(seatX, seatZ, .95, .60, 0, .425)

  const segments = 64, sides = 5
  const ink = new T.MeshBasicMaterial({ color: brick, toneMapped: false })
  const markerInk = new T.MeshBasicMaterial({ color: chalk, toneMapped: false })
  k.owned.push(ink, markerInk)
  const trace = new T.Mesh(new T.TubeGeometry(curve, segments, .0075, sides, false), ink)
  const marker = new T.Mesh(new T.CircleGeometry(.023, 12), markerInk)
  marker.add(new T.Mesh(new T.CircleGeometry(.015, 12).translate(0, 0, .001), ink))
  const demo = new T.Group()
  demo.name = 'Vrapo / route concept demonstration'
  demo.userData.dynamicShadow = true // Leave animated transforms writable; nothing here casts shadows.
  demo.visible = false
  demo.add(trace, marker)
  k.root.add(demo)

  let previous = -1
  return (_time, _dt, _player, reduced, active, sincePress) => {
    demo.visible = active > 0 && Number.isFinite(sincePress)
    if (!demo.visible) { previous = -1; return }
    const progress = reduced ? 1 : T.MathUtils.clamp((sincePress - .2) / (vrapoDemoSeconds - .2), 0, 1)
    if (previous === progress) return
    previous = progress
    trace.geometry.setDrawRange(0, Math.floor(progress * segments) * sides * 6)
    curve.getPointAt(progress, marker.position)
    marker.position.z += .013
  }
}
