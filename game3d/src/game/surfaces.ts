import * as T from 'three'
import { blockTextureURL, readBlocks } from './block-textures'
import { specializeSurface, surfaceReflectionBasis } from './surface-light'

export type SurfaceKind =
  | 'paving'
  | 'asphalt'
  | 'plaster'
  | 'stone'
  | 'quarry'
  | 'wood'
  | 'slate'
  | 'metal'
  | 'glass'
  | 'bark'
export type SurfaceQuality = 'low' | 'high' | 'ultra'
type SurfaceOptions = { color?: T.ColorRepresentation; vertexColors?: boolean }
const metres: Record<SurfaceKind, number> = {
  paving: 2.5,
  asphalt: 2.08,
  plaster: 1,
  stone: 1.53,
  quarry: 1.24,
  wood: 1.2,
  slate: 3,
  bark: 1,
  metal: 1,
  glass: 1,
}
const packedRoughness = new Set<SurfaceKind>(['paving', 'asphalt', 'stone','quarry'])
const materials = new Map<T.MeshStandardMaterial, SurfaceKind>()
const images = new Map<string, Promise<T.Texture>>()
const residents = new Map<string, T.Texture>()
const bitmapSources = new Map<T.Texture, { path: string; bitmap: ImageBitmap; uploaded: boolean }>()
let level: SurfaceQuality = 'high'
let revision = 0,
  epoch = 0
let activeLoads = 0
const queuedLoads: (() => void)[] = []
const firstViewSurfaces: SurfaceKind[] = ['paving', 'quarry', 'stone', 'plaster', 'slate', 'wood', 'asphalt']
async function readBitmap(path: string) {
  const response = await fetch('/materials/' + path)
  if (!response.ok) throw new Error('Surface unavailable: ' + path)
  return createImageBitmap(await response.blob(), {
    imageOrientation: 'flipY', colorSpaceConversion: 'none', premultiplyAlpha: 'none',
  })
}
let gpuBlocks = false
let mobileMaps = false
let largeColorBlocks = Promise.resolve(false)
let primaryRenderer: T.WebGLRenderer | undefined
const uploadQueue: T.Texture[] = []
let uploadTimer = 0
function uploadNext() {
  uploadTimer = 0
  const texture = uploadQueue.shift()
  if (!primaryRenderer || !texture) return
  if (!primaryRenderer.getContext().isContextLost()) primaryRenderer.initTexture(texture)
  if (uploadQueue.length) uploadTimer = window.setTimeout(uploadNext,0)
}
export function endSurfacePriming(){
  clearTimeout(uploadTimer)
  uploadTimer=0
  uploadQueue.length=0
  primaryRenderer=undefined
}
async function decodeImage(path: string) {
  const useBlocks = gpuBlocks && (path !== 'paving-diff-4096.webp' || await largeColorBlocks)
  const url = useBlocks && blockTextureURL(path)
  if (url) {
    const side = Number(path.split('-').at(-1)?.split('.')[0])
    try { return await readBlocks(url, side) } catch { /* Use the source image on failure. */ }
  }
  if (typeof createImageBitmap !== 'function') return new T.TextureLoader().loadAsync('/materials/' + path)
  const bitmap = await readBitmap(path)
  const texture = new T.Texture(bitmap)
  texture.flipY = false
  const source = { path, bitmap, uploaded: false }
  bitmapSources.set(texture, source)
  texture.userData.dimensions = [bitmap.width, bitmap.height]
  texture.onUpdate = () => {
    // WebGL has taken ownership of the upload. Keep its texture storage and
    // release the duplicate decoded copy on the client.
    source.bitmap.close()
    source.uploaded = true
  }
  texture.needsUpdate = true
  texture.addEventListener('dispose', () => {
    source.bitmap.close()
    bitmapSources.delete(texture)
  })
  return texture
}

/** A restored context needs its own upload, sourced from the original map. */
export async function restoreSurfaceSources() {
  for (const [texture, source] of [...bitmapSources]) {
    if (!source.uploaded) continue
    const bitmap = await readBitmap(source.path)
    if (bitmapSources.get(texture) !== source) { bitmap.close(); continue }
    source.bitmap = bitmap
    source.uploaded = false
    texture.image = bitmap
    texture.needsUpdate = true
  }
}
async function loadSurfaceImage(path: string, creationEpoch:number) {
  if (activeLoads >= 4) await new Promise<void>(resume => queuedLoads.push(resume))
  else activeLoads++
  try {
    if(creationEpoch!==epoch)throw new Error('Material load cancelled')
    try { return await decodeImage(path) } catch {
      if(creationEpoch!==epoch)throw new Error('Material load cancelled')
      await new Promise<void>(resolve => setTimeout(resolve, 90))
      return await decodeImage(path)
    }
  } finally {
    const next=queuedLoads.shift()
    if(next) next()
    else activeLoads--
  }
}
function image(path: string, albedo: boolean) {
  if (!images.has(path)) {
    const creationEpoch = epoch
    const promise = loadSurfaceImage(path,creationEpoch)
      .then((tex) => {
        if (epoch !== creationEpoch) {
          tex.dispose()
          throw new Error('Material load cancelled')
        }
        tex.wrapS = tex.wrapT = T.RepeatWrapping
        tex.anisotropy = 8
        tex.colorSpace = albedo ? T.SRGBColorSpace : T.NoColorSpace
        residents.set(path, tex)
        if (primaryRenderer) {
          uploadQueue.push(tex)
          if (!uploadTimer) uploadTimer=window.setTimeout(uploadNext,0)
        }
        return tex
      })
      .catch((e) => {
        if (epoch === creationEpoch) images.delete(path)
        throw e
      })
    images.set(path, promise)
  }
  return images.get(path)!
}
function fileSizes(kind: SurfaceKind, quality: SurfaceQuality) {
  if (kind === 'paving')
    return [
      quality === 'ultra' ? 4096 : quality === 'high' ? 2048 : 1024,
      quality === 'ultra' ? 2048 : 1024,
      512,
    ]
  if (kind === 'bark') return [512, 0, 0]
  if (kind === 'metal' || kind === 'glass') return [0, 0, 0]
  const size = kind === 'asphalt' || (mobileMaps && quality === 'low') ? 512 : 1024
  return [
    size,
    quality === 'low' && (kind === 'slate' || kind === 'asphalt') ? 0 : size,
    512,
  ]
}
function loadMaps(kind: SurfaceKind, which: SurfaceQuality) {
  const [a, n, r] = fileSizes(kind, which)
  const load = (key: string, size: number) =>
    size
      ? image(kind + '-' + key + '-' + size + '.webp', key === 'diff')
      : Promise.resolve(null)
  return Promise.allSettled([
    load('diff', a),
    load('nor_gl', n),
    load('rough', packedRoughness.has(kind) ? 0 : r),
  ])
}

/** Start the first view's surface requests while the geometry is being built. */
export function primeSurfaces(quality: SurfaceQuality, renderer: T.WebGLRenderer, blocks: boolean, largeColor: Promise<boolean>, mobile: boolean) {
  primaryRenderer = renderer
  gpuBlocks = blocks
  mobileMaps = mobile
  largeColorBlocks = largeColor
  for (const kind of firstViewSurfaces) void loadMaps(kind, quality)
}

async function apply(kind: SurfaceKind, which: SurfaceQuality, gen: number) {
  if (!fileSizes(kind, which)[0]) return
  const maps = await loadMaps(kind, which)
  if (gen !== revision) return
  const value = (i: number, previous: T.Texture | null) => {
    const result = maps[i]
    return result.status === 'fulfilled' ? result.value : previous
  }
  for (const [m, k] of materials)
    if (k === kind) {
      const map = value(0, m.map), normal = value(1, m.normalMap), rough = value(2, m.roughnessMap)
      const change =
        !!m.map !== !!map ||
        !!m.normalMap !== !!normal ||
        !!m.roughnessMap !== !!rough
      m.map = map
      m.normalMap = normal
      m.roughnessMap = rough
      m.color.copy(m.userData.surfaceTint)
      if (!map) {
        const tint = kind === 'slate' ? '#766f63' : kind === 'paving' ? '#827d70' :
          kind === 'asphalt' ? '#625b51' : kind === 'wood' ? '#b59476' : '#bab5a6'
        m.color.multiply(new T.Color(tint))
      }
      if (change) m.needsUpdate = true
    }
}
// Sample the same broad mineral variation in world space. The table uses
// 16-bit values and a 6.25 cm pitch so smooth gradients remain continuous.
let pavingVariation: T.DataTexture | undefined
function pavingTones() {
  if (pavingVariation) return pavingVariation
  const width = 1024, height = 1088, pitch = 1 / 16
  const data = new Uint8Array(width * height * 2)
  for (let row = 0; row < height; row++) {
    const z = -40 + (row + .5) * pitch
    for (let col = 0; col < width; col++) {
      const x = -32 + (col + .5) * pitch
      const value = .5 + .18 * Math.sin(x * 1.07 + z * .43)
        + .16 * Math.sin(z * .81 - x * .63) + .14 * Math.sin(x * .37 + z * .64)
      const packed = Math.round(value * 65535)
      const address = (row * width + col) * 2
      data[address] = packed >> 8
      data[address + 1] = packed & 255
    }
  }
  const texture = new T.DataTexture(data, width, height, T.RGFormat)
  texture.name = 'Paving mineral variation'
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  pavingVariation = texture
  return texture
}

export function surfaceMaterial(
  kind: SurfaceKind,
  options: SurfaceOptions = {},
) {
  const spec = {
    glass: {
      roughness: 0.105,
      metalness: 0.05,
      envMapIntensity: 0.69,
      transparent: true,
      opacity: 0.23,
      depthWrite: false,
    },
    metal: { roughness: 0.38, metalness: 0.76, envMapIntensity: 1.2 },
    wood: { roughness: 0.81 },
    paving: { roughness: 0.95 },
    stone: { roughness: 0.95 },
    quarry: { roughness: 0.93 },
    slate: { roughness: 0.86 },
    plaster: { roughness: 0.98 },
    asphalt: { roughness: 0.99 },
    bark: { roughness: 0.98 },
  }[kind]
  const material = new T.MeshStandardMaterial({ ...spec, ...options })
  material.userData.surfaceTint=material.color.clone()
  material.name = 'District / ' + kind
  material.normalScale.setScalar(
    kind === 'plaster' ? 0.43 : kind === 'paving' ? 0.84 : 0.72,
  )
  // Each instanced primitive's local dimensions are recovered before UV authoring.
  // This keeps saw marks along a bench slat, even when the whole bench is rotated.
  material.onBeforeCompile = (shader) => {
    const useSceneBasis = kind !== 'glass'
    shader.uniforms.surfaceReflectionBasis = surfaceReflectionBasis
    shader.fragmentShader = specializeSurface(shader.fragmentShader, material.metalness === 0, useSceneBasis)
    shader.uniforms.metricUVScale = { value: 1 / metres[kind] }
    shader.vertexShader = 'uniform float metricUVScale;\n' + shader.vertexShader
    if (packedRoughness.has(kind)) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness;
        #ifdef USE_MAP
          roughnessFactor *= sampledDiffuseColor.a;
          diffuseColor.a = opacity;
        #endif`,
      )
    }
    if (kind === 'paving') {
      shader.uniforms.pavingTones = { value: pavingTones() }
      shader.vertexShader =
        'varying vec2 streetMetres;\n' +
        shader.vertexShader.replace(
          '#include <worldpos_vertex>',
          '#include <worldpos_vertex>\nstreetMetres=(modelMatrix*vec4(position,1.)).xz;',
        )
      shader.fragmentShader =
        'uniform sampler2D pavingTones; varying vec2 streetMetres;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#include <map_fragment>
        // Broader mineral and traffic variation is fixed in the street, independent
        // of the photographic tile. The survey's individual stone edges stay aligned.
        vec2 tones = texture2D(pavingTones,(streetMetres+vec2(32.,40.))/vec2(64.,68.)).rg;
        float variation = dot(tones,vec2(65280.,255.)/65535.);
        diffuseColor.rgb*=mix(vec3(.84,.88,.89),vec3(1.24,1.16,1.08),variation);`,
        )
    }
    const metricOrigin = kind === 'plaster' ? `
        // Adjacent jambs and walls share the coating across their construction seams.
        vec3 offset = instanceMatrix[3].xyz;
        metricPosition += vec3(dot(offset, instanceMatrix[0].xyz),
          dot(offset, instanceMatrix[1].xyz), dot(offset, instanceMatrix[2].xyz)) / metricScale;` : ''
    const texturePhase = kind === 'plaster' ? '' : '+fract(instanceMatrix[3].xz*.319)'
    const woodGrain = kind === 'wood' ? `
        bool grainAlongHeight = metricScale.y > 1.4 * max(metricScale.x, metricScale.z) &&
          n.y < max(n.x, n.z);
        if (grainAlongHeight) metricUV = vec2(metricUV.y, -metricUV.x);` : ''
    shader.vertexShader = shader.vertexShader.replace(
      '#include <uv_vertex>',
      `
      #include <uv_vertex>
      #ifdef USE_INSTANCING
        vec3 metricScale=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
        vec3 metricPosition=position*metricScale;${metricOrigin}
        vec3 n=abs(normal);
        vec2 metricUV=n.y>n.x && n.y>n.z?vec2(metricPosition.x,-metricPosition.z):
          n.x>n.z?vec2(-metricPosition.z,metricPosition.y):metricPosition.xy;${woodGrain}
        metricUV=metricUV*metricUVScale${texturePhase};
        #ifdef USE_MAP
        vMapUv=metricUV;
        #endif
        #ifdef USE_NORMALMAP
        vNormalMapUv=metricUV;
        #endif
        #ifdef USE_ROUGHNESSMAP
        vRoughnessMapUv=metricUV;
        #endif
      #endif`,
    )
    if (kind === 'wood') shader.vertexShader = shader.vertexShader.replace('#include <beginnormal_vertex>', `
      #include <beginnormal_vertex>
      #if defined(USE_INSTANCING) && defined(USE_TANGENT)
        if (grainAlongHeight) objectTangent = cross(objectNormal, objectTangent) * tangent.w;
      #endif`)
  }
  // Share identical programs. Physical texture scale belongs to the material's uniforms.
  material.customProgramCacheKey = () => (kind === 'paving' ? 'paving' :
    kind === 'plaster' ? 'continuous-plaster' : kind === 'wood' ? 'directional-wood' :
      packedRoughness.has(kind) ? 'packed-surface' : 'district-surface') +
    (material.metalness === 0 ? '/dielectric' : '/mixed') + (kind === 'glass' ? '/local-reflection' : '/scene-reflection')
  materials.set(material, kind)
  // The owner awaits setSurfaceQuality after construction, before gameplay starts.
  if (residents.size) void apply(kind, level, revision).catch(() => {})
  return material
}

export function paintedPlaster() {
  const material = surfaceMaterial('plaster')
  const prepare = material.onBeforeCompile
  const cacheKey = material.customProgramCacheKey
  material.name = 'District / interior limewash'
  material.normalScale.setScalar(.14)
  material.onBeforeCompile = (shader, renderer) => {
    prepare(shader, renderer)
    shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>',
      T.ShaderChunk.map_fragment.replace('diffuseColor *= sampledDiffuseColor;',
        'diffuseColor.rgb *= mix(vec3(1.0), sampledDiffuseColor.rgb, 0.24);'))
  }
  material.customProgramCacheKey = () => cacheKey() + '/limewash'
  return material
}
/** Apply after local physical transforms and before merging venue primitives. */
export function metreUV(geo: T.BufferGeometry, kind: SurfaceKind) {
  const p = geo.attributes.position,
    n = geo.attributes.normal,
    uvs = new Float32Array(p.count * 2),
    size = metres[kind]
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)),
      ay = Math.abs(n.getY(i)),
      az = Math.abs(n.getZ(i))
    const floor = ay > ax && ay > az
    uvs[i * 2] = (floor ? p.getX(i) : ax > az ? -p.getZ(i) : p.getX(i)) / size
    uvs[i * 2 + 1] = (floor ? -p.getZ(i) : p.getY(i)) / size
  }
  geo.setAttribute('uv', new T.BufferAttribute(uvs, 2))
  return geo
}
export async function setSurfaceQuality(quality: SurfaceQuality) {
  const gen = ++revision
  level = quality
  const active = new Set(materials.values())
  await Promise.all([...active].map((kind) => apply(kind, quality, gen)))
  if (gen !== revision) return
  // Drop retired high-resolution maps only after the whole new preset is installed.
  const live = new Set(
    [...materials.keys()].flatMap((m) => [m.map, m.normalMap, m.roughnessMap]),
  )
  for (const [name, tex] of residents)
    if (!live.has(tex)) {
      tex.dispose()
      residents.delete(name)
      images.delete(name)
    }
}
export function releaseSurface(m: T.Material) {
  materials.delete(m as T.MeshStandardMaterial)
  m.dispose()
}
export function disposeSurfaceImages() {
  pavingVariation?.dispose()
  pavingVariation = undefined
  endSurfacePriming()
  revision++
  epoch++
  for (const t of residents.values()) t.dispose()
  residents.clear()
  images.clear()
}
