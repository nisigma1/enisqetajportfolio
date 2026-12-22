import * as T from 'three'
import { profile } from '../content'
import { displayFace, textFace } from '../type'
import { atelierInstallations, onMount, type Installation, type Point, type StationMount } from './stations'
import { VenueKit } from './venue-kit'

type Inks = [paper: string, ink: string, detail: string]
const inks: Record<string, Inks> = {
  bio: ['#193f39', '#fff0c8', '#e7bf78'],
  'story/audience': ['#17242b', '#fff6df', '#ffca7e'],
  'story/art': ['#f6ead2', '#332c29', '#8c4139'],
  'story/education': ['#e3e8da', '#263844', '#315d83'],
  'story/work': ['#f1e7d2', '#323531', '#9d443d'],
  'story/studio': ['#8a3c29', '#fff2d9', '#ffd28b'],
  'story/technology': ['#e6dfc6', '#273b37', '#426f5e'],
  'story/nisigma-onchain': ['#dbe7e0', '#253e43', '#4b707b'],
  'story/ai-smm': ['#eedccb', '#3c302b', '#9a5c3d'],
  contact: ['#20453d', '#fff4df', '#fbcf86'],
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
  const phone = false, metal = s.id === 'bio' || s.id === 'contact'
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
export function buildAtelierStations(k: VenueKit) {
  for (const item of atelierInstallations) {
    const { station, mount } = item
    piece(k, mount, [0,0,-.035], [mount.w+.05,mount.h+.05,.042], '#403d37','wood')
    k.stationPage(mount.centre,mount.w,mount.h,[mount.tilt,mount.yaw,0],atelierInstallations.length,false,
      station.id,(ctx,tile)=>writeStation(ctx,tile,item))
  }
}
