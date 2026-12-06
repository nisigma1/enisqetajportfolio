import * as T from 'three'
import { districtHouses, houseDoor, houseDoorWidth } from './houses'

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
  const ceiling = base + height / Math.max(2, Math.round(height / 2.9))
  return { x, z, c, s, front, halfWidth: width / 2, ceiling, layer: residentialLayer(index), doorway }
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
      // Exterior window recesses are opaque on the back. Only the door can
      // show the room from the street. Inside, keep the whole room available.
      const inside = this.eye.y < entry.ceiling && Math.abs(localSide) <= entry.halfWidth + .18 &&
        Math.abs(localDepth) <= entry.front + .28
      if (inside || (localDepth >= entry.front - .31 && this.frustum.intersectsBox(entry.doorway))) {
        camera.layers.enable(entry.layer)
      }
    }
  }

  illuminate(camera: T.Camera) {
    camera.layers.mask |= interiorMask
  }
}
