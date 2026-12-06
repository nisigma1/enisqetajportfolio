import { findCatalogProject } from '../portfolio-projects'
import { displayFace, textFace } from '../type'
import { buildingByProject } from './exhibits'
import { furnishProject } from './project-fitout'
import { buildExhibitFixture } from './exhibit-fixtures'
import type { Venue } from './level'
import { projectInstallations } from './stations'
import { VenueKit } from './venue-kit'

type V3 = [number, number, number]
const flat: V3 = [0, 0, 0]
const dark = '#283331'
const brass = '#a68a58'
const trim = '#ded0b1'

function backdrop(k: VenueKit, venue: Venue, x: number, z: number, accent: string) {
  const gallery = buildingByProject.get(venue.id)?.icon === 'eye'
  const ceiling = venue.height / Math.max(2, Math.round(venue.height / 2.9))
  const height = Math.min(gallery ? 2.28 : 2.48, ceiling - .19)
  k.box(x, height*.50, z-.29, gallery ? 1.73 : 1.91, height, .082, accent, flat, 'plaster')
  for (const side of [-1,1]) {
    const edge = x+side*(gallery ? .866 : .954)
    k.box(edge,height*.5,z-.27,.035,height,.074,trim,flat,'wood')
  }
  const beam = Math.min(2.40, ceiling - .224)
  k.box(x,beam,z+.01,.69,.056,.098,brass,flat,'metal')
  k.box(x,beam-.033,z+.012,.57,.016,.067,'#f7d9a0',flat,'lamp')
  k.box(x,.047,z+.58,1.72,.017,1.26,'#8a7962',flat,'plaster')
  for (const side of [-1,1])
    k.box(x+side*.812,.057,z+.58,.014,.005,1.14,trim,flat,'metal')
}

export function buildProjectRoom(k: VenueKit, venue: Venue) {
  const building = buildingByProject.get(venue.id)!
  const { station, mount } = projectInstallations.find(item => item.station.venueId === venue.id)!
  const { kind, accent, wood } = building
  const project = findCatalogProject(station.id)!
  const [x, , z] = mount.centre
  const metal = '#39443e'
  furnishProject(k, venue, building)
  const painting = kind === 'easel'
  const gallery = building.icon === 'eye'
  const width = painting ? 1.39 : 1.48
  const height = painting ? .88 : gallery ? .67 : .72
  const ceiling = venue.height / Math.max(2, Math.round(venue.height / 2.9))
  const titleY = Math.min(painting ? 2.286 : gallery ? 2.206 : 2.265, ceiling - (painting ? .266 : .298))
  const centre = painting ? 1.664 : titleY - (gallery ? .543 : .472)
  const face = z + (painting ? .114 : -.188)
  backdrop(k, venue, x, z, accent)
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
    ctx.fillStyle = '#e5d8b8'
    ctx.fillRect(0,0,640,76)
    ctx.fillStyle = accent
    ctx.fillRect(0,0,9,76)
    ctx.fillStyle = dark
    ctx.font = displayFace(38)
    ctx.fillText(project.name,24,49,597)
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
