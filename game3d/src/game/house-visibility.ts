import * as T from 'three'
import { buildingByHouse } from './exhibits'
import { architecture, displayBays, storeyHeight } from './project-architecture'
import { districtHouses, houseColumns, houseDoor, houseDoorWidth } from './houses'

export const residentialLayer = (index: number) => 5 + index

const entrances = districtHouses.map(([x, z, width, depth, height, yaw], index) => {
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const front = depth / 2
  const doorway = new T.Box3()
  const base = z < -7.5 ? .9 : 0
  const u = houseDoor(index, width)
  for (const side of [-1, 1]) {
    for (const edge of [-.32, .34]) {
      const across = u + side * (houseDoorWidth(index) / 2 + .12)
      const length = front + edge
      const wx = x + c * across + s * length
      const wz = z - s * across + c * length
      doorway.expandByPoint(new T.Vector3(wx, base - .10, wz))
      doorway.expandByPoint(new T.Vector3(wx, base + 2.41, wz))
    }
  }
  const storey = storeyHeight(height)
  const style = buildingByHouse.get(index)
  const columns = houseColumns(width)
  const glazing = style ? displayBays(width,columns,index%columns,architecture[style.kind],storey)
    .filter(bay=>!bay.entry).map(bay=>{
      const glass = new T.Box3()
      for (const side of [-1,1]) for (const v of [front-.14,front+.10]) {
        const u = bay.centre+side*bay.windowWidth*.5
        const px=x+c*u+s*v, pz=z-s*u+c*v
        glass.expandByPoint(new T.Vector3(px,base+bay.bottom,pz))
        glass.expandByPoint(new T.Vector3(px,base+bay.top,pz))
      }
      return glass
    }) : []
  return { x, z, c, s, front, halfWidth: width / 2, ceiling: base+storey, layer: residentialLayer(index), doorway, glazing }
})
const interiorMask = entrances.reduce((mask, entry) => mask | (1 << entry.layer), 0)

export class HouseVisibility {
  private readonly projection = new T.Matrix4()
  private readonly frustum = new T.Frustum()
  private readonly eye = new T.Vector3()

  prepare(camera: T.Camera) {
    camera.layers.mask &= ~interiorMask
    camera.updateWorldMatrix(true, false)
    this.eye.setFromMatrixPosition(camera.matrixWorld)
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.projection, camera.coordinateSystem)
    for (const entry of entrances) {
      const dx = this.eye.x - entry.x, dz = this.eye.z - entry.z
      const localDepth = dx * entry.s + dz * entry.c
      const localSide = dx * entry.c - dz * entry.s
      const inside = this.eye.y < entry.ceiling && Math.abs(localSide) <= entry.halfWidth + .18 &&
        Math.abs(localDepth) <= entry.front + .28
      const canSeeFront = localDepth >= entry.front - .31
      // Only nearby shop windows reveal a room, so distant storefronts do not submit their furniture.
      const throughGlass = canSeeFront && localDepth-entry.front < 8 &&
        entry.glazing.some(window=>this.frustum.intersectsBox(window))
      if (inside || throughGlass || (canSeeFront && this.frustum.intersectsBox(entry.doorway))) {
        camera.layers.enable(entry.layer)
      }
    }
  }

  illuminate(camera: T.Camera) {
    camera.layers.mask |= interiorMask
  }
}
