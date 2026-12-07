import * as T from 'three'
import { Masonry, seeded, glowTexture, V } from './world-kit'
import { cityBuildings, outlyingStreetY, sky } from './world-city'
import { createPlanting } from './planting'
import {
  surfaceMaterial,
  setSurfaceQuality,
  disposeSurfaceImages,
  releaseSurface,
  type SurfaceQuality,
} from './surfaces'
import { bounds, type Obstacle } from './level'
import { bridges, canal, canalEndX, canalOutlets, canalPortalX, districtPlan, groundAt } from './terrain'
import { makeBench, makeLamp, guard } from './street-furniture'
import { makeQuayGround } from './quay-ground'
import type { BakedDistrict } from './baked-mesh'
import { StreetModel, type StreetPose } from './street-model'
import { addSquareDirectory } from './square-directory'
import { directoryMast } from './directory'
import { streetSurfaceLayer } from './house-visibility'
import { canalWater } from './canal-water'

export const aerialGroundLayer = 4

const iron = '#354242',
  bronze = '#b29770',
  wood = '#b88e67'
export function createWorld(
  scene: T.Scene,
  obstacles: Obstacle[],
  baked?: BakedDistrict,
  blocks = false,
) {
  const streetModel = (name: string, recipe: () => StreetModel) => {
    const group = baked?.get(name)?.[0]
    return group ? StreetModel.fromBaked(group) : recipe()
  }
  const group = new T.Group()
  group.name = 'Canal Quarter'
  scene.add(group)
  const m = new Masonry()
  group.add(m.group)
  const ambientSky = sky(scene, blocks)
  const planting = createPlanting(group)
  const haze = new T.FogExp2('#c9cfc9', 0.0096)
  scene.fog = haze
  const hemi = new T.HemisphereLight('#dceaf3', '#aa9980', 1.13)
  const sun = new T.DirectionalLight('#ffe5c7', 2.95)
  sun.position.copy(ambientSky.sunDirection).multiplyScalar(46)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -22,
    right: 22,
    top: 22,
    bottom: -22,
    near: 1,
    far: 90,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.00018
  sun.shadow.normalBias = 0.024
  sun.shadow.radius = 2
  group.add(hemi, sun)
  const rand = seeded(84473),
    gradient = glowTexture()
  const disposables: { dispose(): void }[] = [gradient]
  function reg(
    x: number,
    z: number,
    w: number,
    d: number,
    minY: number,
    maxY: number,
    yaw = 0,
  ) {
    obstacles.push({ x, z, w, d, minY, maxY, yaw })
  }
  const v = (x: number, y: number, z: number) => V(x, y, z)
  const plane = (
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    material: T.Material,
  ) => {
    const geometry = new T.PlaneGeometry(w, d),
      mesh = new T.Mesh(geometry, material)
    mesh.rotation.x = -Math.PI / 2
    mesh.position.set(x, y, z)
    group.add(mesh)
    disposables.push(geometry)
    return mesh
  }
  const streetDepth = new T.MeshBasicMaterial({ colorWrite: false })
  disposables.push(streetDepth)
  const pavingMat = surfaceMaterial('paving', { color: '#f1eee5' })
  const asphalt = surfaceMaterial('asphalt', { color: '#b5b3ac' })
  const outskirts = surfaceMaterial('asphalt', { color: '#828277' })
  const limestone = surfaceMaterial('stone', { color: '#ddd8ce' })
  function paved(
    x: number,
    z: number,
    w: number,
    d: number,
    y: number,
    mat = pavingMat,
    tile = 2.5,
    cutouts: {x: number; z: number; w: number; d: number}[] = [],
  ) {
    const mesh = plane(x, y, z, w, d, mat)
    mesh.layers.set(streetSurfaceLayer)
    if (cutouts.length) {
      const X = [x-w/2,x+w/2,...cutouts.flatMap(c=>[c.x-c.w/2,c.x+c.w/2])].sort((a,b)=>a-b)
      const Z = [z-d/2,z+d/2,...new Set(cutouts.flatMap(c=>[c.z-c.d/2,c.z+c.d/2]))].sort((a,b)=>a-b)
      const pos:number[]=[],uv:number[]=[],indices:number[]=[]
      for (let i=0;i<X.length-1;i++) for (let j=0;j<Z.length-1;j++) {
        const cx=(X[i]+X[i+1])/2,cz=(Z[j]+Z[j+1])/2
        if(cutouts.some(c=>Math.abs(cx-c.x)<c.w/2&&Math.abs(cz-c.z)<c.d/2))continue
        const start=pos.length/3
        for(const [px,pz] of [[X[i],Z[j]],[X[i],Z[j+1]],[X[i+1],Z[j+1]],[X[i+1],Z[j]]]){
          pos.push(px-x,z-pz,0);uv.push((px-x)/w+.5,(z-pz)/d+.5)
        }
        indices.push(start,start+1,start+2,start,start+2,start+3)
      }
      mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
      mesh.geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
      mesh.geometry.deleteAttribute('normal')
      mesh.geometry.setIndex(indices);mesh.geometry.computeVertexNormals()
    }
    mesh.receiveShadow = true
    // Shade exposed road pixels after nearby opaque objects have filled depth.
    mesh.renderOrder = w > 100 ? 8 : w > 40 ? 7 : 6
    const uv = mesh.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++)
      uv.setXY(
        i,
        (x - w / 2 + uv.getX(i) * w) / tile,
        (-z - d / 2 + uv.getY(i) * d) / tile,
      )
    mesh.geometry.computeTangents()
    const depth = new T.Mesh(mesh.geometry, streetDepth)
    depth.layers.set(streetSurfaceLayer)
    depth.renderOrder = -9
    depth.position.copy(mesh.position)
    depth.rotation.copy(mesh.rotation)
    group.add(depth)
  }
  // The walking surfaces already cover both banks. Only their vertical sides
  // are exposed, so an additional full-area stone top would be shaded twice.
  const bankWidth = 55
  const southGround = { z: 9.5, length: 28 }
  const northGround = { z: -21.4, length: 27.8 }
  for (const [z, y, h, length, tone] of [
    [southGround.z, -1.021, 2.038, southGround.length, '#b2afa4'],
    [northGround.z, -0.571, 2.938, northGround.length, '#aaa89b'],
  ] as const) {
    for (const side of [-1, 1]) {
      m.box(side * (bankWidth / 2 - .02), y, z, 0.04, h, length, tone)
      m.box(0, y, z + side * (length / 2 - 0.02), bankWidth, h, 0.04, tone)
    }
  }
  paved(0, southGround.z, bankWidth, southGround.length, 0, pavingMat, 2.5)
  const serviceLane={x:0,z:-21.6,w:35,d:1.85}
  paved(0, northGround.z, bankWidth, northGround.length, canal.northHeight, pavingMat, 2.5, [serviceLane])
  const outerWidth = 187
  paved(0, 50.5, outerWidth, 110, outlyingStreetY.south, outskirts, 2.08)
  paved(0, -55.5, outerWidth, 96, outlyingStreetY.north, outskirts, 2.08)
  // Keep the rise between the two street levels continuous beyond each culvert.
  for (const [left, right] of [[-outerWidth/2, -canalEndX], [canalEndX, outerWidth/2]]) {
    const slope = new T.BufferGeometry()
    const points = [[left, outlyingStreetY.north, canal.north], [left, outlyingStreetY.south, canal.south],
      [right, outlyingStreetY.south, canal.south], [right, outlyingStreetY.north, canal.north]]
    slope.setAttribute('position', new T.Float32BufferAttribute(points.flat(), 3))
    slope.setAttribute('uv', new T.Float32BufferAttribute(points.flatMap(([x,,z]) => [x / 2.08, -z / 2.08]), 2))
    slope.setIndex([0, 1, 2, 0, 2, 3])
    slope.computeVertexNormals()
    slope.computeTangents()
    const apron = new T.Mesh(slope, outskirts)
    apron.name = 'Street continuation beyond the culvert'
    apron.receiveShadow = true
    apron.layers.set(streetSurfaceLayer)
    apron.renderOrder = 7
    group.add(apron)
    disposables.push(slope)
  }
  // At aerial height the two street slabs are visible beyond the culverts.
  // A distant ground plane closes their horizon without adding street draws.
  const aerialGround = plane(0, -1.07, 0, 410, 410, outskirts)
  aerialGround.layers.set(aerialGroundLayer)
  aerialGround.renderOrder = 9
  const aerialUV = aerialGround.geometry.attributes.uv
  for (let i = 0; i < aerialUV.count; i++)
    aerialUV.setXY(i, (aerialUV.getX(i) - .5) * (410 / 2.08), (aerialUV.getY(i) - .5) * (410 / 2.08))
  aerialGround.geometry.computeTangents()
  // The canal bed and banks continue into the culverts beyond the walkable quay.
  paved(0, -6, 2 * canalEndX, 3.14, -0.96, limestone, 1.53)

  const stoneTones = ['#d0c3ab','#c8bfae','#dacfba','#c4bdaf']
  const quayGround = streetModel('quay', makeQuayGround).finish(group, [], 'Quay paving')
  disposables.push(quayGround)
  // The service lane follows the back of the north row.
  paved(serviceLane.x,serviceLane.z,serviceLane.w,serviceLane.d,canal.northHeight,asphalt,2.08)
  const lampGlows: {
    x: number
    y: number
    z: number
    w: number
    d: number
    color: string
    alpha: number
  }[] = []
  function decal(
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    color: string,
    alpha: number,
  ) {
    lampGlows.push({ x, y, z, w, d, color, alpha })
  }
  function contact(x: number, y: number, z: number, w: number, d: number) {
    decal(x, y + 0.02, z, w, d, '#473f32', 0.36)
  }
  // An open bronze ribbon catches the afternoon light without filling the sightline.
  const ribbon = new T.Shape()
  ribbon.moveTo(-.47,.02)
  ribbon.bezierCurveTo(-.34,.44,-.30,.86,-.16,1.22)
  ribbon.bezierCurveTo(.01,1.65,.36,1.95,.57,1.88)
  ribbon.bezierCurveTo(.73,1.80,.66,1.52,.52,1.26)
  ribbon.bezierCurveTo(.37,.94,.19,.62,.24,.31)
  ribbon.lineTo(.44,.02)
  ribbon.lineTo(.18,.02)
  ribbon.bezierCurveTo(.04,.23,-.06,.34,-.16,.32)
  ribbon.lineTo(-.24,.02)
  ribbon.closePath()
  const opening = new T.Path()
  opening.moveTo(-.15,.48)
  opening.bezierCurveTo(.03,.48,.20,.86,.36,1.19)
  opening.bezierCurveTo(.45,1.33,.53,1.55,.46,1.62)
  opening.bezierCurveTo(.38,1.67,.15,1.44,.03,1.17)
  opening.bezierCurveTo(-.08,.91,-.14,.67,-.15,.48)
  opening.closePath()
  ribbon.holes.push(opening)
  const sculptureGeometry = new T.ExtrudeGeometry(ribbon, {
    depth:.075, bevelEnabled:true, bevelThickness:.011, bevelSize:.012, bevelSegments:2, curveSegments:12,
  })
  const copper = new T.MeshStandardMaterial({color:'#ab7958',roughness:.37,metalness:.78})
  const seamMetal = new T.MeshStandardMaterial({color:'#51716b',roughness:.49,metalness:.72})
  const sculpture = new T.Mesh(sculptureGeometry,[copper,seamMetal])
  const sculptureX = districtPlan.axisX - 5.45, sculptureZ = 3.35
  const plinthY = groundAt(sculptureX, sculptureZ)
  sculpture.position.set(sculptureX, plinthY + .473, sculptureZ)
  sculpture.rotation.y=.39
  sculpture.castShadow=sculpture.receiveShadow=true
  group.add(sculpture)
  disposables.push(sculptureGeometry,copper,seamMetal)
  m.add('box','#b2a18a',sculptureX,plinthY+.21,sculptureZ,1.14,.42,1.09,.15,0,0,'neutral')
  m.add('box','#786751',sculptureX,plinthY+.446,sculptureZ,.82,.052,.74,.15,0,0,'metal')
  reg(sculptureX,sculptureZ,1.14,1.09,plinthY,plinthY+2.46,.15)
  contact(sculptureX,plinthY,sculptureZ,1.39,1.34)
  // The stone coping turns continuously into an arched bridge at each crossing.
  const edges: [number, number][] = []
  const bankLimit = 23.65
  let bankStart = -bankLimit
  for (const bridge of [...bridges].sort((a, b) => a.x - b.x)) {
    edges.push([bankStart, bridge.x - bridge.width / 2])
    bankStart = bridge.x + bridge.width / 2
  }
  edges.push([bankStart, bankLimit])
  for (const bank of [canal.south, canal.north]) {
    const north = bank < -6,
      floor = north ? 0.9 : 0,
      direction = north ? 1 : -1
    for (let row = 0; row < (north ? 4 : 2); row++) {
      for (let i = -23; i <= 22; i++) {
        const X = i * 1.25 + (row % 2 ? 0.62 : 0)
        const wet = row === (north ? 3 : 1)
        m.box(
          X,
          floor - row * 0.46 - 0.23,
          bank + direction * 0.026,
          1.214 + .011 * Math.sin(i * 6.1 + row),
          .422 + .014 * Math.cos(i * 7.3 + row * 2.7),
          .16,
          (wet ? ['#635f4b', '#646e54', '#5d6756', '#77705c']
               : ['#a6a599', '#b4aea1', '#999c90', '#bcb4a7'])[Math.abs(i * 3 + row) % 4],
          0, 'matte',
        )
      }
    }
    for (const side of [-1, 1]) {
      const width = canalEndX - bankLimit
      m.box(side * (bankLimit + width / 2), floor - .14, bank - direction * .10,
        width, .28, .55, '#aaa295', 0, 'quarry')
    }
    for (const [left, right] of edges) {
      const blocks=Math.ceil((right-left)/.94),length=(right-left)/blocks
      for(let i=0;i<blocks;i++)m.box(left+(i+.5)*length,floor+.010,bank-direction*.07,
        length-.008,.095,.41,'#d4cebd')
      const start = left + 0.06,
        end = right - 0.06
      const railZ=bank-direction*.15
      guard(m,{x:start,z:railZ,y:floor+.0575},{x:end,z:railZ,y:floor+.0575},()=>floor+.0575)
      reg(
        (start + end) / 2,
        bank - direction * 0.15,
        end - start,
        0.16,
        floor,
        floor + 1.075,
      )
    }
  }
  for (const side of [-1, 1]) {
    const mouth = side * canalPortalX
    const length = canalEndX - canalPortalX
    const center = mouth + side * length / 2
    m.box(center, 1.01, -6, length + .12, .43, 3.37, '#8d877a', 0, 'quarry')
    m.box(center, 1.24, -6, length, .08, 3.67, '#afa696', 0, 'quarry')
    // Shadows alone cannot hide a straight cut in the surface at the end.
    // A closed channel behind the arch supplies an actual dark recess.
    m.box(side * (canalEndX - .12), -.01, -6, .18, 1.8, 3.07, '#242b29', 0, 'neutral')
    for (const z of [canal.south, canal.north])
      m.box(center, .045, z, length + .16, 1.86, .4, '#8d8678', 0, 'quarry')
    for (let i = 0; i < 14; i++) {
      const segment = Math.PI / 14
      const a = i * segment, b = a + segment
      const point = (angle: number) => v(mouth, -.49 + 1.29 * Math.sin(angle), -6 + 1.49 * Math.cos(angle))
      m.beam(point(a), point(b), .302, stoneTones[(i + side + 4) % 4], 'box', 'quarry')
      const z = -6 + 1.49 * Math.cos((a + b) / 2)
      const top = -.49 + 1.29 * Math.max(Math.sin(a), Math.sin(b)) + .075
      const width = 1.49 * (Math.cos(a) - Math.cos(b))
      if (top < .8) m.box(mouth, (top + .86) * .5, z, .27, .86 - top, width + .012, '#9b9385', 0, 'quarry')
    }
  }
  // Show the playable perimeter where a street would otherwise look open.
  // Keep both canal openings clear and leave the service lane inside the wall.
  const { left, right, back, front } = bounds
  function boundary(a: T.Vector3, b: T.Vector3, north: boolean) {
    const span = a.distanceTo(b)
    const count = Math.ceil(span / 2.15)
    const at = (t: number, height: number) => v(
      T.MathUtils.lerp(a.x, b.x, t), a.y + height, T.MathUtils.lerp(a.z, b.z, t),
    )
    const color = north ? '#a39883' : '#b5aa97'
    const plinth = north ? .62 : .42
    const mid = at(.5, 0)
    const alongX = a.z === b.z
    const wall = (pos: T.Vector3, length: number, height: number, width: number, tint: string) =>
      m.box(pos.x, pos.y, pos.z, alongX ? length : width, height, alongX ? width : length, tint, 0, 'quarry')
    wall(at(.5, plinth / 2), span, plinth, .23, color)
    wall(at(.5, plinth + .024), span + .03, .079, .34, '#c0b8a3')
    for (let i = 0; i <= count; i++) {
      wall(at(i / count, .52), .32, 1.04, .35, color)
      wall(at(i / count, 1.058), .37, .065, .39, '#c7bfae')
    }
    const metal = north ? '#5d5c53' : '#52605b'
    for (const height of [.83, 1.00]) m.beam(at(0, height), at(1, height), .037, metal, 'box', 'metal')
    for (let i = 1; i < count * 6; i++) {
      if (i % 6 === 0) continue
      const t = i / (count * 6)
      m.beam(at(t, plinth + .06), at(t, 1.01), .022, metal, 'box', 'metal')
    }
    reg(mid.x, mid.z, alongX ? span : .33, alongX ? .33 : span, a.y, a.y + 1.12)
  }
  boundary(v(left, 0, front + .16), v(right, 0, front + .16), false)
  boundary(v(left, canal.northHeight, back - .16), v(right, canal.northHeight, back - .16), true)
  for (const edge of [left - .16, right + .16]) {
    boundary(v(edge, 0, canal.south + .18), v(edge, 0, front), false)
    boundary(v(edge, canal.northHeight, back), v(edge, canal.northHeight, canal.north - .22), true)
  }
  for (const outlet of canalOutlets) {
    const { x, z, toward } = outlet
    const face = z + toward * .119
    m.add('round', '#7a715e', x, -.585, face, .34, .068, .31, 0, 0, Math.PI / 2, 'quarry')
    m.add('round', '#26322e', x, -.585, face + toward * .043, .237, .023, .21, 0, 0, Math.PI / 2, 'metal')
    for (const dx of [-.064, 0, .064])
      m.box(x + dx, -.586, face + toward * .059, .012, .14, .018, '#878274', 0, 'metal')
  }
  for (const b of bridges) {
    const x = b.x,
      w = b.width
    m.box(x, 0.642, -6, w, 0.375, 3.04, '#bab7a9')
    // Each bay follows the existing radial ribs. The stone soffit joins
    // them across the span below the walking deck.
    for (let i = 0; i < 12; i++) {
      const a = i * Math.PI / 12, b = (i + 1) * Math.PI / 12
      const z1 = -6 + 1.50 * Math.cos(a), z2 = -6 + 1.50 * Math.cos(b)
      const y1 = -.62 + 1.15 * Math.sin(a), y2 = -.62 + 1.15 * Math.sin(b)
      m.add('box', stoneTones[i % 4], x, (y1 + y2) * .5 + .064, (z1 + z2) * .5,
        w - .14, .125, Math.hypot(y2 - y1, z2 - z1) + .016, 0, 0,
        -Math.atan2(y2 - y1, z2 - z1), 'matte')
    }
    for (const side of [-1, 1]) {
      const ribX = x + side * (w / 2 - 0.085)
      const arch = (n: number) => {
        const angle = n * Math.PI / 12
        return v(ribX, -0.62 + 1.15 * Math.sin(angle), -6 + 1.5 * Math.cos(angle))
      }
      for (let i = 0; i < 12; i++)
        m.beam(arch(i), arch(i + 1), 0.23, stoneTones[i % 4], 'box', 'matte')
    }
    const half=w/2
    for (const end of [-1, 1]) {
      const railX = x + end * (half - 0.08)
      const base=x===bridges[0].x?.045:0
      guard(m,{x:railX,z:-7.55,y:.9},{x:railX,z:-4.5,y:.9},groundAt)
      guard(m,{x:railX,z:-4.5,y:.9},{x:railX,z:canal.rampStart,y:base},groundAt,true)
      for (let n = 0; n < 5; n++) {
        const za = -7.5 + 1.26 * (n + 0.5),
          y = za <= -4.5 ? 0.9 : Math.max(0, (0.9 * (-1.2 - za)) / 3.3)
        reg(railX, za, 0.15, 1.26, y - 0.1, y + 1.00)
      }
      for (const z of [-7.75, -4.22]) {
        const pillarY = groundAt(railX,z)
        const foot = Math.min(...[-1, 1].flatMap(side => [-1, 1].map(end =>
          groundAt(railX + side * .207, z + end * .216)))) - .012
        const plinth = pillarY + .111
        m.box(railX, (foot + plinth) / 2, z, .414, plinth - foot, .432, '#aba594', 0, 'quarry')
        for (let row = 0; row < 3; row++) {
          const y = pillarY + .112 + (row + .5) * .254
          m.box(railX, y, z, .352, .248, .386, stoneTones[row], 0, 'quarry')
          if (row < 2) m.box(railX, y + .127, z, .330, .008, .364, '#8a8476', 0, 'quarry')
        }
        m.box(railX, pillarY + .896, z, .396, .064, .416, '#b9b3a4', 0, 'quarry')
        m.box(railX, pillarY + .941, z, .478, .040, .489, '#d1c7b3', 0, 'quarry')
        m.add('coping', '#d6cbb7', railX, pillarY + 1.044, z, .466, .169, .477, 0, 0, 0, 'quarry')
        reg(railX, z, .47, .48, foot, pillarY + 1.17)
      }
    }
  }
  const waterUniform = { value: 0 }
  const waterMat = canalWater(waterUniform)
  const water = plane(0, -0.85, -6, 2 * canalEndX - .25, 3.12, waterMat)
  water.name = 'Canal'
  water.layers.set(streetSurfaceLayer)
  disposables.push(waterMat)
  // Small transverse drains sit away from the bridge throat and clear axes.
  function drain(x: number,z: number) {
    const y=groundAt(x,z)
    m.box(x,y+.002,z,.55,.005,.256,'#3e4441',0,'metal')
    for(const s of [-1,1]){
      m.box(x+s*.265,y+.005,z,.019,.010,.258,'#8c8875',0,'metal')
      m.box(x,y+.005,z+s*.12,.53,.010,.018,'#8c8875',0,'metal')
    }
    for(let n=0;n<9;n++)m.box(x-.205+n*.051,y+.004,z,.021,.009,.218,'#777c71',.135,'metal')
  }
  for(const [x,z] of [[-6.24,-.96],[9.05,-.96],[-11.2,-3.6],[16,-11.8],[-5,-11.8],[-18.7,5.95],[17,5.95]])
    drain(x,z)
  const benchPoses:StreetPose[]=[],lampPoses:StreetPose[]=[]
  function bench(x:number,z:number,yaw=0){
    const y=groundAt(x,z)
    benchPoses.push({x,y,z,yaw});reg(x,z,2.25,.68,y,y+.966,yaw)
    contact(x,y,z,2.62,.94)
  }
  function tree(x: number, z: number, s = 1, _variant = false) {
    const y = groundAt(x,z)
    const grate = (dx: number, dz: number, w: number, d: number, tint: string) =>
      m.box(x + dx * s, y + .037, z + dz * s, w * s, .055, d * s, tint, 0, 'metal')
    // The soil is below the bars and roots have a clear circular collar.
    m.box(x, y + .004, z, 1.39 * s, .012, 1.39 * s, '#453c31', 0, 'neutral')
    for (const edge of [-1, 1]) {
      grate(edge * .708, 0, .064, 1.48, '#655e50')
      grate(0, edge * .708, 1.352, .064, '#655e50')
    }
    for (let i = 0; i < 10; i++) {
      const across = (i - 4.5) * .134
      const gap = Math.sqrt(Math.max(0, .295 ** 2 - across ** 2))
      if (gap > 0) {
        for (const edge of [-1, 1]) grate(across, edge * (gap + .677) / 2, .031, .677 - gap, '#595b52')
      } else grate(across, 0, .031, 1.354, '#595b52')
    }
    planting.add(x, y + .013, z, s, Math.floor(rand() * 100000))
    contact(x, y, z, 2.44 * s, 1.99 * s)
    reg(x, z, 1.4 * s, 1.4 * s, y, y + 0.07)
    reg(x, z, 0.35 * s, 0.35 * s, y, y + 2.18 * s)
  }
  function planter(x: number, z: number, s = 1) {
    const y = groundAt(x,z)
    m.add('tapered', '#bfa287', x, y + 0.3 * s, z, 0.77 * s, 0.59 * s, 0.77 * s)
    m.add('column', '#c9ac92', x, y + 0.58 * s, z, 0.71 * s, 0.08 * s, 0.71 * s)
    m.add(
      'round',
      '#605547',
      x,
      y + 0.626 * s,
      z,
      0.6 * s,
      0.019,
      0.6 * s,
      0,
      0,
      0,
      'neutral',
    )
    planting.add(x, y + 0.6 * s, z, s, Math.floor(rand() * 100000), true)
    reg(x, z, 0.77 * s, 0.77 * s, y, y + 1.03 * s)
    contact(x, y, z, 1.08 * s, 1.05 * s)
  }
  function lamp(x:number,z:number,s=1){
    const y=groundAt(x,z)
    lampPoses.push({x,y,z,scale:s})
    reg(x,z,.405*s,.405*s,y,y+.19*s)
    reg(x,z,.20*s,.20*s,y+.19*s,y+2.80*s)
    reg(x,z,.54*s,.54*s,y+2.80*s,y+3.72*s)
    contact(x,y,z,.84*s,.84*s)
  }
  for (const [x, z, s] of [
    [-4.6, -3.75, 1], [7.4, -3.75, 1],
    [-14, -8.3, .92], [16, -8.3, .9],
    [-5.6, 5.15, 1.04], [8.4, 5.15, 1],
    [-5, -8.24, 1], [7.4, -8.24, 1],
    [17.75, 7.95, .9], [-19.1, 7.95, .9],
  ])
    lamp(x, z, s)
  for (const [x, z, a] of [
    [-8.2, -3.58, 0], [11, -3.58, 0],
    [-7.1, -8.27, Math.PI], [10, -8.27, Math.PI],
    [-5.36, 3.31, Math.PI / 2], [8.16, 2.23, -Math.PI / 2],
    [-1.83, -16.75, Math.PI / 2], [4.63, -16.75, -Math.PI / 2],
  ])
    bench(x, z, a)
  for (const [x, z, s, b] of [
    [-5.35, .47, .91, 0], [8.12, .47, .91, 1],
    [-5.38, 4.77, .78, 1], [8.16, 4.63, .78, 0],
    [-5.17, -12, .93, 0], [7.45, -12, .93, 1],
    [-18.9, 5.1, 1.07, 1], [19.1, 5.1, 1.07, 0],
    [-17.6, -20.2, 1.2, 0], [16.9, -20.2, 1.2, 0],
    [-1.83, -19.1, .83, 0], [4.63, -19.1, .83, 1],
  ])
    tree(x, z, s, !!b)
  for (const [x, z, s] of [
    [-4.96, 1.45, .76], [7.82, 1.38, .76],
    [-4.8, 4.77, .66], [7.72, 4.37, .66],
    [-17.65, -11.75, .78], [18.7, -12.05, .78],
    [-10.2, 9.05, .74], [5.79, 9.05, .74],
  ])
    planter(x, z, s)
  // The sketch courier's step-through bicycle is chained beside the west bench.
  function bicycle(x: number, z: number) {
    const wheel = 0.34,
      y = 0.042 + wheel
    for (const a of [-0.57, 0.6]) {
      m.add('rim', '#2e3640', x + a, y, z, 0.68, 0.68, 0.88)
      m.add('rim', '#aa9991', x + a, y, z, 0.62, 0.62, 0.49)
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 8
        m.beam(
          v(x + a + Math.cos(ang) * 0.305, y + Math.sin(ang) * 0.305, z),
          v(x + a - Math.cos(ang) * 0.305, y - Math.sin(ang) * 0.305, z),
          0.011,
          '#aaa1a0',
        )
      }
    }
    const rear = v(x - 0.57, y, z),
      front = v(x + 0.6, y, z),
      crank = v(x - 0.05, 0.35, z),
      seat = v(x - 0.27, 0.94, z),
      head = v(x + 0.39, 0.92, z)
    for (const [a, b] of [
      [rear, crank],
      [rear, seat],
      [crank, seat],
      [crank, head],
      [seat.clone().setY(0.63), head],
      [head, front],
    ]) {
      m.beam(a, b, 0.053, '#bc8663')
    }
    m.beam(head, v(x + 0.36, 1.08, z), 0.029, '#948288')
    m.beam(
      v(x + 0.36, 1.08, z - 0.19),
      v(x + 0.36, 1.08, z + 0.19),
      0.034,
      '#423c46',
    )
    m.add('ball', '#503d38', x - 0.28, 0.97, z, 0.27, 0.089, 0.17)
    m.add('rim', '#90938b', crank.x, crank.y, z + 0.055, 0.2, 0.2, 0.23, 0, 0, 0, 'metal')
    for (const side of [-1, 1]) {
      const pedal = v(crank.x + side * 0.09, crank.y - side * 0.11, z + side * 0.072)
      m.beam(v(crank.x, crank.y, pedal.z), pedal, 0.025, iron)
      m.box(pedal.x, pedal.y, pedal.z + side * 0.05, 0.087, 0.022, 0.12, iron, 0, 'metal')
      const basketZ = z + side * 0.176
      for (let i = 0; i < 5; i++) {
        const bx = x + 0.39 + i * 0.073
        m.beam(v(bx, 0.7, basketZ), v(bx, 0.92, basketZ), 0.015, bronze)
      }
      for (const h of [0.7, 0.81, 0.92])
        m.box(x + 0.54, h, basketZ, 0.33, 0.015, 0.015, iron, 0, 'metal')
      m.box(x + 0.54 + side * 0.16, 0.92, z, 0.015, 0.015, 0.36, iron, 0, 'metal')
    }
    m.box(x + 0.54, 0.7, z, 0.33, 0.025, 0.36, wood, 0, 'wood')
    m.beam(crank, v(x - 0.12, 0.17, z + 0.12), 0.026, '#4b4b54')
    m.box(x - 0.12, 0.17, z + 0.14, 0.12, 0.032, 0.15, '#363c49')
    reg(x, z, 1.84, 0.43, 0, 1.13)
    contact(x, 0, z, 2.33, 0.85)
  }
  bicycle(-11, -2.77)
  disposables.push(addSquareDirectory(group, m, obstacles))
  contact(directoryMast.x, groundAt(directoryMast.x, directoryMast.z), directoryMast.z, .85, .67)
  disposables.push(streetModel('lamp', makeLamp).finish(group,lampPoses,'Cast quay lanterns'),streetModel('bench', makeBench).finish(group,benchPoses,'Timber quay benches'))
  const buildings = cityBuildings(m, reg, blocks)
  const decalsBy = new Map<string, typeof lampGlows>()
  for (const d of lampGlows) {
    const key = d.color + d.alpha
    if (!decalsBy.has(key)) decalsBy.set(key, [])
    decalsBy.get(key)!.push(d)
  }
  for (const list of decalsBy.values()) {
    const mat = new T.MeshBasicMaterial({
      map: gradient,
      color: list[0].color,
      transparent: true,
      opacity: list[0].alpha,
      depthWrite: false,
      toneMapped: false,
    })
    const g = new T.PlaneGeometry(1, 1),
      mesh = new T.InstancedMesh(g, mat, list.length),
      o = new T.Object3D()
    list.forEach((d, i) => {
      o.position.set(d.x, d.y, d.z)
      o.rotation.x = -Math.PI / 2
      o.scale.set(d.w, d.d, 1)
      o.updateMatrix()
      mesh.setMatrixAt(i, o.matrix)
    })
    mesh.renderOrder = list[0].color === '#25273f' ? 1 : 2
    group.add(mesh)
    disposables.push(g, mat, mesh)
  }
  m.finish()
  function setQuality(q: SurfaceQuality) {
    planting.setQuality(q)
    const size = q === 'ultra' ? 3072 : q === 'high' ? 2048 : 1024
    if (sun.shadow.mapSize.x !== size) {
      sun.shadow.mapSize.set(size, size)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.shadow.needsUpdate = true
    }
    return setSurfaceQuality(q)
  }
  const ready = Promise.allSettled([ambientSky.ready, buildings.ready, planting.ready]).then(results => {
    group.updateWorldMatrix(true, true)
    // Water animation changes its material uniform. The street geometry itself is fixed.
    group.traverse(node => {
      node.matrixAutoUpdate = false
      node.matrixWorldAutoUpdate = false
    })
    return results
  })
  let glassReady: Promise<void> | undefined
  return {
    sun,
    ready,
    prepareGlass() {
      return glassReady ??= buildings.prepareGlass().catch((error) => {
        glassReady = undefined
        throw error
      })
    },
    setQuality,
    update(flowSeconds: number, reduced: boolean, atlas: boolean) {
      // The overhead camera is much farther away than a visitor at street level.
      haze.density = atlas ? 0.003 : 0.0092
      if (!reduced) waterUniform.value = flowSeconds
    },
    dispose() {
      scene.remove(group)
      scene.fog = null
      ambientSky.dispose()
      buildings.dispose()
      planting.dispose()
      m.dispose()
      releaseSurface(pavingMat)
      releaseSurface(asphalt)
      releaseSurface(outskirts)
      releaseSurface(limestone)
      disposeSurfaceImages()
      sun.shadow.dispose()
      disposables.forEach((x) => x.dispose())
    },
  }
}
