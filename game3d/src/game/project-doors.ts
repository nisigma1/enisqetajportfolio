import { MathUtils } from 'three'
import { houseDoor, houseDoorHeight, houseDoorWidth } from './houses'
import { localPoint, type Venue, type XZ } from './level'
import type { VenueKit } from './venue-kit'

/** The rendered leaf and both collision systems share the same track. */
export function buildProjectDoor(kit: VenueKit, venue: Venue) {
  const [, , front] = venue.footprint
  const centre = houseDoor(venue.house!, venue.footprint[0] * 2)
  const opening = houseDoorWidth(venue.house!)
  const track = front - .338
  const direction = centre > 0 ? -1 : 1
  const travel = direction * (opening + .055)
  const width = opening - .08
  const height = houseDoorHeight - .135
  const metal = '#424a46', oak = '#79684e'
  const door = kit.dynamic(() => {
    const flat: [number,number,number] = [0,0,0]
    kit.box(centre,height/2+.034,track,width,height,.048,'#b7c4be',flat,'glass')
    for (const side of [-1,1]) {
      kit.box(centre+side*(width/2-.035),height/2+.034,track,.073,height,.093,metal,flat,'metal')
      kit.box(centre,height/2+.034+side*(height/2-.046),track,width,.092,.092,oak,flat,'wood')
      kit.box(centre-direction*.44,1.02,track+side*.078,.066,.307,.043,'#ad9067',flat,'metal')
    }
    kit.box(centre,.391,track,width-.134,.705,.065,oak,flat,'wood')
    kit.box(centre,.743,track,width,.071,.092,metal,flat,'metal')
  })
  const exterior = kit.dynamic(() => {
    const signX = MathUtils.clamp(centre,-venue.footprint[0]+1.24,venue.footprint[0]-1.24)
    kit.box(signX,2.557,front+.047,2.39,.337,.091,'#414840',[0,0,0],'metal')
    kit.sign(signX,2.557,front+.098,2.28,.275,venue.name,'#35443e','#f4e6c7')
    for (const side of [-1,1])
      kit.box(signX+side*1.135,2.557,front+.103,.028,.153,.019,'#b69a6b',[0,0,0],'metal')
    // A visible steel header and a flush sill delimit the guided leaf.
    kit.box(centre+travel*.43,2.214,track,opening+Math.abs(travel)+.16,.105,.141,metal,[0,0,0],'metal')
    kit.box(centre,.023,front-.093,opening-.078,.012,.113,'#ac9b76',[0,0,0],'metal')
  })
  delete exterior.userData.dynamicShadow
  door.traverse(node => { node.userData.streetFacing = true })
  exterior.traverse(node => { node.userData.streetFacing = true })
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
