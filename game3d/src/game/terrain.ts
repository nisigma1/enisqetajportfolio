export const canal = {
  south: -4.5,
  north: -7.5,
  rampStart: -1.2,
  northHeight: 0.9,
  pavement: .925,
  threshold: .34, // sloped expansion plate joins the deck to the finished north walk
}

// Wall drains share these positions with the current’s near-bank wake.
export const canalOutlets = [
  { x: -7.85, z: canal.south, toward: -1 },
  { x: 5.65, z: canal.north, toward: 1 },
] as const
export const canalPortalX = 24
export const canalEndX = 29

const squareTop = 0.045
const axisX = 1.4
const square = { x: axisX, z: 2.35, w: 15, d: 7.1 }
const frontWalk = { x: 0, z: 7.7, w: 43, d: 3.6 }
const canalWalk = { x: 0, z: -10, w: 43, d: 5 }
const trailCourt = { x: axisX, z: -16.6, w: 8.4, d: 8.2 }
const lane = { x: 0, z: -21.65, w: 51.6, d: 1.85, crossingWidth: 3.12 }
export const billboard = { x: -4.92, z: -8.5, yaw: .43 }
export const districtPlan = {
  axisX, square, frontWalk, canalWalk, trailCourt, lane, northFront: -12.5, southFront: 9.5,
}
export const bridges = [
  { x: axisX, width: 4.0 },
  { x: -16.25, width: 2.8 },
]
export const bridgeApproaches = [
  { ...bridges[0], steps: 0, base: squareTop },
  { ...bridges[1], steps: 8, base: 0 },
]

export const walkPads = [
  { id: 'square', ...square, base: 0, top: squareTop },
  { id: 'front-walk', ...frontWalk, base: 0, top: squareTop },
  { id: 'north-walk', ...canalWalk, base: canal.northHeight, top: canal.pavement },
  { id: 'trail-court', ...trailCourt, base: canal.northHeight, top: canal.pavement },
  { id: 'west-quay', x: -7.725, z: -2.85, w: 14.25, d: 3.3, base: 0, top: squareTop },
  { id: 'east-quay', x: 12.45, z: -2.85, w: 18.1, d: 3.3, base: 0, top: squareTop },
]

export function bridgeTreads({ steps, base }: (typeof bridgeApproaches)[number]) {
  const depth = (canal.rampStart - canal.south) / steps
  return Array.from({ length: steps }, (_, i) => ({
    z: canal.rampStart - (i + 0.5) * depth,
    height: base + (i + 1) * (canal.northHeight - base) / steps,
    depth,
  }))
}

/** Top of the masonry and collision surfaces at a horizontal point. */
export function groundAt(x: number, z: number) {
  let height = z <= canal.north ? canal.northHeight : 0
  if (z > canal.north && z < canal.south) {
    return bridges.some(bridge => Math.abs(x - bridge.x) <= bridge.width / 2)
      ? canal.northHeight + (canal.pavement - canal.northHeight) * Math.max(0, 1 - (z - canal.north) / canal.threshold)
      : -0.85
  }
  if (z >= canal.south && z < canal.rampStart) {
    for (const { x: center, width, steps, base } of bridgeApproaches) {
      if (Math.abs(x - center) > width / 2 + 1e-7) continue
      const fraction = (canal.rampStart - z) / (canal.rampStart - canal.south)
      const rise = steps ? Math.ceil(fraction * steps) / steps : fraction
      height = Math.max(height, base + rise * (canal.northHeight - base))
    }
  }
  for (const { x: centerX, z: centerZ, w, d, top } of walkPads) {
    if (Math.abs(x - centerX) <= w / 2 && Math.abs(z - centerZ) <= d / 2)
      height = Math.max(height, top)
  }
  return height
}

type Bounds = { left: number; right: number; back: number; front: number }
type Point = [number, number, number]
function cuts(values: number[]) {
  // Pad and approach edges that meet must share the same vertex.
  return [...new Set(values.map(value => Math.round(value * 1e6) / 1e6))].sort((a, b) => a - b)
}

/** Build one continuous collision skin. Underlying, overlapping flat boxes
 * can attract the capsule's ground snap through a low raised pad. */
export function terrainCollision({ left, right, back, front }: Bounds) {
  const spans = [...walkPads.map(pad => ({ x: pad.x, width: pad.w })), ...bridges, ...bridgeApproaches]
  const xs = cuts([left, right, ...spans.flatMap(({ x, width }) => [x - width / 2, x + width / 2])])
  const stepEdges = bridgeApproaches.filter(approach => approach.steps > 0)
    .flatMap(approach => bridgeTreads(approach).map(tread => tread.z + tread.depth / 2))
  const zs = cuts([
    back, front, canal.north, canal.north + canal.threshold, canal.south, canal.rampStart, ...stepEdges,
    ...walkPads.flatMap(pad => [pad.z - pad.d / 2, pad.z + pad.d / 2]),
  ])
  const positions: number[] = [], indices: number[] = []
  const quad = (a: Point, b: Point, c: Point, d: Point) => {
    const i = positions.length / 3
    positions.push(...a, ...b, ...c, ...d)
    indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  const cells = zs.slice(0, -1).map((z0, row) => xs.slice(0, -1).map((x0, col) => {
    const z1 = zs[row + 1], x1 = xs[col + 1]
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2
    const height = groundAt(x, z)
    if (height < 0) return
    const ramp = z > canal.south && z < canal.rampStart
      ? bridgeApproaches.find(approach => !approach.steps && Math.abs(x - approach.x) < approach.width / 2)
      : undefined
    const halfRise = ramp
      ? (canal.northHeight - ramp.base) / (canal.rampStart - canal.south) * (z1 - z0) / 2
      : z > canal.north && z < canal.north + canal.threshold ? (canal.pavement - canal.northHeight) / 2 : 0
    const near = height + halfRise, far = height - halfRise
    quad([x0, near, z0], [x0, far, z1], [x1, far, z1], [x1, near, z0])
    return { near, far }
  }))
  cells.forEach((row, i) => row.forEach((cell, j) => {
    if (!cell) return
    const [x0, x1] = [xs[j], xs[j + 1]], [z0, z1] = [zs[i], zs[i + 1]]
    const east = row[j + 1], south = cells[i + 1]?.[j]
    if (east && (Math.abs(cell.near - east.near) > 1e-7 || Math.abs(cell.far - east.far) > 1e-7))
      quad([x1, east.near, z0], [x1, cell.near, z0], [x1, cell.far, z1], [x1, east.far, z1])
    if (south && Math.abs(cell.far - south.near) > 1e-7)
      quad([x0, south.near, z1], [x1, south.near, z1], [x1, cell.far, z1], [x0, cell.far, z1])
  }))
  return { positions: new Float32Array(positions), indices: new Uint32Array(indices) }
}
