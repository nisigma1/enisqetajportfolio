import * as T from 'three'
import type { BakedDistrict } from './baked-mesh'
import { StreetDepth } from './street-depth'
import { venues, type Obstacle } from './level'
import { VenueKit } from './venue-kit'
import type { VenueMotion } from './venue-motion'
import { buildAtelier } from './atelier'
import { buildProjectRoom } from './project-rooms'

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
    { kit: VenueKit; animate: VenueMotion | undefined; active: number; target: number; sincePress: number }
  >()
  for (const v of venues) {
    const kit = new VenueKit(v.x, v.y, v.z, v.yaw, obstacles, stagePicture, baked?.get(v.id))
    const animate = v.id === 'atelier' ? buildAtelier(kit) : undefined
    if (!animate) buildProjectRoom(kit, v)
    kit.root.name = v.name
    kit.finish()
    depth.addVenue(kit.root)
    scene.add(kit.root)
    kit.root.updateWorldMatrix(true, true)
    // Only animated parts need their transforms updated after the first frame.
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
        else {
          b.active = T.MathUtils.damp(b.active, b.target, 5, Math.min(dt, 0.1))
        }
        b.sincePress += dt
        b.animate?.(time, dt, player, reduced, b.active, b.sincePress,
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
      const b = buildings.get(id)
      if (!b) return
      b.target = 1 - b.target
      if (reduced) b.active = b.target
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
