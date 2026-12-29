import * as T from 'three'
import { canal, canalEndX } from './terrain'

const water = new T.Box3(
  new T.Vector3(-canalEndX, -0.9, canal.north - 0.1),
  new T.Vector3(canalEndX, -0.8, canal.south + 0.1)
)

/** Preserve the exact resolved colour of a motionless street. The player
 * continues to animate at full resolution and 4x MSAA inside the scissor.
 * Moving views never copy colour or require preserveDrawingBuffer. */
export class RestingView {
  private readonly projection = new T.Matrix4()
  private readonly view = new T.Matrix4()
  private readonly anchor = new T.Vector3()
  private readonly position = new T.Vector3()
  private readonly orientation = new T.Quaternion()
  private readonly area = new T.Box3()
  private readonly clip = new T.Matrix4()
  private readonly frustum = new T.Frustum()
  private readonly region = new T.Vector4()
  readonly crop = new T.Matrix4()
  private readonly previousScissor = new T.Vector4()
  private readonly backdrop = new T.Scene()
  private readonly camera = new T.Camera()
  private readonly triangle = new T.BufferGeometry()
  private readonly texture = new T.FramebufferTexture(3840, 2160)
  private readonly copy = new T.ShaderMaterial({
    uniforms: { captured: { value: this.texture } },
    vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:
      'uniform sampler2D captured; void main(){ gl_FragColor=texelFetch(captured,ivec2(gl_FragCoord.xy),0); }',
    blending: T.NoBlending,
    transparent: false,
    depthTest: false,
    depthWrite: false,
    toneMapped: false,
  })
  private stable = 0
  private valid = false

  constructor() {
    this.triangle.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
    const plane = new T.Mesh(this.triangle, this.copy)
    plane.frustumCulled = false
    this.backdrop.add(plane)
  }

  reset() {
    this.stable = 0
    this.valid = false
  }

  // Rapier can move a resting capsule by fractions of a millimetre.
  // Keep the camera still through this contact noise, before visibility
  // and lighting are calculated. Never absorb an orbit or walking input.
  align(camera: T.Camera, player: T.Vector3) {
    if (
      !this.projection.equals(camera.projectionMatrix) ||
      this.position.distanceToSquared(camera.position) > 0.0015 ** 2 ||
      Math.abs(this.orientation.dot(camera.quaternion)) < 1 - 1e-10 ||
      this.anchor.distanceToSquared(player) > 0.002 ** 2
    )
      return
    camera.position.copy(this.position)
    camera.quaternion.copy(this.orientation)
    camera.updateMatrixWorld()
  }

  begin(renderer: T.WebGLRenderer, camera: T.Camera, player: T.Vector3, allowed: boolean) {
    const target = renderer.domElement
    if (
      !allowed ||
      target.width !== 3840 ||
      target.height !== 2160 ||
      renderer.getPixelRatio() !== 1 ||
      renderer.getScissorTest() ||
      renderer.shadowMap.needsUpdate
    ) {
      this.reset()
      return false
    }
    if (
      !this.projection.equals(camera.projectionMatrix) ||
      !this.view.equals(camera.matrixWorldInverse) ||
      this.anchor.distanceToSquared(player) > 0.0001
    ) {
      this.projection.copy(camera.projectionMatrix)
      this.view.copy(camera.matrixWorldInverse)
      this.position.copy(camera.position)
      this.orientation.copy(camera.quaternion)
      this.anchor.copy(player)
      this.reset()
      return false
    }
    if (++this.stable === 5) {
      this.clip.multiplyMatrices(this.projection, this.view)
      this.frustum.setFromProjectionMatrix(this.clip)
      if (this.frustum.intersectsBox(water)) return false
      // Bound the entire idle clip, hands and contact patches. Fall back
      // near the eye and at oblique angles with little reusable area.
      const { min, max } = this.area
      min.set(-0.7, -0.24, -0.7).add(player)
      max.set(0.7, 2.15, 0.7).add(player)
      if (this.frustum.planes[5].distanceToPoint(player) < 1.45) return false
      this.area.applyMatrix4(this.clip)
      const x = Math.max(0, Math.floor((min.x + 1) * 1920) - 4)
      const y = Math.max(0, Math.floor((min.y + 1) * 1080) - 4)
      const w = Math.min(3840, Math.ceil((max.x + 1) * 1920) + 4) - x
      const h = Math.min(2160, Math.ceil((max.y + 1) * 1080) + 4) - y
      if (w <= 0 || h <= 0 || w * h > 3840 * 2160 * 0.48) return false
      this.region.set(x, y, w, h)
      // Include an extra pixel on every edge for sub-pixel coverage.
      this.crop.set(
        3840 / (w + 2),
        0,
        0,
        (3840 - 2 * x - w) / (w + 2),
        0,
        2160 / (h + 2),
        0,
        (2160 - 2 * y - h) / (h + 2),
        0,
        0,
        1,
        0,
        0,
        0,
        0,
        1
      )
      this.valid = true
      return false
    }
    if (!this.valid) return false
    renderer.render(this.backdrop, this.camera)
    renderer.getScissor(this.previousScissor)
    renderer.setScissor(this.region)
    renderer.setScissorTest(true)
    return true
  }

  finish(renderer: T.WebGLRenderer, partial: boolean) {
    if (partial) {
      renderer.setScissorTest(false)
      renderer.setScissor(this.previousScissor)
    } else if (this.valid) renderer.copyFramebufferToTexture(this.texture)
  }

  dispose() {
    this.texture.dispose()
    this.triangle.dispose()
    this.copy.dispose()
  }
}
