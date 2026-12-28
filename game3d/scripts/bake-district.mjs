import { existsSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { chromium } from 'playwright-core'
import { createServer } from 'vite'

const root = fileURLToPath(new URL('../', import.meta.url))
const script = '/__district-bake.js'
const resource = '/__district-bake-transfer'
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const entry = `
  import { Group, Scene } from 'three'
  import { VenueKit } from '/src/game/venue-kit.ts'
  import { createVenues } from '/src/game/venues.ts'
  import { venues } from '/src/game/level.ts'
  import { makeQuayGround } from '/src/game/quay-ground.ts'
  import { makeLamp, makeBench } from '/src/game/street-furniture.ts'
  import { measureWordmarks } from '/src/game/project-wordmarks.ts'

  export async function bake() {
    const layout = {}, chunks = []
    let offset = 0
    function write(array) {
      const start = offset
      const bytes = new Uint8Array(array.buffer, array.byteOffset, array.byteLength)
      const padding = (4 - bytes.length % 4) % 4
      chunks.push(bytes, new Uint8Array(padding))
      offset += bytes.length + padding
      return start
    }
    function pack(finish, geometry) {
      const attributes = Object.entries(geometry.attributes).map(([key, attr]) => {
        if (!(attr.array instanceof Float32Array)) throw Error('Expected float attributes in ' + finish)
        return [key, attr.itemSize, write(attr.array), attr.array.length]
      })
      const count = geometry.attributes.position.count
      const Index = count <= 65536 ? Uint16Array : Uint32Array
      const indices = geometry.index?.array ?? Index.from({ length: count }, (_, i) => i)
      if (indices.BYTES_PER_ELEMENT !== 2 && indices.BYTES_PER_ELEMENT !== 4) throw Error('Invalid index type')
      return { finish, attributes, index: [write(indices), indices.length, indices.BYTES_PER_ELEMENT] }
    }
    const flush = VenueKit.prototype.flush
    VenueKit.prototype.flush = function(target) {
      const start = target.children.length
      flush.call(this, target)
      const id = venues.find(venue => venue.x === this.x && venue.z === this.z).id
      const group = []
      for (const mesh of target.children.slice(start)) {
        const finish = Object.keys(this.mats).find(key => this.mats[key] === mesh.material)
        if (finish) group.push(pack(finish, mesh.geometry))
      }
      ;(layout[id] ??= []).push(group)
    }
    try {
      const district = createVenues(new Scene(), [], async () => {})
      district.dispose()
    } finally {
      VenueKit.prototype.flush = flush
    }
    for (const [name, recipe] of Object.entries({ quay: makeQuayGround, lamp: makeLamp, bench: makeBench })) {
      const group = new Group()
      const owner = recipe().finish(group, [], name)
      layout[name] = [group.children.map(mesh => pack(mesh.name.split(' / ').at(-1), mesh.geometry))]
      owner.dispose()
    }
    const json = new TextEncoder().encode(JSON.stringify(layout))
    const header = new Uint8Array(Math.ceil((4 + json.length) / 4) * 4)
    new DataView(header.buffer).setUint32(0, json.length, true)
    header.set(json, 4)
    // Transfer binary bytes without serializing millions of floats through CDP.
    const response = await fetch('${resource}', { method: 'POST', body: new Blob([header, ...chunks]) })
    if (!response.ok) throw Error('Unable to hand off baked geometry')
    return { buildings: Object.keys(layout), wordmarks: measureWordmarks() }
  }
`
let geometry
const server = await createServer({
  root, configFile: false, logLevel: 'error',
  server: { host: '127.0.0.1', port: 0, strictPort: true, hmr: false, watch: null },
  plugins: [{
    name: 'district-bake',
    resolveId(id) { return id === script ? id : undefined },
    load(id) { return id === script ? entry : undefined },
    configureServer(vite) {
      vite.middlewares.use(resource, async (req, res) => {
        if (req.method === 'POST') {
          const chunks = []
          for await (const chunk of req) chunks.push(chunk)
          geometry = Buffer.concat(chunks)
          res.writeHead(204).end()
        } else if (req.method === 'GET') {
          res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">')
        } else res.writeHead(405).end()
      })
    },
  }],
})
let browser
try {
  await server.listen()
  const { port } = server.httpServer.address()
  browser = await chromium.launch({
    executablePath: process.env.BENCH_BROWSER ?? (existsSync(edge) ? edge : undefined),
    args: ['--disable-gpu', '--disable-webgl'],
  })
  const page = await browser.newPage()
  page.on('pageerror', error => console.error(error.message))
  page.on('console', message => { if (message.type() === 'error') console.error(message.text()) })
  await page.goto('http://127.0.0.1:' + port + resource)
  const { buildings, wordmarks } = await page.evaluate(async path => (await import(path)).bake(), script)
  if (!geometry?.length) throw Error('No district geometry received')
  const output = gzipSync(geometry, { level: 9 })
  await writeFile(new URL('../src/generated/district.mesh.gz', import.meta.url), output)
  await writeFile(new URL('../src/generated/project-wordmark-bounds.json', import.meta.url), JSON.stringify(wordmarks) + '\n')
  console.log(buildings.length + ' geometry collections, ' + output.length + ' bytes')
} finally {
  await browser?.close()
  await server.close()
}
