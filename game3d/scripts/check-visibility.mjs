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

  const { canal, bridgeApproaches, bridgeTreads, groundAt } = await server.ssrLoadModule('/src/game/terrain.ts')
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, `${actual} != ${expected}`)
  for (const approach of bridgeApproaches) {
    const { x } = approach
    close(groundAt(x, canal.north), canal.pavement)
    close(groundAt(x, canal.north + canal.threshold / 2), (canal.northHeight + canal.pavement) / 2)
    close(groundAt(x, canal.north + canal.threshold), canal.northHeight)
    close(groundAt(x, canal.south), canal.northHeight)
    if (approach.steps) {
      const treads = bridgeTreads(approach)
      assert.equal(treads.length, 8)
      for (const tread of treads) close(groundAt(x, tread.z), tread.height)
    } else {
      close(groundAt(x, (canal.rampStart + canal.south) / 2), (approach.base + canal.northHeight) / 2)
    }
  }
  assert.ok(groundAt(0, -6) > 0 && groundAt(-6, -6) < 0)

  const { RestingView } = await server.ssrLoadModule('/src/game/resting-view.ts')
  const idle = new RestingView()
  let clipped = false, copies = 0, blits = 0
  const original = new T.Vector4(2, 3, 11, 13)
  const scissor = original.clone()
  const renderer = {
    domElement: { width: 3840, height: 2160 },
    getPixelRatio: () => 1,
    shadowMap: { needsUpdate: false },
    getScissorTest: () => clipped,
    setScissorTest: value => { clipped = value },
    getScissor: target => target.copy(scissor),
    setScissor: rect => scissor.copy(rect),
    render: () => { blits++ },
    copyFramebufferToTexture: () => { copies++ },
  }
  const player = new T.Vector3(1.4, .925, -24)
  const frame = (allowed = true) => {
    const partial = idle.begin(renderer, camera, player, allowed)
    assert.equal(clipped, partial)
    if (partial) {
      assert.ok(scissor.z * scissor.w > 0 && scissor.z * scissor.w < 3840 * 2160 * .48)
      assert.ok(idle.crop.elements.every(Number.isFinite))
    }
    idle.finish(renderer, partial)
    assert.equal(clipped, false)
    assert.ok(scissor.equals(original))
    return partial
  }
  pose(1.4, -20)
  for (let i = 0; i < 6; i++) assert.equal(frame(), false)
  assert.equal(frame(), true)
  assert.equal(copies, 1)
  assert.equal(blits, 1)
  pose(1.4001, -20)
  idle.align(camera, player)
  assert.equal(frame(), true)
  pose(1.5, -20)
  idle.align(camera, player)
  assert.equal(frame(), false)
  for (let i = 0; i < 8; i++) assert.equal(frame(false), false)
  renderer.domElement.width = 1920
  for (let i = 0; i < 8; i++) assert.equal(frame(), false)
  renderer.domElement.width = 3840
  pose(1.4, 6)
  player.set(1.4, .045, 2)
  for (let i = 0; i < 8; i++) assert.equal(frame(), false, 'water must stay animated')
  assert.equal(copies, 1)
  idle.dispose()
  console.log('Visibility, shadow copies, instance colours, both bridges and idle redraw checks passed.')
} finally {
  await server.close()
}
