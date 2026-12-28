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

// Project an inset rectangle of solid masonry away from the eye.
// A box must fit behind all four sides of that volume to be hidden.
class SolidWall {
  private readonly corners: T.Vector3[]
  private readonly bounds: T.Box3
  private readonly edges = Array.from({ length: 4 }, () => new T.Plane())
  private readonly back = new T.Plane()

  constructor(private readonly centre: T.Vector3, side: T.Vector3, normal: T.Vector3,
    width: number, height: number,
  ) {
    this.back.setFromNormalAndCoplanarPoint(normal, centre)
    this.corners = [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v]) => {
      const point = centre.clone().addScaledVector(side, u * (width / 2 - .04))
      point.y += v * (height / 2 - .04)
      return point
    })
    this.bounds = new T.Box3().setFromPoints(this.corners)
  }

  prepare(eye: T.Vector3, frustum: T.Frustum) {
    if (!frustum.intersectsBox(this.bounds)) return false
    // Don't use an occluder that the near plane can cut away.
    for (const point of this.corners) if (frustum.planes[5].distanceToPoint(point) < .05) return false
    const distance = this.back.distanceToPoint(eye)
    if (Math.abs(distance) < .22) return false
    if (distance > 0) this.back.negate()
    for (let i = 0; i < 4; i++) {
      const edge = this.edges[i].setFromCoplanarPoints(eye, this.corners[i], this.corners[(i+1)%4])
      if (edge.distanceToPoint(this.centre) < 0) edge.negate()
    }
    return true
  }

  hides(bounds: T.Box3) {
    if (!behind(this.back, bounds)) return false
    for (const edge of this.edges) if (!behind(edge, bounds)) return false
    return true
  }
}

function masonryWalls(index: number) {
  const [x, z, width, depth, height, yaw] = districtHouses[index]
  const right = new T.Vector3(Math.cos(yaw), 0, -Math.sin(yaw))
  const front = new T.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
  const ground = z < -7.5 ? .9 : 0
  const rear = new T.Vector3(x, ground + height / 2, z).addScaledVector(front, -depth / 2 + .105)
  const walls = [new SolidWall(rear, right, front, width, height)]
  // The lower band of either side wall is solid across both window bays.
  // The pier at their junction is also solid, clear of the glass and jambs.
  const floor = storeyHeight(height)
  const { bay, width: paneWidth, sill } = houseSideWindow(depth, floor)
  for (const sign of [-1, 1]) {
    const base = new T.Vector3(x, ground, z).addScaledVector(right, sign * (width / 2 - .105))
    walls.push(
      new SolidWall(base.clone().setY(ground + sill / 2), front, right, depth, sill),
      new SolidWall(base.setY(ground + floor / 2), front, right, bay - paneWidth, floor),
    )
  }
  return walls
}

function behind({ normal: n, constant }: T.Plane, { min, max }: T.Box3) {
  return n.x * (n.x >= 0 ? min.x : max.x) +
    n.y * (n.y >= 0 ? min.y : max.y) +
    n.z * (n.z >= 0 ? min.z : max.z) + constant > .01
}

/** Keep original matrices for the sun. Only the view copy is compacted,
 * retaining order and colours. An unchanged view uploads no instance data. */
class InstanceView {
  readonly view: T.InstancedMesh
  private readonly boxes: T.Box3[] = []
  private readonly indices: Int32Array

  constructor(readonly source: T.InstancedMesh) {
    if (!source.boundingSphere) source.computeBoundingSphere()
    const view = this.view = source.clone(false)
    view.castShadow = false
    view.instanceMatrix.setUsage(T.DynamicDrawUsage)
    view.instanceColor?.setUsage(T.DynamicDrawUsage)
    source.layers.set(shadowOnlyLayer)
    this.indices = new Int32Array(source.count)
    const matrix = new T.Matrix4()
    if (!source.geometry.boundingBox) source.geometry.computeBoundingBox()
    for (let i = 0; i < source.count; i++) {
      this.indices[i] = i
      source.getMatrixAt(i, matrix)
      matrix.premultiply(source.matrixWorld)
      this.boxes.push(source.geometry.boundingBox!.clone().applyMatrix4(matrix).expandByScalar(.01))
    }
  }

  select(frustum: T.Frustum, walls: SolidWall[]) {
    const { view, source, boxes, indices } = this
    let count = 0, first = boxes.length, last = -1
    next: for (let i = 0; i < boxes.length; i++) {
      const box = boxes[i]
      if (!frustum.intersectsBox(box)) continue
      for (const wall of walls) if (wall.hides(box)) continue next
      if (indices[count] !== i) {
        if (last < 0) first = count
        last = count
        indices[count] = i
        for (let k = 0; k < 16; k++)
          view.instanceMatrix.array[16 * count + k] = source.instanceMatrix.array[16 * i + k]
        if (view.instanceColor && source.instanceColor) {
          for (let k = 0; k < 3; k++)
            view.instanceColor.array[3 * count + k] = source.instanceColor.array[3 * i + k]
        }
      }
      count++
    }
    view.count = count
    // A turn often replaces just the trailing windows. Upload the changed
    // span, including gaps, as one range per attribute. Keep earlier pending
    // ranges if the camera changed again before Three submitted this mesh.
    if (last >= first) {
      const length = last + 1 - first
      view.instanceMatrix.addUpdateRange(first * 16, length * 16)
      view.instanceMatrix.needsUpdate = true
      if (view.instanceColor) {
        view.instanceColor.addUpdateRange(first * 3, length * 3)
        view.instanceColor.needsUpdate = true
      }
    }
    return count > 0
  }
}

export class HouseVisibility {
  private readonly projection = new T.Matrix4()
  private readonly previous = new T.Matrix4()
  private previousCamera?: T.Camera
  private previousLayers = 0
  private readonly frustum = new T.Frustum()
  private readonly eye = new T.Vector3()
  private readonly walls = activeHouseIndices.flatMap(masonryWalls)
  private readonly visibleWalls: SolidWall[] = []
  private readonly batches: { mesh: T.Mesh; bounds: T.Box3; mask: number; instances?: InstanceView }[] = []

  constructor(scene: T.Scene) {
    // Three's sphere for a long row of windows or a wide, thin sign extends
    // through the shop. Use its fixed world box to reject it at the doorway.
    scene.traverse(mesh => {
      if (!(mesh instanceof T.Mesh) || mesh.matrixWorldAutoUpdate || !mesh.frustumCulled) return
      const mask = mesh.layers.mask
      if (mask !== 1 && mask !== (1 << streetSurfaceLayer) && !(mask & interiorMask)) return
      for (let node: T.Object3D | null = mesh; node; node = node.parent)
        if (node.userData.workspace || node.userData.dynamicShadow) return
      const source = mesh instanceof T.InstancedMesh ? mesh : mesh.geometry
      if (!source.boundingBox) source.computeBoundingBox()
      const bounds = source.boundingBox!.clone().applyMatrix4(mesh.matrixWorld).expandByScalar(.01)
      const instances = mesh instanceof T.InstancedMesh && mesh.userData.fixedInstances && mesh.count > 1
        ? new InstanceView(mesh) : undefined
      this.batches.push({ mesh: instances?.view ?? mesh, bounds, mask, instances })
    })
    for (const { instances } of this.batches)
      if (instances) instances.source.parent!.add(instances.view)
  }

  dispose() {
    for (const { instances } of this.batches) instances?.view.dispose()
  }

  prepare(camera: T.Camera, crop?: T.Matrix4) {
    camera.updateWorldMatrix(true, false)
    this.projection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    // Restrict only the culling frustum to the active pixels. The visible
    // projection and the light camera remain untouched.
    if (crop) this.projection.premultiply(crop)
    // Only immutable world batches are included. The animated avatar,
    // doors and workspace use Three's normal per-frame culling.
    if (camera === this.previousCamera && camera.layers.mask === this.previousLayers &&
        this.projection.equals(this.previous)) return
    this.previousCamera = camera
    this.previous.copy(this.projection)
    camera.layers.mask &= ~interiorMask
    camera.layers.enable(streetSurfaceLayer)
    this.eye.setFromMatrixPosition(camera.matrixWorld)
    this.frustum.setFromProjectionMatrix(this.projection, camera.coordinateSystem)
    this.visibleWalls.length = 0
    if (camera instanceof T.PerspectiveCamera) {
      for (const wall of this.walls) if (wall.prepare(this.eye, this.frustum)) this.visibleWalls.push(wall)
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
    for (const { mesh, bounds, mask, instances } of this.batches) {
      // Leave the light camera independent of the player's line of sight.
      let visible = (camera.layers.mask & mask) !== 0 && this.frustum.intersectsBox(bounds)
      if (visible) for (const wall of this.visibleWalls) {
        if (wall.hides(bounds)) {
          visible = false
          break
        }
      }
      if (visible && instances) visible = instances.select(this.frustum, this.visibleWalls)
      mesh.layers.mask = visible ? mask : (1 << shadowOnlyLayer)
    }
    this.previousLayers = camera.layers.mask
  }

  illuminate(camera: T.Camera) {
    camera.layers.enable(shadowOnlyLayer)
    camera.layers.mask |= interiorMask
  }
}
