import * as T from 'three'
import { displayFace, textFace } from '../type'
import { ExhibitWorkshop } from './exhibit-fixtures'
import type { Exhibit } from './exhibits'
import type { Venue } from './level'
import { storeyHeight } from './project-architecture'
import type { VenueKit } from './venue-kit'

const iron = '#303736'
const ivory = '#e7dcc4'
const brass = '#b49564'
const chrome = '#aab0ab'

function roomSign(f: ExhibitWorkshop, y: number, z: number, title: string, detail: string, color = iron) {
  for (const x of [-.48,.48]) f.rod([x,.053,z-.021],[x,y,z-.021],.017,color)
  f.box(0, y, z, 1.20, .36, .037, color, 'wood')
  f.kit.paint(...f.at(0, y, z + .021), 1.14, .31, (ctx, w, h) => {
    ctx.scale(w / 460, h / 124)
    ctx.fillStyle = color
    ctx.fillRect(0, 0, 460, 124)
    ctx.strokeStyle = '#bea67c'
    ctx.strokeRect(7, 7, 446, 110)
    ctx.textAlign = 'center'
    ctx.fillStyle = ivory
    ctx.font = displayFace(38)
    ctx.fillText(title, 230, 56, 420)
    ctx.font = textFace(20, 600)
    ctx.fillText(detail, 230, 91, 408)
  }, f.angles())
}

function pendant(f: ExhibitWorkshop, x: number, ceiling: number, color: string, y = 2.00) {
  f.tube(x, (ceiling + y) / 2, .22, .012, .012, ceiling - y, iron)
  f.tube(x, y, .22, .072, .151, .132, color, 'metal')
  f.tube(x, y - .069, .22, .125, .139, .020, ivory, 'lamp')
}

function café(f: ExhibitWorkshop, ceiling: number, wood: string) {
  f.box(0, .50, .24, 1.40, .97, .62, '#4c5041', 'wood')
  for (let n = -7; n <= 7; n++)
    f.box(n * .085, .49, .570, .044, .81, .033, '#9c7b53', 'wood')
  f.round(0, 1.00, .25, 1.47, .083, .70, .020, '#aeab91', 'quarry')
  f.solid(0, .25, 1.47, .70, 1.42)

  // Two-group espresso machine with a drip tray and visible portafilters.
  f.round(-.30, 1.207, .20, .65, .35, .35, .045, '#373d39', 'metal')
  f.box(-.30, 1.314, .381, .61, .095, .026, chrome, 'metal')
  f.box(-.30, 1.065, .404, .61, .028, .167, chrome, 'metal')
  for (const x of [-.47, -.23]) {
    f.tube(x, 1.255, .414, .049, .062, .050, chrome)
    f.rod([x, 1.242, .432], [x, 1.238, .502], .017, iron)
    f.tube(x, 1.104, .428, .043, .031, .063, ivory, 'quarry')
  }
  f.tube(.104, 1.180, .125, .087, .103, .274, iron)
  f.tube(.104, 1.358, .125, .071, .090, .128, '#7d7265', 'glass')

  // Countertop pastry vitrine, with an open rear for staff.
  f.box(.43, 1.067, .32, .445, .044, .36, wood, 'wood')
  for (const x of [.221, .639]) f.box(x, 1.176, .32, .014, .206, .36, chrome, 'metal')
  f.box(.43, 1.178, .493, .405, .187, .012, '#c4d0c7', 'glass')
  f.box(.43, 1.278, .322, .435, .014, .36, '#c4d0c7', 'glass')
  for (const x of [.325, .434, .543])
    f.round(x, 1.105, .340, .080, .042, .095, .018, '#b88045', 'quarry', [0, .33, 0])

  roomSign(f, 1.76, .098, 'Coffee & pastries', 'ESPRESSO  ·  FLAT WHITE  ·  BAKES', '#383e34')
  for (const x of [-.49, .49]) pendant(f, x, ceiling, '#a17b4d', 2.23)
}

function ovenArch(f: ExhibitWorkshop) {
  if (f.kit.hasBakedGeometry) return
  const arch = new T.Shape()
  arch.moveTo(-.56, 0)
  arch.lineTo(.56, 0)
  arch.lineTo(.56, .34)
  arch.quadraticCurveTo(.56, .79, 0, .79)
  arch.quadraticCurveTo(-.56, .79, -.56, .34)
  arch.closePath()
  const hole = new T.Path()
  hole.moveTo(-.38, .018)
  hole.lineTo(-.38, .29)
  hole.quadraticCurveTo(-.38, .58, 0, .59)
  hole.quadraticCurveTo(.38, .58, .38, .29)
  hole.lineTo(.38, .018)
  hole.closePath()
  arch.holes.push(hole)
  const masonry = new T.ExtrudeGeometry(arch, { depth: .15, bevelEnabled: false, curveSegments: 10 })
  f.kit.ge(masonry, '#a65e42', f.at(0, .94, .249), [1, 1, 1], f.angles(), 'quarry')
  masonry.dispose()
}

function pizzeria(f: ExhibitWorkshop, ceiling: number) {
  f.box(0, .478, .21, 1.27, .94, .69, '#ad8c64', 'quarry')
  f.box(0, .899, .25, 1.34, .093, .77, '#c2a480', 'quarry')
  f.box(0, 1.225, .189, 1.08, .614, .105, '#302623', 'plaster')
  f.box(0, 1.018, .254, .71, .138, .040, '#703c2d', 'quarry')
  f.box(0, 1.048, .286, .56, .030, .018, '#d88e53', 'lamp')
  for (const dx of [-.20, -.02, .16]) {
    f.box(dx, 1.079, .281, .087, .035, .048, '#bc633b', 'lamp', [0, 0, dx])
    f.rod([dx - .08, 1.068, .307], [dx + .07, 1.061, .262], .019, '#604133', 'wood')
  }
  ovenArch(f)
  f.box(.22, 1.59, .154, .41, .22, .171, '#875a45', 'quarry')
  f.tube(.31, (ceiling + 1.67) / 2, .134, .071, .087, ceiling - 1.67, '#4f5151')
  f.tube(-.26, .960, .502, .155, .157, .028, '#c2874d', 'quarry')
  f.tube(-.26, .977, .502, .133, .133, .011, '#dbb272', 'quarry')
  for (const [x, z] of [[-.31, .45], [-.19, .512], [-.28, .572]])
    f.tube(x, .985, z, .024, .024, .007, '#a95643', 'paint')
  f.rod([.30, .43, .567], [.54, 1.20, .599], .026, '#8b6546', 'wood')
  f.round(.556, 1.275, .602, .166, .207, .027, .011, chrome, 'metal', [0, 0, -.31])
  f.solid(0, .248, 1.35, .79, 1.72)
  roomSign(f, 1.97, .250, 'Forno a legna', 'MARGHERITA  ·  MARINARA', '#563b31')
}

function photoStudio(f: ExhibitWorkshop) {
  f.box(0, 1.05, .04, 1.36, 2.10, .04, '#abb6b3', 'paint')
  f.box(0, .027, .20, 1.36, .010, .57, '#abb6b3', 'paint')
  f.tube(0, .195, .005, .18, .18, 1.36, '#abb6b3', 'paint', [0, 0, Math.PI / 2])
  f.rod([-.62, .05, .19], [-.62, 1.96, .19], .017)
  f.rod([.62, .05, .19], [.62, 1.96, .19], .017)
  f.rod([-.62, 1.96, .19], [.62, 1.96, .19], .016)
  f.round(-.40, 1.52, .25, .36, .58, .16, .027, iron, 'metal', [-.13, .30, 0])
  f.round(-.38, 1.52, .327, .302, .519, .022, .010, '#f0e3cd', 'lamp', [-.13, .30, 0])
  f.rod([.28, .184, .39], [.28, 1.066, .39], .021)
  for (const [x, z] of [[.08, .55], [.48, .56], [.28, .16]])
    f.rod([x, .052, z], [.28, .71, .39], .018, iron)
  f.round(.28, 1.08, .39, .218, .13, .125, .013, '#252a2b', 'metal')
  f.tube(.28, 1.08, .305, .050, .055, .114, iron, 'metal', [Math.PI / 2, 0, 0])
  f.solid(0, .30, 1.23, .56, 1.81)
}

function paintingGallery(f: ExhibitWorkshop, ceiling: number, wood: string) {
  f.box(0, .99, .11, 1.30, 1.97, .087, '#cdbaa4', 'plaster')
  f.box(0, .06, .14, 1.31, .111, .104, wood, 'wood')
  f.box(0, 1.34, .177, .97, .79, .055, '#8f624c', 'wood')
  f.box(0, 1.34, .209, .88, .70, .016, '#ebddc7', 'paint')
  f.kit.paint(...f.at(0, 1.34, .225), .70, .54, (ctx,w,h) => {
    ctx.scale(w/360,h/280)
    ctx.fillStyle = '#c5af94'
    ctx.fillRect(0,0,360,280)
    for (const [color, points] of [
      ['#646c69', [[0,151],[88,49],[185,158],[275,85],[360,150],[360,280],[0,280]]],
      ['#a06857', [[0,212],[136,143],[195,184],[302,127],[360,156],[360,280],[0,280]]],
      ['#3a5150', [[0,255],[95,199],[240,245],[360,175],[360,280],[0,280]]],
    ] as const) {
      ctx.fillStyle = color
      ctx.beginPath()
      for (const [x,y] of points) ctx.lineTo(x,y)
      ctx.fill()
    }
  }, f.angles())
  f.box(-.33, .813, .169, .28, .090, .020, ivory, 'paint')
  f.box(.41, .26, .436, .392, .51, .398, '#e0d0b6', 'plaster')
  f.round(.41, .532, .436, .246, .027, .233, .008, wood, 'wood')
  f.solid(.41, .436, .40, .41, .56)
  f.solid(0, .12, 1.31, .11, 1.98)
  pendant(f, -.40, ceiling, '#584c3b', 2.22)
}

function façadeSamples(f: ExhibitWorkshop) {
  f.box(0, .109, .26, 1.32, .21, .61, '#b7b1a2', 'quarry')
  f.box(0, 1.005, .11, 1.25, 1.64, .17, '#9b9690', 'quarry')
  f.box(.155, 1.007, .244, .81, 1.57, .104, '#ad935b', 'plaster')
  for (const n of [-1, 0, 1]) {
    f.box(.077+n*.270, 1.008, .321, .036, 1.592, .080, chrome, 'metal')
    for (const y of [.43, .81, 1.2, 1.59])
      f.box(.077+n*.270, y, .302, .123, .043, .034, iron, 'metal')
  }
  for (const [n, tint] of ['#627875','#83938b','#b3a989'].entries())
    f.box(.404, 1.523-n*.506, .403, .303, .485, .094, tint, 'metal')
  f.solid(0, .26, 1.32, .61, 1.83)
  roomSign(f, 2.06, .145, 'Façade cutaway', 'INSULATION  /  RAILS  /  CLADDING')
}

function engineeringBench(f: ExhibitWorkshop) {
  f.desk(1.26, '#8c7559', .83)
  f.box(0, 1.42, .075, 1.20, 1.153, .046, '#525f5d', 'metal')
  const fasteners = [-.47, -.30, -.13, .04, .21, .38]
  for (const x of fasteners) for (const y of [1.18, 1.39, 1.60])
    f.tube(x, y, .101, .017, .017, .009, '#949d8f', 'metal', [Math.PI/2,0,0])
  for (const [x, y, tilt] of [[-.37, 1.46, -.27], [-.18, 1.35, .13], [.094, 1.29, -.19]]) {
    f.box(x, y, .143, .043, .325, .035, chrome, 'metal', [0,0,tilt])
    f.box(x-.035, y+.137, .146, .098, .053, .036, chrome, 'metal', [0,0,tilt])
  }
  f.round(.39, 1.011, .316, .33, .27, .36, .021, '#858e91', 'metal')
  f.box(.39, 1.062, .506, .245, .107, .025, '#284146')
  for (const x of [.342, .432]) f.tube(x, 1.017, .524, .022, .022, .012, '#d5ba67', 'lamp', [Math.PI/2,0,0])
}

function filingStation(f: ExhibitWorkshop, digital: boolean, wood: string) {
  if (digital) {
    f.box(0, .459, .25, 1.28, .89, .60, '#43566a', 'metal')
    f.round(0, .935, .25, 1.33, .061, .66, .016, '#9eaeb0', 'quarry')
    f.solid(0, .25, 1.33, .66, 1.30)
    f.round(-.28, 1.044, .28, .57, .175, .400, .026, '#353f49', 'metal')
    f.box(-.28, 1.144, .32, .49, .023, .31, '#b2c2c1', 'glass')
    for (const offset of [0, .020, .039])
      f.box(.355, .974+offset, .290, .33, .013, .24, ivory)
    f.box(-.28, 1.08, .492, .34, .017, .010, '#95c7b8', 'lamp')
    roomSign(f,1.61,.12,'Document intake','SCAN  •  RECORD  •  VERIFY','#3e4f61')
  } else {
    f.box(0, 1.02, .154, 1.20, 2.03, .314, wood, 'wood')
    for (const y of [.51, .94, 1.37, 1.80]) {
      f.box(0, y, .319, 1.14, .391, .046, '#627365', 'wood')
      f.box(0, y+.084, .350, .223, .048, .019, brass, 'metal')
      f.box(0, y+.084, .363, .168, .028, .009, ivory)
      for (const x of [-.19,.19]) f.box(x,y-.037,.360,.059,.027,.035, brass, 'metal')
    }
    f.solid(0,.17,1.22,.37,2.03)
    roomSign(f,2.19,.180,'Publications','RESEARCH  /  FINANCE  /  ANALYSIS','#415448')
  }
}

function barberStation(f: ExhibitWorkshop, accent: string) {
  f.box(0, 1.14, .088, 1.26, 2.15, .071, '#47514c', 'wood')
  f.round(0, 1.508, .159, .84, .89, .057, .038, brass, 'metal')
  f.round(0, 1.508, .191, .737, .786, .021, .023, '#87968e', 'metal')
  for (const x of [-.507,.507]) f.box(x, 1.51, .174, .025, .75, .028, '#dcc496', 'lamp')
  f.box(0, .821, .233, 1.24, .050, .32, '#a6896d', 'wood')
  f.solid(0, .23, 1.24, .32, .86)
  f.tube(0, .092, .525, .163, .201, .066, iron)
  f.tube(0, .32, .525, .068, .102, .427, chrome)
  f.round(0, .582, .509, .55, .142, .45, .034, '#514342')
  f.round(0, .836, .358, .53, .429, .123, .037, accent, 'paint', [-.22,0,0])
  for (const x of [-.30,.30]) {
    f.rod([x,.590,.414],[x,.698,.589],.023)
    f.round(x,.712,.512,.082,.049,.247,.018,'#3e3b37')
  }
  f.solid(0,.52,.66,.52,1.05)
}

function wellnessWaiting(f: ExhibitWorkshop, wood: string) {
  for (let n = -7; n <= 7; n++)
    f.box(n*.086, 1.065, .052, .034, 2.088, .093, wood, 'wood')
  f.round(0, .405, .302, 1.20, .172, .53, .043, '#b99d9d')
  f.round(0, .648, .118, 1.20, .47, .13, .042, '#a88687')
  for (const x of [-.46,.46]) f.box(x, .161, .35, .079, .313, .426, wood, 'wood')
  f.solid(0,.31,1.20,.55,.91)
  roomSign(f,1.806,.132,'Waiting area','RECEPTION  &  APPOINTMENTS','#785e6b')
}

function boutique(f: ExhibitWorkshop) {
  f.rod([-.60, 1.71, .284], [.60, 1.71, .284], .024, brass)
  for (const x of [-.57,.57]) f.rod([x,.056,.284],[x,1.71,.284],.024,iron)
  for (const [i,tone] of ['#ba9180','#626e68','#b9a879','#82766f','#ac8e89'].entries()) {
    const x=(i-2)*.196
    f.rod([x,1.716,.286],[x,1.62,.322],.012, brass)
    f.round(x,1.30,.362,.163,.60,.086,.022,tone,'paint',[0,.26,0])
    for (const side of [-1,1])
      f.round(x+side*.092,1.463,.354,.073,.202,.088,.018,tone,'paint',[0,.26,side*.31])
  }
  f.box(0,.146,.292,1.24,.29,.52,'#a98066', 'wood')
  f.solid(0,.29,1.24,.52,1.75)
  roomSign(f,2.01,.18,'Secondhand','JACKETS  /  KNITS  /  BASICS','#6b5051')
}

function researchDesk(f: ExhibitWorkshop, wood: string) {
  f.desk(1.30, wood, .84)
  for (const x of [-.306,.306]) {
    const monitor = f.monitor(x, .875, .55, true)
    const { y, z } = monitor
    for (const line of [-.075,0,.075]) f.box(x,y+line,z,.44,.005,.009,'#547278','metal')
    const ticks = x < 0 ? [-.061,-.037,-.053,.012,.028,.055,.040] : [.019,-.030,-.064,.002,.039,.029,.066]
    for (let i=1;i<ticks.length;i++)
      f.rod([x+(i-4)*.063,y+ticks[i-1],z+.012],[x+(i-3)*.063,y+ticks[i],z+.012],.007,x<0?'#9acbb9':'#d4b887','lamp')
  }
  f.keyboard(-.21,.887,.41)
  roomSign(f,1.75,.104,'Market research','ACTIVITY  /  BEHAVIOR  /  FLOWS','#415365')
}

function hospitalityLab(f: ExhibitWorkshop, wood: string) {
  f.desk(1.28, wood, .86)
  f.box(0, 1.429, .045, 1.23, 1.12, .043, '#4b564c', 'metal')
  const terminal = f.monitor(-.29,.905,.54)
  for (const x of [-.12, 0, .12]) for (const y of [-.059,.059])
    f.box(terminal.x+x, terminal.y+y, terminal.z+.012,.094,.077,.011,y>0?'#72927b':'#b5a779')
  f.round(.395,.956,.334,.307,.13,.25,.022,'#6e7770','metal')
  f.box(.395,1.028,.32,.18,.015,.023,iron)
  f.box(.395,1.024,.407,.151,.015,.142,ivory,'paint',[.26,0,0])
  roomSign(f,1.74,.108,'Service test bench','ORDERS  /  TICKETS  /  CHECKOUT','#435545')
}

/** Service fixtures occupy the window bay on the side opposite the entrance. */
export function stageServiceRoom(k: VenueKit, venue: Venue, exhibit: Exhibit, side: number) {
  const [half, , front] = venue.footprint
  const ceiling = storeyHeight(venue.height)
  const f = new ExhibitWorkshop(k, side * (half - .94), front - 1.09, -side * 1.04)
  switch (exhibit.kind) {
    case 'counter': return café(f, ceiling, exhibit.wood)
    case 'table': return pizzeria(f, ceiling)
    case 'lightbox': return photoStudio(f)
    case 'easel': return paintingGallery(f, ceiling, exhibit.wood)
    case 'facade': return façadeSamples(f)
    case 'workbench': return engineeringBench(f)
    case 'verification': return filingStation(f, true, exhibit.wood)
    case 'ledger': return filingStation(f, false, exhibit.wood)
    case 'chair': return barberStation(f, exhibit.accent)
    case 'reception': return wellnessWaiting(f, exhibit.wood)
    case 'rack': return boutique(f)
    case 'chart': return researchDesk(f, exhibit.wood)
    case 'terminal': return hospitalityLab(f, exhibit.wood)
  }
}
