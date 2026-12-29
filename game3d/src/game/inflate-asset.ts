/** Keep the same texture and mesh data when the browser lacks gzip streams. */
export async function inflateAsset(response: Response): Promise<ArrayBuffer> {
  if (response.body && typeof DecompressionStream === 'function') {
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  }
  const [{ gunzipSync }, compressed] = await Promise.all([
    import('three/addons/libs/fflate.module.js'),
    response.arrayBuffer(),
  ])
  const bytes = gunzipSync(new Uint8Array(compressed))
  const buffer = bytes.buffer
  return buffer instanceof ArrayBuffer && bytes.byteOffset === 0 && bytes.byteLength === buffer.byteLength
    ? buffer : bytes.slice().buffer
}
