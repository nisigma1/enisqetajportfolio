import * as T from 'three'

const blocks = import.meta.glob<string>('../generated/*.bc7.gz',{eager:true,import:'default',query:'?url'})
export function blockTextureURL(path:string) {
  return blocks['../generated/'+path.replace('.webp','.bc7.gz')]
}
async function readLevels(url: string, side: number) {
  const response=await fetch(url)
  if(!response.ok || !response.body)throw Error('Block texture unavailable')
  const bytes=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const levels:T.CompressedTextureMipmap[]=[]
  let offset=0
  for(let size=side;size>=1;size=Math.floor(size/2)){
    const length=Math.ceil(size/4)**2*16
    levels.push({data:bytes.subarray(offset,offset+length),width:size,height:size})
    offset+=length
  }
  if(offset!==bytes.length)throw Error('Incomplete block texture')
  return levels
}

// The GPU owns the resident copy. Avoid also holding up to 36 MiB of
// uncompressed BC7 mip data in the browser heap for the whole session.
const uploaded = new Map<T.CompressedTexture, {url: string; side: number}>()
export async function restoreBlocks() {
  for (const [texture, source] of [...uploaded]) {
    const levels = await readLevels(source.url, source.side)
    if (uploaded.get(texture) !== source) continue
    uploaded.delete(texture)
    texture.mipmaps = levels
    texture.needsUpdate = true
  }
}

export async function readBlocks(url:string, side:number) {
  const levels = await readLevels(url, side)
  const texture=new T.CompressedTexture(levels,side,side,T.RGBA_BPTC_Format)
  texture.onUpdate = () => {
    texture.mipmaps = []
    uploaded.set(texture, {url, side})
  }
  texture.addEventListener('dispose', () => uploaded.delete(texture))
  texture.name=url
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return texture
}
