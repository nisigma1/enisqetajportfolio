import * as T from 'three'

/** Packed assets trade a larger transfer for fewer decompressions and GPU uploads.
 * On constrained first visits keep the original, full-resolution image sources. */
export function usePreparedAssets(moduleURL: string, largeTexture = false) {
  const link=(navigator as Navigator & {connection?:{saveData?:boolean;effectiveType?:string}}).connection
  if(link?.saveData || ['slow-2g','2g','3g'].includes(link?.effectiveType??''))return false
  const resource=performance.getEntriesByName(moduleURL,'resource').at(-1) as PerformanceResourceTiming|undefined
  const key=largeTexture ? 'origin-large-texture-delivery' : 'origin-prepared-delivery'
  try {
    if(resource && resource.transferSize>0 && resource.encodedBodySize>65536){
      const bytesPerMs=resource.encodedBodySize/Math.max(1,resource.responseEnd-resource.responseStart)
      // Use the larger district transfer to estimate throughput for the 4K
      // map. Its extra 16 MB should take under a second at the measured rate.
      const fast=bytesPerMs >= (largeTexture ? 16000 : 5000)
      localStorage.setItem(key,fast?'fast':'compact')
      return fast
    }
    return localStorage.getItem(key)==='fast'
  } catch { return false }
}

const nextTask = () => new Promise<void>(resolve => window.setTimeout(resolve, 0))

/** Decode away from a scene draw and upload a single exhibit image per slot.
 * Its material can be made visible as soon as this upload has been submitted. */
export function queueExhibitUploads(renderer: T.WebGLRenderer, defer: () => boolean) {
  let tail: Promise<void> = Promise.resolve()
  return async (texture: T.Texture, released: () => boolean) => {
    const picture = texture.image
    const flipY = texture.flipY
    let prepared: ImageBitmap | undefined
    if (picture instanceof HTMLImageElement && picture.decode) {
      await picture.decode()
      // The landscape screenshots use the same raster size. That is where
      // preflipping reduced the upload wall time on the tested adapter.
      if (picture.naturalWidth === 1280 && picture.naturalHeight === 800 &&
          !released() && typeof createImageBitmap === 'function') {
        prepared = await createImageBitmap(picture, {
          imageOrientation: flipY ? 'flipY' : 'from-image', premultiplyAlpha: 'none',
        }).catch(() => undefined)
      }
    }
    const upload = tail.then(async () => {
      if (released()) return
      if (!document.hidden && 'requestIdleCallback' in window) {
        await new Promise<void>(resolve => window.requestIdleCallback(() => resolve(), { timeout: 70 }))
      } else await nextTask()
      // A nearby exhibit can finish decoding after the visitor has started
      // walking again. Keep that queued upload out of the movement frames.
      while (!released() && defer())
        await new Promise<void>(resolve => window.setTimeout(resolve, 70))
      if (released() || renderer.getContext().isContextLost()) return
      if (prepared) {
        texture.image = prepared
        texture.flipY = false
      }
      renderer.initTexture(texture)
    })
    tail = upload.catch(() => {})
    try { await upload } finally {
      if (prepared) {
        // Keep the file-backed image for an automatic WebGL context restore.
        // The completed upload already has the matching vertical orientation.
        texture.image = picture
        texture.flipY = flipY
        prepared.close()
      }
    }
  }
}

/** Upload the visible opening textures in slices. Alpha maps for the sun pass
 * are also needed beyond the viewer's current layers and frustum. */
export async function uploadFirstView(renderer: T.WebGLRenderer, scene: T.Scene, camera: T.Camera) {
  scene.updateMatrixWorld()
  camera.updateMatrixWorld()
  const projection = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const volume = new T.Frustum().setFromProjectionMatrix(projection)
  const textures = new Set<T.Texture>()
  if (scene.environment) textures.add(scene.environment)
  scene.traverseVisible(object => {
    if (!(object instanceof T.Mesh)) return
    const inView = object.layers.test(camera.layers) &&
      (!object.frustumCulled || object instanceof T.SkinnedMesh || volume.intersectsObject(object))
    if (!inView && !object.castShadow) return
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      if (inView) {
        for (const value of Object.values(material)) if (value instanceof T.Texture) textures.add(value)
        const uniforms = (material as T.ShaderMaterial).uniforms
        if (uniforms) for (const { value } of Object.values(uniforms))
          if (value instanceof T.Texture) textures.add(value)
      } else if (object.castShadow && 'map' in material && material.alphaTest > 0 && material.map instanceof T.Texture) {
        textures.add(material.map)
      }
    }
  })
  performance.mark('origin:textures-upload-start')
  let sliceStart = performance.now()
  for (const texture of textures) {
    renderer.initTexture(texture)
    if (performance.now() - sliceStart > 6) {
      await nextTask()
      sliceStart = performance.now()
    }
  }
  performance.mark('origin:textures-upload-end', { detail: { count: textures.size } })
}

/** Poll a fence without synchronously waiting on the display driver. */
export async function frameComplete(gl: WebGL2RenderingContext) {
  if (gl.isContextLost()) throw Error('The first district frame could not complete')
  const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
  if (!fence) return
  gl.flush()
  try {
    for (;;) {
      const status = gl.clientWaitSync(fence, 0, 0)
      if (status === gl.CONDITION_SATISFIED || status === gl.ALREADY_SIGNALED) return
      if (status === gl.WAIT_FAILED || gl.isContextLost()) throw Error('The first district frame could not complete')
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
    }
  } finally {
    gl.deleteSync(fence)
  }
}
