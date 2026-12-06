import * as T from 'three'
import { cutBlock, StreetModel } from './street-model'
import {
  bridgeApproaches,
  bridgeTreads,
  bridges,
  canal,
  districtPlan,
  walkPads,
} from './terrain'
import { seeded } from './world-kit'

const pale = ['#e1d5bd', '#d8c9af', '#e5d9c4', '#ddd1ba', '#d4c4aa']
const granite = ['#938f81','#a29d8d','#96958a','#a9a292']
const yardStone = ['#c1beb0', '#afafa3', '#bcbfb1', '#b8b5a6', '#a9b0a6']
const repairedStone = ['#b5a78f', '#cab99a', '#afa79a', '#b4b2a8']
// Use a darker cut face below the same quarry tread and bullnose.
const stairRiser = new T.Color().setRGB(.46, .49, .53)
const kerb = ['#a4a39a', '#b7b5a8', '#aeb0a3', '#a2a49a']
const landing = ['#aaa38e', '#b4ac98', '#a49e8b', '#b0a99a']
const mortar = '#827e73'
const cellSize = 14
const slabArris = .006
const rampArris = .004
// Bury the foot of the bevel by a fraction of a millimetre to close the joint.
const jointDepth = (arris: number) => arris - .00025

export function makeQuayGround() {
  // Partition the paving so only the camera-visible cells are submitted.
  const m = new StreetModel(cellSize),
    random = seeded(70619)
  const tone = (palette: string[]) =>
    palette[Math.floor(random() * palette.length)]
  const paver = (at: [number, number, number], w: number, h: number, d: number, color: string,
    bevel: number, exposedSide: boolean, angle = 0, frontFaceMultiplier?: T.Color) => {
    const base = exposedSide ? 'bedded' : 'jointed'
    // Each stone has its own cut through the same quarry texture. UV scale
    // remains metric, and both normal and albedo retain the same phase.
    const phase = seeded(Math.imul(Math.round(at[0] * 1000), 73856093) ^
      Math.imul(Math.round(at[2] * 1000), 19349663))
    m.add(cutBlock(w, h, d, bevel, base), 'quarry', color, at, [angle, 0, 0],
      frontFaceMultiplier, [phase(), phase()])
  }
  const bed = (x: number, y: number, z: number, w: number, d: number, angle = 0) => {
    m.add(new T.PlaneGeometry(w, d).rotateX(-Math.PI / 2), 'quarry', mortar, [x, y, z], [angle, 0, 0])
  }
  const flatBed = (x: number, top: number, z: number, w: number, d: number) => {
    const left = x - w / 2, right = x + w / 2, near = z - d / 2, far = z + d / 2
    // A long bed must not expand the bounds of its centre cell across the district.
    for (let i = Math.floor(left / cellSize); i < Math.ceil(right / cellSize); i++) {
      const x0 = Math.max(left, i * cellSize), x1 = Math.min(right, (i + 1) * cellSize)
      for (let j = Math.floor(near / cellSize); j < Math.ceil(far / cellSize); j++) {
        const z0 = Math.max(near, j * cellSize), z1 = Math.min(far, (j + 1) * cellSize)
        bed((x0 + x1) / 2, top - jointDepth(slabArris), (z0 + z1) / 2, x1 - x0, z1 - z0)
      }
    }
  }
  for (const pad of walkPads) {
    // U is the direction of travel. A one-course border stays wholly inside the walkable footprint.
    const sideways = pad.id !== 'square',
      L = sideways ? pad.w : pad.d,
      W = sideways ? pad.d : pad.w
    const mainRoute = pad.id === 'square'
    const fieldStone = pad.id === 'front-walk' ? pale : yardStone
    const height = pad.top - pad.base,
      border = pad.id === 'square' ? 0.188 : 0.159
    const piece = (
      u: number,
      v: number,
      len: number,
      wide: number,
      palette: string[],
      exposedSide: boolean,
    ) => {
      paver(
        [
          pad.x + (sideways ? u : v),
          pad.top - height * 0.5,
          pad.z + (sideways ? v : u),
        ],
        sideways ? len : wide,
        height,
        sideways ? wide : len,
        tone(palette),
        slabArris,
        exposedSide,
      )
    }
    for (const side of [-1, 1]) {
      let u = -L / 2
      const count = Math.ceil(L / .94)
      for (let j = 0; j < count; j++) {
        const len = L / count
        piece(
          u + len / 2,
          side * (W / 2 - border / 2),
          len - 0.006,
          border - 0.006,
          mainRoute ? granite : kerb,
          true,
        )
        u += len
      }
    }
    const clearW = W - 2 * border
    const nRows = Math.ceil(
      L / (mainRoute ? 1.18 : 1.15),
    )
    const row = L / nRows
    for (let r = 0; r < nRows; r++) {
      const u = -L / 2 + (r + 0.5) * row
      // Larger slabs keep the square legible from above. A lighter central
      // course follows the house door to the bridge and uses the same joints.
      const n = Math.max(2, Math.round(clearW / (mainRoute ? 1.32 : .97)))
      const step = clearW / n
      let left = -clearW / 2
      const offset = r % 2 ? step * .48 : 0
      for (let j = 0; left < clearW / 2 - .008; j++) {
        const width = Math.min(clearW / 2 - left, j === 0 && offset ? offset : step)
        const repair = r > 1 && (r * 11 + j * 3) % 19 === 9
        const onAxis = mainRoute && Math.abs(pad.x + left + width / 2 - districtPlan.axisX) < 2.65
        piece(u, left + width / 2, row - .007, width - .007,
          onAxis ? pale : repair ? repairedStone : fieldStone, r === 0 || r === nRows - 1)
        left += width
      }
    }
    flatBed(pad.x, pad.top, pad.z, pad.w, pad.d)
  }
  for (const b of bridges) {
    const count = Math.ceil(b.width / 0.61),
      width = b.width / count,
      rows = 5,
      depth = (canal.south - canal.north) / rows
    for (let row = 0; row < rows; row++)
      for (let j = 0; j < count; j++) {
        const edge = j === 0 || j === count - 1
        const threshold = row === 0 || row === rows - 1
        paver(
          [
            b.x - b.width / 2 + (j + 0.5) * width,
            canal.northHeight - .036,
            canal.north + (row + 0.5) * depth,
          ],
          width - 0.007,
          0.072,
          depth - 0.008,
          tone(edge ? granite : threshold ? landing : pale),
          slabArris,
          edge,
        )
      }
    flatBed(b.x, canal.northHeight, (canal.north + canal.south) / 2, b.width, canal.south - canal.north)
  }
  for (const b of bridgeApproaches) {
    if (b.steps) {
      const counts = Math.max(2, Math.ceil(b.width / 0.81))
      for (const [j, tread] of bridgeTreads(b).entries()) {
        bed(b.x, tread.height - jointDepth(.004), tread.z, b.width, tread.depth)
        for (let i = 0; i < counts; i++) {
          const width = b.width / counts,
            thick = tread.height - b.base
          paver(
            [
              b.x - b.width / 2 + width * (i + 0.5),
              b.base + thick * 0.5,
              tread.z,
            ],
            width - 0.003,
            thick,
            tread.depth - 0.0015,
            pale[(i + j) % pale.length],
            0.004,
            true,
            0,
            stairRiser,
          )
        }
      }
    } else {
      const length = canal.rampStart - canal.south,
        rise = canal.northHeight - b.base
      const angle = Math.atan2(rise, length),
        face = Math.hypot(length, rise),
        middle = (canal.rampStart + canal.south) / 2,
        recess = jointDepth(rampArris) / Math.cos(angle)
      const side = b.width / 2 - .014
      const near = length / 2, far = -near
      // Close the ramp's exposed cheeks and abutments. The sloped mortar bed
      // is its only top face, so there is no second layer below the joints.
      const core = new T.BufferGeometry()
      core.setAttribute('position', new T.Float32BufferAttribute([
        -side, b.base - recess, near, side, b.base - recess, near,
        -side, canal.northHeight - recess, far, side, canal.northHeight - recess, far,
        -side, -.02, near, side, -.02, near,
        -side, -.062, far, side, -.062, far,
      ], 3))
      core.setIndex([4, 0, 2, 4, 2, 6, 5, 7, 3, 5, 3, 1, 6, 2, 3, 6, 3, 7, 4, 5, 1, 4, 1, 0])
      const cheeks = core.toNonIndexed()
      core.dispose()
      cheeks.computeVertexNormals()
      m.add(cheeks, 'quarry', '#9b9789', [b.x, 0, middle])
      const count = Math.ceil(b.width / 0.76),
        width = b.width / count,
        rows = 8
      for (let r = 0; r < rows; r++)
        for (let col = 0; col < count; col++) {
          const edge = col === 0 || col === count - 1
          const t = (r + 0.5) / rows,
            thick = 0.075
          const z = canal.rampStart - length * t,
            top = b.base + rise * t
          paver(
            [
              b.x - b.width / 2 + width * (col + 0.5),
              top - thick * 0.5 * Math.cos(angle),
              z - thick * 0.5 * Math.sin(angle),
            ],
            width - 0.005,
            thick,
            face / rows - 0.005,
            tone(edge ? granite : r === 0 || r === rows - 1 ? landing : pale),
            rampArris,
            edge,
            angle,
          )
        }
      bed(b.x, (b.base + canal.northHeight) / 2 - recess, middle, b.width - .004, face, angle)
    }
  }
  return m
}
