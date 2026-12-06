import * as T from 'three'
import meshURL from '../generated/district.mesh.gz?url'
export { meshURL as districtMeshURL }

type Attribute = [name: string, size: number, start: number, count: number]
type Record = { finish: string; attributes: Attribute[]; index: [number, number, number] }
export type MeshGroup = {finish: string; geometry: T.BufferGeometry}[]
export type BakedDistrict = Map<string, MeshGroup[]>

/** The artist's meshes keep their full float attributes and original triangle order.
 * A build-time index shares only identical vertices. Canvas print layouts stay live. */
export async function loadDistrictMeshes(): Promise<BakedDistrict> {
  const response = await fetch(meshURL)
  if (!response.ok || !response.body) throw Error('District mesh file unavailable')
  const data = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const size = new DataView(data).getUint32(0,true)
  const layout: {[key:string]:Record[][]} = JSON.parse(new TextDecoder().decode(new Uint8Array(data,4,size)))
  const start = Math.ceil((4+size)/4)*4
  const district: BakedDistrict = new Map()
  for (const [name,groups] of Object.entries(layout)) district.set(name,groups.map(group=>group.map(record=>{
    const geometry=new T.BufferGeometry()
    for(const [attribute,components,offset,count] of record.attributes)
      geometry.setAttribute(attribute,new T.BufferAttribute(new Float32Array(data,start+offset,count),components))
    const [offset,count,bytes]=record.index
    const Index=bytes===2?Uint16Array:Uint32Array
    geometry.setIndex(new T.BufferAttribute(new Index(data,start+offset,count),1))
    return {finish:record.finish,geometry}
  })))
  return district
}
