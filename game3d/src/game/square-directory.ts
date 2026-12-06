import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { directoryFaces, directoryMast } from './directory'
import type { Masonry } from './world-kit'
import { venues, type Obstacle } from './level'
import { textFace } from '../type'
import { districtPlan, groundAt } from './terrain'

/** The map and wayfinding share the current venue names and the same printed atlas. */
function directoryPrint() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 512
  const ctx = canvas.getContext('2d')!
  const green = '#263e39', cream = '#eddfb8', gold = '#b3a27c'
  ctx.fillStyle = green
  ctx.fillRect(0, 0, 1024, 512)
  ctx.textBaseline = 'middle'
  const ways = [
    ['Service Hall · Gallery · Design', '↑'],
    ['Client Studios · Atelier', '←'],
    ['Digital Pavilion', '→'],
  ]
  for (const [i, [label, arrow]] of ways.entries()) {
    const top = 8 + i * 114
    ctx.strokeStyle = gold; ctx.lineWidth = 2
    ctx.strokeRect(9, top, 626, 101)
    ctx.fillStyle = cream; ctx.font = textFace(42, 600)
    ctx.fillText(label, 28, top + 50, 501)
    ctx.font = textFace(58, 600)
    ctx.fillText(arrow, 559, top + 48)
  }
  ctx.fillStyle = '#c5b58b'
  ctx.fillRect(650, 3, 368, 285)
  ctx.strokeStyle = green
  ctx.strokeRect(655, 8, 358, 275)
  ctx.beginPath(); ctx.moveTo(665, 52); ctx.lineTo(1002, 52); ctx.stroke()
  ctx.fillStyle = green; ctx.font = textFace(27, 600)
  ctx.fillText('Project district', 666, 30)
  ctx.fillStyle = '#eadcb5'
  ctx.fillRect(677, 68, 309, 184)
  ctx.fillStyle = '#557674'
  for (const [x, w] of [[676, 41], [733, 90], [844, 145]])
    ctx.fillRect(x, 139, w, 17)
  ctx.textAlign = 'center'
  for (const v of venues) {
    const x = 833 + v.x * 9.05
    const y = 163 + v.z * 5.6
    ctx.fillStyle = green
    ctx.fillRect(x - 13, y - 10, 26, 18)
    ctx.fillStyle = cream
    const label = v.id === 'atelier' ? 'Atelier' : v.place.split(' ')[0]
    ctx.font = textFace(13, 600)
    ctx.fillStyle = green
    ctx.fillText(label, x, y + 17)
  }
  ctx.fillStyle = green; ctx.fillText('N ↑', 989, 74)
  ctx.fillStyle = '#854b3c'
  ctx.beginPath(); ctx.arc(838, 192, 5, 0, 2*Math.PI); ctx.fill()
  ctx.textAlign = 'left'
  ctx.fillText('You are here', 672, 268)
  ctx.strokeStyle = gold; ctx.strokeRect(653, 302, 171, 200)
  ctx.fillStyle = cream; ctx.font = textFace(27, 600)
  ctx.fillText('Settings', 673, 331)
  ctx.font = textFace(15, 600); ctx.fillText('DISTRICT CONTROLS', 670, 480)
  function dial(x: number, y: number, radius: number) {
    for (const scale of [.73, .88, 1]) {
      ctx.beginPath(); ctx.arc(x, y, radius * scale, 0, 2*Math.PI); ctx.stroke()
    }
    for (let i = 0; i < 24; i++) {
      const a = i * Math.PI / 12, length = i % 6 ? .91 : .79
      ctx.beginPath()
      ctx.moveTo(x + Math.cos(a)*radius*length, y + Math.sin(a)*radius*length)
      ctx.lineTo(x + Math.cos(a)*radius, y + Math.sin(a)*radius)
      ctx.stroke()
    }
  }
  ctx.strokeStyle = gold; dial(737, 418, 42)
  ctx.fillStyle = '#b3a27c'; ctx.fillRect(846, 333, 164, 164)
  ctx.strokeStyle = green; dial(928, 415, 78)
  ctx.beginPath(); ctx.moveTo(928, 359); ctx.lineTo(928, 471)
  ctx.moveTo(872, 415); ctx.lineTo(984, 415); ctx.stroke()
  ctx.fillStyle = green; ctx.font = textFace(15, 600); ctx.fillText('N', 923, 355)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  return map
}

/** The six enamelled/engraved faces use one opaque print and one draw. */
export function addSquareDirectory(group: T.Group, masonry: Masonry, obstacles: Obstacle[]) {
  const pieces: T.BufferGeometry[] = []
  function print(geometry: T.BufferGeometry, left: number, top: number, w: number, h: number) {
    const uv = geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      uv.setXY(i, (left + 1 + uv.getX(i) * (w - 2)) / 1024,
        1 - (top + 1 + (1 - uv.getY(i)) * (h - 2)) / 512)
    }
    pieces.push(geometry)
  }

  const { x: mastX, z: mastZ, y: base } = directoryMast
  const brass = '#a38b64'
  masonry.add('column', '#51574c', mastX, base + 1.24, mastZ, .115, 2.48, .115, 0, 0, 0, 'metal')
  masonry.add('column', brass, mastX, base + .075, mastZ, .31, .15, .31, 0, 0, 0, 'metal')
  obstacles.push({ x: mastX, z: mastZ, w: .29, d: .29, minY: base, maxY: base + 2.45 })
  for (let i = 0; i < 3; i++) {
    const y = base + 2.3 - i * .30, x = mastX + (i === 1 ? -.17 : .14)
    masonry.add('column', brass, mastX, y, mastZ, .145, .15, .145, 0, 0, 0, 'metal')
    masonry.box(x, y, mastZ + .096, 1.57, .265, .065, '#32453a', 0, 'metal')
    print(new T.PlaneGeometry(1.565, .263).translate(x, y, mastZ + .131), 3, 3 + i * 114, 640, 112)
  }
  // The two screwed-down faceplates sit on a shared bracket bolted to the mast.
  masonry.box(mastX - .015, base + 1.11, mastZ + .063, 1.54, .117, .127, '#655b47', 0, 'metal')
  for (const face of directoryFaces) {
    masonry.box(face.x, face.y, face.z - .029, face.w + .044, face.h + .044, .056, brass, 0, 'metal')
    const geometry = new T.PlaneGeometry(face.w, face.h).translate(face.x, face.y, face.z)
    if (face.id === 'map') print(geometry, 650, 3, 368, 285)
    else {
      print(geometry, 650, 299, 177, 207)
      const dialY = face.y + (.5 - 119 / 207) * face.h
      masonry.add('round', '#6b6955', face.x, dialY, face.z + .012, .157, .024, .157, 0, 0, Math.PI / 2, 'metal')
      masonry.add('round', brass, face.x, dialY, face.z + .03, .124, .025, .124, 0, 0, Math.PI / 2, 'metal')
      masonry.add('box', '#4c503e', face.x - .012, dialY + .023, face.z + .043,
        .008, .056, .003, 0, .45, 0, 'metal')
    }
    obstacles.push({ x: face.x, z: face.z - .028, w: face.w + .044, d: .07,
      minY: face.y - face.h / 2 - .022, maxY: face.y + face.h / 2 + .022 })
  }

  // The brass survey mark follows the line from Freskim's door to the bridge.
  const markerX = districtPlan.axisX, markerZ = 5.65, pavement = groundAt(markerX, markerZ)
  masonry.add('round', brass, markerX, pavement + .0016, markerZ, .892, .0032, .892, 0, 0, 0, 'metal')
  print(new T.CircleGeometry(.425, 40).rotateX(-Math.PI / 2)
    .translate(markerX, pavement + .004, markerZ), 846, 333, 164, 164)

  const geometry = mergeGeometries(pieces)
  for (const piece of pieces) piece.dispose()
  const map = directoryPrint()
  const material = new T.MeshStandardMaterial({ map, roughness: .68, metalness: .16, envMapIntensity: .55 })
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Lantern Square directory and survey mark'
  mesh.receiveShadow = true
  group.add(mesh)
  return {
    dispose() { group.remove(mesh); geometry.dispose(); material.dispose(); map.dispose() },
  }
}
