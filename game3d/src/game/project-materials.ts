import * as T from 'three'
import type { Exhibit } from './exhibits'
import type { Venue } from './level'
import { architecture, storeyHeight } from './project-architecture'
import type { V3, VenueKit } from './venue-kit'

const flat: V3 = [0,0,0]
const floorPlane = new T.PlaneGeometry(1,1)
const nut = '#8f7753'
const warm = '#eee0bb'
const steel = '#555b56'

/** Laid surfaces share project materials, while the floor remains flush at the doorway. */
export function finishProjectRoom(k: VenueKit, venue: Venue, project: Exhibit) {
  const [half,back,front] = venue.footprint
  const style = architecture[project.kind]
  const ceiling = storeyHeight(venue.height)
  const wide = half*2-.506, deep = front-back-.56
  const floorTone = style.floorTone
  const plank = style.floor === 'boards'
  const concrete = style.floor === 'concrete'
  const stone = style.floor === 'stone'
  const brick = style.floor === 'tile'
  const px = plank ? 1.36 : concrete ? 1.05 : stone ? .74 : brick ? .46 : .39
  const pz = plank ? .218 : concrete ? .93 : stone ? .57 : brick ? .46 : .39
  const foot = plank ? 'wood' : concrete ? 'plaster' : 'quarry'
  const joint = plank ? .004 : .009
  const mortar = plank ? '#51473a' : '#8d8574'
  k.box(0,.024,-.006,wide,.012,deep,mortar,flat,foot)

  let row = 0
  for (let z=-deep/2;z<deep/2-.035;z+=pz) {
    const length = Math.min(pz,deep/2-z)
    const stagger = plank ? [0,.32,.78][row%3] : stone || brick ? row%2*px*.5 : 0
    let col = 0
    for (let start=-wide/2-stagger;start<wide/2-.025;start+=px) {
      const left = Math.max(start,-wide/2), right = Math.min(start+px,wide/2)
      if (right-left > .026) {
        const sample = style.floor==='checker' ? (row+col)%2 : (row*7+col*5+project.house)%floorTone.length
        k.ge(floorPlane,floorTone[sample],[(right+left)/2,.033,z+length/2-.006],
          [right-left-joint,length-joint,1],[-Math.PI/2,0,0],foot)
      }
      col++
    }
    row++
  }
  if (style.floor === 'terrazzo') {
    for(let i=0;i<52;i++) {
      const x=((i*41)%107/107-.5)*(wide-.13)
      const z=((i*67)%113/113-.5)*(deep-.13)
      k.ge(floorPlane, ['#dbcab5','#a99b8d','#c4b8a3','#a4a39a'][i%4],[x,.035,z],
        [.026+(i%4)*.008,.018+(i%3)*.006,1],[-Math.PI/2,0,i*.29],'quarry')
    }
  }

  const fullHeight = project.kind==='counter'||project.kind==='chart'||project.kind==='workbench'||project.kind==='verification'
  const baseLine = project.kind==='table' ? .99 : project.kind==='chair' ? 1.14 : project.kind==='easel' ? .21 : .81
  const sideLength=front-back-.64
  for (const side of [-1,1]) {
    const wall=side*(half-.292)
    k.box(wall,baseLine*.5,0,.041,baseLine,sideLength,style.panel,flat,style.frameSurface)
    k.box(wall,baseLine+.011,0,.071,.052,sideLength,style.trim,flat,'wood')
    if (project.kind === 'table') {
      for(let z=back+.43;z<front-.34;z+=.26)
        k.box(wall-side*.027,.50,z,.013,.66,.009,'#d9bc9e',flat,'quarry')
      for(const y of [.36,.64,.86])
        k.box(wall-side*.030,y,0,.015,.012,sideLength-.029,'#d9bc9e',flat,'quarry')
    } else if (project.kind === 'chair' || project.kind === 'ledger') {
      for (const z of [-sideLength*.30,0,sideLength*.30]) {
        const span=sideLength*.257
        for (const y of [.17,baseLine-.14]) k.box(wall-side*.032,y,z,.019,.031,span,style.trim,flat,'wood')
        for (const end of [-1,1])
          k.box(wall-side*.032,baseLine*.50,z+end*span*.50,.019,baseLine-.29,.031,style.trim,flat,'wood')
      }
    }
    k.box(wall-side*.013,ceiling-.24,0,.073,.063,sideLength,style.trim,flat,'wood')
  }

  const rear=back+.287
  k.box(0,baseLine/2,rear,wide,baseLine,.051,style.panel,flat,style.frameSurface)
  k.box(0,baseLine+.013,rear+.032,wide,.052,.061,style.trim,flat,'wood')
  if (fullHeight) {
    const height=ceiling-.247-baseLine
    for (let i=0;i<12;i++) {
      const x=(i+.5-6)*wide/12
      k.box(x,baseLine+height/2,rear+.008,wide/12-.021,height,.049,
        i%3 ? style.frame : style.panel,flat,project.kind==='counter'?'wood':'metal')
    }
  }

  const kind=project.kind
  if (kind==='counter' || kind==='table') {
    const tint=kind==='table'?'#b97853':'#ad8961'
    for (const x of [-1.14,1.14]) {
      const z=.29
      k.cylinder(x,ceiling-.202,z,.028,.028,.108,steel,12,'metal')
      k.cylinder(x,ceiling-.380,z,.009,.010,.268,steel,9,'metal')
      k.cylinder(x,ceiling-.531,z,.074,.213,.148,tint,25,'metal')
      k.cylinder(x,ceiling-.608,z,.165,.165,.012,warm,20,'lamp')
    }
  } else if (kind==='easel'||kind==='lightbox'||kind==='rack') {
    k.box(0,ceiling-.205,.167,wide*.72,.030,.075,style.frame,flat,'metal')
    for(const x of [-wide*.245,0,wide*.245]) {
      const tilt:V3=[.67,0,0]
      k.cylinder(x,ceiling-.292,.155,.039,.053,.086,style.frame,14,'metal',tilt)
      k.cylinder(x,ceiling-.328,.129,.038,.038,.011,warm,14,'lamp',tilt)
    }
  } else {
    for(const x of [-wide*.18,wide*.18]) {
      k.box(x,ceiling-.198,.34,.151,.049,1.48,steel,flat,'metal')
      k.box(x,ceiling-.225,.34,.111,.014,1.35,warm,flat,'lamp')
    }
  }
}
