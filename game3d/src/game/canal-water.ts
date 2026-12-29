import * as T from 'three'
import { bridges, canal, canalEndX, canalOutlets, canalPortalX } from './terrain'
import { specializeSurface } from './surface-light'

const waterLevel = -.85
const repeat = 128
const canalCenter = (canal.south + canal.north) * .5
const flowPeriod = 300

/** A periodic gradient field with no visible sine-wave bands. Channels carry
 * longitudinal slope, cross slope, surface height and crest strength. */
function flowTexture() {
  const waves = [
    [2, 5, .27, .1], [3, -8, .22, 2.1], [5, 12, .20, 1.7],
    [4, -11, .16, 5.5], [7, 19, .12, 3.9], [13, -21, .09, .8], [17, 25, .065, 2.8],
    [23, -29, .05, 4.8], [29, 37, .034, 1.4],
  ].map(([x,z,weight,phase]) => [x,z,weight / Math.hypot(x,z),weight,phase])
  const data = new Uint8Array(repeat * repeat * 4)
  const pack = (n: number) => Math.round(T.MathUtils.clamp(n, 0, 1) * 255)
  for (let y = 0; y < repeat; y++) for (let x = 0; x < repeat; x++) {
    const u = x * 2 * Math.PI / repeat, v = y * 2 * Math.PI / repeat
    let dx = 0, dz = 0, field = 0
    for (const [kx,kz,gradient,weight,phase] of waves) {
      const angle = kx * u + kz * v + phase
      const slope = Math.cos(angle) * gradient
      dx += kx * slope
      dz += kz * slope
      field += Math.sin(angle) * weight
    }
    const ridge = Math.sin(u * 7 + v * 13 + field * 3.2 + .45 * Math.sin(u * 3 - v * 4))
    const crest = T.MathUtils.smoothstep(ridge, .55, .98) *
      T.MathUtils.smoothstep(field, -.28, .32)
    const n = (y * repeat + x) * 4
    data[n] = pack(.5 + dx*.38)
    data[n+1] = pack(.5 + dz*.38)
    data[n+2] = pack(.5 + field*.39)
    data[n+3] = pack(crest)
  }
  const texture = new T.DataTexture(data, repeat, repeat)
  texture.name = 'Canal current gradients'
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/** At grazing angles, reflected rays meet the actual quay line and bridge deck.
 * One shaded surface uses the district's environment without a second scene render. */
export function canalWater(time: { value: number }) {
  const field = flowTexture()
  const material = new T.MeshStandardMaterial({
    color: '#4e5c52', roughness: .162, metalness: 0, envMapIntensity: 1.27,
  })
  const bridge = (i: number) => bridges[i].x.toFixed(3)
  const half = (i: number) => (bridges[i].width / 2).toFixed(3)
  const wake = canalOutlets.map(({ x, z, toward }) =>
    `wallWake(p.x-(${x.toFixed(2)}),(p.y-(${z.toFixed(2)}))*${toward.toFixed(1)})`,
  ).join('+')
  material.onBeforeCompile = (shader) => {
    // Both UV translations complete an integer number of texture repeats in
    // this period. Wrapping on the CPU keeps phase precise in long sessions.
    shader.uniforms.canalTime = { get value() { return time.value % flowPeriod } }
    shader.uniforms.canalField = { value: field }
    shader.vertexShader = 'varying vec2 canalPosition;\n' + shader.vertexShader.replace(
      '#include <worldpos_vertex>',
      '#include <worldpos_vertex>\ncanalPosition=(modelMatrix*vec4(position,1.0)).xz;',
    )
    shader.fragmentShader = `
      uniform float canalTime;
      uniform sampler2D canalField;
      varying vec2 canalPosition;
      float wallWake(float along, float away) {
        float body=smoothstep(-.10,.39,along)*(1.-smoothstep(.55,2.75,along));
        float crest=.19+.33*smoothstep(.03,2.2,along);
        return body*(1.-smoothstep(.05,.43,abs(away-crest)));
      }
    ` +
      specializeSurface(shader.fragmentShader, true)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec2 p = canalPosition;
        float shore = min(p.y - (${canal.north.toFixed(2)}), ${canal.south.toFixed(2)} - p.y);
        float core = smoothstep(.08,.63,shore);
        // Blend two independently advected fields. Multiplying elapsed time
        // by a shore-dependent velocity stretches the ripples indefinitely.
        float outletWake = ${wake};
        float bend = .065*sin(p.x*.42+p.y*1.61)+.019*sin(p.x*1.11-p.y*2.36);
        vec2 uv = vec2(p.x*.081-canalTime*.060, p.y*.47+outletWake*.09+bend);
        vec4 surface = texture2D(canalField,uv);
        vec2 ripples = vec2(p.x*.218-canalTime*.050,p.y*.92)+vec2(.37,.14);
        ripples += (surface.rg-.5)*vec2(.21,.28);
        vec4 detail = texture2D(canalField,ripples);
        float current = core * (1.-outletWake*.29);
        float swell = mix(detail.b,surface.b,.16+.63*current);
        vec2 slope = (surface.rg-.5)*vec2(.16,.27)*mix(.11,1.0,current)
                     +(detail.rg-.5)*vec2(.105,.153)*mix(.93,.58,current);
        slope *= mix(.68,1.0,core)+outletWake*.18;
        float passage = max(1.0-smoothstep(${half(0)},${half(0)}+1.25,abs(p.x-${bridge(0)})),
                            1.0-smoothstep(${half(1)},${half(1)}+1.0,abs(p.x-(${bridge(1)}))));
        diffuseColor.rgb *= mix(vec3(.86,.87,.72),vec3(.62,.72,.71),core) * (.88 + .18*swell);
        float tunnel = smoothstep(${(canalPortalX - .8).toFixed(2)},${(canalEndX - 1).toFixed(2)},abs(p.x));
        diffuseColor.rgb *= mix(1.0,.46,passage);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        vec3 canalNormal = normalize(vec3(slope.x,1.0,slope.y));
        normal = mat3(viewMatrix)*canalNormal;`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp(roughnessFactor + .052*swell + .052*(1.-core), .12, .31);`)
      .replace('#include <opaque_fragment>', `
        vec3 waterPoint = vec3(p.x,${waterLevel.toFixed(2)},p.y);
        // The perspective lighting pass already normalized the same sightline.
        vec3 towardEye = isOrthographic ? normalize(cameraPosition-waterPoint) :
          (vec4(geometryViewDir,0.0)*viewMatrix).xyz;
        vec3 ray = reflect(-towardEye,canalNormal);
        vec3 color = outgoingLight * mix(1.0,.71,passage);
        float eyeEdge = 1.-clamp(dot(towardEye,canalNormal),0.,1.);
        float edge2 = eyeEdge*eyeEdge;
        float fresnel = .02 + .98*edge2*edge2*eyeEdge;
        // Intersect the reflected ray with the actual bank planes. The darker
        // mortar bands follow the proportions of the stone courses above.
        float bankZ = ray.z > 0. ? ${canal.south.toFixed(2)} : (${canal.north.toFixed(2)});
        float crossing = abs(bankZ-p.y) / max(.0001,abs(ray.z));
        float rise = ray.y*crossing;
        float wallHeight = ray.z > 0. ? .85 : 1.75;
        float reflectedX = p.x+ray.x*crossing;
        float wall = smoothstep(-.06,.09,rise)*(1.-smoothstep(wallHeight-.12,wallHeight+.06,rise))
          *(1.-smoothstep(${(canalEndX - 1).toFixed(2)},${canalEndX.toFixed(2)},abs(reflectedX)));
        if (wall > 0.0) {
          float row = (wallHeight-rise)/.46;
          float course = smoothstep(.014,.085,abs(fract(row)-.02));
          float joint = smoothstep(.008,.047,abs(fract(reflectedX/1.25+floor(row)*.5)-.02));
          course *= mix(.56,1.,joint);
          vec3 reflectedStone = mix(vec3(.032,.035,.028),vec3(.19,.167,.132),course*(.62+.26*swell));
          color = mix(color,reflectedStone,wall*(.17+.77*fresnel));
        }
        // Intersect the reflected ray with the elliptical masonry soffit.
        // Its horizontal span must overlap the ray before it reaches a bank.
        float endX = reflectedX + ray.x * .03;
        float rayStartX = min(p.x, endX), rayEndX = max(p.x, endX);
        if (ray.y >= .0001 && (
          (rayEndX >= ${bridge(0)}-${half(0)}-.071 && rayStartX <= ${bridge(0)}+${half(0)}+.071) ||
          (rayEndX >= (${bridge(1)})-${half(1)}-.071 && rayStartX <= (${bridge(1)})+${half(1)}+.071)
        )) {
          vec2 archOrigin = vec2((p.y+6.0)/1.50, -.23/1.15);
          vec2 archDirection = vec2(ray.z/1.50, ray.y/1.15);
          float a = dot(archDirection,archDirection);
          float b = dot(archOrigin,archDirection);
          float c = dot(archOrigin,archOrigin)-1.0;
          float discriminant = b*b-a*c;
          float deckT = (-b+sqrt(max(0.,discriminant)))/max(a,.000001);
          float deckX = p.x+ray.x*deckT;
          float deck = max(1.-smoothstep(${half(0)}-.08,${half(0)}+.07,abs(deckX-${bridge(0)})),
                           1.-smoothstep(${half(1)}-.08,${half(1)}+.07,abs(deckX-(${bridge(1)}))));
          float aboveSpring = smoothstep(.0,.09,ray.y*deckT-.23);
          deck *= aboveSpring * step(0.,discriminant) * step(0.,deckT) * step(deckT,crossing+.03);
          color = mix(color,vec3(.023,.032,.029)*(1.+swell*.52),deck*(.51+.30*fresnel));
        }
        // Near the stone a slow, narrow meniscus catches reflected light.
        float waterline = 1.-smoothstep(.014,.108,abs(shore-.042-(detail.b-.5)*.072));
        float sheen = (waterline+outletWake*.27) * smoothstep(.30,.77,detail.a) * (.038+.115*fresnel);
        color = mix(color,vec3(.27,.33,.30),sheen*(1.-passage*.55));
        float facet = smoothstep(.42,.81,surface.a*.55+detail.a*.45) * smoothstep(.47,.71,swell);
        float towardSky = smoothstep(.04,.45,ray.y);
        color += vec3(.061,.086,.098) * (facet*(.26+.16*swell) + (swell-.42)*.085)
          * mix(.48,1.0,towardSky) * mix(.35,1.0,core) * mix(1.0,.50,passage);
        outgoingLight = mix(color, color * .15 + vec3(.002,.004,.003), tunnel);
        #include <opaque_fragment>`)
  }
  material.addEventListener('dispose', () => field.dispose())
  return material
}
