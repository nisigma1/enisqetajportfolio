import * as T from 'three'

const blocks = import.meta.glob<string>('../generated/*.bc7.gz',{eager:true,import:'default',query:'?url'})
export function blockTextureURL(path:string) {
  return blocks['../generated/'+path.replace('.webp','.bc7.gz')]
}
export async function readBlocks(url:string, side:number) {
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
  const texture=new T.CompressedTexture(levels,side,side,T.RGBA_BPTC_Format)
  texture.name=url
  texture.minFilter=T.LinearMipmapLinearFilter
  texture.needsUpdate=true
  return texture
}
