import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import type { Exhibit } from './exhibits'
import type { V3, VenueKit } from './venue-kit'

export type ExhibitFinish = NonNullable<Parameters<VenueKit['box']>[8]>
const steel = '#999d96'
const iron = '#313b3b'
const brass = '#b69d72'
const cream = '#e5d6ba'

export class ExhibitWorkshop {
  readonly #cos: number
  readonly #sin: number
  readonly #turn: T.Quaternion

  constructor(readonly kit: VenueKit, readonly x: number, readonly z: number, readonly yaw = 0) {
    this.#cos = Math.cos(yaw)
    this.#sin = Math.sin(yaw)
    this.#turn = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw)
  }

  at(x: number, y: number, z: number): V3 {
    return [this.x + this.#cos * x + this.#sin * z, y, this.z - this.#sin * x + this.#cos * z]
  }

  angles(rotation: V3 = [0, 0, 0]): V3 {
    if (!this.yaw) return rotation
    const [x, y, z] = rotation
    if (!x && !z) return [0, y + this.yaw, 0]
    const local = new T.Quaternion().setFromEuler(new T.Euler(x, y, z))
    const global = new T.Euler().setFromQuaternion(local.premultiply(this.#turn))
    return [global.x, global.y, global.z]
  }

  box(x: number, y: number, z: number, w: number, h: number, d: number,
    color: string, finish: ExhibitFinish = 'paint', rotation: V3 = [0, 0, 0]) {
    this.kit.box(...this.at(x, y, z), w, h, d, color, this.angles(rotation), finish)
  }

  round(x: number, y: number, z: number, w: number, h: number, d: number,
    radius: number, color: string, finish: ExhibitFinish = 'paint', rotation: V3 = [0, 0, 0]) {
    if (this.kit.hasBakedGeometry) return
    const mesh = new RoundedBoxGeometry(w, h, d, 2, radius)
    this.kit.ge(mesh, color, this.at(x, y, z), [1, 1, 1], this.angles(rotation), finish)
    mesh.dispose()
  }

  tube(x: number, y: number, z: number, rt: number, rb: number, h: number,
    color: string, finish: ExhibitFinish = 'metal', rotation: V3 = [0, 0, 0]) {
    this.kit.cylinder(...this.at(x, y, z), rt, rb, h, color, 20, finish, this.angles(rotation))
  }

  rod(from: V3, to: V3, radius: number, color = steel, finish: ExhibitFinish = 'metal') {
    this.kit.rod(this.at(...from), this.at(...to), radius, color, finish, 10)
  }

  solid(x: number, z: number, w: number, d: number, top: number) {
    const [u, , v] = this.at(x, 0, z)
    this.kit.collider(u, v, w, d, 0, top, this.yaw)
  }

  desk(width: number, color: string, top = .83) {
    this.round(0, top, .30, width, .065, .60, .018, color, 'wood')
    this.box(0, top - .12, .30, width - .10, .12, .44, color, 'wood')
    for (const side of [-1, 1]) {
      const x = side * (width / 2 - .107)
      for (const z of [.075, .535]) {
        this.box(x, top * .49, z, .063, top * .95, .057, iron, 'metal')
        this.tube(x, .029, z, .045, .043, .036, iron)
      }
      this.box(x, .22, .30, .045, .061, .48, iron, 'metal')
    }
    this.solid(0, .30, width, .60, top + .04)
  }

  monitor(x: number, base: number, width: number, large = false) {
    const h = width * .55
    this.round(x, base + .019, .285, width*.48, .035, .25, .012, iron, 'metal')
    this.box(x, base + .124, .205, .082, .216, .075, steel, 'metal')
    const centre = base + .18 + h * .5
    this.round(x, centre, .155, width, h, .075, .026, '#282f2f', 'metal')
    this.box(x, centre, .198, width - .052, h - .055, .012, large ? '#18252e' : '#263d38')
    this.box(x + width * .40, centre - h * .43, .206, .015, .008, .005, '#d5e4a2', 'lamp')
    return { x, y: centre, z: .209, width: width - .058, height: h - .06 }
  }

  keyboard(x: number, y: number, width: number) {
    this.round(x, y, .466, width, .024, .13, .010, '#313b37')
    for (const [row, count] of [9, 9, 8].entries()) {
      for (let i = 0; i < count; i++)
        this.box(x + (i - (count - 1) * .5) * width / 10, y + .014, .432 + row * .036,
          width * .079, .009, .023, row === 0 ? '#697775' : '#adb1a5')
    }
  }

  book(x: number, y: number, width: number, color: string) {
    this.round(x, y, .355, width, .058, .245, .01, color, 'wood')
    this.box(x + .013, y, .480, width - .028, .038, .006, '#ddd1b2')
    for (const d of [-.09, .015, .105])
      this.box(x + width * d, y + .031, .355, width * .06, .004, .21, brass)
  }
}

function checkout(f: ExhibitWorkshop, wood: string) {
  f.desk(1.56, wood, .91)
  f.round(0, .465, .38, 1.34, .78, .27, .035, '#535653', 'metal')
  for (let n = -5; n <= 5; n++) f.box(n * .112, .461, .520, .044, .65, .045, wood, 'wood')
  f.box(0, .077, .47, 1.42, .085, .14, iron, 'metal')
  const monitor = f.monitor(-.28, .945, .68)
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      f.round(monitor.x + (i - 1.5) * .119, monitor.y + side * .070, monitor.z, .097, .075, .013, .006,
        side > 0 ? '#688c78' : '#c4af79')
    }
  }
  f.keyboard(-.24, .968, .43)
  f.round(.43, .999, .32, .24, .12, .25, .018, '#414747')
  f.box(.43, 1.062, .34, .18, .012, .027, '#171f20')
  f.box(.43, 1.070, .39, .133, .008, .14, '#eaddb9')
  for (const dz of [.37, .399, .424]) f.box(.43, 1.075, dz, .081, .002, .006, '#878474')
}

function seatingModel(f: ExhibitWorkshop, wood: string) {
  f.desk(1.66, wood, .96)
  f.round(0, 1.015, .306, 1.47, .078, .51, .017, iron, 'metal')
  f.box(-.14, 1.063, .306, 1.10, .022, .455, '#b6a488', 'quarry')
  f.box(.52, 1.063, .306, .21, .022, .455, '#687f70')
  for (const z of [.104, .505]) f.box(-.045, 1.105, z, 1.28, .078, .018, cream)
  f.box(-.673, 1.104, .225, .021, .078, .240, cream)
  f.box(.216, 1.104, .220, .022, .078, .235, cream)
  f.box(.216, 1.104, .471, .022, .078, .056, cream)
  f.box(.613, 1.103, .304, .018, .074, .401, '#a7b9a7')
  for (const x of [-.45, -.18, .406]) {
    for (const z of [.190, .396]) {
      f.tube(x, 1.105, z, .049, .041, .061, '#8f7050', 'wood')
      for (const side of [-1, 1])
        f.box(x + side * .076, 1.089, z, .039, .037, .043, '#516f61')
    }
  }
  f.box(-.54, 1.078, .323, .158, .008, .022, '#e7d8a7')
}

function restaurant(f: ExhibitWorkshop) {
  const walnut = '#876748'
  f.tube(0, .062, .43, .27, .34, .08, iron)
  f.tube(0, .39, .43, .091, .106, .65, iron)
  f.tube(0, .754, .43, .66, .65, .073, walnut, 'wood')
  f.tube(0, .726, .43, .65, .65, .019, brass)
  f.solid(0, .43, 1.19, 1.12, .79)
  for (const side of [-1, 1]) {
    const x = side * .32
    f.tube(x, .80, .58, .145, .129, .026, '#e6dfcd', 'quarry')
    f.tube(x, .817, .58, .107, .107, .006, '#cac7bb', 'paint')
    f.box(x + side * .174, .815, .57, .024, .017, .19, steel, 'metal')
    f.tube(x, .865, .285, .040, .036, .147, '#b4c9bf', 'glass')
    f.box(x + .08, .797, .373, .12, .008, .094, '#b6aa82')
  }
  f.round(0, .919, .22, .14, .23, .06, .010, '#d8c294')
  f.box(0, .943, .252, .093, .012, .006, '#565747')
}

function barber(f: ExhibitWorkshop, accent: string) {
  const leather = '#273132', x = -.35, z = .43
  f.tube(x, .058, z, .34, .36, .075, '#818a87')
  f.tube(x, .203, z, .086, .13, .25, steel)
  f.tube(x, .333, z, .074, .081, .16, brass)
  f.round(x, .428, z, .52, .13, .49, .04, leather)
  f.round(x, .743, z - .25, .51, .62, .16, .055, leather, 'paint', [-.14, 0, 0])
  f.round(x, 1.068, z - .30, .31, .17, .11, .033, leather)
  for (const y of [.62,.72,.82,.92]) f.rod([x-.17,y,z-.15],[x+.17,y,z-.15],.005,accent,'paint')
  f.round(x, .506, z + .014, .45, .037, .41, .012, '#3c4845')
  for (const side of [-1, 1]) {
    f.rod([x + side*.24,.46,z + .14], [x + side*.29,.64,z + .10], .022)
    f.round(x + side*.27, .647, z - .005, .083, .057, .34, .021, leather)
  }
  f.rod([x-.16,.39,z+.15], [x-.16,.23,z+.40], .022)
  f.rod([x+.16,.39,z+.15], [x+.16,.23,z+.40], .022)
  f.round(x, .222, z+.43, .40, .045, .147, .013, steel, 'metal')
  f.solid(x, z+.052, .74, .91, 1.16)
  f.round(.47, 1.224, .044, .535, .48, .087, .041, brass, 'metal')
  f.round(.47, 1.224, .093, .469, .414, .013, .004, '#a8b8b6', 'metal')
  f.box(.47, 1.010, .111, .45, .037, .086, iron, 'metal')
  f.round(.46, .86, .30, .57, .055, .285, .02, '#a47c51', 'wood')
  f.box(.46, .435, .24, .48, .824, .19, iron, 'metal')
  f.solid(.46, .30, .57, .32, .92)
  f.round(.45,.955,.317,.247,.042,.135,.012,iron,'metal')
  f.round(.45,1.046,.216,.296,.184,.026,.015,'#2d3939','metal',[-.29,0,0])
  f.round(.45,1.050,.232,.270,.153,.007,.009,'#243e44','paint',[-.29,0,0])
  for (const x of [.386,.45,.514])
    f.box(x,1.051,.243,.047,.036,.004,'#9eb8ae','lamp',[-.29,0,0])
}

function reception(f: ExhibitWorkshop, wood: string, accent: string) {
  f.desk(1.48, wood, .91)
  f.round(0, .472, .433, 1.30, .798, .20, .037, accent)
  for (let i = -7; i <= 7; i++) f.box(i*.078,.46,.544,.039,.68,.038,'#c5aaa0','wood')
  f.box(0,.098,.538,1.33,.08,.063,brass,'metal')
  const screen = f.monitor(-.33, .947, .43)
  f.round(screen.x, screen.y, screen.z, .32, .13, .008, .003, '#d9c6bb')
  f.book(.302, .981, .31, '#8e6a7c')
  f.tube(.58, 1.015, .33, .056,.060,.16,'#aa9195','quarry')
  for (const i of [-1, 0, 1])
    f.rod([.58,1.07,.33], [.58+i*.042,1.25,.35], .007, '#879374', 'paint')
}

function displayArt(f: ExhibitWorkshop, easel: boolean, wood: string) {
  if (easel) {
    for (const side of [-1, 1])
      f.rod([side * .49,.05,.28], [side * .28,2.18,-.10], .033, wood, 'wood')
    f.rod([0,.07,-.09],[0,2.1,.085],.035,wood,'wood')
    f.round(0, 1.185, .115, 1.46, .074, .16, .015, wood, 'wood')
    f.round(0, 2.164, .063, .27, .083, .10, .015, wood, 'wood')
    f.tube(.56,.083,.49,.131,.155,.144,'#8e775b','quarry')
    f.solid(0, .26, 1.08, .72, 2.17)
  } else {
    f.desk(1.39, wood, .79)
    f.round(-.35,.914,.34,.34,.18,.19,.032,'#242a2b')
    f.round(-.43,1.021,.31,.090,.071,.13,.010,'#353c3b','metal')
    f.tube(-.35,.922,.471,.087,.084,.124,'#393f3e','metal',[Math.PI/2,0,0])
    f.tube(-.35,.923,.539,.074,.072,.022,iron,'metal',[Math.PI/2,0,0])
    f.tube(-.35,.923,.553,.061,.060,.010,'#455c61','paint',[Math.PI/2,0,0])
    f.book(.29,.845,.31,'#7c8679')
  }
}

function cladding(f: ExhibitWorkshop, wood: string) {
  f.desk(1.58, wood, .85)
  f.round(0,.933,.285,1.24,.098,.49,.019,'#696f67','quarry')
  f.box(0, 1.12,.134,1.16,.32,.047,'#85928c','metal')
  const panels = ['#b7baa7','#637674','#a58756','#a4a598']
  for (const [i,color] of panels.entries()) {
    const x = (i - 1.5) * .259
    f.box(x,1.13,.22,.036,.36,.045,steel,'metal')
    f.box(x - .091,1.15,.28,.044,.27,.061,'#b8945c','wood')
    f.round(x,1.145,.352,.221,.340,.078,.007,color, i === 2 ? 'quarry' : 'metal', [0,.10,0])
    f.box(x - .072,1.031,.408,.021,.016,.012,brass,'metal')
  }
}

function workingDesk(f: ExhibitWorkshop, kind: 'workbench' | 'ledger', wood: string) {
  f.desk(1.52, wood)
  if (kind === 'ledger') {
    for (const side of [-1, 1]) {
      const x = -.22 + side * .162
      f.round(x,.885,.337,.315,.023,.25,.008,'#4c655d','wood',[0,0,side * .041])
      f.round(x,.901,.337,.302,.015,.236,.006,cream,'paint',[0,0,side * .041])
      for (let i=0; i<4; i++)
        f.box(x,.913,.296+i*.030,.216-i*.018,.003,.006,'#697c68','paint',[0,0,side * .041])
    }
    f.round(.42,.891,.375,.22,.085,.186,.013,iron)
    for (const x of [.36,.41,.46]) for (const z of [.353,.392,.428]) f.box(x,.936,z,.028,.008,.026,cream)
    f.rod([-.49,.968,.32],[-.25,.968,.44],.012,brass)
  } else {
    f.round(-.285,.893,.329,.60,.046,.39,.014,'#607f71')
    for (const x of [-.514,-.145]) for (const z of [.204,.434])
      f.box(x,1.012,z,.034,.21,.032,brass,'metal')
    for (const z of [.203,.436])
      f.box(-.329,1.127,z,.413,.034,.031,brass,'metal')
    f.box(-.331,1.066,.321,.408,.029,.219,'#b5a99a','quarry')
    for (let i=0; i<5; i++)
      f.box(-.150+i*.030,.923+i*.027,.326,.044,.020,.119,cream,'quarry')
    f.tube(.41, .987,.29,.106,.106,.24,'#8c9993','metal',[Math.PI/2,0,0])
    f.tube(.41, .987,.435,.071,.068,.054,iron,'metal',[Math.PI/2,0,0])
    f.rod([.41,.987,.45],[.41,.987,.546],.023)
  }
}

function coat(f: ExhibitWorkshop, x: number, y: number, z: number, color: string, yaw: number) {
  if (f.kit.hasBakedGeometry) return
  const outline = new T.Shape()
  outline.moveTo(-.08, .31)
  outline.lineTo(-.24, .235); outline.lineTo(-.31, -.066)
  outline.quadraticCurveTo(-.28,-.106,-.22,-.103)
  outline.lineTo(-.173,.01); outline.lineTo(-.183,-.31)
  outline.quadraticCurveTo(0,-.34,.182,-.31)
  outline.lineTo(.169,.01); outline.lineTo(.227,-.105)
  outline.quadraticCurveTo(.281,-.11,.31,-.065)
  outline.lineTo(.236,.23); outline.lineTo(.076,.31)
  outline.quadraticCurveTo(0,.222,-.08,.31)
  const shell = new T.ExtrudeGeometry(outline, { depth: .056, bevelEnabled: true, bevelSegments: 1,
    bevelSize: .018, bevelThickness: .012, curveSegments: 4 })
  f.kit.ge(shell, color, f.at(x,y,z), [.79,.87,1], [0,yaw,0], 'paint')
  shell.dispose()
  f.rod([x,y+.265,z+.016], [x,y+.369,z+.016], .011, brass)
}

function wardrobe(f: ExhibitWorkshop, wood: string) {
  f.round(0,.10,.39,1.44,.13,.63,.028,wood,'wood')
  for (const side of [-1, 1]) {
    f.rod([side*.65,.16,.34], [side*.65,1.6,.34], .024, iron)
    f.tube(side*.65, 1.62,.34,.035,.036,.058,brass)
  }
  f.rod([-.66,1.61,.34], [.66,1.61,.34], .023, brass)
  const cloth = ['#657c77','#c3a488','#8b6666']
  cloth.forEach((color,i) => coat(f,(i-1)*.396,1.242,.325,color,-.28-i*.09))
  f.solid(0,.36,1.45,.65,1.66)
}

/** A physical representation of the documented receipt-and-code workflow. */
function verificationDesk(f: ExhibitWorkshop) {
  const graphite = '#334550', blue = '#536d80', paper = '#e9e7dd'
  f.desk(1.62,'#a7b4b8',.84)
  const panel = f.monitor(-.31,.879,.72,true)
  // One display shows the three stages using a neutral instructional diagram.
  // It represents the portfolio case study rather than a live verifier.
  f.kit.paint(...f.at(panel.x,panel.y,panel.z+.006),panel.width,panel.height,(ctx,w,h) => {
    ctx.save()
    ctx.scale(w/512,h/288)
    ctx.fillStyle='#142632'
    ctx.fillRect(0,0,512,288)
    ctx.fillStyle='#e8f0ef'
    ctx.font='600 24px Inter, sans-serif'
    ctx.fillText('DOCUMENT VERIFICATION',18,32)
    for (const [i,label] of ['Report receipt','Confirmation code','Proof check'].entries()) {
      const y=52+i*68
      ctx.fillStyle=i===2?'#315d5b':'#2c4352'
      ctx.fillRect(18,y,476,54)
      ctx.fillStyle='#b9d5d7'
      ctx.font='600 21px Inter, sans-serif'
      ctx.fillText(String(i+1).padStart(2,'0'),32,y+34)
      ctx.fillStyle='#e6efef'
      ctx.font='500 21px Inter, sans-serif'
      ctx.fillText(label,88,y+34)
    }
    ctx.fillStyle='#b7c4c8'
    ctx.font='15px Inter, sans-serif'
    ctx.fillText('Workflow illustration',18,278)
    ctx.restore()
  })
  f.keyboard(-.31,.888,.43)
  f.round(.42,.931,.32,.55,.142,.40,.018,graphite,'metal')
  f.round(.42,1.012,.32,.53,.045,.39,.014,blue,'metal')
  f.box(.42,.948,.523,.43,.023,.014,'#1d2933','metal')
  f.box(.42,.954,.548,.35,.008,.017,paper)
  f.box(.42,1.038,.33,.38,.006,.27,paper)
  for (const z of [.225,.255,.285,.315,.345]) f.box(.38,1.043,z,.23,.002,.006,'#8c9a9e')
  f.box(.55,1.043,.432,.08,.003,.07,'#344a58')
  f.box(.65,1.020,.416,.027,.010,.011,'#b2dfc4','lamp')
  // The separate code card is placed next to the receipt scanner.
  f.round(.62,.883,.504,.18,.013,.11,.006,'#c6d6df')
  for (const x of [.57,.598,.626,.654,.682]) f.box(x,.891,.504,.010,.003,.040,'#546d7d')
}

export function buildExhibitFixture(k: VenueKit, x: number, z: number, kind: Exhibit['kind'], accent: string, wood: string) {
  const f = new ExhibitWorkshop(k,x,z)
  switch (kind) {
    case 'terminal': checkout(f,wood); break
    case 'counter': seatingModel(f,wood); break
    case 'table': restaurant(f); break
    case 'chair': barber(f,accent); break
    case 'reception': reception(f,wood,accent); break
    case 'lightbox': displayArt(f,false,wood); break
    case 'easel': displayArt(f,true,wood); break
    case 'facade': cladding(f,wood); break
    case 'verification': verificationDesk(f); break
    case 'workbench':
    case 'ledger': workingDesk(f,kind,wood); break
    case 'rack': wardrobe(f,wood); break
    case 'chart': {
      f.desk(1.58,wood)
      const panel = f.monitor(-.08,.863,.87,true)
      const samples = [[-.30,-.035],[-.22,.015],[-.12,-.021],[-.035,.045],[.047,.018],[.13,.083],[.25,.056],[.31,.105]] as const
      for (const row of [-.095, -.025,.045,.115])
        f.box(panel.x,panel.y+row,panel.z,.68,.003,.007,'#596864')
      for (const [i,p] of samples.slice(1).entries()) {
        const prior = samples[i]
        f.rod([panel.x+prior[0],panel.y+prior[1],panel.z+.012],
          [panel.x+p[0],panel.y+p[1],panel.z+.012],.008,'#94c6a4')
      }
      f.keyboard(-.11,.881,.56)
      f.round(.48,.891,.415,.081,.041,.126,.018,iron)
      break
    }
  }
}
