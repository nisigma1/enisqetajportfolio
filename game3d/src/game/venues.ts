import * as T from 'three'
import type { BakedDistrict } from './baked-mesh'
import { StreetDepth } from './street-depth'
import { venues, type Obstacle } from './level'
import { VenueKit } from './venue-kit'
import { buildObservatory, type VenueMotion } from './observatory'
import { buildBroadcast } from './broadcast'
import { buildTownhouse } from './townhouse'
import { buildKiosk } from './kiosk'
import { buildVrapo, vrapoDemoSeconds } from './vrapo'
import { buildAtelier } from './atelier'
import { projectInstallations } from './stations'
import { buildProjectFolio } from './station-objects'

const builders: Record<string, (kit: VenueKit) => VenueMotion> = {
  novrix: buildObservatory,
  'radio-fontana': buildBroadcast,
  'bleje-pronen': buildTownhouse,
  'fast-food-friends': buildKiosk,
  atelier: buildAtelier,
  vrapo: buildVrapo,
}
const sketchSeconds = 2.45

export function createVenues(
  scene: T.Scene,
  obstacles: Obstacle[],
  stagePicture: (texture: T.Texture, released: () => boolean) => Promise<void>,
  baked?: BakedDistrict,
) {
  const depth = new StreetDepth()
  let sketchElapsed: number | undefined
  const buildings = new Map<
    string,
    { kit: VenueKit; animate: VenueMotion; active: number; target: number; sincePress: number }
  >()
  for (const v of venues) {
    const kit = new VenueKit(v.x, v.y, v.z, v.yaw, obstacles, stagePicture, baked?.get(v.id))
    const animate = builders[v.id](kit)
    const project = projectInstallations.find((item) => item.station.venueId === v.id)
    if (project && v.id !== 'vrapo') buildProjectFolio(kit, project)
    kit.root.name = v.name
    kit.finish()
    depth.addVenue(kit.root)
    scene.add(kit.root)
    kit.root.updateWorldMatrix(true, true)
    // The operable parts own their own groups. All other transforms have been baked.
    const freezeStructure = (node: T.Object3D) => {
      if (node.userData.dynamicShadow) return
      node.matrixAutoUpdate = false
      node.matrixWorldAutoUpdate = false
      node.children.forEach(freezeStructure)
    }
    freezeStructure(kit.root)
    buildings.set(v.id, { kit, animate, active: 0, target: 0, sincePress: Infinity })
  }
  return {
    focusPrint(id: string | undefined, width: number, height: number) {
      for (const { kit } of buildings.values()) kit.focusPrint(id, width, height)
    },
    resizeScreen(width: number, height: number) {
      return buildings.get('novrix')?.kit.resizeScreen(width, height)
    },
    prepare(id: string) {
      return buildings.get(id)?.kit.prepare() ?? Promise.resolve()
    },
    update(
      time: number,
      dt: number,
      player: { x: number; z: number },
      reduced: boolean,
      sketchStep = 0,
    ) {
      if (sketchElapsed !== undefined)
        sketchElapsed = reduced ? sketchSeconds : Math.min(sketchSeconds, sketchElapsed + sketchStep)
      for (const [id, b] of buildings) {
        if (reduced) b.active = b.target
        else if (id === 'novrix') {
          b.active = b.target ? Math.min(1, b.active + dt / 0.96) : Math.max(0, b.active - dt / 0.38)
        } else {
          b.active = T.MathUtils.damp(b.active, b.target, 5, Math.min(dt, 0.1))
        }
        b.sincePress += dt
        b.animate(time, dt, player, reduced, b.active, b.sincePress,
          id === 'atelier' && sketchElapsed !== undefined ? sketchElapsed / sketchSeconds : undefined)
      }
    },
    startSketch(reduced: boolean) { sketchElapsed = reduced ? sketchSeconds : 0 },
    resetSketch() { sketchElapsed = undefined },
    sketchState() {
      if (sketchElapsed === undefined) return 'idle'
      return sketchElapsed < sketchSeconds ? 'playing' : 'complete'
    },
    activate(id: string, reduced = false) {
      if (id === 'vrapo') return
      const b = buildings.get(id)
      if (!b) return
      if (id === 'novrix') {
        if (b.target) return
        b.sincePress = 0
        b.target = 1
      } else b.target = 1 - b.target
      if (reduced) b.active = b.target
    },
    present(id: string, reduced = false) {
      const b = buildings.get(id)
      if (!b) return
      if (!b.target) b.sincePress = 0
      b.target = 1
      if (reduced || id === 'novrix' || id === 'vrapo') b.active = 1
    },
    vrapoAnimating() {
      const station = buildings.get('vrapo')
      return !!station?.target && station.sincePress < vrapoDemoSeconds
    },
    restartVrapo() {
      const exhibit = buildings.get('vrapo')!
      exhibit.sincePress = 0
    },
    novrixOpen() {
      const b = buildings.get('novrix')
      return b?.target === 1 && b.active === 1
    },
    resetInteraction() {
      for (const id of ['novrix', 'vrapo']) {
        const b = buildings.get(id)
        if (!b) continue
        b.target = 0
        b.sincePress = Infinity
      }
    },
    dispose() {
      depth.dispose()
      for (const b of buildings.values()) {
        scene.remove(b.kit.root)
        b.kit.dispose()
      }
      buildings.clear()
    },
  }
}
