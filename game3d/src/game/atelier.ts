import { BoxGeometry } from 'three'
import { textFace, displayFace } from '../type'
import { atelierChapters, atelierWorks, profile } from '../content'
import {
  VenueKit,
  bronze,
  lamp,
  iron,
  casement,
  buildShell,
  entrance,
} from './venue-kit'
import type { VenueMotion } from './venue-motion'
import { buildAtelierStations } from './station-objects'
import { buildAtelierWorkbench } from './atelier-workbench'
import { venues } from './level'
import { cutBlock } from './street-model'

type Chapter = (typeof atelierChapters)[number]

function printChapter(ctx: CanvasRenderingContext2D, chapter: Chapter, imageCredit: string) {
  const isAudience = chapter.id === 'audience'
  const isArt = chapter.id === 'art'
  const paper = isAudience ? '#eabd80' : isArt ? '#f2e5c8' : '#d0dfd5'
  const ink = isAudience ? '#492b29' : isArt ? '#3b3938' : '#233d41'
  // The design is laid out in the proportions of the actual framed sheet.
  ctx.scale(512 / 400, 512 / 506)
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, 400, 506)
  ctx.fillStyle = ink
  ctx.fillRect(22, 25, 356, 3)
  ctx.font = textFace(18, 600)
  ctx.fillText(chapter.caption.toUpperCase(), 24, 57, 350)
  ctx.font = displayFace(73)
  ctx.fillText(chapter.title, 20, 131, 356)
  if (isAudience) {
    // A typographic quotation, deliberately distinct from a social-media capture.
    ctx.fillStyle = '#93523a'
    ctx.font = displayFace(240)
    ctx.fillText('“', 31, 335)
    ctx.strokeStyle = ink
    ctx.lineWidth = 3
    for (let i = 0; i < 4; i++) {
      ctx.beginPath()
      ctx.moveTo(178, 196 + i * 22)
      ctx.lineTo(350 - [0, 32, 9, 73][i], 196 + i * 22)
      ctx.stroke()
    }
  }
  ctx.fillStyle = ink
  if (imageCredit) {
    ctx.font = textFace(13, 600)
    ctx.textAlign = 'center'
    ctx.fillText(imageCredit.toUpperCase(), 200, 329, 348)
    ctx.textAlign = 'left'
  }
  ctx.fillRect(24, 334, 352, 2)
  ctx.font = textFace(23, 600)
  ctx.fillText(chapter.detail, 24, 371, 349)
  ctx.font = textFace(22)
  let line = '', y = 410
  for (const word of chapter.inscription.split(' ')) {
    const next = line ? line + ' ' + word : word
    if (line && ctx.measureText(next).width > 351) {
      ctx.fillText(line, 24, y)
      line = word
      y += 26
    } else line = next
  }
  ctx.fillText(line, 24, y)
}

export function buildAtelier(k: VenueKit): VenueMotion {
  const w = 6.68,
    d = 5.0,
    h = 3.22,
    plaster = '#e3d9c6',
    rail = '#555953',
    clad = '#e3d7be',
    oak = '#795e48',
    oakEnd = '#a1815c',
    oxidizedCopper = '#745444',
    copperEdge = '#ac8062'
  function dressedBlock(
    x: number, y: number, z: number,
    width: number, height: number, depth: number,
    bevel: number, tint: string, finish: 'wood' | 'quarry',
  ) {
    const block = cutBlock(width, height, depth, bevel)
    k.ge(block, tint, [x, y, z], [1, 1, 1], [0, 0, 0], finish)
    block.dispose()
  }
  buildShell(k, w, d, h, plaster, rail, false, 'wood')
  entrance(k, 3.49, 2.79, -0.19, rail)
  // A continuous dressed-stone surround brings the setback entrance forward.
  // Both jambs remain outside the clear doorway and above the existing plinth.
  for (const side of [-1, 1]) {
    const x = side * 1.79
    dressedBlock(x, .182, .097, .276, .364, .31, .012, '#a69d89', 'quarry')
    dressedBlock(x, 1.465, .08, .222, 2.206, .24, .011, '#c8bca2', 'quarry')
    dressedBlock(x, 2.611, .089, .264, .086, .28, .008, '#d6cbb3', 'quarry')
  }
  dressedBlock(0, 2.726, .094, 3.84, .148, .30, .015, '#c2b69d', 'quarry')
  // Layered oak stops make the opening readable behind the canopy from the square.
  for (const side of [-1, 1]) {
    const x = side * 1.62
    dressedBlock(x, 1.44, .029, .13, 2.39, .18, .011, oak, 'wood')
    k.box(x - side * .042, 1.46, .138, .023, 2.35, .038, oakEnd, [0, 0, 0], 'wood')
    k.box(x + side * .042, 1.46, .127, .019, 2.35, .018, oxidizedCopper, [0, 0, 0], 'metal')
  }
  dressedBlock(0, 2.608, .052, 3.33, .105, .16, .012, oak, 'wood')
  for (const s of [-1, 1]) {
    const xx = s * 2.56
    k.wall(xx, h / 2, -0.12, 1.54, h, 0.23, clad)
    k.collider(xx, -0.12, 1.54, 0.25, 0, h)
    for (const edge of [-1, 1]) {
      k.box(xx + edge * 0.675, 1.59, 0.05, 0.171, 2.75, 0.137, '#bd9870', [0, 0, 0], 'wood')
      k.box(xx + edge * 0.738, 1.59, 0.119, 0.034, 2.75, 0.036, '#80654e', [0, 0, 0], 'wood')
      k.box(xx + edge * 0.675, 0.138, 0.06, 0.192, 0.235, 0.149, '#989d91', [0, 0, 0], 'quarry')
    }
    casement(k, xx, 1.65, 0.023, 1.12, 1.68, '#ffd39c')
    // Outer backband and angled sill cap shelter the existing recessed sash.
    for (const edge of [-1, 1]) {
      k.box(xx + edge * .604, 1.66, .096, .041, 1.81, .057, oak, [0, 0, 0], 'wood')
    }
    k.box(xx, 2.56, .102, 1.27, .072, .151, oakEnd, [0, 0, 0], 'wood')
    k.box(xx, .769, .099, 1.28, .048, .174, '#b0a58e', [.1, 0, 0], 'quarry')
    for (let j = 0; j < 2; j++)
      casement(
        k,
        s * (w / 2 + 0.13),
        1.72,
        -1.26 - j * 2.41,
        1.6,
        1.58,
        '#f7c991',
        s,
      )
    k.box(s * (w / 2 + 0.02), 0.4, -d / 2, 0.28, 0.65, d + 0.09, '#9a9e90', [0, 0, 0], 'quarry')
    k.box(s * (w / 2 + 0.034), 0.73, -d / 2, 0.29, 0.054, d + 0.10, '#c1bba8', [0, 0, 0], 'quarry')
  }
  k.box(0, h - 0.035, 0.129, w + 0.37, 0.095, 0.295, rail, [0, 0, 0], 'metal')
  k.box(0, h - 0.076, 0.21, w + 0.31, 0.032, 0.16, '#ac8b62', [0, 0, 0], 'wood')
  // An oak loggia casts a striped shadow onto the threshold. The uprights
  // sit against the window bays, leaving the full middle door clear.
  for (const x of [-3.02, 2.92]) {
    dressedBlock(x, 1.52, 1.24, .21, 3.04, .24, .018, oak, 'wood')
    dressedBlock(x, .15, 1.24, .31, .30, .33, .018, '#858477', 'quarry')
    k.collider(x,1.24,.31,.33,0,3.1)
    k.rod([x,2.31,1.24],[x,3.03,.58],.062,oakEnd,'wood',4)
    k.box(x, 2.926, 1.24, .25, .071, .267, oakEnd, [0, 0, 0], 'wood')
    k.box(x, .318, 1.24, .234, .040, .264, oxidizedCopper, [0, 0, 0], 'metal')
    for (const side of [-1, 1]) {
      k.rod([x + side * .066, 2.90, 1.368], [x + side * .066, 2.90, 1.384], .012, copperEdge, 'metal', 8)
    }
  }
  dressedBlock(-.05, 3.08, 1.24, 6.46, .23, .21, .015, oak, 'wood')
  const porchPitch = Math.atan2(.19, 1.59)
  for(let i=0;i<13;i++){
    const x=-3.04+i*.50
    k.box(x,3.30,.75,.11,.22,1.64,oakEnd,[porchPitch,0,0],'wood')
  }
  // A metal roof protects the drawing-room threshold. Its standing seams
  // run down the pitch and terminate behind a graphite gutter.
  k.box(-.05, 3.43, .75, 6.55, .045, 1.68, '#59625c', [porchPitch,0,0], 'metal')
  for (let panel = 0; panel <= 12; panel++) {
    k.box(-3.27 + panel * .536, 3.459, .75, .026, .026, 1.69,
      '#666e62', [porchPitch,0,0], 'metal')
  }
  k.box(-.05, 3.305, 1.588, 6.67, .084, .113, oxidizedCopper, [0,0,0], 'metal')
  k.box(-.05, 3.331, 1.651, 6.67, .016, .021, copperEdge, [0,0,0], 'metal')
  k.rod([2.99,3.29,1.57],[2.99,3.13,1.40],.039,oxidizedCopper,'metal')
  k.rod([2.99,3.13,1.40],[2.99,.29,1.40],.039,oxidizedCopper,'metal')
  for (const y of [.63, 1.68, 2.69])
    k.box(2.99, y, 1.404, .092, .027, .086, copperEdge, [0, 0, 0], 'metal')
  for (const side of [-1,1]) {
    const x = 2.56 * side
    for (let j = 0; j < 4; j++) {
      const row = (j + .5) * .176
      for (const shift of [-.45,0,.45]) {
        k.box(x + shift + (j % 2 ? .04 : -.04), row, .028,
          .437, .162, .084, j % 2 ? '#a9a295' : '#bcb3a0', [0,0,0], 'quarry')
      }
    }
    k.box(x,.725,.041,1.48,.067,.169,'#cabea5',[0,0,0],'stone')
  }
  // Jointed sills follow the height of the opening without any raised obstacle.
  dressedBlock(0, .002, .46, 3.46, .095, .72, .012, '#a59e8c', 'quarry')
  for (const x of [-1.15, 0, 1.15])
    dressedBlock(x, .038, .46, 1.141, .031, .703, .004, '#bcb29d', 'quarry')
  k.box(0, .057, .35, 1.04, .008, .42, '#565548', [0, 0, 0], 'wood')
  // Timber baffles and copper tracks make the three work bays readable from the door.
  for(const x of [-2.1,0,2.1]){
    k.box(x,3.06,-3.05,.12,.19,3.70,'#a57c52',[0,0,0],'wood')
    k.box(x,2.94,-3.53,.039,.023,1.53,'#eed9a8',[0,0,0],'lamp')
  }
  for(let i=0;i<6;i++) {
    const x=-1.79+i*.16
    k.cylinder(x,.39,-4.57,.047,.047,.69-i*.042,'#c9a57e',12,'wood')
  }
  // Three tall north-facing studio lights with solid roofs and glazed faces.
  const depth = d / 3,
    rise = 0.88,
    pitch = Math.atan2(rise, depth)
  // The pitched roof has weathered sheet metal outside and a lime-finished soffit.
  // Assign the existing underside triangles to the room's plaster batch.
  const shell = new BoxGeometry(), soffit = shell.clone()
  const indices = Array.from(shell.index!.array)
  const bottom = shell.groups.find((face) => face.materialIndex === 3)!
  soffit.setIndex(indices.slice(bottom.start, bottom.start + bottom.count))
  indices.splice(bottom.start, bottom.count)
  shell.setIndex(indices)
  shell.clearGroups()
  soffit.clearGroups()
  for (let n = 0; n < 3; n++) {
    const front = -n * depth
    const centre: [number, number, number] = [0, h + rise / 2 + .05, front - depth / 2]
    const size: [number, number, number] = [w + .37, .16, Math.hypot(rise, depth) + .17]
    k.ge(shell, rail, centre, size, [-pitch, 0, 0], 'metal')
    k.ge(soffit, '#c4c6b7', centre, size, [-pitch, 0, 0], 'plaster')
    // Folded sides and an end flashing close the cut edge of each studio roof.
    for (const side of [-1, 1])
      k.box(side * (size[0] / 2 + .006), centre[1] -.031, centre[2],
        .028, .104, size[2] - .018, '#7b7869', [-pitch, 0, 0], 'metal')
    k.box(0, h + .068, front - depth - .059, size[0] + .018, .058, .077,
      oxidizedCopper, [-pitch, 0, 0], 'metal')
    for (const edge of [-1, 1])
      k.box(
        0,
        h + rise / 2 + edge * (rise / 2 - 0.034),
        front,
        w + 0.08,
        0.067,
        0.084,
        rail,
        [0, 0, 0],
        'metal',
      )
    for (let j = 0; j < 7; j++) {
      const pane = (w - 0.18) / 7
      k.box(
        -w / 2 + 0.09 + pane * (j + 0.5),
        h + rise / 2,
        front + 0.055,
        pane - 0.065,
        rise - 0.18,
        0.035,
        '#bfd0cc',
        [0, 0, 0],
        'glass',
      )
      k.box(
        -w / 2 + 0.09 + pane * j,
        h + rise / 2,
        front,
        0.045,
        rise,
        0.082,
        rail,
        [0, 0, 0],
        'metal',
      )
    }
    for (const s of [-1, 1])
      k.rod(
        [(s * w) / 2, h + 0.06, front - depth],
        [(s * w) / 2, h + rise + 0.04, front],
        0.062,
        bronze,
      )
  }
  shell.dispose()
  soffit.dispose()
  k.collider(0, -d / 2, w + 0.32, d + 0.3, h - 0.015, h + rise + 0.14, 0, true)
  k.box(0, 3.04, 0.1, w + 0.3, 0.45, 0.47, '#77705e', [0, 0, 0], 'wood')
  k.box(0, 2.79, 0.11, w + 0.32, 0.075, 0.51, '#9a8266', [0, 0, 0], 'metal')
  const fasciaW = 5.48, fasciaH = 0.309
  const fasciaY = 3.103, fasciaZ = 1.625
  k.box(0, fasciaY, fasciaZ, fasciaW + .072, fasciaH + .040, .074, oxidizedCopper, [0, 0, 0], 'metal')
  k.paint(0, fasciaY, fasciaZ + .038, fasciaW, fasciaH, (ctx, W, H) => {
    const width = H * fasciaW / fasciaH
    ctx.scale(W / width, 1)
    ctx.fillStyle = '#263731'
    ctx.fillRect(0, 0, width, H)
    ctx.strokeStyle = '#bd9a70'
    ctx.lineWidth = 2.6
    ctx.strokeRect(14, 11, width - 28, H - 22)
    ctx.beginPath()
    ctx.lineWidth = 4
    for (const [i, [x, y]] of [[57, 85], [84, 85], [84, 57], [112, 40], [140, 57],
      [140, 85], [112, 100], [84, 85], [112, 69], [140, 57]].entries()) {
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    ctx.stroke()
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#f4e4c4'
    ctx.font = displayFace(90)
    ctx.fillText(profile.name, 203, 68)
    ctx.textAlign = 'right'
    ctx.font = textFace(73, 600)
    ctx.fillText(venues.find((venue) => venue.id === 'atelier')!.place, width - 51, 67)
  })
  for (const side of [-1, 1]) {
    const x = side * (fasciaW / 2 + .015)
    k.rod([x, fasciaY, fasciaZ + .036], [x, fasciaY, fasciaZ + .049], .008, copperEdge, 'metal', 8)
  }
  // The small blade clears the sight line through the window from the square.
  k.rod([2.77, 2.67, 0.12], [2.77, 2.67, .93], 0.045, bronze)
  k.box(2.77, 2.415, .63, .10, .42, .60, rail)
  k.sign(2.824, 2.415, .63, .55, .37, 'FQ', '#31413b', '#f5d7a0', undefined, [
    0,
    Math.PI / 2,
    0,
  ])
  k.sign(2.716, 2.415, .63, .55, .37, 'FQ', '#31413b', '#f5d7a0', undefined, [
    0,
    -Math.PI / 2,
    0,
  ])
  const studioSample = { name: 'Malera POS', image: '/projects/la-sicilia/pos-at-the-counter-640.webp' }
  const mountZ = -d + 0.207
  const printY = 2.105, printScale = .704
  const printWidth = 1.84 * printScale, printHeight = 2.32 * printScale
  const printTop = printY + printHeight / 2
  // Hang the three editions above the working height of the desks. From the
  // drafting table they sit behind the field notes without doubling their text.
  k.box(0, 2.91, -d + 0.17, 6.14, 0.065, 0.065, bronze, [0, 0, 0], 'metal')
  atelierChapters.forEach((chapter, i) => {
    const x = (i - 1) * 2.08
    dressedBlock(x, printY, mountZ - .042, printWidth + .092, printHeight + .092,
      .078, .012, '#705e4c', 'wood')
    for (const edge of [-1, 1])
      k.rod([x + edge * .38, printTop + .032, mountZ - .038],
        [x + edge * .38, 2.94, mountZ - .038], .010, bronze)
    const credit = chapter.id === 'art' ? atelierWorks[0].credit + ' · ' + atelierWorks[0].status
      : chapter.id === 'products' ? studioSample.name : ''
    k.plate(x, printY, mountZ, printWidth, printHeight, (ctx) => printChapter(ctx, chapter, credit))
  })
  const pictureY = printY + .106 * printScale
  k.picture(0, pictureY, mountZ + .005, .69 * printScale, .844 * printScale, atelierWorks[0].image)
  k.picture(2.08, pictureY, mountZ + .005, 1.36 * printScale, .85 * printScale, studioSample.image)
  k.sign(0, 3.087, -d + 0.152, 5.42, 0.215, profile.tagline, '#464841', '#f4e8cb')
  for (const s of [-1, 1]) {
    k.rod([s * 2.32, 3.27, -2.67], [s * 2.32, 2.74, -2.67], 0.026, iron)
    k.cylinder(s * 2.32, 2.67, -2.67, 0.08, 0.34, 0.2, clad, 12)
    k.cylinder(s * 2.32, 2.561, -2.67, 0.3, 0.28, 0.025, lamp, 12, 'lamp')
  }
  // A trestle drafting table: end-grain rails, four splayed feet and an
  // open knee space. A sheet and pen display sit side by side at working height.
  const tableZ = -2.44, top = 0.976
  dressedBlock(0, top - 0.042, tableZ, 1.83, 0.084, 0.86, .018, '#b39571', 'wood')
  k.box(0, top - .051, tableZ + .429, 1.718, .013, .009, '#755e4b', [0, 0, 0], 'wood')
  for (const side of [-1, 1]) {
    const x = side * 0.69
    for (const end of [-1, 1]) {
      k.rod([x + side * 0.045, 0.022, tableZ + end * 0.34], [x, 0.89, tableZ + end * 0.18], 0.048, '#7c634d', 'wood', 4)
    }
    k.box(x, 0.29, tableZ, 0.065, 0.072, 0.57, '#8c7257', [0, 0, 0], 'wood')
    k.box(x, 0.86, tableZ, 0.098, 0.096, 0.67, '#7c634d', [0, 0, 0], 'wood')
  }
  k.box(0, 0.3, tableZ, 1.50, 0.10, 0.075, '#947657', [0, 0, 0], 'wood')
  k.collider(0, tableZ, 1.83, 0.86, 0, 0.98)
  const monitorX = .579
  k.box(monitorX, top + 0.015, tableZ - .235, .317, .030, .231, '#696e67', [0, 0, 0], 'metal')
  k.box(monitorX, 1.052, tableZ - .268, .081, .118, .071, '#414944', [-.13, 0, 0], 'metal')
  k.box(monitorX, 1.259, tableZ - .247, .511, .326, .034, '#363d3b', [-0.13, 0, 0], 'metal')
  const display = k.picture(monitorX, 1.259, tableZ - .229, .476, .2975, studioSample.image, true)
  display.rotation.x = -0.13
  k.box(-0.47, top + 0.003, tableZ, 0.78, 0.006, 0.56, '#52605b')
  const sheet = k.picture(-0.665, top + 0.011, tableZ - 0.018, 0.356, 0.435, atelierWorks[0].image)
  sheet.rotation.set(-Math.PI / 2, 0, -0.032)
  k.box(-0.876, top + 0.014, tableZ, 0.042, 0.012, 0.43, '#bc9366', [0, 0.043, 0], 'wood')
  k.rod([-0.192, top + 0.010, tableZ + 0.27], [-0.215, top + 0.010, tableZ + 0.093], 0.006, '#c09b56', 'wood')
  const playWorkbench = buildAtelierWorkbench(k, top, tableZ)
  // An easel has three legs, a hinged double-sided board and a supporting ledge.
  const ex = -2.59,
    ez = -2.37
  k.rod(
    [ex - 0.54, 0.08, ez + 0.15],
    [ex, 2.22, ez - 0.1],
    0.035,
    '#d4bd94',
    'wood',
  )
  k.rod(
    [ex + 0.54, 0.08, ez + 0.15],
    [ex, 2.22, ez - 0.1],
    0.035,
    '#d4bd94',
    'wood',
  )
  k.rod([ex, 0.08, ez - 0.81], [ex, 2.19, ez - 0.13], 0.034, '#c4ab86', 'wood')
  k.box(ex, 0.7, ez + 0.02, 1.29, 0.065, 0.19, '#c6b394', [0, 0, 0], 'wood')
  k.collider(ex, ez - 0.18, 1.17, 1.04, 0, 2.36)
  const easel = k.dynamic(() => {
    k.box(0, 0, 0, 1.09, 1.38, 0.077, '#d0b596', [0, 0, 0], 'wood')
  })
  easel.add(k.picture(0, 0, 0.049, 1.0, 1.26, atelierWorks[1].image))
  const reverse = k.picture(0, 0, -0.049, 1.0, 1.26, atelierWorks[0].image)
  reverse.rotation.y = Math.PI
  easel.add(reverse)
  easel.position.set(ex, 1.47, ez)
  // A low rack faces inward below the side glazing, leaving all three editions in view.
  const rackX = 3.0, rackZ = -3.32
  for (const y of [0.18, 0.89])
    k.box(rackX, y, rackZ, 0.42, 0.075, 1.58, '#bd9f80', [0, 0, 0], 'wood')
  for (const end of [-1, 1])
    k.box(rackX, 0.55, rackZ + end * 0.74, 0.4, 0.99, 0.085, rail)
  for (let i = 0; i < 8; i++)
    k.box(
      rackX, 0.50 - (i % 3) * 0.023, rackZ - 0.53 + i * 0.114,
      0.31, 0.58 - (i % 3) * 0.046, 0.084,
      ['#bfa48d', '#b77966', '#5c6974'][i % 3],
      [((i % 3) - 1) * 0.035, 0, 0],
    )
  k.sign(ex, 0.668, ez + 0.123, 1.23, 0.12,
    atelierWorks[0].credit.toUpperCase() + ' · ' + atelierWorks[0].status.toUpperCase(), '#434a45', '#f3e2c1')
  for (let i = 0; i < 3; i++)
    k.cylinder(rackX, 1.02, rackZ + i * 0.20, 0.078, 0.091, 0.196, ['#c5896d', '#adc6af', '#c6a481'][i], 12)
  k.collider(rackX, rackZ, 0.42, 1.58, 0, 1.16)
  // Oak-lined print bays share a continuous picture rail and low flat-file drawers.
  // Keep mounts and inspection cameras clear of the frame reveals.
  for(const x of [-3.11,-1.04,1.04,3.11]) {
    k.box(x,1.58,-4.77,.11,2.95,.25,'#ab855b',[0,0,0],'wood')
    k.box(x,1.62,-4.63,.034,2.64,.028,'#c29e73',[0,0,0],'wood')
  }
  k.box(0,2.98,-4.67,6.33,.14,.38,'#a5825f',[0,0,0],'wood')
  for(const x of [-2.08,0,2.08]){
    k.box(x,.257,-4.64,1.95,.43,.54,'#ac8663',[0,0,0],'wood')
    for(const y of [.17,.33]){
      k.box(x,y,-4.35,1.84,.134,.045,'#c1a07c',[0,0,0],'wood')
      k.box(x,y+.025,-4.317,.29,.024,.032,'#625f53',[0,0,0],'metal')
    }
    k.collider(x,-4.63,1.95,.57,0,.47)
  }
  buildAtelierStations(k)
  return (_t, _dt, _p, _reduced, a, _sincePress, sketchProgress) => {
    easel.rotation.y = 0.22 + a * Math.PI
    playWorkbench(sketchProgress)
  }
}
