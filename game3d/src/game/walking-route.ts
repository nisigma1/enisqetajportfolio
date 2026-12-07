import { bounds, groundAt, playerCollisionRadius, playerContactOffset, type Obstacle, type XZ } from './level'

type SearchCell = { id: number; cost: number; score: number }

const steps = [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]] as const

class RouteFrontier {
  private readonly cells: SearchCell[] = []

  add(cell: SearchCell) {
    const cells = this.cells
    let index = cells.length
    cells.push(cell)
    while (index > 0) {
      const parent = (index - 1) >>> 1
      if (cells[parent].score <= cell.score) break
      cells[index] = cells[parent]
      index = parent
    }
    cells[index] = cell
  }

  take() {
    const cells = this.cells
    const first = cells[0]
    const last = cells.pop()
    if (!cells.length || !last) return first
    let index = 0
    while (index * 2 + 1 < cells.length) {
      const left = index * 2 + 1, right = left + 1
      const child = right < cells.length && cells[right].score < cells[left].score ? right : left
      if (last.score <= cells[child].score) break
      cells[index] = cells[child]
      index = child
    }
    cells[index] = last
    return first
  }
}

const pitch = .37
const width = Math.floor((bounds.right - bounds.left) / pitch) + 1
const height = Math.floor((bounds.front - bounds.back) / pitch) + 1
const point = (id: number) => ({
  x: bounds.left + id % width * pitch,
  z: bounds.back + Math.floor(id / width) * pitch,
})
const elevations = Float64Array.from({ length: width * height }, (_, id) => {
  const { x, z } = point(id)
  return groundAt(x, z)
})
const solidGround = Uint8Array.from(elevations, y => Number(y < -.1))

/** A footprint grid uses the same doors, quay and furniture as the character controller. */
export function walkingRoute(from: XZ, to: XZ, obstacles: Obstacle[]): XZ[] {
  const walls = solidGround.slice()
  for(const b of obstacles){
    // Pocket doors clear the entrance on approach. The surrounding fixed
    // frame still constrains the route to the aperture.
    if(b.enabled===false || b.cameraOnly || b.opensOnApproach)continue
    const clearance = playerCollisionRadius + playerContactOffset
    const c=Math.cos(b.yaw??0),s=Math.sin(b.yaw??0),w=b.w/2,d=b.d/2
    const rx=Math.abs(c)*w+Math.abs(s)*d+clearance, rz=Math.abs(s)*w+Math.abs(c)*d+clearance
    const x0=Math.max(0,Math.ceil((b.x-rx-bounds.left)/pitch)),x1=Math.min(width-1,Math.floor((b.x+rx-bounds.left)/pitch))
    const z0=Math.max(0,Math.ceil((b.z-rz-bounds.back)/pitch)),z1=Math.min(height-1,Math.floor((b.z+rz-bounds.back)/pitch))
    for(let row=z0;row<=z1;row++) for(let col=x0;col<=x1;col++){
      const id=row*width+col,{x,z}=point(id),dx=x-b.x,dz=z-b.z,y=elevations[id]
      const outsideX = Math.max(0, Math.abs(c * dx - s * dz) - w)
      const outsideZ = Math.max(0, Math.abs(s * dx + c * dz) - d)
      if(b.maxY>y+.20 && b.minY<y+1.72 && outsideX ** 2 + outsideZ ** 2 <= clearance ** 2)walls[id]=1
    }
  }
  function nearest(p:XZ){
    let best=-1,dist=.65**2
    const range = .65 / pitch
    const x = (p.x - bounds.left) / pitch, z = (p.z - bounds.back) / pitch
    const left = Math.max(0, Math.ceil(x - range)), right = Math.min(width - 1, Math.floor(x + range))
    const bottom = Math.max(0, Math.ceil(z - range)), top = Math.min(height - 1, Math.floor(z + range))
    for (let row = bottom; row <= top; row++) for (let col = left; col <= right; col++) {
      const id = row * width + col
      if (walls[id]) continue
      const q = point(id), r = (p.x - q.x) ** 2 + (p.z - q.z) ** 2
      if (r < dist) { dist = r; best = id }
    }
    return best
  }
  const start=nearest(from),end=nearest(to)
  if(start<0 || end<0)return []
  const frontier = new RouteFrontier()
  const parent = new Int32Array(walls.length).fill(-1)
  const cost = new Float64Array(walls.length).fill(Infinity)
  const endCol = end % width, endRow = Math.floor(end / width)
  const estimate = (id: number) => {
    const dx = Math.abs(id % width - endCol), dz = Math.abs(Math.floor(id / width) - endRow)
    return pitch * (Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz))
  }
  cost[start] = 0
  parent[start] = start
  frontier.add({ id: start, cost: 0, score: estimate(start) })
  for (let cell = frontier.take(); cell; cell = frontier.take()) {
    const { id } = cell
    if (cell.cost !== cost[id]) continue
    if (id === end) break
    const col = id % width
    for (const [dx, dz] of steps) {
      const next = id + dx + dz * width
      if (col + dx < 0 || col + dx >= width || next < 0 || next >= walls.length || walls[next]) continue
      if (dx && dz && (walls[id + dx] || walls[id + dz * width])) continue
      const uphill = elevations[next] - elevations[id]
      const stride = dx && dz ? pitch * Math.SQRT2 : pitch
      const nextCost = cell.cost + (uphill === 0 ? stride : Math.hypot(stride, uphill))
      if (nextCost >= cost[next]) continue
      cost[next] = nextCost
      parent[next] = id
      frontier.add({ id: next, cost: nextCost, score: nextCost + estimate(next) })
    }
  }
  if(parent[end]===-1)return []
  const path=[to]
  let prev=0
  for(let id=end;id!==start;){
    const next=parent[id],step=next-id
    if(prev!==step)path.push(point(id))
    prev=step;id=next
  }
  path.push(point(start),from)
  return path.reverse()
}
