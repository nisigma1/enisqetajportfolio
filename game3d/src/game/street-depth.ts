import * as T from 'three'

/** A cheap shared depth face for solid venue walls that occlude costlier city materials. */
export class StreetDepth {
  private material = new T.MeshBasicMaterial({ colorWrite: false })
  private copies: T.Mesh[] = []
  private combined: T.BufferGeometry[] = []

  addVenue(root: T.Group, staticFrontage = false) {
    const walls: T.Mesh[] = []
    root.traverse(node => {
      if (!(node instanceof T.Mesh) || node instanceof T.SkinnedMesh || node instanceof T.InstancedMesh) return
      const mat = node.material
      if (Array.isArray(mat) || mat.side !== T.FrontSide || mat.transparent || mat.alphaTest > 0 || !mat.depthWrite) return
      if (!['District / plaster','District / stone','District / slate','District / wood'].includes(mat.name)) return
      walls.push(node)
    })
    // Frontage batches are authored in the same local space. The depth pass
    // needs only positions, even when colour draws use different materials.
    if (staticFrontage && walls.length > 1) {
      const points: number[] = []
      const indices: number[] = []
      const v = new T.Vector3()
      for (const wall of walls) {
        const offset = points.length / 3
        const pos = wall.geometry.getAttribute('position')
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i)
          points.push(v.x, v.y, v.z)
        }
        const index = wall.geometry.index
        for (let i = 0; i < (index?.count ?? pos.count); i++) indices.push(offset + (index ? index.getX(i) : i))
      }
      const geometry = new T.BufferGeometry()
      geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3))
      geometry.setIndex(indices)
      const depth = new T.Mesh(geometry, this.material)
      depth.name = 'Static frontage depth'
      depth.renderOrder = -11
      depth.matrixAutoUpdate = false
      root.add(depth)
      this.copies.push(depth)
      this.combined.push(geometry)
      return
    }
    for (const wall of walls) {
      const depth = new T.Mesh(wall.geometry, this.material)
      depth.renderOrder = -11
      depth.name = 'Solid venue depth'
      depth.matrixAutoUpdate = false
      wall.add(depth)
      this.copies.push(depth)
    }
  }

  dispose() {
    this.copies.forEach(mesh => mesh.removeFromParent())
    this.combined.forEach(geometry => geometry.dispose())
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
    cell.forEach((matrix, i) => mesh.setMatrixAt(i, matrix))
    mesh.computeBoundingSphere()
    return mesh
  })
}
