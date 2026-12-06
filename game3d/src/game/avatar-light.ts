import { Vector3, type MeshStandardMaterial } from 'three'
import { districtHouses, freskimHouse } from './houses'

const [x, z, , , , yaw] = districtHouses[freskimHouse]
const c = Math.cos(yaw), s = Math.sin(yaw)
const deskLight = new Vector3(x + c * 1.03 - s * 1.35, 1.96, z - s * 1.03 - c * 1.35)

/** Warm window bounce on the character in Freskim's small workspace. */
export function lightAvatar(material: MeshStandardMaterial) {
  material.onBeforeCompile = (program) => {
    program.uniforms.originDeskLight = { value: deskLight }
    program.fragmentShader = program.fragmentShader
      // All visitor materials, including the acetate frames, use zero metalness.
      .replace('#include <metalnessmap_fragment>', 'const float metalnessFactor = 0.0;')
      .replace('#include <common>', '#include <common>\nuniform vec3 originDeskLight;')
      .replace('#include <lights_fragment_end>', `
        #include <lights_fragment_end>
        vec3 fromDeskLight = (viewMatrix * vec4(originDeskLight, 1.0)).xyz - geometryPosition;
        float deskDist = dot(fromDeskLight, fromDeskLight);
        if (deskDist < 3.8) {
          float deskFalloff = 1.0 - smoothstep(0.55, 3.8, deskDist);
          float deskFacing = dot(normal, fromDeskLight * inversesqrt(max(deskDist, 0.02)));
          float windowBounce = clamp(0.40 + deskFacing * 0.60, 0.0, 1.0);
          reflectedLight.indirectDiffuse += diffuseColor.rgb *
            vec3(0.51, 0.43, 0.36) * deskFalloff * windowBounce;
        }
      `)
  }
  material.customProgramCacheKey = () => 'avatar-desk-bounce'
}
