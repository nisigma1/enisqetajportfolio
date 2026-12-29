import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.argv[2] ?? 'http://127.0.0.1:4173'
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({
  executablePath: process.env.BENCH_BROWSER ?? (existsSync(edge) ? edge : undefined),
  args: ['--enable-webgl', '--ignore-gpu-blocklist'],
})
const walk = '#stage[data-renderer="webgl"][data-view="walk"][data-paused="false"]'
const closest = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1])
const read = page => page.locator(walk).evaluate(stage => ({
  position: [Number(stage.dataset.x), Number(stage.dataset.z)],
  guide: !document.querySelector('#walk-guide').hidden,
  angle: parseFloat(document.querySelector('#walk-guide').style.getPropertyValue('--walk-angle')),
  direction: document.querySelector('#walk-direction').textContent,
  metres: document.querySelector('#walk-distance').textContent,
}))
const byHeading = ['w','wd','d','sd','s','sa','a','wa']

async function openMap(page, id, touchName) {
  await page.locator('#map-btn').click()
  await page.locator('#map-surface[aria-disabled="false"]').waitFor()
  if (touchName) {
    await page.locator('.map-catalogue-panel summary').click()
    await page.locator('.map-catalogue-panel').getByRole('button', { name: touchName, exact: true }).click()
  } else await page.locator('#map-destination').selectOption(id)
  await page.getByRole('button', { name: 'Walk there', exact: true }).waitFor()
}

try {
  const desk = await browser.newPage({ viewport: { width: 1184, height: 666 }, reducedMotion: 'reduce' })
  await desk.goto(new URL('/explore-3d/#/district/chainlogic', origin).href)
  await desk.locator(walk).waitFor({ timeout: 75000 })
  await desk.locator('#arrival-guide').getByRole('heading', { name: 'ChainLogic' }).waitFor()
  const departure = (await read(desk)).position
  await openMap(desk, 'malera-pos')
  await desk.getByRole('button', { name: 'Walk there', exact: true }).click()
  await desk.locator('#walk-guide').waitFor()
  assert.equal(new URL(desk.url()).hash, '#/district/chainlogic')
  assert(closest((await read(desk)).position, departure) < .12, 'Guide moved the avatar')
  assert.match(await desk.locator('#walk-destination').textContent(), /Hospitality Lab/i)
  const startDistance = parseInt(await desk.locator('#walk-distance').textContent(),10)
  assert(startDistance > 15)
  await desk.locator('#map-btn').click()
  await desk.locator('#map-surface[aria-disabled="false"]').waitFor()
  assert.equal(await desk.locator('#map-destination').inputValue(), 'malera-pos')
  await desk.locator('#atlas-close').click()
  await desk.locator('#walk-guide').waitFor()

  const held = new Set()
  const route = []
  const readings = []
  let previous = departure
  try {
    await desk.locator(walk).focus()
    const start = Date.now()
    while (Date.now() - start < 48000) {
      const frame = await read(desk)
      if (!frame.guide) break
      assert(closest(frame.position, previous) < 2, 'Walking route teleported between samples')
      previous = frame.position
      route.push(frame.position)
      readings.push(frame)
      const octant = (Math.round(frame.angle / 45) + 8) % 8
      assert(Number.isInteger(octant))
      const keys = byHeading[octant]
      for (const key of held) if (!keys.includes(key)) {
        await desk.keyboard.up(key)
        held.delete(key)
      }
      for (const key of keys) if (!held.has(key)) {
        await desk.keyboard.down(key)
        held.add(key)
      }
      await desk.waitForTimeout(80)
    }
  } finally {
    for (const key of held) await desk.keyboard.up(key)
  }
  const arrival = desk.locator('#arrival-guide').getByRole('heading', { name: 'Hospitality Lab' })
  if (!(await arrival.isVisible())) console.log(JSON.stringify(readings.slice(-14)))
  await arrival.waitFor({ timeout: 6000 })
  const arrived = (await read(desk)).position
  assert(closest(departure, arrived) > 18)
  assert(route.some(point => point[1] > 0 && point[1] < 5))
  assert.deepEqual(await desk.locator(walk).evaluate(stage => {
    const gl = stage.querySelector('canvas').getContext('webgl2')
    return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getParameter(gl.SAMPLES),stage.dataset.quality,gl.getError()]
  }), [3840,2160,4,'ultra',0])
  await desk.close()

  const mobile = await browser.newPage({ viewport: { width: 320, height: 568 }, deviceScaleFactor: 3,
    hasTouch: true, isMobile: true, reducedMotion: 'reduce' })
  await mobile.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    const discard = gl.invalidateFramebuffer
    const mask = gl.colorMask
    window.touchRender = { depthDiscards: 0, depthOnlyPasses: 0 }
    gl.invalidateFramebuffer = function (target, attachments) {
      if (this.canvas.parentElement?.id === 'stage' && attachments.includes(this.DEPTH))
        window.touchRender.depthDiscards++
      return discard.call(this, target, attachments)
    }
    gl.colorMask = function (red, green, blue, alpha) {
      if (!red && !green && !blue && !alpha && this.canvas.parentElement?.id === 'stage' &&
          this.getParameter(this.DRAW_FRAMEBUFFER_BINDING) === null)
        window.touchRender.depthOnlyPasses++
      return mask.call(this, red, green, blue, alpha)
    }
  })
  await mobile.goto(new URL('/explore-3d/#/district/duo-bar', origin).href)
  await mobile.locator(walk).waitFor({ timeout: 75000 })
  await mobile.locator('#arrival-guide').getByRole('heading', { name: 'DUO Bar' }).waitFor()
  const touch = await mobile.locator(walk).evaluate(stage => ({
    ...window.touchRender,
    mode: stage.dataset.resolutionMode,
    pixels: Number(stage.dataset.bufferWidth) * Number(stage.dataset.bufferHeight),
  }))
  assert.equal(touch.mode, 'auto')
  assert(touch.pixels > 0 && touch.pixels < 500000)
  assert.equal(touch.depthDiscards, 0)
  assert.equal(touch.depthOnlyPasses, 0)
  await openMap(mobile, 'besastore', 'BesaStore')
  await mobile.locator('#map-exhibit').selectOption('work/besastore')
  await mobile.getByRole('button', { name: 'Walk there', exact: true }).tap()
  await mobile.locator('#walk-guide').waitFor()
  assert.match(await mobile.locator('#walk-destination').textContent(), /BesaStore/i)
  for (const [width,height] of [[320,568],[844,390]]) {
    await mobile.setViewportSize({width,height})
    const guide = await mobile.locator('#walk-guide').boundingBox()
    assert(guide && guide.x >= 0 && guide.y >= 0 && guide.x + guide.width <= width && guide.y + guide.height <= height)
  }
  await mobile.getByRole('button', { name: 'Stop walking route' }).tap()
  assert.equal(await mobile.locator('#walk-guide').evaluate(el => el.hidden), true)
  assert.equal(await mobile.locator('#feedback').textContent(), 'Walking directions stopped.')
  await mobile.close()
  console.log('Walked across the canal in 4K Ultra. Mobile controls fit in both orientations.')
} finally {
  await browser.close()
}
