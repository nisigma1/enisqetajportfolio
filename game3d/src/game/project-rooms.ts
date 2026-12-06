import { findCatalogProject } from '../portfolio-projects'
import { displayFace, textFace } from '../type'
import { exhibitsIn } from './exhibits'
import { buildExhibitFixture } from './exhibit-fixtures'
import type { Venue } from './level'
import { projectInstallations } from './stations'
import { buildShell, VenueKit } from './venue-kit'

type V3 = [number, number, number]
const flat: V3 = [0, 0, 0]
const dark = '#283331'
const brass = '#a68a58'
const trim = '#ded0b1'

const palettes: Record<string, { wall: string; metal: string; wood: string }> = {
  'service-hall': { wall: '#a78162', metal: '#405149', wood: '#967951' },
  'design-house': { wall: '#a3a38c', metal: '#42594e', wood: '#9a906f' },
  'client-studios': { wall: '#c1a39d', metal: '#554d58', wood: '#976f60' },
  'gallery-court': { wall: '#d0c4ad', metal: '#3e605a', wood: '#ac9d79' },
  'digital-pavilion': { wall: '#8d9a9e', metal: '#394d5c', wood: '#828578' },
}

function facade(k: VenueKit, v: Venue) {
  const [halfWidth, back] = v.footprint
  const { wall, metal, wood } = palettes[v.id]
  const width = halfWidth * 2 - .34, depth = -back - .15
  const gallery = v.id === 'gallery-court'
  const height = gallery ? 2.58 : 3.37
  buildShell(k, width, depth, height, wall, metal, true, gallery ? 'quarry' : 'wood')
  const opening = gallery ? width - .56 : 1.62
  const sideWidth = (width - opening) / 2
  for (const side of [-1, 1]) {
    const x = side * (opening + sideWidth) / 2
    if (!gallery) {
      k.wall(x, .40, .015, sideWidth, .8, .22, wall)
      k.wall(x, 2.92, .015, sideWidth, .90, .22, wall)
      k.box(x, 1.65, .006, sideWidth - .12, 1.7, .037, '#bcccca', flat, 'glass')
      k.collider(x, .015, sideWidth, .22, 0, height)
      for (const mullion of [-.43, 0, .43])
        k.box(x + sideWidth * mullion, 1.66, .075, .065, 1.74, .075, metal, flat, 'metal')
      for (const y of [.77, 1.68, 2.52])
        k.box(x, y, .093, sideWidth, .075, .09, metal, flat, 'metal')
      k.box(x, .45, .127, sideWidth, .075, .11, trim, flat, 'quarry')
    }
    const jamb = side * (opening / 2 + .08)
    k.box(jamb, 1.15, .099, .139, 2.30, .26, metal, flat, 'metal')
    k.collider(jamb, .05, .15, .24, 0, 2.31)
    k.box(jamb, .13, .1, .22, .23, .26, wood, flat, 'wood')
  }
  const lintel = gallery ? 2.20 : 2.38
  k.box(0, (height + lintel) / 2, .082, width, height - lintel, .22, metal, flat, 'metal')
  k.collider(0, .05, width, .22, lintel, height, 0, true)
  k.box(0, height - .065, .18, width + .18, .065, .145, brass, flat, 'metal')
  k.sign(0, (height + lintel) / 2, .20, width * .80, gallery ? .33 : .48,
    v.place.toUpperCase(), metal, '#f7e8ca')
  if (!gallery) {
    k.box(0, 2.37, .16, opening + .26, .055, .49, trim, flat, 'quarry')
    for (const side of [-1, 1])
      k.box(side * (width / 2 - .27), 2.43, .175, .11, .24, .10, '#dac691', flat, 'metal')
  }
  if (gallery) {
    // Shallow picture-light housings mark the open-air displays.
    for (const x of [-.97, .97]) {
      k.box(x, 2.42, .29, .42, .11, .47, metal, flat, 'metal')
      k.box(x, 2.36, .33, .33, .018, .23, '#e9d5a5', flat, 'paint')
    }
    for (const side of [-1, 1])
      k.box(side * (width * .5 + .05), 1.19, .26, .10, 2.40, .55, wood, flat, 'wood')
  } else if (v.id === 'service-hall') {
    k.box(0, 2.29, .28, width + .19, .09, .78, '#6e5744', [-.08, 0, 0], 'wood')
    for (let i = -4; i <= 4; i++) {
      k.box(i * width / 9, 2.34, .26, .041, .044, .73, brass, [-.08, 0, 0], 'metal')
      k.box(i * width / 9, 2.24, .65, .10, .17, .06, '#9f654d', flat, 'paint')
    }
  } else if (v.id === 'design-house') {
    for (const side of [-1, 1]) for (let i = 0; i < 5; i++) {
      const x = side * (width / 2 - .19 - i * .19)
      k.box(x, 1.75, .23, .08, 2.48, .35, i % 2 ? '#64736a' : '#a69d85', [0, side * .22, 0], 'metal')
    }
  } else if (v.id === 'client-studios') {
    for (const side of [-1, 1]) {
      k.box(side * width * .29, 2.54, .25, width * .35, .064, .37, '#9e756c', [-.17, 0, 0], 'paint')
      k.box(side * width * .29, .87, .16, width * .35, .065, .23, trim, flat, 'quarry')
    }
  } else {
    for (const side of [-1, 1]) {
      for (let i = 0; i < 4; i++)
        k.box(side * (width / 2 - .21), 1.21 + i * .31, .16, .34, .10, .12, '#728e9a', flat, 'metal')
      k.box(side * (width / 2 - .18), 2.56, .20, .13, .35, .13, brass, flat, 'metal')
    }
  }
}

function backdrop(k: VenueKit, venue: Venue, x: number, z: number, accent: string) {
  const gallery = venue.id === 'gallery-court'
  const height = gallery ? 2.23 : 2.48
  k.box(x, height*.50, z-.29, gallery ? 1.73 : 1.91, height, .082, accent, flat, 'plaster')
  for (const side of [-1,1]) {
    const edge = x+side*(gallery ? .866 : .954)
    k.box(edge,height*.5,z-.27,.035,height,.074,trim,flat,'wood')
  }
  const beam = gallery ? 2.38 : 2.40
  k.box(x,beam,z+.01,.69,.056,.098,brass,flat,'metal')
  k.box(x,beam-.033,z+.012,.57,.016,.067,'#f7d9a0',flat,'lamp')
  k.box(x,.047,z+.58,1.72,.017,1.26,'#8a7962',flat,'plaster')
  for (const side of [-1,1])
    k.box(x+side*.812,.057,z+.58,.014,.005,1.14,trim,flat,'metal')
}

export function buildProjectRoom(k: VenueKit, venue: Venue) {
  const projects = exhibitsIn(venue.id)
  const stations = projectInstallations.filter(({ station }) => station.venueId === venue.id)
  facade(k, venue)
  for (const [index, { station, mount }] of stations.entries()) {
    const [, , kind, accent] = projects[index]
    const project = findCatalogProject(station.id)!
    const [x, , z] = mount.centre
    const { metal, wood } = palettes[venue.id]
    const painting = kind === 'easel'
    const gallery = venue.id === 'gallery-court'
    const width = painting ? 1.39 : 1.48
    const height = painting ? .88 : gallery ? .67 : .72
    const centre = painting ? 1.664 : gallery ? 1.663 : 1.793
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
    const titleY = painting ? 2.286 : gallery ? 2.206 : 2.265
    const actualZ = painting ? face + .024 : z - .167
    k.box(x,titleY,actualZ-.018,1.54,.203,.042,metal,flat,'metal')
    k.stationPage([x,titleY,actualZ+.005],1.50,.178,flat,stations.length,false,station.id,(ctx,tile) => {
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
}
