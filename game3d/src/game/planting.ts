import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { specializeSurface } from './surface-light'
import { spatialInstances } from './street-depth'
import { seeded } from './world-kit'
import type { SurfaceQuality } from './surfaces'

type Site = {
  x: number
  y: number
  z: number
  s: number
  seed: number
  bush: boolean
}
export function createPlanting(group: T.Group) {
  const sites: Site[] = [],
    owned: { dispose(): void }[] = []
  function scaleTree(site: Site, scale: T.Vector3) {
    const broad = 0.83 + (site.seed % 19) / 100
    const quay = Math.abs(site.z+6)<4.5
    // Pollarded quay trees keep a narrower crown over the rail and open the cross-water sightline.
    scale.set(site.s*broad*(quay?.93:1),site.s*(1.02+(site.seed%11)/100),site.s*(1.82-broad)*(quay?.88:1))
  }
  let dead = false,
    quality: SurfaceQuality = 'high'
  const loader = new T.TextureLoader()
  const ready = Promise.all([
    new GLTFLoader().loadAsync('/materials/street-tree.glb'),
    loader.loadAsync('/materials/trunk.webp'),
    loader.loadAsync('/materials/bark-diff-512.webp'),
    loader.loadAsync('/materials/sprig.webp'),
  ]).then(([source, trunkMap, branchMap, leafMap]) => {
    owned.push(trunkMap, branchMap, leafMap)
    for (const tex of [trunkMap, branchMap, leafMap]) {
      tex.colorSpace = T.SRGBColorSpace
      tex.anisotropy = 4
      tex.wrapS = tex.wrapT = T.RepeatWrapping
    }
    trunkMap.flipY = false
    branchMap.flipY = false
    const trunks = source.scene.getObjectByName('trunk') as T.Mesh,
      branches = source.scene.getObjectByName('branches') as T.Mesh,
      spawns = source.scene.getObjectByName('leafPositions') as T.Points
    const trunk = new T.MeshStandardMaterial({
      map: trunkMap,
      color: '#f0e4cf',
      roughness: 0.99,
    })
    const branch = new T.MeshStandardMaterial({
      map: branchMap,
      color: '#e7dcc8',
      roughness: 0.97,
    })
    const leaf = new T.MeshLambertMaterial({
      color: '#c4c9ac',
      map: leafMap,
      side: T.DoubleSide,
      alphaTest: 0.36,
      emissive: '#1c2711',
      emissiveIntensity: 0.4,
    })
    leaf.onBeforeCompile = shader => { shader.fragmentShader = specializeSurface(shader.fragmentShader, false) }
    const twig = new T.PlaneGeometry(1, 1, 1, 2)
    twig.translate(0, 0.5, 0)
    const pp = twig.attributes.position
    for (let i = 0; i < pp.count; i++)
      pp.setZ(i, Math.sin(pp.getY(i) * Math.PI) * 0.13)
    twig.computeVertexNormals()
    const originalMats = new Set<T.Material>()
    source.scene.traverse((n) => {
      if (n instanceof T.Mesh || n instanceof T.Points) {
        owned.push(n.geometry)
        for (const mat of Array.isArray(n.material) ? n.material : [n.material])
          originalMats.add(mat)
      }
    })
    owned.push(...originalMats, trunk, branch, leaf, twig)
    if (dead) {
      owned.splice(0).forEach((v) => v.dispose())
      return
    }
    const sample = spawns.geometry.attributes.position,
      up = new T.Vector3(0, 1, 0)
    const trees = sites.filter((s) => !s.bush)
    for (const [geo, mat] of [
      [trunks.geometry, trunk],
      [branches.geometry, branch],
    ] as const) {
      const poses = trees.map(t => {
        const p = new T.Object3D()
        p.position.set(t.x, t.y, t.z)
        p.rotation.y = (t.seed % 6283) / 1000
        scaleTree(t, p.scale)
        p.updateMatrix()
        return p.matrix
      })
      for (const mesh of spatialInstances(poses, geo, mat)) {
        mesh.castShadow = mesh.receiveShadow = true
        group.add(mesh)
        owned.push(mesh)
      }
    }
    for (const site of sites) {
      const r = seeded(site.seed)
      const capacity = site.bush ? 155 : sample.count
      const leafTone = ((site.seed % 17) - 8) / 100
      const crown = new T.InstancedMesh(twig, leaf, capacity),
        helper = new T.Object3D(),
        direction = new T.Vector3()
      for (let j = 0; j < capacity; j++) {
        const idx = j % sample.count,
          x = sample.getX(idx),
          y = sample.getY(idx),
          z = sample.getZ(idx)
        const len = (0.4 + 0.21 * r()) * (site.bush ? 0.65 : 1),
          heading = Math.atan2(z - 0.64, x) + (0.5 - r()) * 1.5
        const pitch = -0.2 + r() * 0.97
        direction.set(Math.cos(heading), pitch, Math.sin(heading)).normalize()
        if (site.bush) {
          const a = j * 2.39996,
            dist = r() * 0.24
          helper.position.set(
            Math.cos(a) * dist,
            0.02 + r() * 0.36,
            Math.sin(a) * dist,
          )
        } else
          helper.position.set(x, y, z).addScaledVector(direction, -len * 0.52)
        helper.quaternion.setFromUnitVectors(up, direction)
        helper.rotateY(r() * Math.PI * 2)
        helper.scale.set(len * (0.51 + r() * 0.13), len, len * 0.33)
        helper.updateMatrix()
        crown.setMatrixAt(j, helper.matrix)
        const exposure = site.bush
          ? 0.9
          : Math.min(1, 0.66 + 0.13 * Math.hypot(x, z - 0.7) + 0.07 * (y - 1.9))
        crown.setColorAt(
          j,
          new T.Color().setRGB(
            exposure * (0.88 + r() * 0.22 + leafTone),
            exposure * (0.81 + r() * 0.16),
            exposure * (0.72 + r() * 0.16 - leafTone * .28),
          ),
        )
      }
      crown.position.set(site.x, site.y, site.z)
      crown.rotation.y = (site.seed % 6283) / 1000
      if (site.bush) crown.scale.setScalar(site.s)
      else scaleTree(site, crown.scale)
      const nearCanal = !site.bush && Math.abs(site.z + 6) < 4.5
      // Draw alpha-tested leaves after solid street surfaces have filled depth.
      crown.renderOrder = 10
      crown.castShadow = true
      crown.receiveShadow = true
      // Sunlight on stationary leaves is independent of the visitor's camera LOD.
      const shadowDensity = () => quality === 'low' ? 0.53 : quality === 'high' ? 0.82 : 1
      crown.onBeforeShadow = () => { crown.count = Math.floor(capacity * shadowDensity()) }
      crown.onBeforeRender = (_r, _s, camera) => {
        const d = camera.position.distanceTo(crown.position)
        const atlasDensity = camera.userData.originAtlas && nearCanal ? 0.34 : 1
        crown.count = Math.floor(
          capacity *
            shadowDensity() * atlasDensity *
            (d > 28 ? 0.45 : d > 17 ? 0.76 : 1),
        )
      }
      group.add(crown)
      owned.push(crown)
    }
  })
  return {
    ready,
    add(
      x: number,
      y: number,
      z: number,
      s: number,
      seed: number,
      bush = false,
    ) {
      sites.push({ x, y, z, s, seed, bush })
    },
    setQuality(q: SurfaceQuality) {
      quality = q
    },
    dispose() {
      dead = true
      owned.splice(0).forEach((t) => t.dispose())
    },
  }
}
