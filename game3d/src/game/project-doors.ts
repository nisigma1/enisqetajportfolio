import { MathUtils } from 'three'
import { houseDoorHeight, projectDoorOpening } from './houses'
import { buildingByProject } from './exhibits'
import { architecture } from './project-architecture'
import { localPoint, type Venue, type XZ } from './level'
import type { VenueKit } from './venue-kit'

/** The rendered leaf and both collision systems share the same track. */
export function buildProjectDoor(kit: VenueKit, venue: Venue) {
  const { centre, width: opening, face, track } = projectDoorOpening(venue.house!)
  const style = architecture[buildingByProject.get(venue.id)!.kind]
  const direction = centre > 0 ? -1 : 1
  const travel = direction * (opening + .055)
  const width = opening - .08
  const height = houseDoorHeight - .135
  const metal = style.frame, oak = style.panel
  const door = kit.dynamic(() => {
    const flat: [number,number,number] = [0,0,0]
    kit.box(centre,height/2+.034,track,width,height,.048,'#b7c4be',flat,'glass')
    for (const side of [-1,1]) {
      kit.box(centre+side*(width/2-.035),height/2+.034,track,.073,height,.093,metal,flat,style.frameSurface)
      kit.box(centre,height/2+.034+side*(height/2-.046),track,width,.092,.092,oak,flat,style.frameSurface)
      kit.box(centre-direction*.44,1.02,track+side*.078,.066,.307,.043,style.trim,flat,'metal')
    }
    kit.box(centre,.391,track,width-.134,.705,.065,oak,flat,style.surface)
    kit.box(centre,.743,track,width,.071,.092,metal,flat,'metal')
  })
  const frame = kit.dynamic(() => {
    kit.box(centre+travel*.43,2.214,track,opening+Math.abs(travel)+.16,.105,.141,metal,[0,0,0],'metal')
    kit.box(centre,.023,face-.093,opening-.078,.012,.113,style.trim,[0,0,0],'metal')
  })
  delete frame.userData.dynamicShadow
  door.traverse(node => { node.userData.streetFacing = true })
  frame.traverse(node => { node.userData.streetFacing = true })
  const collider = kit.collider(centre,track,width,.099,.021,height+.052)
  collider.enabled = true
  collider.opensOnApproach = true
  const c = Math.cos(venue.yaw), s = Math.sin(venue.yaw)
  let amount = 0

  return {
    update(player: XZ, dt: number, reduced: boolean) {
      const dx = player.x - venue.x, dz = player.z - venue.z
      const offset = dx*c - dz*s - centre
      const depth = dx*s + dz*c - track
      const nearThreshold = Math.abs(offset) < (amount > .32 ? 1.36 : 1.13) && Math.abs(depth) < (amount > .32 ? 2.23 : 1.92)
      const parkedLeaf = amount > .5 && Math.abs(depth) < .69 &&
        offset * direction > -.35 && offset * direction < Math.abs(travel) + width*.5 + .32
      const target = nearThreshold || parkedLeaf ? 1 : 0
      if (target === amount) return false
      const next = reduced ? target : MathUtils.damp(amount,target,target ? 12 : 5,Math.min(.10,dt))
      amount = Math.abs(next-target) < .003 ? target : next
      const x = amount * travel
      door.position.x = x
      const position = localPoint(venue.x,venue.z,venue.yaw,centre+x,track)
      collider.x = position.x
      collider.z = position.z
      return true
    },
  }
}
