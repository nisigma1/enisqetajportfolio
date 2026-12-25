// Run with node game3d/scripts/check-visibility.mjs. No GPU or browser required.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import * as T from 'three'

const server = await createServer({
  root: fileURLToPath(new URL('../', import.meta.url)),
  configFile: false,
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})
try {
  const { HouseVisibility } = await server.ssrLoadModule('/src/game/house-visibility.ts')
  const camera = new T.PerspectiveCamera(52, 16/9, .04, 100)
  const pose = (x, z) => {
    camera.position.set(x, 1.25, z)
    camera.lookAt(x, 1.25, z-5)
    camera.updateMatrixWorld()
  }

  const scene = new T.Scene()
  const cube = new T.BoxGeometry(.2, .2, .2)
  const source = new T.InstancedMesh(cube, new T.MeshBasicMaterial(), 3)
  source.castShadow = true
  source.userData.fixedInstances = true
  const matrix = new T.Matrix4()
  for (const [i, x] of [-10, 0, 10].entries()) {
    source.setMatrixAt(i, matrix.makeTranslation(x, 1.25, 2))
    source.setColorAt(i, new T.Color().setRGB(i/2, .2, 1-i/2))
  }
  const hidden = new T.Mesh(cube, source.material)
  hidden.position.set(-22.5, 2, -32)
  scene.add(source, hidden)
  scene.updateMatrixWorld(true)
  source.matrixWorldAutoUpdate = hidden.matrixWorldAutoUpdate = false
  const visibility = new HouseVisibility(scene)
  const view = scene.children.find(node => node.isInstancedMesh && node !== source)
  assert.ok(view)
  const sun = new T.OrthographicCamera()
  visibility.illuminate(sun)
  assert.ok(sun.layers.test(source.layers) && source.castShadow && !view.castShadow)

  // Moving the visible slot back and forth must not corrupt the full sun copy.
  for (const i of [1, 2, 0, 1]) {
    pose((i-1)*10, 7)
    visibility.prepare(camera)
    assert.ok(!camera.layers.test(source.layers) && camera.layers.test(view.layers))
    assert.equal(view.count, 1)
    assert.equal(source.count, 3)
    view.getMatrixAt(0, matrix)
    assert.equal(matrix.elements[12], (i-1)*10)
    const color = new T.Color()
    view.getColorAt(0, color)
    assert.equal(color.r, i/2)
    const version = view.instanceMatrix.version
    visibility.prepare(camera)
    assert.equal(view.instanceMatrix.version, version)
  }

  pose(-22.5, -20)
  visibility.prepare(camera)
  assert.ok(!camera.layers.test(hidden.layers) && sun.layers.test(hidden.layers))
  pose(-22.5, -30)
  visibility.prepare(camera)
  assert.ok(camera.layers.test(hidden.layers))

  visibility.dispose()
  console.log('Visibility, shadow copies, instance colours and culling checks passed.')
} finally {
  await server.close()
}
