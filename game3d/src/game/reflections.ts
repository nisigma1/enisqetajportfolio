import * as T from 'three'

/** Six measured radiance faces per roughness level. Restore the original binary16 samples. */
const packedFiles = import.meta.glob<string>('../generated/*.bc6.gz',{eager:true,import:'default',query:'?url'})

async function packedReflection(url:string, name:string){
  const response=await fetch(url)
  if(!response.ok || !response.body)throw Error('Reflection unavailable: '+name)
  const data=new Uint8Array(await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
  const header=new DataView(data.buffer)
  const width=header.getUint16(0,true), levels=header.getUint16(2,true)
  if(width!==256 || levels!==6)throw Error('Invalid packed reflection')
  const faces=Array.from({length:6},()=>({width,height:width,mipmaps:[] as T.CompressedTextureMipmap[]}))
  let offset=4
  for(let lod=0;lod<levels;lod++){
    const size=width>>lod,bytes=Math.ceil(size/4)**2*16
    for(const face of faces){
      face.mipmaps.push({width:size,height:size,data:data.subarray(offset,offset+bytes)})
      offset+=bytes
    }
  }
  if(offset!==data.length)throw Error('Incomplete packed reflection')
  return new T.CompressedCubeTexture(faces,T.RGB_BPTC_UNSIGNED_Format)
}

export async function readReflection(name: string, blocks: boolean) {
  const url=packedFiles['../generated/'+name+'.bc6.gz']
  let texture:T.CompressedCubeTexture
  try {
    texture=blocks && url ? await packedReflection(url,name) : await readHalfFloat(name)
  } catch (error) {
    if(!blocks || !url)throw error
    texture=await readHalfFloat(name)
  }
  texture.name = name
  texture.isPMREMTexture = true
  texture.colorSpace = T.LinearSRGBColorSpace
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.magFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

async function readHalfFloat(name:string) {
  const response = await fetch('/materials/' + name + '.pmrem')
  if (!response.ok || !response.body) throw new Error('Reflection unavailable: ' + name)
  const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
  const bytes = new Uint8Array(await new Response(stream).arrayBuffer())
  const header = new DataView(bytes.buffer)
  const width = header.getUint16(0, true), levels = header.getUint16(2, true)
  if (width !== 256 || levels !== 6) throw new Error('Invalid reflection dimensions')
  const faces = Array.from({ length: 6 }, () => ({
    width, height: width, mipmaps: [] as T.CompressedTextureMipmap[],
  }))
  let offset = 4
  for (let lod = 0; lod < levels; lod++) {
    const n = width >> lod, count = n * n
    for (const face of faces) {
      const pixels = new Uint16Array(count * 4)
      for (let c = 0; c < 3; c++) {
        const low = offset + c * 2 * count, high = low + count
        for (let y = 0; y < n; y++) {
          let prior = 0
          for (let x = 0; x < n; x++) {
            const p = y * n + x
            prior = (prior + bytes[low + p] + (bytes[high + p] << 8)) & 65535
            pixels[4 * p + c] = prior
          }
        }
      }
      for (let p = 3; p < pixels.length; p += 4) pixels[p] = 0x3c00
      face.mipmaps.push({ width: n, height: n, data: pixels })
      offset += count * 6
    }
  }
  if (offset !== bytes.length) throw new Error('Incomplete reflection')
  return new T.CompressedCubeTexture(faces, undefined, T.HalfFloatType)
}
