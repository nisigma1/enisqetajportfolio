import * as T from 'three'
import { profile } from '../content'
import { displayFace, textFace } from '../type'
import { atelierInstallations, onMount, type Installation, type Point, type StationMount } from './stations'
import { bronze, iron, VenueKit } from './venue-kit'

type Inks = [paper: string, ink: string, detail: string]
const inks: Record<string, Inks> = {
  bio: ['#193f39', '#fff0c8', '#e7bf78'],
  'story/audience': ['#17242b', '#fff6df', '#ffca7e'],
  'story/art': ['#f6ead2', '#332c29', '#8c4139'],
  'story/education': ['#e3e8da', '#263844', '#315d83'],
  'story/work': ['#f1e7d2', '#323531', '#9d443d'],
  'story/studio': ['#8a3c29', '#fff2d9', '#ffd28b'],
  'story/technology': ['#e6dfc6', '#273b37', '#426f5e'],
  'story/qubic': ['#dbe7e0', '#253e43', '#4b707b'],
  'story/hackathon': ['#eedccb', '#3c302b', '#9a5c3d'],
  contact: ['#20453d', '#fff4df', '#fbcf86'],
  'work/novrix': ['#2a4144', '#fcf3d6', '#e3bc7f'],
  'work/radio-fontana': ['#eadcc7', '#342f35', '#934f51'],
  'work/bleje-pronen': ['#e1e8d5', '#2e4138', '#47654f'],
  'work/fast-food-friends': ['#f5e3ba', '#3b352b', '#a14936'],
}

function lines(ctx: CanvasRenderingContext2D, value: string, width: number) {
  const rows: string[] = []
  let row = ''
  for (const word of value.split(/\s+/)) {
    if (row && ctx.measureText(row + ' ' + word).width > width) {
      rows.push(row)
      row = word
    } else row = row ? row + ' ' + word : word
  }
  if (row) rows.push(row)
  return rows
}

/** Printed at the aspect ratio of its real object, then mipmapped once with its neighbours. */
export function writeStation(ctx: CanvasRenderingContext2D, tile: number, item: Installation) {
  const { station: s, mount } = item
  const W = 640, H = W * mount.h / mount.w
  ctx.scale(tile / W, tile / H)
  const [paper, ink, detail] = inks[s.id]
  const phone = s.id === 'story/audience', metal = s.id === 'bio' || s.id === 'contact'
  const archive = s.label === 'Field notes'
  ctx.fillStyle = paper
  ctx.fillRect(0, 0, W, H)
  if (metal) {
    ctx.lineWidth = 3
    ctx.strokeStyle = detail
    ctx.strokeRect(15, 15, W - 30, H - 30)
  } else if (archive || s.id === 'story/education') {
    ctx.fillStyle = detail
    ctx.fillRect(0, 0, archive ? 13 : 25, H)
  } else if (s.id === 'story/art') {
    ctx.strokeStyle = '#d1c3aa'
    ctx.lineWidth = 1
    for (let p = 28; p < W; p += 24) {
      ctx.beginPath(); ctx.moveTo(p, 12); ctx.lineTo(p, 33); ctx.stroke()
    }
  }
  const inset = 45, live = W - inset * 2
  const footer = s.links?.[0] ? new URL(s.links[0].url).hostname.replace(/^www\./, '')
    : archive ? profile.name : ''
  if (s.id === 'contact') {
    ctx.textBaseline = 'top'
    ctx.fillStyle = detail
    ctx.font = textFace(27, 600)
    ctx.fillText('STUDIO RECEPTION', inset, 53, live)
    ctx.fillStyle = ink
    ctx.font = displayFace(78)
    ctx.fillText(profile.studio, inset, 138, live)
    ctx.fillStyle = detail
    ctx.fillRect(inset, 284, live, 2)
    ctx.fillStyle = ink
    ctx.font = textFace(40, 600)
    ctx.fillText(footer, inset, 325, live)
    return
  }
  // The first number in the sentence is the age. Take the count from the same canonical sentence.
  const audience = phone ? s.copy[0].match(/\d{1,3}(,\d{3})+/)?.[0] : undefined
  const titleSize = phone ? 70 : s.id === 'story/studio' || s.id.startsWith('work/') ? 60 : 69
  ctx.font = displayFace(titleSize)
  const heading = lines(ctx, s.title, live)
  const available = H - (footer ? 70 : 42)
  let letter = phone ? 61 : archive ? 47 : metal || s.id.startsWith('story/') ? 52 : 48
  let rows: string[][] = [], paragraphY = 0
  const start = metal ? 65 : phone ? 82 : 49
  const titleY = start + 38
  const afterTitle = titleY + heading.length * titleSize * 1.05
  const bodyY = afterTitle + (audience ? 163 : 35)
  for (; letter >= 22; letter--) {
    ctx.font = textFace(letter)
    rows = s.copy.map((part) => lines(ctx, part, live))
    paragraphY = rows.reduce((height, block) => height + block.length * letter * 1.25 + letter * 0.38, 0)
    if (bodyY + paragraphY <= available) break
  }
  ctx.textBaseline = 'top'
  ctx.fillStyle = detail
  ctx.font = textFace(25, 600)
  ctx.fillText(s.label.toUpperCase(), inset, start - 13, live)
  ctx.fillStyle = ink
  ctx.font = displayFace(titleSize)
  heading.forEach((row, i) => ctx.fillText(row, inset, titleY + i * titleSize * 1.05))
  if (audience) {
    ctx.fillStyle = detail
    ctx.font = displayFace(99)
    ctx.fillText(audience, inset, afterTitle + 16, live)
    ctx.fillRect(inset, afterTitle + 131, live, 3)
  } else {
    ctx.fillStyle = detail
    ctx.fillRect(inset, afterTitle + 9, s.id === 'story/work' ? live : 102, s.id === 'story/work' ? 5 : 3)
  }
  let y = bodyY
  ctx.fillStyle = ink
  ctx.font = textFace(letter)
  for (const block of rows) {
    for (const row of block) {
      ctx.fillText(row, inset, y)
      y += letter * 1.25
    }
    y += letter * 0.38
  }
  if (footer) {
    ctx.fillStyle = detail
    ctx.fillRect(inset, H - 67, live, 2)
    ctx.font = textFace(28, 600)
    ctx.fillText(footer, inset, H - 56, live)
  }
}

type Surface = Parameters<VenueKit['box']>[8]
function rotationOf(m: StationMount): Point {
  const rotation = new T.Euler().setFromQuaternion(new T.Quaternion().setFromEuler(new T.Euler(m.tilt, m.yaw, 0, 'YXZ')))
  return [rotation.x, rotation.y, rotation.z]
}
function piece(k: VenueKit, m: StationMount, offset: Point, size: Point, colour: string, surface: Surface = 'paint') {
  k.box(...onMount(m, ...offset), ...size, colour, rotationOf(m), surface)
}
function pin(k: VenueKit, m: StationMount, u: number, v: number, radius: number, colour = bronze) {
  k.rod(onMount(m, u, v, -0.010), onMount(m, u, v, 0.009), radius, colour, 'metal', 10)
}
function putPage(k: VenueKit, item: Installation, capacity: number, screen = false) {
  const m = item.mount
  k.stationPage(m.centre, m.w, m.h, [m.tilt, m.yaw, 0], capacity, screen,
    item.station.id, (ctx, tile) => writeStation(ctx, tile, item))
}
function rearDesk(k: VenueKit, centre: number, width: number, finish: string) {
  const z = -4.54
  k.box(centre, 0.827, z, width, 0.066, 0.51, finish, [0, 0, 0], 'wood')
  k.box(centre, 0.745, z, width - 0.07, 0.14, 0.39, '#796550', [0, 0, 0], 'wood')
  for (const end of [-1, 1]) {
    const leg = centre + end * (width * 0.5 - 0.094)
    for (const side of [-1, 1])
      k.box(leg, 0.406, z + side * 0.163, 0.073, 0.80, 0.071, '#76624a', [0, 0, 0], 'wood')
  }
  k.collider(centre, z, width, 0.51, 0, 0.86)
}

function reception(k: VenueKit, item: Installation) {
  const m = item.mount, [x, , z] = m.centre
  k.box(x, 0.46, z - 0.12, 1.00, 0.91, 0.51, '#43342b', [0, 0, 0], 'wood')
  k.box(x, 0.43, z + 0.142, 0.88, 0.70, 0.017, '#785234', [0, 0, 0], 'wood')
  for (let i = -4; i <= 4; i++)
    k.box(x + i * 0.087, 0.43, z + 0.157, 0.043, 0.70, 0.022, '#67452e', [0, 0, 0], 'wood')
  for (const side of [-1, 1])
    k.box(x + side * 0.44, 0.49, z + 0.145, 0.051, 0.86, 0.041, '#887050', [0, 0, 0], 'wood')
  k.box(x, 0.972, z - 0.10, 1.12, 0.095, 0.63, '#9d7752', [0, 0, 0], 'wood')
  k.collider(x, z - 0.10, 1.11, 0.62, 0, 1.61)
  piece(k, m, [0, 0, -0.021], [m.w + 0.046, m.h + 0.044, 0.039], '#a76842', 'metal')
  for (const u of [-1, 1]) for (const v of [-1, 1]) pin(k, m, u * (m.w / 2 - 0.018), v * (m.h / 2 - 0.018), 0.007)
  for (let i = 0; i < 5; i++) k.box(x + 0.474, 1.028 + i * 0.004, z + 0.065, 0.094, 0.003, 0.058, '#eee2c3', [0, i * 0.024, 0])
}

function phoneCase(k: VenueKit, item: Installation) {
  const m = item.mount, w = m.w + 0.013, h = m.h + 0.023, r = 0.011
  const shape = new T.Shape()
  shape.moveTo(-w / 2 + r, -h / 2)
  shape.lineTo(w / 2 - r, -h / 2); shape.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r)
  shape.lineTo(w / 2, h / 2 - r); shape.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2)
  shape.lineTo(-w / 2 + r, h / 2); shape.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r)
  shape.lineTo(-w / 2, -h / 2 + r); shape.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2)
  const shell = new T.ExtrudeGeometry(shape, { depth: 0.012, bevelEnabled: false, curveSegments: 5 })
  k.ge(shell, '#303737', onMount(m, 0, 0, -0.013), [1, 1, 1], rotationOf(m), 'metal')
  shell.dispose()
  piece(k, m, [0, h / 2 - 0.006, 0.0005], [0.023, 0.002, 0.002], '#899599', 'metal')
  piece(k, m, [-w / 2 - 0.001, 0.034, -0.007], [0.003, 0.020, 0.004], '#657076', 'metal')
  const [x, , z] = m.centre
  k.box(x, 0.986, z - 0.013, 0.146, 0.017, 0.118, '#9c8260', [0, 0, 0], 'metal')
  k.rod([x, 0.992, z - 0.042], onMount(m, 0, -0.039, -0.024), 0.013, iron)
  piece(k, m, [0, -h / 2, 0], [0.081, 0.011, 0.029], '#aa855b', 'metal')
}

export function buildAtelierStations(k: VenueKit) {
  rearDesk(k, -2.13, 1.16, '#b59a75')
  rearDesk(k, 0, 2.47, '#aa9678')
  for (const item of atelierInstallations) {
    const { station: s, mount: m } = item
    const [x, , z] = m.centre
    if (s.id === 'bio') {
      piece(k, m, [0, 0, -0.032], [m.w + 0.071, m.h + 0.078, 0.062], '#9a825b', 'metal')
      for (const side of [-1, 1]) {
        k.box(x + side * 0.31, 0.57, z - 0.054, 0.051, 1.11, 0.067, '#5e6859', [0, 0, 0], 'metal')
        k.box(x + side * 0.31, 0.056, z - 0.059, 0.144, 0.072, 0.205, bronze, [0, 0, 0], 'metal')
        for (const end of [-1, 1]) pin(k, m, side * (m.w / 2 - 0.025), end * (m.h / 2 - 0.028), 0.011)
      }
      k.collider(x, z - 0.037, m.w + 0.075, 0.20, 0, 1.97)
    } else if (s.id === 'story/audience') {
      phoneCase(k, item)
    } else if (s.id === 'story/art') {
      piece(k, m, [0, 0, -0.017], [m.w + 0.052, m.h + 0.033, 0.030], '#997e5a', 'wood')
      piece(k, m, [0, 0, -0.005], [m.w + 0.010, m.h + 0.008, 0.008], '#e2dac6')
      for (let i = 0; i < 7; i++) {
        const y = -m.h * 0.38 + i * m.h * 0.126
        k.rod(onMount(m, -m.w / 2 - 0.011, y, -0.009), onMount(m, -m.w / 2 + 0.013, y, 0.004), 0.0027, iron)
      }
      for (const side of [-1, 1])
        k.rod([x + side * 0.105, 0.985, z - 0.093], onMount(m, side * 0.105, m.h * 0.34, -0.02), 0.010, bronze)
    } else if (s.id === 'story/education') {
      piece(k, m, [0, 0, -0.028], [m.w + 0.044, m.h + 0.036, 0.056], '#475e6d', 'wood')
      piece(k, m, [-m.w / 2 - 0.013, 0, 0], [0.021, m.h + 0.025, 0.061], '#304c61')
      for (let i = 0; i < 3; i++)
        piece(k, m, [m.w / 2 + 0.015, m.h * (0.25 - i * 0.213), -0.022], [0.035, 0.061, 0.017], ['#a49e75','#b77e60','#789992'][i])
    } else if (s.id === 'story/studio') {
      piece(k, m, [0, 0, -0.015], [m.w + 0.034, m.h + 0.029, 0.027], '#b19876', 'wood')
      k.box(x, 0.993, z - 0.01, 0.45, 0.034, 0.14, '#8e7457', [0, 0, 0], 'wood')
    } else if (s.id === 'contact') {
      reception(k, item)
    } else {
      const editorial = s.id === 'story/work'
      piece(k, m, [0, 0, -0.016], [m.w + 0.046, m.h + 0.042, 0.03], editorial ? '#807f6b' : '#8c7659', 'wood')
      piece(k, m, [0, 0, -0.004], [m.w + 0.009, m.h + 0.008, 0.007], '#ede4cc')
      if (editorial) {
        piece(k, m, [0, m.h * 0.483, 0.005], [0.129, 0.031, 0.013], iron, 'metal')
        k.rod([x + 0.331, 0.875, z + 0.14], [x + 0.400, 0.875, z - 0.05], 0.006, '#ad543f', 'wood', 6)
      } else {
        for (const side of [-1, 1]) pin(k, m, side * 0.154, m.h / 2 - 0.017, 0.008)
        piece(k, m, [0, -m.h * 0.49, 0.003], [m.w + 0.033, 0.018, 0.035], bronze, 'metal')
      }
      for (const side of [-1, 1])
        k.rod([x + side * m.w * 0.34, 0.862, z - 0.15], onMount(m, side * m.w * 0.34, 0.067, -0.031), 0.012, iron)
    }
    putPage(k, item, atelierInstallations.length, s.id === 'story/audience')
  }
}

export function buildProjectFolio(k: VenueKit, item: Installation) {
  const { station: s, mount: m } = item
  const [x, , z] = m.centre
  const kiosk = s.venueId === 'fast-food-friends'
  const furniture = kiosk ? '#9c7956' : s.venueId === 'novrix' ? '#967f5f' : '#8e7f69'
  piece(k, m, [0, 0, -0.028], [m.w + 0.064, m.h + 0.064, 0.052], furniture, kiosk ? 'wood' : 'metal')
  for (const side of [-1, 1]) {
    for (const end of [-1, 1]) pin(k, m, side * (m.w / 2 - 0.014), end * (m.h / 2 - 0.014), 0.0065)
    const top = onMount(m, side * m.w * 0.33, -m.h * 0.43, -0.055)
    k.rod([top[0], kiosk ? 1.03 : 0.05, z - 0.040], top, kiosk ? 0.013 : 0.026, furniture, 'metal')
  }
  if (!kiosk) {
    k.box(x, 0.049, z - 0.065, m.w * 0.83, 0.080, 0.35, '#676c61', [0, 0, 0], 'metal')
    k.collider(x, z - 0.04, m.w + 0.06, 0.30, 0, m.centre[1] + m.h / 2 + 0.03)
  }
  putPage(k, item, 1)
}
