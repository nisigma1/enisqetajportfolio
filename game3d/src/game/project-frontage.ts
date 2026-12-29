import * as T from 'three'
import { displayFace, textFace } from '../type'
import { houseColumns, houseDoorHeight, type DoorOpening } from './houses'
import type { Exhibit } from './exhibits'
import type { Venue } from './level'
import { architecture, displayBays, storeyHeight, type Architecture } from './project-architecture'
import type { V3, VenueKit } from './venue-kit'
import { buildWordmark } from './project-wordmarks'
import { putWindowPoster } from './window-posters'

type Bay = ReturnType<typeof displayBays>[number]
const flat: V3 = [0, 0, 0]

function archPane(k: VenueKit, x: number, z: number, w: number, low: number, high: number, style: Architecture) {
  const r = w / 2, spring = high - Math.min(.32, r * .49)
  if (k.hasBakedGeometry) return spring
  const arch = new T.Shape()
  arch.moveTo(-r, low)
  arch.lineTo(r, low)
  arch.lineTo(r, spring)
  arch.quadraticCurveTo(r * .70, high, 0, high)
  arch.quadraticCurveTo(-r * .70, high, -r, spring)
  arch.closePath()
  const glass = new T.ExtrudeGeometry(arch, { depth: .028, bevelEnabled: false, curveSegments: 7 })
  k.ge(glass, '#aec2bc', [x, 0, z], [1, 1, 1], flat, 'glass')
  glass.dispose()

  for (const side of [-1, 1]) {
    const corner = new T.Shape()
    corner.moveTo(0, high)
    corner.lineTo(side * r, high)
    corner.lineTo(side * r, spring)
    corner.quadraticCurveTo(side * r * .70, high, 0, high)
    corner.closePath()
    const masonry = new T.ExtrudeGeometry(corner, { depth: .115, bevelEnabled: false, curveSegments: 7 })
    k.ge(masonry, style.wall, [x, 0, z - .048], [1, 1, 1], flat, style.surface)
    masonry.dispose()
    const rim = new T.QuadraticBezierCurve3(
      new T.Vector3(x,high,z+.075), new T.Vector3(x+side*r*.70,high,z+.075),
      new T.Vector3(x+side*r,spring,z+.075),
    ).getPoints(6)
    for (let i=1;i<rim.length;i++) k.rod(rim[i-1].toArray(),rim[i].toArray(),.032,style.trim,style.surface,7)
  }
  return spring
}

function windowBay(k: VenueKit, bay: Bay, face: number, storey: number, style: Architecture) {
  const { centre: x, windowWidth: width, bottom: low, top: high } = bay
  const jamb = (bay.span - width) / 2, h = high - low
  for (const side of [-1, 1])
    k.box(x+side*(width+jamb)/2,storey/2,face-.108,jamb,storey,.253,style.wall,flat,style.surface)
  k.box(x,low/2,face-.108,width,low,.253,style.panel,flat,style.surface)
  k.box(x,(high+storey)/2,face-.108,width,storey-high,.253,style.wall,flat,style.surface)
  const pane = face-.103
  const spring = style.window === 'arch' ? archPane(k,x,pane,width-.064,low+.028,high-.035,style) : high
  if (style.window !== 'arch') {
    k.box(x,(low+high)/2,pane,width-.064,h-.056,.034,'#b8c7c2',flat,'glass')
    k.box(x,high,face+.013,width+.10,.072,.167,style.trim,flat,style.frameSurface)
  }
  k.box(x,low-.025,face+.053,width+.135,.079,.293,style.trim,flat,style.surface)
  k.box(x,low-.067,face+.114,width+.067,.027,.157,style.panel,flat,style.surface)
  for (const side of [-1,1])
    k.box(x+side*(width/2-.028),(low+spring)/2,face+.015,.070,spring-low,.124,style.frame,flat,style.frameSurface)
  for (let i=1;i<style.lights;i++)
    k.box(x+width*(i/style.lights-.5),(low+spring)/2,face-.013,.033,spring-low,.083,style.frame,flat,style.frameSurface)
  if (style.lights > 1)
    k.box(x,Math.min(spring-.08,low+h*.71),face-.013,width-.09,.041,.084,style.frame,flat,style.frameSurface)
  if (style.window === 'frosted') {
    // These offset timber slats screen the seating while keeping the clerestory open.
    for (let i=1;i<10;i++)
      k.box(x+width*(i/10-.5),low+h*.30,face-.174,.078,h*.61,.041,style.trim,[0,.23,0],'wood')
    k.box(x,low+h*.59,face-.175,width-.08,.035,.056,style.frame,flat,'wood')
  }
}

function canopy(k: VenueKit, centre: number, width: number, y: number, z: number,
  depth: number, colors: readonly string[], fabric: boolean) {
  const segments=fabric ? Math.max(5,Math.round(width/.22)) : 1
  for (let i=0;i<segments;i++) {
    const x=centre+(i+.5-segments/2)*width/segments, tint=colors[i%colors.length]
    k.box(x,y,z+depth*.48,width/segments-.003,.037,depth,tint,[.225,0,0],fabric?'paint':'metal')
    k.box(x,y-depth*.121-.043,z+depth*.966,width/segments-.003,.089,.024,tint,flat,fabric?'paint':'metal')
  }
  for (const dx of [-.39,.39]) {
    const x=centre+dx*width
    k.rod([x,y+.06,z+.012],[x,y-depth*.11,z+depth*.94],.016,'#655b48','metal')
  }
}

function serviceSign(k: VenueKit, x: number, y: number, z: number, width: number, height: number,
  text: string, background: string, trim: string, display = false) {
  k.box(x, y, z-.028, width+.055, height+.050, .095, trim, flat, 'metal')
  k.box(x, y, z+.021, width+.017, height+.016, .025, background, flat, 'wood')
  k.paint(x, y, z+.037, width, height, (ctx, w, h) => {
    ctx.scale(w/512, h/112)
    ctx.fillStyle = background
    ctx.fillRect(0,0,512,112)
    ctx.strokeStyle = trim
    ctx.lineWidth = 2.4
    ctx.strokeRect(9,8,494,96)
    ctx.fillStyle = '#fae8c6'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = display ? displayFace(62) : textFace(49, 600)
    ctx.fillText(text,256,58,455)
  })
}

type FrontTreatment = { name: string; panel: string; trim: string; panelHeight: number }
const serviceFronts: Record<Exhibit['kind'], FrontTreatment> = {
  counter: {name:'COFFEE BAR',panel:'#354239',trim:'#bf9155',panelHeight:.16},
  table: {name:'PIZZERIA',panel:'#653b32',trim:'#dcc196',panelHeight:.18},
  lightbox: {name:'PORTRAIT STUDIO',panel:'#3d5553',trim:'#c4d4cb',panelHeight:.15},
  easel: {name:'PAINTING GALLERY',panel:'#694e49',trim:'#b59372',panelHeight:.14},
  facade: {name:'MATERIAL SHOWROOM',panel:'#3c5146',trim:'#a8afa1',panelHeight:.16},
  workbench: {name:'ENGINEERING WORKSHOP',panel:'#414c51',trim:'#c1a472',panelHeight:.17},
  verification: {name:'DOCUMENT LAB',panel:'#3a4e61',trim:'#9cb8bd',panelHeight:.16},
  ledger: {name:'FINANCE OFFICE',panel:'#475848',trim:'#c0a377',panelHeight:.14},
  chair: {name:'BARBERSHOP',panel:'#283b3e',trim:'#bc9867',panelHeight:.14},
  reception: {name:'APPOINTMENTS',panel:'#6f5665',trim:'#cab3a6',panelHeight:.15},
  rack: {name:'SECONDHAND FASHION',panel:'#6b5051',trim:'#d3af96',panelHeight:.14},
  chart: {name:'MARKET RESEARCH',panel:'#2d4055',trim:'#99b6bf',panelHeight:.16},
  terminal: {name:'POINT-OF-SALE DEMOS',panel:'#405147',trim:'#a9ab76',panelHeight:.16},
}

function serviceFront(k: VenueKit, project: Exhibit, style: Architecture, display: Bay[],
  front: number, centre: number, doorWidth: number) {
  const spec = serviceFronts[project.kind]
  const hospitality = project.kind === 'counter' || project.kind === 'table'
  serviceSign(k, centre, 2.422, front + (hospitality ? .234 : .145), doorWidth-.099,
    spec.panelHeight, spec.name, spec.panel, spec.trim)
  for (const bay of display) {
    const x = bay.centre, w = bay.windowWidth
    switch (project.kind) {
      case 'counter':
        // Timber shopfront with an enamel-green apron and a broad canvas valance.
        canopy(k,x,w+.15,bay.top+.183,front+.023,.48,['#415348','#617160'],true)
        for (const side of [-1,1])
          k.box(x+side*(w/2+.044),1.07,front+.093,.13,2.02,.103,'#415247',flat,'wood')
        k.box(x,bay.bottom-.095,front+.213,w+.146,.069,.18,'#9d7350',flat,'wood')
        break
      case 'table':
        // Brick piers and terracotta sill identify the pizzeria from down the street.
        for (const side of [-1,1]) for (let n=0;n<10;n++)
          k.box(x+side*(w/2+.035+(n%2)*.014),.17+n*.167,front+.097,
            .105,.151,.115,n%2?'#a3614c':'#93604f',flat,'quarry')
        k.box(x,bay.bottom-.013,front+.172,w+.155,.067,.156,'#b57756',flat,'quarry')
        break
      case 'lightbox':
        for (const side of [-1,1])
          k.box(x+side*(w/2-.075),(bay.top+bay.bottom)/2,front+.096,.067,
            bay.top-bay.bottom-.14,.034,'#d3d9ca',flat,'paint')
        break
      case 'easel':
        k.box(x,bay.top+.089,front+.098,w+.236,.107,.146,'#c0a892',flat,'quarry')
        k.box(x,bay.bottom*.51,front+.082,w-.11,bay.bottom*.62,.046,'#886a58',flat,'wood')
        break
      case 'facade':
        k.box(x,bay.bottom-.088,front+.137,w+.139,.063,.187,'#8a978a',flat,'metal')
        break
      case 'workbench':
        k.box(x,bay.bottom*.42,front+.071,w+.091,bay.bottom*.42,.043,'#707c7b',flat,'metal')
        k.box(x,bay.bottom*.66,front+.105,w-.11,.036,.026,spec.trim,flat,'metal')
        break
      case 'verification':
        k.box(x,bay.bottom-.074,front+.096,w+.15,.069,.157,'#657889',flat,'metal')
        break
      case 'ledger':
        for (const side of [-1,1])
          k.box(x+side*(w/2+.019),(bay.top+.06)/2,front+.087,.077,bay.top+.06,.104,'#7d7764',flat,'quarry')
        break
      case 'chair':
        k.box(x,bay.top+.081,front+.09,w+.14,.106,.157,style.frame,flat,'wood')
        k.box(x,bay.bottom*.54,front+.053,w-.052,bay.bottom*.58,.051,'#536662',flat,'wood')
        break
      case 'reception':
        k.box(x,bay.bottom-.073,front+.096,w+.17,.065,.161,'#b49c8d',flat,'wood')
        break
      case 'rack':
        k.box(x,bay.bottom*.51,front+.066,w-.071,bay.bottom*.55,.061,'#876060',flat,'wood')
        break
      case 'chart':
        for (const side of [-1,1])
          k.box(x+side*(w/2+.017),(bay.top+bay.bottom)*.5,front+.121,.063,
            bay.top-bay.bottom+.052,.108,'#405369',flat,'metal')
        break
      case 'terminal':
        k.box(x,bay.top+.062,front+.086,w+.114,.091,.15,'#68725e',flat,'metal')
        break
    }
  }
}

export function buildProjectFrontage(k: VenueKit, venue: Venue, project: Exhibit, door: DoorOpening) {
  const [half,,front] = venue.footprint
  const storey = storeyHeight(venue.height), style = architecture[project.kind]
  const total = half*2, columns = houseColumns(total)
  const bays = displayBays(total,columns,project.house%columns,style,storey)
  const centre = door.centre, halfDoor = door.width/2, trim=style.trim
  const signY = 2.80
  const projection = project.house % 4 === 1 && signY + .27 > storey
  const mount = projection && signY - .27 < storey
  const paneZ = front + (projection ? .26 : .055)
  const signWidth = Math.min(total - .72, 3.80)
  const signX = T.MathUtils.clamp(centre, -half + signWidth/2 + .32, half - signWidth/2 - .32)
  const display = bays.filter(bay=>!bay.entry)
  const posterBay = display.at(-1)
  if (posterBay) putWindowPoster(k, project, posterBay.centre, front-.169, posterBay.bottom, posterBay.windowWidth)

  for (const bay of bays) {
    if (!bay.entry) { windowBay(k,bay,front,storey,style); continue }
    const pad = (bay.span - door.width) / 2
    for (const side of [-1,1]) {
      k.box(centre+side*(halfDoor+pad/2),storey/2,front-.109,pad,storey,.247,style.wall,flat,style.surface)
      k.box(centre+side*(halfDoor+.055),houseDoorHeight*.5,front+.023,.108,houseDoorHeight,.206,style.frame,flat,style.frameSurface)
      k.box(centre+side*(halfDoor+.122),.139,front+.146,.099,.256,.114,trim,flat,style.surface)
      k.box(centre+side*(halfDoor+.099),1.934,front+.149,.044,.145,.043,trim,flat,'metal')
    }
    const cap = storey-houseDoorHeight
    k.box(centre,houseDoorHeight+cap/2,front-.109,door.width,cap,.247,style.wall,flat,style.surface)
    k.box(centre,houseDoorHeight+.018,front+.029,door.width+.24,.088,.205,style.frame,flat,style.frameSurface)
    k.box(centre,.023,front+.032,door.width-.077,.013,.223,trim,flat,style.surface)
  }

  if (project.kind === 'terminal') {
    serviceSign(k, signX, signY, paneZ + .083, Math.min(signWidth,3.36), .399,
      venue.place, '#394b43', '#baab78', true)
  } else {
    buildWordmark(k,project.id,signX,signY,paneZ,signWidth,.53,mount)
  }
  serviceFront(k,project,style,display,front,centre,door.width)

  switch (project.kind) {
    case 'terminal':
      canopy(k,centre,Math.min(total-.20,2.08),2.32,front+.014,.41,[style.frame],false)
      for (const bay of display) for(let i=1;i<5;i++)
        k.box(bay.centre+bay.windowWidth*(i/5-.5),bay.bottom/2,front+.041,.026,bay.bottom-.12,.017,trim,flat,'metal')
      break
    case 'counter':
      canopy(k,centre,door.width+.31,2.36,front+.012,.55,['#415348','#617160'],true)
      for (const bay of display) {
        k.box(bay.centre,.306,front+.037,bay.windowWidth-.13,.402,.050,style.frame,flat,'wood')
        for (const side of [-1,1])
          k.box(bay.centre+side*bay.windowWidth*.235,.306,front+.068,bay.windowWidth*.40,.310,.022,style.panel,flat,'wood')
      }
      for (const side of [-1,1]) {
        const x=centre+side*(halfDoor+.178)
        k.cylinder(x,1.84,front+.229,.037,.079,.181,trim,12,'metal')
        k.cylinder(x,1.802,front+.229,.062,.062,.095,'#e4bc83',12,'lamp')
      }
      break
    case 'table':
      canopy(k,centre,door.width+.33,2.36,front+.012,.52,['#823e32','#ded0ad'],true)
      for (const bay of display) {
        canopy(k,bay.centre,bay.windowWidth+.095,bay.top+.133,front,.48,['#823e32','#ded0ad'],true)
        k.box(bay.centre,bay.bottom-.128,front+.221,bay.windowWidth*.68,.184,.29,'#9d6652',flat,'quarry')
        for (let n=0;n<5;n++)
          k.ball(bay.centre+(n-2)*bay.windowWidth*.118,bay.bottom-.015,front+.241,.121,n%2?'#667553':'#7d8a59',[1.08,.53,.73])
      }
      break
    case 'lightbox':
      for (const bay of display) {
        for (const side of [-1,1])
          k.box(bay.centre+side*bay.windowWidth*.439,(bay.top+bay.bottom)/2,front-.182,.122,bay.top-bay.bottom-.124,.044,'#d8cdbb',flat,'paint')
        k.box(bay.centre,bay.top+.049,front+.178,bay.windowWidth+.115,.077,.261,style.frame,flat,'metal')
      }
      break
    case 'easel':
      for (const bay of bays) for (const side of [-1,1]) {
        const x=bay.centre+side*(bay.span/2-.103)
        k.box(x,1.349,front+.066,.097,2.11,.107,trim,flat,'quarry')
        k.box(x,bay.top+.016,front+.117,.142,.095,.121,style.frame,flat,'metal')
      }
      break
    case 'facade':
      for (const bay of display) for (let j=0;j<5;j++) {
        const x=bay.centre+(j-2)*bay.windowWidth*.182
        k.box(x,(bay.top+bay.bottom)/2,front+.192,.041,bay.top-bay.bottom+.106,.237,j%2?'#666e65':'#a2a392',[0,.22,0],'metal')
        k.box(x,bay.bottom*.50,front+.053,bay.windowWidth*.175,bay.bottom-.049,.058,style.panel,flat,'metal')
      }
      break
    case 'workbench':
      for (const bay of display) {
        for (let i=1;i<6;i++) {
          const y=i*bay.bottom/6
          k.box(bay.centre,y,front+.029,bay.windowWidth,.011,.015,trim,flat,'quarry')
          for(const n of [-1,0,1])
            k.box(bay.centre+(n+(i%2?.22:-.25))*bay.windowWidth*.29,y-.048,front+.029,.011,.085,.015,trim,flat,'quarry')
        }
        canopy(k,bay.centre,bay.windowWidth+.105,bay.top+.10,front,.305,['#565855'],false)
      }
      break
    case 'verification':
      // A recessed anodised metal frame and a consistent illuminated lintel.
      for (const bay of display) {
        k.box(bay.centre,bay.top+.072,front+.129,bay.windowWidth+.12,.135,.21,style.frame,flat,'metal')
        k.box(bay.centre,bay.top+.010,front+.232,bay.windowWidth*.89,.014,.013,'#b6e0d8',flat,'lamp')
        for (const side of [-1,1]) {
          k.box(bay.centre+side*(bay.windowWidth*.38),bay.bottom*.5,front+.049,.035,bay.bottom-.055,.056,trim,flat,'metal')
        }
      }
      break
    case 'ledger':
      for (const bay of display) {
        for (let i=1;i<4;i++)
          k.box(bay.centre,i*bay.bottom/4,front+.042,bay.windowWidth,.019,.031,trim,flat,'quarry')
        k.box(bay.centre,bay.top+.125,front+.071,bay.windowWidth*.62,.092,.145,style.frame,flat,'wood')
      }
      break
    case 'chair': {
      const edge = centre > 0 ? -1 : 1
      const x = centre+edge*(halfDoor+.159), z = front+.236
      k.cylinder(x,1.404,z,.063,.063,.505,'#ded2b1',20,'paint')
      for (const [i,tint] of ['#a8544e','#4f777e'].entries()) {
        const point = (j:number):V3 => [x+Math.cos(i*Math.PI+j*.55)*.064,1.171+j*.024,z+Math.sin(i*Math.PI+j*.55)*.064]
        for(let j=1;j<=19;j++) k.rod(point(j-1),point(j),.010,tint,'paint',6)
      }
      for (const y of [1.133,1.674]) k.cylinder(x,y,z,.078,.078,.045,trim,18,'metal')
      break
    }
    case 'reception':
      for(const bay of display) k.box(bay.centre,bay.top+.102,front+.141,bay.windowWidth+.088,.124,.19,trim,flat,'wood')
      break
    case 'rack':
      for (const bay of display)
        canopy(k,bay.centre,bay.windowWidth+.16,bay.top+.103,front,.395,['#865c5b','#c2927d','#d1a389'],true)
      break
    case 'chart':
      for(const bay of display) {
        k.box(bay.centre,bay.top+.059,front+.126,bay.windowWidth+.12,.127,.205,style.frame,flat,'metal')
        k.box(bay.centre,bay.top+.02,front+.234,bay.windowWidth*.86,.015,.011,'#9bbbb9',flat,'lamp')
        for(const y of [.19,.27,.35])
          k.box(bay.centre,y,front+.035,bay.windowWidth*.76,.026,.043,style.frame,flat,'metal')
      }
      break
  }
}
