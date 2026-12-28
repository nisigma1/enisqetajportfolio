import * as T from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import designs from '../generated/project-wordmarks.json'
import bakedBounds from '../generated/project-wordmark-bounds.json'
import type { VenueKit } from './venue-kit'

type Wordmark = keyof typeof designs
const bleed = 45
type WordmarkBounds = [number, number, number, number]
const dimensions = bakedBounds as Partial<Record<Wordmark, WordmarkBounds>>

function surfacePart(source: T.BufferGeometry, materialIndex: number) {
  const ranges = source.groups.filter(group => group.materialIndex === materialIndex)
  const count = ranges.reduce((sum, group) => sum + group.count, 0)
  const geometry = new T.BufferGeometry()
  for (const [name, attribute] of Object.entries(source.attributes)) {
    const size = attribute.itemSize
    const data = new Float32Array(count * size)
    let offset = 0
    for (const range of ranges) {
      const values = attribute.array.subarray(range.start * size, (range.start + range.count) * size)
      data.set(values,offset)
      offset += values.length
    }
    geometry.setAttribute(name,new T.BufferAttribute(data,size))
  }
  return geometry
}

function makeLetters(path: string) {
  return new T.ExtrudeGeometry(
    new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg"><path fill="#fff" fill-rule="evenodd" d="${path}"/></svg>`)
      .paths.flatMap(item => SVGLoader.createShapes(item)),
    { depth: .065, bevelEnabled: true, bevelThickness: .006, bevelSize: 1.8, bevelSegments: 1, curveSegments: 3, steps: 1 },
  )
}
function measure(letters: T.BufferGeometry): WordmarkBounds {
  letters.computeBoundingBox()
  const bounds = letters.boundingBox!, centre = bounds.getCenter(new T.Vector3()), size = bounds.getSize(new T.Vector3())
  return [centre.x, centre.y, size.x, size.y]
}
export function measureWordmarks() {
  return Object.fromEntries((Object.keys(designs) as Wordmark[]).map(id => {
    const letters = makeLetters(designs[id].path)
    const extent = measure(letters)
    letters.dispose()
    return [id, extent]
  }))
}

/** Raised channel letters with contrasting returns and localized LED reflection. */
export function buildWordmark(k: VenueKit, id: Wordmark, x: number, y: number, z: number, width: number, height: number, mount = false) {
  const design = designs[id]
  const extent = k.hasBakedGeometry ? dimensions[id] : undefined
  const letters = extent ? undefined : makeLetters(design.path)
  const [cx,cy,w,h] = extent ?? measure(letters!)
  const scale = Math.min(width / w, height / h)
  if (letters) {
    letters.translate(-cx,-cy,0)
    letters.scale(scale,scale,1)
    // Only projecting signs need a mounting rail across the facade.
    if (mount) k.box(x,y,z-.043,w*scale+.10,h*scale+.10,.08,design.back,[0,0,0],'paint')
    const face = surfacePart(letters,0), returns = surfacePart(letters,1)
    const finish = design.finish === 'metal' ? 'metal' : 'paint'
    const edge = new T.Color(design.face).multiplyScalar(design.finish === 'metal' ? .62 : .76)
    k.ge(returns,edge,[x,y,z+.025],[1,1,1],[0,0,0],finish)
    k.ge(face,design.face,[x,y,z+.025],[1,1,1],[0,0,0],finish)
    face.dispose(); returns.dispose(); letters.dispose()
  }

  const canvas=document.createElement('canvas')
  canvas.width=384
  canvas.height=Math.round(384*(h+2*bleed)/(w+2*bleed))
  const ctx=canvas.getContext('2d')!
  const sx=canvas.width/(w+2*bleed), sy=canvas.height/(h+2*bleed)
  ctx.setTransform(sx,0,0,-sy,canvas.width/2-cx*sx,canvas.height/2+cy*sy)
  const outline=new Path2D(design.path)
  ctx.fillStyle=design.light
  ctx.shadowColor=design.light
  ctx.shadowBlur=14
  ctx.globalAlpha=.80
  ctx.fill(outline,'evenodd')
  ctx.shadowBlur=5
  ctx.globalAlpha=1
  ctx.fill(outline,'evenodd')
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  const halo=new T.PlaneGeometry((w+2*bleed)*scale,(h+2*bleed)*scale)
  halo.translate(x,y,z+.002)
  k.signBacklight(halo,map)
}
