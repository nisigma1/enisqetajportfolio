import * as T from 'three'
import { buildingByHouse } from './exhibits'
import { architecture, displayBays, storeyHeight } from './project-architecture'
import { activeHouseIndices, districtHouses, houseColumns, houseDoor, houseDoorWidth, houseSideWindow } from './houses'

export const streetSurfaceLayer = 2
const shadowOnlyLayer = 3
export const residentialLayer = (index: number) => 5 + index

const entrances = activeHouseIndices.map(index => {
  const [x, z, width, depth, height, yaw] = districtHouses[index]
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
      for (const side of [-1,1]) for (const v of [front-.40,front+.20]) {
        const u = bay.centre+side*(bay.windowWidth*.5+.14)
        const px=x+c*u+s*v, pz=z-s*u+c*v
        glass.expandByPoint(new T.Vector3(px,base+bay.bottom-.09,pz))
        glass.expandByPoint(new T.Vector3(px,base+bay.top+.09,pz))
      }
      return glass
    }) : []
  const sideWindow = houseSideWindow(depth, storey)
  const sideGlazing = [-1,1].flatMap(side=>[-sideWindow.bay/2,sideWindow.bay/2].map(centre=>{
    const bounds = new T.Box3()
    const u = side*width/2
    for (const offset of [-.3,.3]) for (const v of [centre-sideWindow.width/2-.09,centre+sideWindow.width/2+.09]) {
      const px=x+c*(u+offset)+s*v, pz=z-s*(u+offset)+c*v
      bounds.expandByPoint(new T.Vector3(px,base+sideWindow.sill-.09,pz))
      bounds.expandByPoint(new T.Vector3(px,base+sideWindow.sill+sideWindow.height+.09,pz))
    }
    return {side,bounds}
  }))
  return { x, z, c, s, front, base, halfWidth: width / 2, ceiling: base+storey, layer: residentialLayer(index), doorway, glazing, sideGlazing }
})
const interiorMask = entrances.reduce((mask, entry) => mask | (1 << entry.layer), 0)

export class HouseVisibility {
  private readonly projection = new T.Matrix4()
  private readonly frustum = new T.Frustum()
  private readonly eye = new T.Vector3()
  private readonly facades: { mesh: T.Mesh; bounds: T.Box3 }[] = []

  constructor(scene: T.Scene) {
    // Three's sphere for a long row of windows or a wide, thin sign extends
    // through the shop. Use its fixed world box to reject it at the doorway.
    scene.traverse(mesh => {
      if (!(mesh instanceof T.Mesh) || mesh.matrixWorldAutoUpdate || mesh.layers.mask !== 1) return
      if (!(mesh instanceof T.InstancedMesh) && !mesh.userData.streetFacing) return
      const source = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
      if (!source.boundingBox) source.computeBoundingBox()
      const bounds = source.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.01)
      this.facades.push({ mesh, bounds })
    })
  }

  prepare(camera: T.Camera) {
    camera.layers.mask &= ~interiorMask
    camera.layers.enable(streetSurfaceLayer)
    camera.updateWorldMatrix(true, false)
    this.eye.setFromMatrixPosition(camera.matrixWorld)
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    this.frustum.setFromProjectionMatrix(this.projection, camera.coordinateSystem)
    for (const { mesh, bounds } of this.facades) {
      mesh.layers.set(this.frustum.intersectsBox(bounds) ? 0 : shadowOnlyLayer)
    }
    for (const entry of entrances) {
      const dx = this.eye.x - entry.x, dz = this.eye.z - entry.z
      const localDepth = dx * entry.s + dz * entry.c
      const localSide = dx * entry.c - dz * entry.s
      const inside = this.eye.y < entry.ceiling && Math.abs(localSide) <= entry.halfWidth + .18 &&
        Math.abs(localDepth) <= entry.front + .28
      // Only an eye well behind the inner face can use the room as an occluder.
      // Keep rendering the street whenever any framed opening intersects the view.
      if (inside && camera instanceof T.PerspectiveCamera &&
        this.eye.y > entry.base + .19 && this.eye.y < entry.ceiling - .23 &&
        Math.abs(localSide) < entry.halfWidth - .39 && Math.abs(localDepth) < entry.front - .43 &&
        !this.frustum.intersectsBox(entry.doorway) &&
        !entry.glazing.some(window => this.frustum.intersectsBox(window)) &&
        !entry.sideGlazing.some(({bounds}) => this.frustum.intersectsBox(bounds))) {
        camera.layers.disable(streetSurfaceLayer)
      }
      const canSeeFront = localDepth >= entry.front - .31
      // Only nearby shop windows reveal a room, so distant storefronts do not submit their furniture.
      const throughGlass = canSeeFront && localDepth-entry.front < 8 &&
        entry.glazing.some(window=>this.frustum.intersectsBox(window))
      const throughSide = Math.abs(localDepth) <= entry.front + 2 &&
        entry.sideGlazing.some(({side,bounds})=>
          side*localSide >= entry.halfWidth-.29 && side*localSide < entry.halfWidth+4 &&
          this.frustum.intersectsBox(bounds))
      if (inside || throughGlass || throughSide || (canSeeFront && this.frustum.intersectsBox(entry.doorway))) {
        camera.layers.enable(entry.layer)
      }
    }
  }

  illuminate(camera: T.Camera) {
    camera.layers.enable(shadowOnlyLayer)
    camera.layers.mask |= interiorMask
  }
}
