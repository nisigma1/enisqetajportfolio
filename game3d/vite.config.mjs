import { defineConfig } from 'vite'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { readingEntry } from './src/world-access.ts'

// The pinned compatibility package ships identical WASM twice: as a file and a
// base64 literal. Keep its complete bindings, but stream the verified binary.
export default defineConfig({
  plugins: [{
    name: 'stream-rapier-wasm',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(_html, { bundle }) {
        const game = Object.values(bundle ?? {}).find(entry =>
          entry.type === 'chunk' && entry.facadeModuleId?.replaceAll('\\', '/').endsWith('/src/game/game.ts'))
        return game ? [{
          tag: 'script',
          injectTo: 'head-prepend',
          children: `if (!${readingEntry}.test(location.hash)) {
            const preload = document.createElement('link');
            preload.rel = 'modulepreload';
            preload.href = ${JSON.stringify('/' + game.fileName)};
            document.head.append(preload);
          }`,
        }, {
          tag: 'script',
          injectTo: 'head',
          children: `if (['', '#/', '#/welcome', '#welcome'].includes(location.hash)) {
            const preload = document.createElement('link');
            preload.rel = 'preload';
            preload.as = 'image';
            preload.fetchPriority = 'high';
            preload.href = matchMedia('(max-width: 720px) and (orientation: portrait)').matches
              ? '/media/visit-district-portrait.webp' : '/media/visit-district.webp';
            document.head.append(preload);
          }`,
        }] : []
      },
    },
    async transform(source, id) {
      if (!id.replaceAll('\\', '/').endsWith('/@dimforge/rapier3d-compat/dist/rapier.mjs')) return
      const wasm = await readFile(join(dirname(id), 'rapier_wasm3d_bg.wasm'))
      const embedded = /[\w$]+\.toByteArray\("([A-Za-z0-9+/=]{100000,})"\)\.buffer/.exec(source)
      if (!embedded || !Buffer.from(embedded[1], 'base64').equals(wasm))
        this.error('The Rapier bindings and the standalone physics binary must match.')
      // A .gz suffix makes some static hosts decompress this transport layer
      // before fetch sees it. The .bin resource carries the same gzip bytes.
      const packed = this.emitFile({ type: 'asset', name: 'physics.wasm.bin', source: gzipSync(wasm, { level: 9 }) })
      const plain = this.emitFile({ type: 'asset', name: 'physics.wasm', source: wasm })
      const transport = `(typeof DecompressionStream === 'function'
        ? fetch(import.meta.ROLLUP_FILE_URL_${packed}).then(response => {
            if (!response.ok || !response.body) throw new Error('Physics could not be downloaded')
            return new Response(response.body.pipeThrough(new DecompressionStream('gzip')), {headers:{'Content-Type':'application/wasm'}})
          })
        : fetch(import.meta.ROLLUP_FILE_URL_${plain}))`
      return { code: source.slice(0, embedded.index) + transport + source.slice(embedded.index + embedded[0].length), map: null }
    },
  }],
})
