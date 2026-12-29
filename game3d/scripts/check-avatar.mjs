/** Exercise the two shipped rigs with Player and the authored introduction.
 * Run node game3d/scripts/check-avatar.mjs. No browser or GPU needed. */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import * as T from 'three'

const root = new URL('../', import.meta.url)
const originalFetch = globalThis.fetch
const OriginalRequest = globalThis.Request
globalThis.self = globalThis
globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} })
globalThis.ProgressEvent ??= class ProgressEvent extends Event {
  constructor(type, init) {
    super(type)
    Object.assign(this, init)
  }
}
globalThis.Request = class AvatarRequest extends OriginalRequest {
  constructor(url, init) {
    super(typeof url === 'string' && url.startsWith('/') ? 'http://127.0.0.1' + url : url, init)
  }
}
globalThis.fetch = async (input, init) => {
  const url = new URL(typeof input === 'string' ? input : input.url)
  if (url.origin === 'http://127.0.0.1' && /^\/avatar\/district-explorer(-mobile)?\.glb$/.test(url.pathname)) {
    return new Response(await readFile(new URL('./public' + url.pathname, root)))
  }
  return originalFetch(input, init)
}

const server = await createServer({
  root: fileURLToPath(root),
  configFile: false,
  logLevel: 'silent',
  server: { middlewareMode: true, hmr: false, watch: null },
  optimizeDeps: { noDiscovery: true },
})

const percent = (samples, ratio) => samples.sort((a, b) => a - b)[Math.floor(ratio * (samples.length - 1))]
const sides = ['Left', 'Right']
const fingers = ['Thumb', 'Index', 'Middle', 'Ring', 'Little']
const vector = () => new T.Vector3()

function locateHands(actor) {
  let hand
  actor.root.traverse(object => {
    if (object.isSkinnedMesh && object.material.name === 'Enis arms and hands') hand = object
  })
  assert.ok(hand, 'armed and weighted mesh')
  const { position, skinIndex, skinWeight } = hand.geometry.attributes
  const tips = sides.map(side => fingers.map(digit => {
    const joint = actor.root.getObjectByName(side + digit + 'Distal')
    const index = hand.skeleton.bones.indexOf(joint)
    assert.ok(index >= 0, 'each finger has a tip joint')
    const vertices = []
    for (let i = 0; i < position.count; i++) for (let k = 0; k < 4; k++) {
      if (skinIndex.getComponent(i, k) === index && skinWeight.getComponent(i, k) > .68)
        vertices.push(i)
    }
    assert.ok(vertices.length, 'tip deforms the surface of the hand')
    return vertices
  }))
  return { hand, tips }
}

function checkHands(actor, cinema, building) {
  const { hand, tips } = locateHands(actor)
  const [x, z, , depth, , yaw] = building
  const c = Math.cos(yaw), s = Math.sin(yaw)
  const deskFront = -depth / 2 + .70 + .47
  const deskBack = deskFront - .94
  const follow = new T.PerspectiveCamera()
  cinema.resize(1280, 720)
  const point = vector()
  let nearestKey = Infinity, closestFingers = Infinity, blink = 0, smile = 0
  for (let i = 0; i < 402; i++) {
    const time = 8.6 + i / 60
    cinema.time = time
    const { phase } = cinema.drawPose(actor, follow, 1 / 60)
    actor.root.updateMatrixWorld(true)
    const face = actor.expression
    const indices = face.morphTargetDictionary
    blink = Math.max(blink, face.morphTargetInfluences[indices.Blink])
    smile = Math.max(smile, face.morphTargetInfluences[indices.Smile])
    for (const [index, side] of sides.entries()) {
      const wrist = actor.root.getObjectByName(side + 'Hand').getWorldPosition(vector())
      const elbow = actor.root.getObjectByName(side + 'ForeArm').getWorldPosition(vector())
      const palm = actor.root.getObjectByName(side + 'MiddleProximal').getWorldPosition(vector())
      const bend = palm.sub(wrist).angleTo(wrist.sub(elbow))
      assert.ok(bend < (phase === 'welcome' ? 1.2 : 1.035), 'the wrist stays within its range')
      const tipRoots = fingers.slice(1).map(digit =>
        actor.root.getObjectByName(side + digit + 'Distal').getWorldPosition(vector()))
      for (let j = 1; j < tipRoots.length; j++) {
        closestFingers = Math.min(closestFingers, tipRoots[j].distanceTo(tipRoots[j - 1]))
      }
      for (const vertex of tips[index].flat()) {
        hand.getVertexPosition(vertex, point).applyMatrix4(hand.matrixWorld)
        const across = (point.x - x) * c - (point.z - z) * s
        const ahead = (point.x - x) * s + (point.z - z) * c
        const insideTable = Math.abs(across) < 1.455 && ahead > deskBack && ahead < deskFront &&
          point.y > .7385 && point.y < .8175
        assert.ok(!insideTable, 'fingertips stay clear of the tabletop as the avatar stands')
        if (phase === 'working' && Math.abs(across + .24) < .275 && Math.abs(ahead + 1.145) < .1025)
          nearestKey = Math.min(nearestKey, point.y - .845)
      }
    }
  }
  assert.ok(nearestKey >= -.001 && nearestKey < .009, 'the typing gesture reaches the keycaps')
  assert.ok(closestFingers > .012, 'the digits remain distinct as the hand opens and closes')
  assert.ok(blink > .94 && smile > .47, 'the introduction uses the facial targets')
  return nearestKey
}

function checkGait(actor, groundAt) {
  const report = {}
  const foot = actor.footPlacement
  assert.equal(foot.legs.length, 2)
  const floorOffsets = []
  for (const rate of [60, 30, 12]) for (const path of [
    { name: 'walk', x: -6, z: 12, heading: -Math.PI / 2, speed: 1.95 },
    { name: 'sprint', x: -10, z: 12, heading: -Math.PI / 2, speed: 4.65 },
    { name: 'stairs', x: -16.25, z: .45, heading: 0, speed: 1.48 },
  ]) {
    const dt = 1 / rate
    let { x, z } = path
    const previous = foot.legs.map(() => [])
    const slip = []
    let strikes = 0
    actor.face(path.heading)
    for (let i = 0; i <= 4 * rate; i++) {
      const vx = -Math.sin(path.heading) * path.speed, vz = -Math.cos(path.heading) * path.speed
      x += vx * dt
      z += vz * dt
      const floor = groundAt(x, z)
      if (actor.update(x, floor + .014, z, vx, vz, true, dt, false, floor)) strikes++
      actor.root.updateMatrixWorld(true)
      for (const [legIndex, leg] of foot.legs.entries()) {
        const contact = []
        leg.samples.forEach((sample, index) => {
          const { x, y, z } = foot.solePosition(leg.body, sample)
          const gap = y - groundAt(x, z)
          const last = previous[legIndex][index]
          if (i > .46 * rate && last?.gap < .026 && gap < .026) {
            contact.push(Math.hypot(x - last.x, z - last.z) / dt)
          }
          floorOffsets.push(gap)
          previous[legIndex][index] = { x, z, gap }
        })
        if (contact.length) slip.push(percent(contact, .25))
      }
    }
    // At 12 Hz a short sprint stance may occupy just one sampled frame.
    const minimumPairedFrames = path.name === 'sprint' && rate === 12 ? 2 : 6
    assert.ok(strikes >= 4 && slip.length >= minimumPairedFrames, path.name + ' keeps alternating support')
    const median = percent(slip, .5)
    if (path.name === 'sprint' && rate === 30) assert.ok(median < .12, 'the sprint stance holds its horizontal contact')
    report[path.name + ' / ' + rate] = +median.toFixed(3)
  }
  assert.ok(floorOffsets.every(gap => Number.isFinite(gap) && gap >= -.004), 'the soles do not sink through the pavement')
  return report
}

function checkLanding(actor, groundAt) {
  const floor = groundAt(1.4, 2)
  const steps = new Set()
  actor.face(-Math.PI / 2)
  for (let frame = 0; frame <= 54; frame++) {
    const time = frame / 60
    const height = Math.max(0, 3.1 * time - 5 * time * time)
    actor.update(1.4 + time * 1.6, floor + .014 + height, 2, 1.6, 0,
      height === 0, 1 / 60, false, floor, 3.1 - time * 10)
    steps.add(actor.root.userData.locomotion)
    if (height > .35) assert.ok(actor.footPlacement.legs.every(leg => !leg.pin))
  }
  const sequence = [...steps]
  assert.ok(sequence.includes('Takeoff') && sequence.includes('Fall') && sequence.includes('Land'))
  assert.ok(sequence.indexOf('Takeoff') < sequence.indexOf('Fall'))
  assert.ok(sequence.indexOf('Fall') < sequence.indexOf('Land'))
}

try {
  const [{ Player }, { DistrictCinematic }, { districtHouses, freskimHouse }, { groundAt }] = await Promise.all([
    server.ssrLoadModule('/src/game/player.ts'),
    server.ssrLoadModule('/src/game/cinematic.ts'),
    server.ssrLoadModule('/src/game/houses.ts'),
    server.ssrLoadModule('/src/game/terrain.ts'),
  ])
  for (const mobile of [false, true]) {
    await Player.preload(mobile)
    const actor = new Player(new T.Scene())
    const second = new Player(new T.Scene())
    assert.ok(actor.expression?.isSkinnedMesh, 'the face shares the animated rig')
    assert.notEqual(actor.expression.morphTargetInfluences, second.expression.morphTargetInfluences)
    const appearance = actor.expression.material.map?.name
    assert.match(appearance, /fictional facial treatment/)
    const keyClearance = checkHands(actor, new DistrictCinematic(), districtHouses[freskimHouse])
    const strides = checkGait(actor, groundAt)
    checkLanding(actor, groundAt)
    assert.ok(second.expression.morphTargetInfluences.every(n => n === 0), 'another avatar has its own expression')
    second.dispose()
    actor.dispose()
    console.log(mobile ? 'Mobile' : 'Desktop', 'key clearance (m)', keyClearance.toFixed(4),
      'median sole slip (m/s)', strides)
  }
} finally {
  await server.close()
  globalThis.fetch = originalFetch
  globalThis.Request = OriginalRequest
}
