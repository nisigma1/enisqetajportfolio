import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { directoryFaces, directoryMast } from './directory'
import type { Masonry } from './world-kit'
import type { Obstacle } from './level'
import { districtPlan, groundAt } from './terrain'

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
  const map = new T.TextureLoader().load('/materials/district-directory.webp?v=frontages')
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 8
  const material = new T.MeshStandardMaterial({ map, roughness: .68, metalness: .16, envMapIntensity: .55 })
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Lantern Square directory and survey mark'
  mesh.receiveShadow = true
  group.add(mesh)
  return {
    dispose() { group.remove(mesh); geometry.dispose(); material.dispose(); map.dispose() },
  }
}
