import { displayFace, textFace } from '../type'
import type { Exhibit } from './exhibits'
import type { VenueKit } from './venue-kit'

const posters = {
  'malera-pos': { name: 'Malera POS', line: 'Orders by table', paper: '#15211c', ink: '#e2fa63', note: 'Checkout showroom' },
  'leonita-bajrami': { name: 'Leonita', line: 'Bajrami', paper: '#ecddc1', ink: '#522f38', note: 'Painting gallery' },
  'chainlogic': { name: 'ChainLogic', line: 'Document verification', paper: '#152b3e', ink: '#b4eee4', note: 'Document lab' },
} as const

export function putWindowPoster(k: VenueKit, project: Exhibit, x: number, z: number, sill: number, windowWidth: number) {
  if (!(project.id in posters)) return
  const id = project.id as keyof typeof posters
  const { name, line, paper, ink, note } = posters[id]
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
    ctx.font = id === 'leonita-bajrami' ? displayFace(44) : textFace(21,600)
    ctx.fillText(line,30,112,226)

    if (id === 'malera-pos') {
      ctx.strokeRect(31,145,228,169)
      for (let row=0;row<2;row++) for (let column=0;column<3;column++) {
        const u=52+column*63, v=169+row*67
        ctx.beginPath()
        ctx.roundRect(u,v,57,48,8)
        if (row === 0 && column === 1) ctx.fill()
        else ctx.stroke()
      }
    } else if (id === 'leonita-bajrami') {
      ctx.fillRect(32,150,226,170)
      ctx.fillStyle = '#d79568'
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
