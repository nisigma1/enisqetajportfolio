import { ExhibitWorkshop } from './exhibit-fixtures'
import type { Exhibit } from './exhibits'
import { finishProjectRoom } from './project-materials'
import { houseDoor } from './houses'
import type { Venue } from './level'
import type { VenueKit } from './venue-kit'

const cream = '#e3d4b9'
const iron = '#414743'
const oak = '#9b8060'

/** Complete ground-floor interiors. All secondary furniture stays on the
 * far side of the entrance and has the same footprint in walk and camera. */
export function furnishProject(k: VenueKit, venue: Venue, project: Exhibit) {
  const [half, back] = venue.footprint
  const side = houseDoor(project.house, half * 2) > 0 ? -1 : 1
  const x = side * (half - .83)
  const f = new ExhibitWorkshop(k,x,back + 1.31)
  const { accent, wood, kind } = project
  finishProjectRoom(k,venue,project)

  switch (kind) {
    case 'terminal': {
      f.box(0,.99,.22,.86,1.88,.13,iron,'metal')
      for (const y of [.27,.70,1.13,1.56]) {
        f.box(0,y,.37,.78,.043,.44,wood,'wood')
        for (const [i, tone] of [cream,'#899688','#bba17d'].entries()) {
          f.round((i-1)*.225,y+.123,.36,.173,.20,.206,.012,tone)
          f.box((i-1)*.225,y+.12,.467,.115,.035,.007,cream)
        }
      }
      f.solid(0,.35,.87,.47,1.94)
      break
    }
    case 'counter': {
      f.desk(1.11,wood,1.04)
      f.box(0,1.29,.055,1.04,.048,.23,wood,'wood')
      for (const [i, tone] of ['#645c45','#7d6247','#8c8e66','#566c5b'].entries()) {
        const px = (i-1.5)*.21
        f.tube(px,1.43,.075,.052,.056,.234,tone,'paint')
        f.tube(px,1.578,.075,.025,.033,.072,tone,'paint')
        f.tube(px,1.622,.075,.026,.026,.027,cream)
        f.box(px,1.43,.129,.067,.071,.008,cream)
      }
      for (const px of [-.36,.36]) {
        f.tube(px,.083,.82,.145,.19,.077,iron)
        f.tube(px,.303,.82,.036,.063,.43,iron)
        f.tube(px,.531,.82,.165,.165,.074,accent,'paint')
        f.solid(px,.82,.36,.36,.57)
      }
      break
    }
    case 'table': {
      f.round(0,.23,.44,1.17,.39,.56,.043,wood,'wood')
      f.round(0,.486,.44,1.21,.141,.57,.038,accent)
      f.round(0,.726,.191,1.17,.55,.15,.052,accent)
      f.solid(0,.43,1.23,.62,.99)
      f.round(0,.743,1.18,.92,.069,.56,.035,wood,'wood')
      f.tube(0,.36,1.18,.048,.090,.68,iron)
      f.tube(0,.905,1.16,.048,.066,.254,'#af9c79','quarry')
      f.tube(0,.795,1.16,.124,.124,.013,cream,'quarry')
      f.solid(0,1.18,.92,.57,.80)
      break
    }
    case 'lightbox': {
      f.round(0,1.68,.21,.89,.13,.13,.034,'#7f8986','metal')
      f.box(0,1.012,.177,.88,1.32,.033,'#b1bcb4')
      f.tube(0,.351,.19,.028,.03,.64,iron)
      for (const px of [-.28,.28]) f.rod([0,.38,.19],[px,.061,.62],.022,iron)
      f.rod([0,.36,.19],[0,.062,-.10],.022,iron)
      f.rod([.44,.061,.59],[.44,1.45,.59],.024,iron)
      f.round(.44,1.53,.57,.37,.30,.15,.028,iron,'metal',[.1,.22,0])
      f.round(.44,1.53,.658,.31,.25,.018,.007,'#eddbc2','lamp',[.1,.22,0])
      f.solid(0,.31,.90,.65,1.79)
      break
    }
    case 'easel': {
      f.round(0,.436,.66,1.01,.073,.354,.035,wood,'wood')
      for (const px of [-.43,.43]) for (const z of [.52,.80]) f.box(px,.211,z,.066,.403,.068,oak,'wood')
      f.solid(0,.66,1.01,.36,.48)
      f.box(0,1.203,.078,.91,.045,.21,wood,'wood')
      for (const [i,tone] of ['#b78d5e','#7c8d6b','#a16e62'].entries())
        f.tube((i-1)*.22,1.283,.102,.067,.061,.135,tone,'quarry')
      for (const i of [-1,0,1]) f.rod([i*.022,1.29,.113],[i*.06,1.47,.15],.009,cream,'wood')
      break
    }
    case 'facade': {
      for (const px of [-.47,.47]) {
        f.box(px,.93,.20,.061,1.77,.12,iron,'metal')
        f.box(px,.09,.38,.19,.14,.45,oak,'wood')
      }
      for (const [i,tone] of ['#b5a778','#778589','#b9b7ae'].entries()) {
        const px = (i-1)*.30
        f.box(px,.96,.34,.26,1.51,.064,tone,i === 0 ? 'wood' : 'metal')
        for (const y of [.57,.99,1.34])
          f.box(px,y,.382,.185,.008,.009,cream,'metal')
      }
      f.solid(0,.30,1.04,.50,1.83)
      break
    }
    case 'workbench': {
      f.desk(1.09,wood,.86)
      f.box(0,1.30,.11,1.01,.71,.056,'#697676','metal')
      for (const px of [-.33,-.11,.11,.33]) for (const y of [1.11,1.31,1.51])
        f.tube(px,y,.149,.026,.026,.021,'#a99167','metal',[Math.PI/2,0,0])
      f.round(0,.96,.352,.40,.187,.28,.029,iron)
      for (const px of [-.12,0,.12]) f.tube(px,1.036,.50,.028,.03,.040,cream,'metal',[Math.PI/2,0,0])
      break
    }
    case 'verification': {
      // A compact evidence cabinet on the side opposite the entrance.
      f.round(0,.60,.29,1.00,1.16,.49,.025,'#455865','metal')
      for (const y of [.24,.56,.88]) {
        f.box(0,y,.543,.91,.265,.041,'#627986','metal')
        f.box(-.30,y+.057,.570,.15,.027,.018,cream,'metal')
        f.box(.32,y+.047,.570,.083,.017,.018,iron,'metal')
      }
      f.round(0,1.202,.29,1.02,.057,.53,.014,'#aebec2','quarry')
      for (let i=0;i<3;i++) {
        f.box(-.22+i*.011,1.25+i*.022,.32,.39,.022,.28,'#e0ded3')
        f.box(-.22+i*.011,1.263+i*.022,.40,.25,.002,.025,'#80929a')
      }
      f.round(.31,1.281,.28,.20,.115,.24,.023,'#394b59','metal')
      f.box(.31,1.342,.37,.13,.009,.018,'#b5d3c8','lamp')
      f.solid(0,.29,1.02,.53,1.38)
      break
    }
    case 'ledger': {
      f.round(0,.844,.32,1.06,.066,.45,.02,wood,'wood')
      f.round(0,.414,.30,.992,.80,.41,.020,accent)
      for (const px of [-.24,.24]) {
        f.box(px,.45,.516,.46,.639,.05,wood,'wood')
        f.box(px,.58,.555,.12,.019,.024,cream,'metal')
      }
      f.book(-.18,.916,.35,'#a18b69')
      f.solid(0,.32,1.06,.45,.89)
      break
    }
    case 'chair': {
      f.round(0,.392,.48,1.01,.18,.442,.047,accent)
      f.round(0,.613,.285,1.01,.43,.14,.038,accent)
      for (const px of [-.416,.416]) for (const z of [.285,.653]) f.box(px,.155,z,.062,.29,.067,wood,'wood')
      f.solid(0,.47,1.02,.50,.84)
      f.box(0,1.27,.11,.94,.055,.21,wood,'wood')
      for (const px of [-.281,0,.281]) f.tube(px,1.401,.16,.063,.067,.199,'#788570','quarry')
      break
    }
    case 'reception': {
      f.rod([-.53,1.93,.29],[.53,1.93,.29],.023,'#a0886c')
      f.rod([-.51,.061,.30],[-.51,1.93,.30],.030,iron)
      f.rod([.51,.061,.30],[.51,1.93,.30],.030,iron)
      for (let i=-4;i<=4;i++) {
        const light = i%2 ? '#c6aba7' : '#d4bdb9'
        f.round(i*.116,1.029,.313+(i%2)*.035,.13,1.745,.083,.04,light)
      }
      f.solid(0,.30,1.08,.25,1.96)
      break
    }
    case 'rack': {
      f.desk(1.03,wood,.77)
      for (const [i,tone] of ['#b4a38a','#8b6f66','#687c75'].entries())
        f.round(-.13,.845+i*.084,.334,.53,.077,.38,.021,tone)
      for (const [i,tone] of ['#715f58','#a98871'].entries())
        f.round(.27,.839+i*.077,.319,.294,.069,.29,.014,tone)
      break
    }
    case 'chart': {
      f.desk(1.03,wood,.81)
      for (const px of [-.24,.24]) {
        f.round(px,1.11,.201,.43,.29,.068,.024,iron,'metal')
        f.box(px,1.11,.243,.38,.243,.012,'#2e4751')
        for (const row of [-.077,0,.077])
          f.box(px,1.11+row,.253,.29,.007,.008,cream,'paint')
        f.box(px,.899,.259,.053,.14,.063,iron,'metal')
      }
      f.keyboard(0,.851,.55)
      break
    }
  }
}

/** A second wall carries the equipment that gives each room its purpose.
 * Its solid base remains beyond the inspection and doorway lanes. */
function fitSideWall(k: VenueKit, venue: Venue, project: Exhibit, side: number) {
  const [half,back] = venue.footprint
  const x=side*(half-.59)
  const f=new ExhibitWorkshop(k,x,back+.75)
  const { kind, accent, wood } = project
  const black='#323a37', steel='#858984'
  switch (kind) {
    case 'terminal':
      f.round(0,.441,.16,.72,.78,.424,.028,wood,'wood')
      f.box(0,.902,.160,.76,.055,.456,iron,'metal')
      for (const y of [.252,.493,.701]) {
        f.box(0,y,.378,.624,.161,.025,accent)
        f.box(0,y+.011,.401,.104,.029,.029,cream,'metal')
      }
      f.tube(-.15,.986,.20,.043,.043,.101,'#d5c8a8','paint')
      f.round(.137,.974,.225,.232,.090,.161,.013,black)
      f.solid(0,.16,.76,.46,.96)
      break
    case 'counter':
      f.round(0,.47,.20,.70,.86,.414,.022,wood,'wood')
      f.box(0,.93,.21,.76,.057,.46,'#9b835d','quarry')
      for(const x of [-.217,-.069,.069,.217]) {
        f.tube(x,.996,.226,.052,.043,.124,'#afa78a','glass')
        f.tube(x,1.064,.226,.055,.054,.010,cream,'metal')
      }
      f.rod([-.25,1.26,.14],[.25,1.26,.14],.016,'#a8895c')
      for (const u of [-.18,0,.18])
        f.tube(u,1.223,.184,.016,.043,.091,'#c1b79c','glass')
      f.solid(0,.20,.76,.46,1.01)
      break
    case 'table':
      f.round(0,.437,.117,.70,.795,.392,.022,wood,'wood')
      f.box(0,.862,.129,.73,.064,.439,cream,'quarry')
      for (const [i,z] of [.037,.194,.292].entries()) {
        f.tube(-.08,.906+i*.014,z,.116,.104,.017,'#dcd1b5','quarry')
        f.tube(-.08,.919+i*.014,z,.092,.092,.005,'#c3af82','paint')
      }
      f.tube(.236,.966,.156,.049,.060,.181,'#798264','glass')
      f.solid(0,.129,.73,.44,.91)
      break
    case 'lightbox': {
      f.rod([-.309,.071,.11],[-.309,1.92,.11],.018,iron)
      f.rod([.309,.071,.11],[.309,1.92,.11],.018,iron)
      for (const [i,c] of ['#d0c8b3','#9aafa6','#424c4d'].entries())
        f.tube(0,1.495+i*.164,.115,.056,.056,.67,c,'paint',[0,0,Math.PI/2])
      f.round(-.137,.258,.17,.38,.414,.238,.039,black)
      f.round(-.137,.481,.16,.123,.086,.064,.012,cream)
      f.round(.229,.151,.24,.224,.216,.231,.030,'#96826d')
      f.solid(0,.17,.70,.43,.51)
      break
    }
    case 'easel':
      f.box(0,.081,.14,.62,.105,.43,wood,'wood')
      for (const a of [-1,1]) f.rod([a*.272,.115,.332],[a*.272,1.02,-.04],.018,wood,'wood')
      for (let i=0;i<4;i++) {
        const z=.02+i*.065, height=.65-i*.071
        f.round(0,.149+height/2,z,.51,height,.037,.012,['#e5dabe','#c5ad87','#d3c3a3','#d8caa9'][i],'paint',[-.16,0,0])
      }
      f.solid(0,.20,.62,.42,.88)
      break
    case 'facade':
      f.box(0,.149,.18,.77,.26,.416,cream,'quarry')
      for (const [i,tone] of ['#928975','#b8ac82','#657480'].entries()) {
        const px=(i-1)*.219
        f.box(px,.489,.209,.193,.399,.08,tone,'quarry')
        for (const u of [-.056,.056])
          f.tube(px+u,.563,.256,.011,.011,.012,steel,'metal',[Math.PI/2,0,0])
      }
      f.solid(0,.18,.77,.42,.73)
      break
    case 'workbench':
      f.round(0,.437,.158,.72,.812,.404,.024,accent,'metal')
      for(let i=0;i<5;i++) {
        const y=.20+i*.118
        f.box(0,y,.365,.62,.094,.026,black,'metal')
        f.rod([-.17,y+.014,.388],[.17,y+.014,.388],.013,steel)
      }
      f.box(0,.86,.168,.75,.056,.445,wood,'wood')
      f.tube(-.196,.935,.12,.079,.086,.118,steel,'metal')
      f.solid(0,.17,.75,.45,.89)
      break
    case 'ledger':
      f.round(0,.448,.142,.76,.846,.378,.034,wood,'wood')
      for (const x of [-.18,.18]) {
        f.box(x,.45,.352,.310,.724,.044,'#90785b','wood')
        f.box(x,.545,.386,.046,.074,.023,'#b49669','metal')
      }
      f.book(-.093,.927,.32,'#617568')
      f.tube(.235,.971,.203,.069,.086,.171,'#ac9170','quarry')
      f.solid(0,.16,.76,.43,.92)
      break
    case 'chair':
      f.round(0,.417,.126,.63,.770,.348,.023,black,'wood')
      f.box(0,.831,.129,.67,.051,.414,wood,'wood')
      for (let i=0;i<4;i++)
        f.round(-.091,.883+i*.045,.163,.314,.044,.239,.015,i%2?cream:'#9aa99f')
      f.tube(.20,.935,.169,.041,.05,.146,'#8d7662','paint')
      f.tube(.20,1.018,.169,.026,.026,.038,steel)
      f.solid(0,.13,.67,.42,.88)
      break
    case 'reception':
      f.round(0,.411,.149,.726,.168,.481,.049,'#b49b99')
      f.round(0,.658,-.054,.726,.47,.122,.039,accent)
      for(const x of [-.30,.30]) for(const z of [-.018,.321]) f.box(x,.164,z,.056,.329,.052,wood,'wood')
      f.solid(0,.163,.77,.49,.90)
      break
    case 'rack':
      f.round(0,.612,.154,.65,1.14,.351,.035,wood,'wood')
      for(const y of [.281,.595,.934]) {
        f.box(0,y,.243,.599,.036,.373,wood,'wood')
        for (const [i,c] of ['#927c78','#aba991','#718884'].entries())
          f.round(-.08,y+.065+i*.055,.258,.315,.051,.204,.018,c)
      }
      f.solid(0,.19,.69,.43,1.21)
      break
    case 'chart':
      f.round(0,.629,.137,.678,1.19,.386,.029,black,'metal')
      f.box(0,.98,.339,.59,.259,.02,accent,'metal')
      for (const y of [.36,.51,.67,.90]) {
        f.box(0,y,.343,.499,.036,.012,iron,'metal')
        for(const dx of [.138,.177,.215]) f.box(dx,y,.354,.013,.013,.008,'#b3d6b7','lamp')
      }
      f.box(0,1.269,.158,.602,.037,.378,accent,'metal')
      f.rod([.231,.663,.356],[.301,.778,.335],.012,'#8a9f91')
      f.solid(0,.15,.68,.42,1.29)
      break
  }
}
