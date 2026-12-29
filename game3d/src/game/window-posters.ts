import { displayFace, textFace } from '../type'
import type { Exhibit } from './exhibits'
import type { VenueKit } from './venue-kit'

const posters: Record<Exhibit['kind'], {
  name: string; line: string; paper: string; ink: string; accent: string; note: string; artwork: string;
}> = {
  terminal: {
    name: 'Hospitality', line: 'Systems lab', paper: '#15211c', ink: '#e2fa63', accent: '#e2fa63', note: 'Point-of-sale demos', artwork: '',
  },
  easel: {
    name: 'Leonita', line: 'Bajrami', paper: '#ecddc1', ink: '#522f38', accent: '#d79568', note: 'Painting gallery', artwork: '',
  },
  verification: {
    name: 'ChainLogic', line: 'Document verification', paper: '#152b3e', ink: '#b4eee4', accent: '#b4eee4', note: 'Document lab', artwork: '',
  },
  chart: {
    name: 'Nisigma', line: 'OnChain', paper: '#1a233a', ink: '#f1f6ff', accent: '#82bbf6', note: 'Research dashboard',
    artwork: 'M38 179v127h212M49 269l36-29 32 9 34-38 30 15 52-44M65 304h11m23 0h11m23 0h11m23 0h11m23 0h11m23 0h11',
  },
  ledger: {
    name: 'Albion', line: 'Selmanaj', paper: '#e6dfc9', ink: '#334b3d', accent: '#66775e', note: 'Finance publication desk',
    artwork: 'M67 161h143v151H67zM81 180h115M91 199h78m-78 18h26m9 0h57m-92 18h41m12 0h39m-92 18h25m14 0h53m-92 18h55m11 0h26',
  },
  rack: {
    name: 'BesaStore', line: 'Secondhand fashion', paper: '#f3d9cb', ink: '#663636', accent: '#91564c', note: 'Clothing catalogue',
    artwork: 'M144 212v-12a13 13 0 1 0-13-13m13 25 78 53v12H66v-12zM55 303h178',
  },
  lightbox: {
    name: 'Besiana', line: 'Photography', paper: '#d8e4d9', ink: '#263e37', accent: '#476457', note: 'Photography studio',
    artwork: 'M52 181h62l12-17h36l12 17h62v112H52zM184 235a40 40 0 1 0-80 0 40 40 0 1 0 80 0zM153 220l24 26m-41-21-16 28m29-18 14 30',
  },
  workbench: {
    name: 'Gramoz', line: 'Shala', paper: '#263a3f', ink: '#f9efcd', accent: '#e5bd6f', note: 'Engineering workshop',
    artwork: 'M62 293l41-98h83l41 98zM103 195l31 98m52-98-32 98m-66-55h112m-127 24h142M62 311h165m-165-8v17m165-17v17',
  },
  facade: {
    name: 'Alvento', line: 'Façade materials', paper: '#eee9d9', ink: '#384838', accent: '#60745d', note: 'Material showroom',
    artwork: 'M41 302V212l55-34v90zM116 302V193l55-34v109zM191 302V217l55-34v85zM55 228l28-17m-28 36 28-17m-28 36 28-17m56-34 23-15m-23 35 23-15m-23 36 23-15m52 3 26-16m-26 36 26-16',
  },
  chair: {
    name: 'Barber', line: 'Brothers', paper: '#20313a', ink: '#f2e9d3', accent: '#e3bd7c', note: 'Appointment book',
    artwork: 'M76 173h136v130H76zM76 207h136M107 160v29m73-29v29M103 232h17m23 0h17m23 0h11m-91 22h17m23 0h17m23 0h11m-91 22h17m26 0 6 6 14-15m16 9h11',
  },
  reception: {
    name: 'Tina', line: 'Hixhame', paper: '#e9dbd7', ink: '#58384c', accent: '#936481', note: 'Appointment reception',
    artwork: 'M55 176h136v80h-70l-31 24v-24H55zM129 277h44l30 22v-22h30v-63h-29M78 199h83m-83 18h59m-59 18h42',
  },
  table: {
    name: 'La Sicilia', line: 'Pizzeria', paper: '#eee0c1', ink: '#62392d', accent: '#a5674a', note: 'Pizza and table service',
    artwork: 'M191 237a47 47 0 1 0-94 0 47 47 0 1 0 94 0zM176 237a32 32 0 1 1-64 0 32 32 0 1 1 64 0zM74 187v107m-9-105v25l9 12 9-12v-25m133-2c-14 20-14 43 0 47v60',
  },
  counter: {
    name: 'DUO Bar', line: 'Coffee and pastries', paper: '#302629', ink: '#f4ddc5', accent: '#dbb180', note: 'Coffee bar',
    artwork: 'M68 216h123v43q0 32-32 32h-57q-34 0-34-32zM191 224h20q23 0 23 17t-23 23h-25M55 304h160M103 198q-13-13 2-26m23 26q-13-13 2-26m23 26q-13-13 2-26',
  },
}

export function putWindowPoster(k: VenueKit, project: Exhibit, x: number, z: number, sill: number, windowWidth: number) {
  const { name, line, paper, ink, accent, note, artwork } = posters[project.kind]
  const width = Math.min(.69, windowWidth * .62)
  const height = .96
  const y = sill + height * .5 + .12
  const side = x < 0 ? -1 : 1
  const left = x + side * (windowWidth - width) * .33
  k.box(left,y,z-.009,width+.046,height+.046,.026,'#766954',[0,0,0],'metal')
  k.paint(left,y,z+.009,width,height,(ctx,w,h) => {
    ctx.scale(w/288,h/400)
    ctx.fillStyle = paper
    ctx.fillRect(0,0,288,400)
    ctx.strokeStyle = ink
    ctx.lineWidth = 2
    ctx.strokeRect(10,10,268,380)
    ctx.fillStyle = ink
    ctx.font = displayFace(44)
    ctx.fillText(name,28,72,232)
    ctx.font = project.kind === 'easel' ? displayFace(44) : textFace(21,600)
    ctx.fillText(line,30,112,226)

    if (artwork) {
      ctx.strokeStyle = accent
      ctx.lineWidth = 4
      ctx.lineCap = ctx.lineJoin = 'round'
      ctx.stroke(new Path2D(artwork))
    } else if (project.kind === 'terminal') {
      ctx.strokeRect(31,145,228,169)
      for (let row=0;row<2;row++) for (let column=0;column<3;column++) {
        const u=52+column*63, v=169+row*67
        ctx.beginPath()
        ctx.roundRect(u,v,57,48,8)
        if (row === 0 && column === 1) ctx.fill()
        else ctx.stroke()
      }
    } else if (project.kind === 'easel') {
      ctx.fillRect(32,150,226,170)
      ctx.fillStyle = accent
      ctx.beginPath()
      ctx.arc(183,207,53,0,Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#e5b486'
      ctx.beginPath()
      ctx.moveTo(32,299)
      ctx.bezierCurveTo(93,248,180,249,258,184)
      ctx.lineTo(258,320)
      ctx.lineTo(32,320)
      ctx.closePath()
      ctx.fill()
    } else {
      for (let row=0;row<3;row++) {
        const v=153+row*55
        ctx.strokeRect(35,v,212,39)
        ctx.fillRect(52,v+13,14,13)
        ctx.fillRect(81,v+17,133-row*14,5)
        if (row<2) ctx.fillRect(140,v+39,3,16)
      }
    }
    ctx.fillStyle = ink
    ctx.font = textFace(20,600)
    ctx.fillText(note,32,360,224)
  })
}
