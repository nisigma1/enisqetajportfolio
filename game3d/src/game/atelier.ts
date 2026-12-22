import { profile } from '../content'
import { VenueKit, buildShell } from './venue-kit'
import type { VenueMotion } from './venue-motion'
import { buildAtelierStations } from './station-objects'
import { buildAtelierWorkbench } from './atelier-workbench'

/** A quiet, walkable story gallery. The only freestanding object is the project workbench. */
export function buildAtelier(k: VenueKit): VenueMotion {
  const width=6.68, depth=5, height=3.22, opening=2.1
  const wall='#ded6c6', frame='#4b514c', wood='#80664c'
  buildShell(k,width,depth,height,wall,frame,true,'wood')
  for (const side of [-1,1]) {
    const span=(width-opening)/2, x=side*(opening/2+span/2)
    k.box(x,height/2,-.10,span,height,.22,wall,[0,0,0],'plaster')
    k.collider(x,-.10,span,.22,0,height)
    k.box(side*(opening/2+.05),1.16,.045,.10,2.32,.18,frame,[0,0,0],'wood')
  }
  k.box(0,(height+2.32)/2,-.10,opening,height-2.32,.22,wall,[0,0,0],'plaster')
  k.collider(0,-.10,opening,.22,2.32,height)
  k.box(0,2.35,.045,opening+.20,.10,.18,frame,[0,0,0],'wood')
  k.sign(0,2.78,.03,4.4,.38,profile.name+' · Atelier','#303d3d','#fff0d1')
  k.box(0,.936,-2.44,1.48,.08,.70,wood,[0,0,0],'wood')
  for (const side of [-1,1]) for (const end of [-1,1])
    k.box(side*.63,.46,-2.44+end*.28,.075,.91,.075,frame,[0,0,0],'wood')
  k.collider(0,-2.44,1.48,.70,0,.98)
  buildAtelierStations(k)
  const play=buildAtelierWorkbench(k,.976,-2.44)
  return (_t,_dt,_p,_reduced,_active,_sincePress,progress)=>play(progress)
}
