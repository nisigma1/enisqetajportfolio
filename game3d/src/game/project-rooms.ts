import { findCatalogProject } from '../portfolio-projects'
import { displayFace, textFace } from '../type'
import { exhibitsIn, type Exhibit } from './exhibits'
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

function artifact(k: VenueKit, x: number, z: number, kind: Exhibit[2], accent: string) {
  const box = (dx: number, y: number, dz: number, w: number, h: number, d: number, color = accent, yaw = 0) =>
    k.box(x + dx, y, z + dz, w, h, d, color, [0, yaw, 0], 'paint')
  const rod = (a: V3, b: V3, radius: number, color = brass) =>
    k.rod([x + a[0], a[1], z + a[2]], [x + b[0], b[1], z + b[2]], radius, color, 'metal', 8)
  if (kind === 'terminal' || kind === 'counter' || kind === 'chart') {
    box(-.33, .98, .28, .45, .055, .23, dark)
    box(-.33, 1.09, .24, .073, .23, .073, brass)
    box(-.33, 1.24, .20, .58, .31, .07, dark)
    box(-.33, 1.24, .244, .53, .26, .014, '#435953')
    if (kind === 'chart') {
      const points = [[-.56,1.19],[-.47,1.25],[-.37,1.21],[-.27,1.29],[-.19,1.26],[-.10,1.32]] as const
      points.slice(1).forEach((p,i) => rod([points[i][0],points[i][1],.253], [p[0],p[1],.253], .011, '#b8ddc0'))
    } else {
      for (const column of [-.48,-.35,-.22])
        for (const row of [1.19,1.26]) box(column, row, .254, .10, .045, .01, trim)
    }
    box(.34, 1.005, .27, .26, .095, .20, kind === 'counter' ? '#cfad7b' : dark)
    box(.34, 1.058, .26, .20, .014, .13, '#e1d8bf')
  } else if (kind === 'table') {
    for (const side of [-1, 1]) {
      k.cylinder(x + side * .36, .972, z + .29, .112, .112, .015, '#eee5cd', 22, 'paint')
      box(side * .22, .984, .30, .014, .02, .16, brass)
      k.cylinder(x + side * .51, 1.032, z + .23, .044, .032, .145, '#a1bdb7', 12, 'glass')
    }
    box(0, 1.07, .21, .15, .24, .03, trim)
  } else if (kind === 'lightbox' || kind === 'easel') {
    const legs = kind === 'easel' ? [-.39, .39] : [-.33, .33]
    for (const side of legs) rod([side,.93,.31], [side*.77,1.55,.05], .031, accent)
    if (kind === 'lightbox') {
      box(-.44, 1.025, .24, .25, .13, .13, dark)
      k.cylinder(x - .44, 1.025, z + .33, .069, .069, .09, brass, 14, 'metal', [Math.PI / 2, 0, 0])
      box(.37, 1.02, .24, .31, .11, .14, '#d7c29b')
    } else {
      box(.43, .985, .24, .33, .074, .23, '#be9b73')
      for (const n of [-1, 0, 1]) rod([.37+n*.093,1.025,.17],[.42+n*.093,1.072,.33],.013,n ? '#9c5449' : '#ded2b0')
    }
  } else if (kind === 'facade') {
    for (const i of [-2,-1,0,1,2])
      box(i*.22, 1.17, .26, .203, .42 - Math.abs(i)*.047, .085, i % 2 ? '#b3aa93' : '#788584', i * -.12)
  } else if (kind === 'workbench' || kind === 'ledger') {
    box(-.26, .993, .25, .51, .09, .28, kind === 'ledger' ? '#cbb99a' : '#5a7368')
    for (let i = 0; i < 4; i++)
      box(-.26, 1.047, .16 + i*.06, .37, .009, .019, kind === 'ledger' ? '#787f6e' : brass)
    if (kind === 'workbench') {
      k.cylinder(x + .36, 1.06, z + .25, .107, .107, .24, '#8e9894', 12, 'metal', [Math.PI / 2, 0, 0])
      rod([.34,1.06,.31],[.34,1.06,.49],.027)
    } else box(.34, 1.021, .23, .22, .115, .16, dark, -.19)
  } else if (kind === 'chair' || kind === 'reception') {
    if (kind === 'chair') {
      box(-.35, 1.028, .31, .34, .12, .31, dark)
      box(-.35, 1.18, .17, .34, .34, .10, dark)
      for (const side of [-1,1]) rod([-.35+side*.20,1.04,.37],[-.35+side*.20,1.22,.23],.027)
      for (const dx of [.24,.39,.5]) box(dx, 1.012, .25, .061, .15, .065, trim)
    } else {
      box(-.36, 1.10, .23, .40, .24, .08, trim)
      box(-.36, 1.11, .28, .32, .12, .02, accent)
      box(.22, 1.015, .24, .39, .13, .23, '#ded3c2')
      box(.48, 1.035, .19, .11, .16, .11, brass)
    }
  } else {
    rod([-.61,.92,.29],[-.61,1.49,.29],.025)
    rod([.61,.92,.29],[.61,1.49,.29],.025)
    rod([-.63,1.47,.29],[.63,1.47,.29],.025)
    const cloth = ['#b58379','#e2cfad','#829384','#707883']
    cloth.forEach((color, i) => {
      const dx = -.43 + i*.28
      rod([dx,1.47,.29],[dx,1.38,.29],.012)
      box(dx, 1.19 - i*.012, .31, .21, .39+i*.024, .046, color, (i - 1.5)*.13)
    })
  }
}

export function buildProjectRoom(k: VenueKit, venue: Venue) {
  const exhibits = exhibitsIn(venue.id)
  const stations = projectInstallations.filter(({ station }) => station.venueId === venue.id)
  facade(k, venue)
  for (const [index, { station, mount }] of stations.entries()) {
    const [, label, kind, accent] = exhibits[index]
    const project = findCatalogProject(station.id)!
    const [x, , z] = mount.centre
    const metal = palettes[venue.id].metal
    k.box(x, .46, z + .24, 1.45, .89, .54, metal, flat, 'wood')
    k.box(x, .89, z + .25, 1.54, .082, .64, palettes[venue.id].wood, flat, 'wood')
    k.box(x, .075, z + .24, 1.49, .098, .59, trim, flat, 'quarry')
    k.collider(x, z + .25, 1.54, .64, 0, .96)
    k.box(x, 1.84, z - .012, 1.52, .84, .10, metal, flat, 'wood')
    if (project.image) k.picture(x, 1.84, z + .044, 1.42, .76, project.image, true)
    else k.paint(x, 1.84, z + .044, 1.42, .76, (ctx, w, h) => {
      ctx.fillStyle = '#253844'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#d7e6d8'
      ctx.font = textFace(42, 600)
      ctx.fillText('NISIGMA ONCHAIN', w*.11, h*.49)
      ctx.font = textFace(25)
      ctx.fillText('OPEN RESEARCH DASHBOARD', w*.11, h*.80)
    })
    artifact(k, x, z, kind, accent)
    k.box(x, .68, z + .521, 1.35, .29, .068, dark, flat, 'metal')
    k.stationPage([x, .68, z + .56], 1.26, .238, flat, stations.length, false, station.id, (ctx, tile) => {
      ctx.scale(tile / 640, tile / 121)
      ctx.fillStyle = '#efe2c8'
      ctx.fillRect(0, 0, 640, 121)
      ctx.fillStyle = accent
      ctx.fillRect(0, 0, 9, 121)
      ctx.fillStyle = '#2a3431'
      ctx.font = displayFace(46)
      ctx.fillText(project.name, 27, 58, 607)
      ctx.font = textFace(25, 600)
      ctx.fillText(label, 28, 94, 588)
    })
  }
}
