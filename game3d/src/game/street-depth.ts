import * as T from 'three'

/** A cheap shared depth face for solid venue walls that occlude costlier city materials. */
export class StreetDepth {
  private material = new T.MeshBasicMaterial({ colorWrite: false })
  private copies: T.Mesh[] = []

  constructor(private readonly depthPrepass = true) {}

  addVenue(root: T.Group) {
    const walls: T.Mesh[] = []
    root.traverse(node => {
      if (!(node instanceof T.Mesh) || node instanceof T.SkinnedMesh || node instanceof T.InstancedMesh) return
      const mat = node.material
      if (Array.isArray(mat) || mat.side !== T.FrontSide || mat.transparent || mat.alphaTest > 0 || !mat.depthWrite) return
      // Let screens and prints write depth before the frames and walls behind
      // them. They already draw opaque, so a second draw is unnecessary.
      if (mat instanceof T.MeshBasicMaterial && (mat.map || node.geometry instanceof T.PlaneGeometry)) {
        node.renderOrder = -8
        return
      }
      if (!this.depthPrepass) return
      if (!['District / plaster','District / stone','District / slate','District / wood','District / quarry'].includes(mat.name)) return
      walls.push(node)
    })
    for (const wall of walls) {
      const depth = new T.Mesh(wall.geometry, this.material)
      depth.layers.mask = wall.layers.mask
      depth.renderOrder = -11
      depth.name = 'Solid venue depth'
      depth.matrixAutoUpdate = false
      wall.add(depth)
      this.copies.push(depth)
    }
  }

  dispose() {
    this.copies.forEach(mesh => mesh.removeFromParent())
    this.material.dispose()
  }
}

/** Keep high-poly copies in local cells so the view and the sun cull independently. */
export function spatialInstances(matrices: T.Matrix4[], geometry: T.BufferGeometry, material: T.Material) {
  const cells = new Map<string, T.Matrix4[]>()
  for (const matrix of matrices) {
    const e = matrix.elements
    const key = Math.floor(e[12] / 20) + ',' + Math.floor(e[14] / 20)
    const cell = cells.get(key)
    if (cell) cell.push(matrix)
    else cells.set(key, [matrix])
  }
  return [...cells.values()].map(cell => {
    const mesh = new T.InstancedMesh(geometry, material, cell.length)
    mesh.userData.fixedInstances = true
    cell.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
    mesh.computeBoundingSphere()
    return mesh
  })
}
