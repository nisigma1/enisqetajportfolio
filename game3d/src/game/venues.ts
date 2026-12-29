import * as T from 'three'
import type { BakedDistrict } from './baked-mesh'
import { StreetDepth } from './street-depth'
import { venues, type Obstacle } from './level'
import { VenueKit, VenuePalette } from './venue-kit'
import type { VenueMotion } from './venue-motion'
import { buildAtelier } from './atelier'
import { residentialLayer } from './house-visibility'
import { buildingByProject } from './exhibits'
import { projectDoorOpening } from './houses'
import { buildProjectFrontage } from './project-frontage'
import { buildProjectDoor } from './project-doors'
import { buildProjectRoom } from './project-rooms'

const sketchSeconds = 2.45

export function createVenues(
  scene: T.Scene,
  obstacles: Obstacle[],
  stagePicture: (texture: T.Texture, released: () => boolean) => Promise<void>,
  baked?: BakedDistrict,
  depthPrepass = true,
) {
  const depth = new StreetDepth(depthPrepass)
  const palette = new VenuePalette()
  let sketchElapsed: number | undefined
  const buildings = new Map<
    string,
    { kit: VenueKit; animate: VenueMotion | undefined; active: number; target: number; sincePress: number; door?: ReturnType<typeof buildProjectDoor> }
  >()
  for (const v of venues) {
    // The labs also reserve space for functional screens or a wide storefront sign.
    const largeAtlas = v.id === 'chainlogic' || v.id === 'nisigma-onchain' || v.id === 'malera-pos'
    const signRows = v.house === undefined ? 1 : largeAtlas ? 3 : 2
    const kit = new VenueKit(v.x, v.y, v.z, v.yaw, obstacles, stagePicture, palette.mats, baked?.get(v.id), signRows)
    const animate = v.id === 'atelier' ? buildAtelier(kit) : undefined
    const door = v.house === undefined ? undefined : buildProjectDoor(kit, v)
    if (v.house !== undefined) {
      const project = buildingByProject.get(v.id)!
      const frontage = kit.dynamic(() => buildProjectFrontage(kit,v,project,projectDoorOpening(v.house!)))
      delete frontage.userData.dynamicShadow
      frontage.traverse(node => { node.userData.streetFacing = true })
      buildProjectRoom(kit, v)
    }
    kit.root.name = v.name
    kit.finish()
    if (v.house !== undefined) {
      kit.printLayer = residentialLayer(v.house)
      kit.root.traverse(node => {
        if (!node.userData.streetFacing) node.layers.set(kit.printLayer)
      })
    }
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
    buildings.set(v.id, { kit, animate, door, active: 0, target: 0, sincePress: Infinity })
  }
  return {
    updateDoors(player: { x: number; z: number }, dt: number, reduced: boolean) {
      let changed = false
      for (const { door } of buildings.values()) if (door?.update(player, dt, reduced)) changed = true
      return changed
    },
    restorePrints() {
      for (const { kit } of buildings.values()) kit.restorePrints()
    },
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
      palette.dispose()
      for (const b of buildings.values()) {
        scene.remove(b.kit.root)
        b.kit.dispose()
      }
      buildings.clear()
    },
  }
}
