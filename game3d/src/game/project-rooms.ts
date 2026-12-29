import { findCatalogProject } from '../portfolio-projects'
import { displayFace, textFace } from '../type'
import { buildingByProject } from './exhibits'
import { architecture, storeyHeight } from './project-architecture'
import { furnishProject } from './project-fitout'
import { buildExhibitFixture } from './exhibit-fixtures'
import { printExhibitMark } from './exhibit-mark'
import type { Venue } from './level'
import { projectInstallations } from './stations'
import { VenueKit } from './venue-kit'

type V3 = [number, number, number]
const flat: V3 = [0, 0, 0]
const dark = '#283331'
const brass = '#a68a58'

function backdrop(k: VenueKit, venue: Venue, x: number, z: number) {
  const project = buildingByProject.get(venue.id)!
  const style = architecture[project.kind]
  const ceiling = storeyHeight(venue.height)
  const height = Math.min(2.35,ceiling-.192)
  const gallery = project.icon==='eye'
  const technical = project.kind==='chart'||project.kind==='terminal'||project.kind==='facade'||project.kind==='verification'
  const paneWidth = gallery ? 2.09 : technical ? 1.94 : 2.24
  if (project.kind === 'easel') {
    k.box(x,height*.5,z-.261,paneWidth,height,.041,'#d3c7af',flat,'plaster')
    k.box(x,ceiling-.235,z-.212,paneWidth,.046,.052,brass,flat,'metal')
  } else if (technical) {
    k.box(x,height*.55,z-.296,paneWidth,height*.86,.083,style.frame,flat,'plaster')
    for (const side of [-1,1]) for (let i=0;i<3;i++)
      k.box(x+side*(paneWidth*.50-.09-i*.043),height*.51,z-.241,.021,height*.82,.056,style.trim,flat,'metal')
  } else {
    k.box(x,height*.5,z-.283,paneWidth,height,.058,project.wall,flat,'plaster')
    for (const side of [-1,1]) {
      k.box(x+side*(paneWidth*.5-.11),height*.52,z-.234,.044,height*.79,.075,style.trim,flat,'wood')
      k.box(x+side*(paneWidth*.5-.11),height*.15,z-.216,.098,.095,.071,style.frame,flat,'wood')
    }
    k.box(x,height-.09,z-.228,paneWidth-.18,.047,.069,style.trim,flat,'wood')
  }
  if (project.kind==='chair'||project.kind==='ledger'||project.kind==='rack') {
    const carpet = project.kind==='chair' ? '#3f514d' : project.kind==='ledger' ? '#677163' : '#8a655f'
    k.box(x,.042,z+.71,1.85,.009,1.37,carpet,flat,'paint')
    for(const side of [-1,1]) k.box(x+side*.86,.048,z+.71,.014,.003,1.22,style.trim,flat,'paint')
  }
}

export function buildProjectRoom(k: VenueKit, venue: Venue) {
  const building = buildingByProject.get(venue.id)!
  const { station, mount } = projectInstallations.find(item => item.station.venueId === venue.id)!
  const { kind, accent, wood } = building
  const project = findCatalogProject(station.id)!
  const [x, , z] = mount.centre
  const metal = architecture[building.kind].frame
  furnishProject(k, venue, building)
  const painting = kind === 'easel'
  const gallery = building.icon === 'eye'
  const width = painting ? 1.39 : gallery ? 1.76 : 1.66
  const height = painting ? .88 : gallery ? .67 : .72
  const ceiling = storeyHeight(venue.height)
  const titleY = Math.min(painting ? 2.286 : gallery ? 2.206 : 2.265, ceiling - (painting ? .266 : .298))
  const centre = painting ? 1.664 : titleY - (gallery ? .543 : .472)
  const face = z + (painting ? .114 : -.188)
  backdrop(k,venue,x,z)
  k.box(x, centre, face-.037, width + .098, height + .094, .074, painting ? wood : metal, flat, 'wood')
  k.box(x, centre, face+.004, width + .035, height + .029, .013, dark, flat, 'paint')
  if (project.id === 'duo-bar') {
    k.picture(x-.37, centre, face+.013, .69, height, project.image!, true, true)
    k.picture(x+.37, centre, face+.013, .69, height, '/projects/duo-bar/orders-720.webp', true, true)
  } else if (project.image) {
    const proof = project.id === 'la-sicilia' ? '/projects/la-sicilia/table-t4-test.webp' : project.image
    k.picture(x, centre, face+.013, width, height, proof, true, true)
  }
  buildExhibitFixture(k, x, z, kind, accent, wood)
  const actualZ = painting ? face + .034 : z - .167
  const titleHeight = painting ? .106 : .178
  k.box(x,titleY,actualZ-.018,1.54,titleHeight+.025,.042,metal,flat,'metal')
  k.stationPage([x,titleY,actualZ+.005],1.50,titleHeight,flat,1,false,station.id,(ctx,tile) => {
    ctx.scale(tile / 640, tile / 76)
    ctx.fillStyle = metal
    ctx.fillRect(0,0,640,76)
    ctx.fillStyle = accent
    ctx.fillRect(0,0,72,76)
    printExhibitMark(ctx, kind, 13, 15, 46, '#f7e2b7')
    ctx.fillStyle = '#fff0d0'
    ctx.font = textFace(25, 600)
    ctx.fillText(building.artifact, 91, 32, 530)
    ctx.font = textFace(19)
    ctx.fillText(project.name, 91, 58, 530)
  })
  if (!project.image) {
    const tags = [['Activity',54,172],['Behavior',238,172],['Capital flows',422,245]] as const
    k.box(x, centre, face+.012,width,height,.008,'#243638',flat,'paint')
    k.paint(x, centre, face+.024, width, height, (ctx,w,h) => {
      ctx.save()
      ctx.scale(w/720,h/350)
      ctx.fillStyle = '#243638'
      ctx.fillRect(0,0,720,350)
      ctx.fillStyle = '#b7d7c0'
      ctx.font = textFace(27,600)
      ctx.fillText('RESEARCH DASHBOARD',54,71)
      ctx.font = displayFace(54)
      ctx.fillStyle = '#ece6d3'
      ctx.fillText(project.name,52,145,620)
      ctx.font = textFace(28)
      ctx.fillStyle = '#b7d7c0'
      for (const [tag,left,width] of tags) {
        ctx.strokeStyle = '#577472'
        ctx.strokeRect(left,204,width,48)
        ctx.fillText(tag,left+10,237,width-20)
      }
      ctx.fillStyle = '#e8dcc3'
      ctx.font = textFace(23)
      ctx.fillText('Read the case study or open the published dashboard.',54,300,618)
      ctx.restore()
    })
  }
}
