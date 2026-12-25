import { Matrix3, Matrix4, ShaderChunk, type Camera, type Scene, type CubeTexture } from 'three'

// The pinned renderer uses a five-point Vogel disc with a per-pixel rotation.
// Keep the same disk and linear comparison sampler. Anchor the four quarter
// turns to the light's texels so static shadow edges stay put during an orbit.
const scale = (n: number) => n.toFixed(10)
let pcf = ShaderChunk.shadowmap_pars_fragment.replace(
  'float phi = interleavedGradientNoise( gl_FragCoord.xy ) * PI2;',
  `vec2 phase = mod(floor(shadowCoord.xy * shadowMapSize), 2.0);
   float direction = phase.x * 2.0 - 1.0;
   vec2 axis = mix(vec2(direction, 0.0), vec2(0.0, direction), phase.y);
   mat2 rotation = mat2(axis.x, axis.y, -axis.y, axis.x);`,
)
for (let i = 0; i < 5; i++) {
  const theta = i * 2.399963229728653, r = Math.sqrt((i + 0.5) / 5)
  pcf = pcf.replace(`vogelDiskSample( ${i}, 5, phi )`,
    `(rotation * vec2(${scale(Math.cos(theta) * r)}, ${scale(Math.sin(theta) * r)}))`)
}
// Only the sun casts shadows in the district. Its orthographic matrix
// always produces w=1, unlike a spotlight's perspective projection.
pcf = pcf.replaceAll('shadowCoord.xyz /= shadowCoord.w;', `
  #if NUM_SPOT_LIGHT_SHADOWS > 0
    shadowCoord.xyz /= shadowCoord.w;
  #endif`)

const directional = ShaderChunk.lights_fragment_begin.replace(
  /(getDirectionalLightInfo\( directionalLight, directLight \);)([\s\S]*?)(RE_Direct\( directLight,[^;]+;)/,
  `$1
  // For these standard opaque materials both direct lobes contain max(dot(N,L),0).
  // Back-facing pixels cannot receive direct light, even when their shadow is updated.
  if (dot(geometryNormal, directLight.direction) > 0.0) {
    $2
    if (any(greaterThan(directLight.color, vec3(0.0)))) { $3 }
  }`,
)

// All three specular channels of standard, zero-metalness surfaces are
// identical. Share one Schlick term across the diffuse and GGX lobes. Use
// Three's original visibility, distribution, DFG and compensation functions.
const matteSun = directional.replace(
  /if \(any\(greaterThan\(directLight\.color, vec3\(0\.0\)\)\)\) \{ RE_Direct\( directLight,[^;]+; \}/,
  `if (any(greaterThan(directLight.color, vec3(0.0)))) {
    vec3 H = normalize(directLight.direction + geometryViewDir);
    float F = F_Schlick(0.04, 1.0, saturate(dot(geometryViewDir, H)));
    float nl = saturate(dot(geometryNormal, directLight.direction));
    float nv = saturate(dot(geometryNormal, geometryViewDir));
    float a = pow2(material.roughness);
    float visibility = V_GGX_SmithCorrelated(a, nl, nv);
    float distribution = D_GGX(a, saturate(dot(geometryNormal, H)));
    vec3 light = nl * directLight.color;
    reflectedLight.directSpecular += light * (F * (visibility * distribution)) * material.multiScatteringCompensation.x;
    reflectedLight.directDiffuse += light * BRDF_Lambert(material.diffuseContribution) * (1.0 - F);
  }`,
)

// The district uses prefiltered cube maps with textureLod. Cube face and UV
// depend on component ratios, and the roughness supplies the LOD explicitly.
// Scaling the lookup direction before either rotation buys no information.
const environment = ShaderChunk.envmap_physical_pars_fragment
  .replace('transformNormalByInverseViewMatrix( normal, viewMatrix )', '(vec4(normal, 0.0) * viewMatrix).xyz')
  .replace('normalize( mix( reflectVec, normal, pow4( roughness ) ) )', 'mix( reflectVec, normal, pow4( roughness ) )')
  .replace('transformDirectionByInverseViewMatrix( reflectVec, viewMatrix )', '(vec4(reflectVec, 0.0) * viewMatrix).xyz')


const reflectionYaw = new Matrix4()
const inverseViewBasis = new Matrix3()
const cubeFlip = new Matrix3().set(-1,0,0,0,1,0,0,0,1)
export const surfaceReflectionBasis = {value:new Matrix3()}

export function setSurfaceReflectionBasis(scene: Scene, camera: Camera) {
  const basis = surfaceReflectionBasis.value
  basis.setFromMatrix4(reflectionYaw.makeRotationFromEuler(scene.environmentRotation)).transpose()
  const environment = scene.environment as CubeTexture|null
  if (environment?.isCubeTexture && !environment.isRenderTargetTexture) basis.premultiply(cubeFlip)
  basis.multiply(inverseViewBasis.setFromMatrix4(camera.matrixWorld))
}

const sceneEnvironment = environment
  .replace('#ifdef USE_ENVMAP', '#ifdef USE_ENVMAP\nuniform mat3 surfaceReflectionBasis;')
  .replace('vec3 worldNormal = (vec4(normal, 0.0) * viewMatrix).xyz;', '')
  .replace('envMapRotation * worldNormal', 'surfaceReflectionBasis * normal')
  .replace('reflectVec = (vec4(reflectVec, 0.0) * viewMatrix).xyz;', '')
  .replace('envMapRotation * reflectVec', 'surfaceReflectionBasis * reflectVec')

// A metric box has the same orthonormal tangent frame at all three corners
// of a face, as do the road planes. Preserve smooth normals on other meshes.
export function planarTangents(shader: { vertexShader: string; fragmentShader: string }) {
  const flat = (source: string) => source.replaceAll('varying vec3', 'flat varying vec3')
  shader.vertexShader = shader.vertexShader.replace('#include <normal_pars_vertex>',
    flat(ShaderChunk.normal_pars_vertex))
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <normal_pars_fragment>', flat(ShaderChunk.normal_pars_fragment))
    .replace('#include <normal_fragment_begin>', ShaderChunk.normal_fragment_begin
      .replace(/normalize\( (vNormal|vTangent|vBitangent) \)/g, '$1'))
    .replace('#include <lights_physical_fragment>', ShaderChunk.lights_physical_fragment
      .replace(/vec3 dxy = [^;]+;\s*float geometryRoughness = [^;]+;/, 'const float geometryRoughness = 0.0;'))
}

// With zero metalness the hemisphere and environment use the same dielectric
// scattering factors. Combine their diffuse irradiance before applying them.
const dielectricLighting = `
  #if defined(USE_ENVMAP) && defined(ENVMAP_TYPE_PMREM)
    const float avg = 0.04 + (1.0 - 0.04) * 0.047619;
    float singleScatter = 0.04 * material.dfg.x + material.dfg.y;
    float energy = 1.0 - (material.dfg.x + material.dfg.y);
    float multiScatter = singleScatter * avg / (1.0 - energy * avg) * energy;
    reflectedLight.indirectDiffuse = (irradiance + iblIrradiance) * RECIPROCAL_PI
      * material.diffuseContribution * (1.0 - singleScatter - multiScatter);
    reflectedLight.indirectSpecular = radiance * singleScatter
      + iblIrradiance * RECIPROCAL_PI * multiScatter;
  #else
    #include <lights_fragment_end>
  #endif`

export function specializeSurface(fragment: string, dielectric: boolean, useSceneBasis = false) {
  const shaded = fragment
    .replace('#include <envmap_physical_pars_fragment>', useSceneBasis ? sceneEnvironment : environment)
    .replace('#include <lights_fragment_begin>', dielectric ? matteSun : directional)
    .replace('#include <shadowmap_pars_fragment>', pcf)
  // Stone, plaster, wood, paving and bark have zero metalness in every preset.
  // A literal lets the compiler discard the conductor-only multiscattering terms.
  return dielectric ? shaded
    .replace('#include <metalnessmap_fragment>', 'const float metalnessFactor = 0.0;')
    .replace('#include <lights_fragment_end>', dielectricLighting) : shaded
}
