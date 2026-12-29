import * as T from 'three'

interface MovingCaster {
  mesh: T.Mesh
  anchor: T.Object3D
  root: T.Object3D
  bounds: T.Box3
  lastTransform: T.Matrix4
  lastBounds: T.Box3
  first: boolean
  visible: boolean
  animated: boolean
}

const characterBounds = new T.Box3(new T.Vector3(-0.78, -0.25, -0.79), new T.Vector3(0.78, 2.18, 0.79))

/** The sun is fixed. Redraw moving shadows only where their footprints have changed. */
export class SunShadowCache {
  private stored?: T.WebGLRenderTarget
  private savedFbo: WebGLFramebuffer | null = null
  private sunFbo: WebGLFramebuffer | null = null
  private gl: WebGL2RenderingContext
  private staticCasters: T.Mesh[] = []
  private moving: MovingCaster[] = []
  private selectedRoots = new Set<T.Object3D>()
  private movingScene = new T.Scene()
  private shadowMap?: T.WebGLRenderer['shadowMap']
  private originalRender?: T.WebGLRenderer['shadowMap']['render']
  private capturing = false
  private dirty = true
  private region = new T.Box3()
  private transform = new T.Matrix4()
  private primer = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial())

  constructor(private renderer: T.WebGLRenderer, private scene: T.Scene, private sun: T.DirectionalLight) {
    this.gl = renderer.getContext() as WebGL2RenderingContext
    const marker = this.primer
    this.bindShadowMap()
    marker.geometry.setAttribute('position', new T.Float32BufferAttribute([], 3))
    marker.geometry.setDrawRange(0, 0)
    marker.castShadow = true
    marker.frustumCulled = false
    marker.name = 'Restore static sunlight depth'
    marker.onBeforeShadow = () => {
      const target = sun.shadow.map
      if (!this.capturing && target && this.savedFbo && this.sunFbo) {
        const { x, y, z: width, w: height } = target.scissor
        this.copyDepth(this.savedFbo, this.sunFbo, x, y, x + width, y + height)
      }
    }
    scene.add(marker)
    scene.children.unshift(scene.children.pop()!)
  }

  private bindShadowMap() {
    const shadowMap = this.renderer.shadowMap
    if (shadowMap === this.shadowMap) return
    this.restoreShadowMap()
    // Three replaces WebGLShadowMap when the graphics context is restored.
    // Rebind the moving pass and capture a new static depth texture before use.
    this.shadowMap = shadowMap
    const render = this.originalRender = shadowMap.render
    shadowMap.render = (lights, world, camera) => {
      const onlyMoving = world === this.scene && !this.dirty && !this.capturing && this.savedFbo &&
        lights.length === 1 && lights[0] === this.sun
      render.call(shadowMap, lights, onlyMoving ? this.movingScene : world, camera)
    }
    this.savedFbo = this.sunFbo = null
    this.invalidate()
  }

  private restoreShadowMap() {
    if (this.shadowMap && this.originalRender) this.shadowMap.render = this.originalRender
  }

  // The destination is already bound for drawing. Restore the READ binding
  // before returning to Three so its tracked framebuffer state remains accurate.
  private copyDepth(from: WebGLFramebuffer, to: WebGLFramebuffer, x: number, y: number, right: number, top: number) {
    const gl = this.gl
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from)
    gl.blitFramebuffer(x, y, right, top, x, y, right, top, gl.DEPTH_BUFFER_BIT, gl.NEAREST)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, to)
  }

  invalidate() {
    this.dirty = true
    this.renderer.shadowMap.needsUpdate = true
  }
  prime(camera: T.Camera) {
    // The light uses its own caster layers. On this submission the viewport
    // has no drawables, so only the shadow pass builds programs and buffers.
    const lightLayer = 31
    const cameraMask = camera.layers.mask
    const sunMask = this.sun.layers.mask
    const scissor = this.renderer.getScissor(new T.Vector4())
    const scissorTest = this.renderer.getScissorTest()
    camera.layers.set(lightLayer)
    this.sun.layers.enable(lightLayer)
    this.renderer.setScissor(0, 0, 0, 0)
    this.renderer.setScissorTest(true)
    try {
      this.beforeRender()
      this.renderer.render(this.scene, camera)
      this.afterRender()
    } finally {
      camera.layers.mask = cameraMask
      this.sun.layers.mask = sunMask
      this.renderer.setScissor(scissor)
      this.renderer.setScissorTest(scissorTest)
    }
  }

  beforeRender() {
    this.bindShadowMap()
    if (!this.dirty) {
      if (this.renderer.shadowMap.needsUpdate) this.restrictToMovement()
      return
    }
    this.dirty = false
    const shadow = this.sun.shadow
    if (!shadow.map) {
      const { x, y } = shadow.mapSize
      const depth = new T.DepthTexture(x, y, T.UnsignedIntType)
      depth.name = 'District sunlight · PCF depth'
      depth.compareFunction = T.LessEqualCompare
      depth.minFilter = depth.magFilter = T.LinearFilter
      // Only depth is sampled by PCF. Keep the required color attachment
      // single-channel rather than storing an unused 3072² RGBA image.
      shadow.map = new T.WebGLRenderTarget(x, y, {
        depthTexture: depth, format: T.RedFormat, generateMipmaps: false,
      })
    }
    const map = this.sun.shadow.map
    if (map) map.scissorTest = false
    for (const mesh of this.staticCasters) mesh.castShadow = true
    for (const {mesh} of this.moving) mesh.castShadow = true
    this.staticCasters = []
    this.moving = []
    const visit = (node: T.Object3D, owner?: T.Object3D, root?: T.Object3D) => {
      if (node.userData.dynamicShadow) owner = node
      root ??= owner
      if (node instanceof T.Mesh && node !== this.primer && node.castShadow) {
        if (owner && root) {
          const animated = node instanceof T.SkinnedMesh
          const footprint = node instanceof T.InstancedMesh ? node : node.geometry
          if (!footprint.boundingBox) footprint.computeBoundingBox()
          this.moving.push({
            mesh: node, anchor: animated ? owner : node, root,
            bounds: animated ? characterBounds : footprint.boundingBox!,
            lastTransform: new T.Matrix4(), lastBounds: new T.Box3(),
            first: true, visible: true, animated,
          })
          node.castShadow = false
        } else this.staticCasters.push(node)
      }
      for (const child of node.children) visit(child, owner, root)
    }
    visit(this.scene)
    this.capturing = true
    this.renderer.shadowMap.needsUpdate = true
  }

  private restrictToMovement() {
    const target = this.sun.shadow.map
    if (!target || !this.savedFbo) return
    this.region.makeEmpty()
    for (const caster of this.moving) {
      const { anchor } = caster
      anchor.updateWorldMatrix(true, false)
      let visible = true
      for (let node: T.Object3D | null = caster.mesh; node && visible; node = node.parent) visible = node.visible
      if (!caster.first && !caster.animated && visible === caster.visible && caster.lastTransform.equals(anchor.matrixWorld)) continue
      this.region.union(caster.lastBounds)
      caster.lastBounds.makeEmpty()
      if (visible) {
        this.transform.multiplyMatrices(this.sun.shadow.matrix, anchor.matrixWorld)
        caster.lastBounds.copy(caster.bounds).applyMatrix4(this.transform)
        this.region.union(caster.lastBounds)
      }
      caster.lastTransform.copy(anchor.matrixWorld)
      caster.visible = visible
      caster.first = false
    }
    if (this.region.isEmpty()) {
      this.renderer.shadowMap.needsUpdate = false
      return
    }
    const size = target.width, pad = 5
    const pixel = (v: number) => Math.max(0, Math.min(size, v))
    const x = pixel(Math.floor(this.region.min.x * size) - pad)
    const y = pixel(Math.floor(this.region.min.y * size) - pad)
    const right = pixel(Math.ceil(this.region.max.x * size) + pad)
    const top = pixel(Math.ceil(this.region.max.y * size) + pad)
    target.scissor.set(x, y, right - x, top - y)
    target.scissorTest = true
    // Clearing and restoring this rectangle leaves every texel outside it
    // intact. Replay only casters that can contribute to the restored texels.
    const selected = this.movingScene.children
    selected.length = 1
    selected[0] = this.primer
    this.selectedRoots.clear()
    for (const { root, visible, lastBounds: { min, max } } of this.moving) {
      if (visible && max.x * size >= x && min.x * size <= right &&
        max.y * size >= y && min.y * size <= top) this.selectedRoots.add(root)
    }
    for (const root of this.selectedRoots) selected.push(root)
  }

  afterRender() {
    if (!this.capturing) return
    this.capturing = false
    const target = this.sun.shadow.map
    for (const {mesh} of this.moving) mesh.castShadow = true
    if (!(target instanceof T.WebGLRenderTarget) || !target.depthTexture) return
    if (!this.stored || this.stored.width !== target.width) {
      this.stored?.dispose()
      this.stored = new T.WebGLRenderTarget(target.width, target.height, {
        depthTexture: new T.DepthTexture(target.width, target.height, T.UnsignedIntType),
        format: T.RedFormat,
      })
    }
    const previous = this.renderer.getRenderTarget(), gl = this.gl
    this.renderer.setRenderTarget(target)
    this.sunFbo = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
    this.renderer.setRenderTarget(this.stored)
    this.savedFbo = gl.getParameter(gl.DRAW_FRAMEBUFFER_BINDING)
    if (this.sunFbo && this.savedFbo) {
      this.copyDepth(this.sunFbo, this.savedFbo, 0, 0, target.width, target.height)
      for (const mesh of this.staticCasters) mesh.castShadow = false
    }
    this.renderer.setRenderTarget(previous)
    this.renderer.shadowMap.needsUpdate = true
  }

  dispose() {
    this.restoreShadowMap()
    this.movingScene.children.length = 0
    this.stored?.dispose()
    for (const mesh of this.staticCasters) mesh.castShadow = true
    this.scene.remove(this.primer)
    this.primer.geometry.dispose()
    this.primer.material.dispose()
  }
}
