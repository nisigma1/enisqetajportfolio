import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.argv[2] ?? 'http://127.0.0.1:4173'
const url = new URL('/explore-3d/', origin).href
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({
  executablePath: process.env.BENCH_BROWSER ?? (existsSync(edge) ? edge : undefined),
  args: ['--enable-webgl', '--ignore-gpu-blocklist'],
})
const errorLog = []
function watch(page) {
  page.on('pageerror', error => errorLog.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) errorLog.push(response.status() + ' ' + response.url())
  })
}
const walk = '#stage[data-renderer=webgl][data-view=walk][data-paused=false]'

try {
  const early = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
  let releaseEntry
  const waitForEntry = new Promise(resolve => { releaseEntry = resolve })
  await early.route(/\/assets\/index-[\w-]+\.js$/, async route => {
    await waitForEntry
    await route.continue()
  })
  await early.goto(url, { waitUntil: 'commit' })
  try {
    await early.getByRole('heading', { name: 'Walk through my work.' }).waitFor({ timeout: 12000 })
    await early.locator('.entry-photo img').evaluate(img => img.decode())
    assert.equal(await early.evaluate(() => performance.getEntriesByName('district:ui-ready').length), 0)
  } finally {
    releaseEntry()
  }
  await early.close()
  console.log('The entrance is visible before the interface script runs')

  for (const viewport of [
    { width: 1440, height: 900 }, { width: 390, height: 844 },
    { width: 320, height: 568 }, { width: 844, height: 390 },
  ]) {
    const touch = viewport.width < 900
    const page = await browser.newPage({ viewport, hasTouch: touch, isMobile: touch, reducedMotion: 'reduce' })
    watch(page)
    const worldRequests = []
    page.on('request', request => {
      if (/\/game-[\w-]+\.js$/.test(new URL(request.url()).pathname)) worldRequests.push(request.url())
    })
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    const entry = page.getByRole('heading', { name: 'Walk through my work.' })
    await entry.waitFor()
    await page.locator('.entry-photo img').evaluate(img => img.decode())

    for (const name of ['Explore in 3D', 'Browse projects']) {
      const box = await page.getByRole('link', { name, exact: true }).boundingBox()
      assert.ok(box && box.height >= 44 && box.y + box.height <= viewport.height, name + ' at ' + viewport.width)
    }
    assert.ok(await page.locator('#district-welcome').evaluate(el => el.scrollWidth === el.clientWidth))
    await page.getByRole('button', { name: /Leonita Bajrami/ }).click()
    await page.waitForFunction(() => document.querySelector('.entry-photo img').currentSrc.includes('visit-gallery.webp'))
    const visit = page.getByRole('link', { name: 'Visit in 3D' })
    assert.equal(await visit.evaluate(link => link.hash), '#/district/leonita-bajrami')

    await page.getByRole('link', { name: 'Browse projects', exact: true }).click()
    await page.getByRole('heading', { name: 'Projects', exact: true }).waitFor()
    const projects = page.locator('.project-index [data-project]:visible')
    assert.equal(await projects.count(), 13)
    assert.equal(worldRequests.length, 0, 'Reading the portfolio loaded the game')

    await page.getByRole('button', { name: 'Hospitality', exact: true }).click()
    assert.equal(await projects.count(), 3)
    const search = page.getByRole('searchbox')
    await search.fill('sicilia')
    assert.equal(await projects.count(), 1)
    await projects.first().getByRole('link').click()
    await page.getByRole('heading', { name: 'La Sicilia', exact: true }).waitFor()
    await page.goBack()
    await search.waitFor()
    assert.equal(await search.inputValue(), 'sicilia')
    assert.equal(await projects.count(), 1)
    await page.locator('.project-entry-return').click()
    await entry.waitFor()
    assert.equal(await page.locator('#stage').evaluate(el => el.inert), true)
    await page.close()
    console.log('Entry and project routing passed at ' + viewport.width + ' px')
  }

  const page = await browser.newPage({ viewport: { width: 1184, height: 666 }, reducedMotion: 'reduce' })
  watch(page)
  await page.goto(url)
  for (const [name, id] of [['Malera POS', 'malera-pos'], ['Leonita Bajrami', 'leonita-bajrami'], ['ChainLogic', 'chainlogic']]) {
    await page.getByRole('button', { name: new RegExp(name) }).click()
    await page.getByRole('link', { name: 'Visit in 3D' }).click()
    await page.locator(walk).waitFor({ timeout: 75000 })
    const arrival = page.locator('#arrival-guide')
    await arrival.getByRole('heading', { name, exact: true }).waitFor({ timeout: 30000 })
    assert.equal(new URL(page.url()).hash, '#/district/' + id)
    if (id === 'malera-pos') {
      const poster = await page.locator('#stage').evaluate(stage => stage.style.getPropertyValue('--launch-poster'))
      assert.match(poster, /\/fronts\/malera-pos\.webp/)
    }
    const raster = await page.locator(walk).evaluate(stage => {
      const gl = stage.querySelector('canvas').getContext('webgl2')
      return [gl.drawingBufferWidth, gl.drawingBufferHeight, gl.getParameter(gl.SAMPLES), stage.dataset.quality, gl.getError()]
    })
    assert.deepEqual(raster, [3840, 2160, 4, 'ultra', 0])
    await page.getByRole('link', { name: 'Enis Qetaj, district entrance' }).click()
    await page.getByRole('heading', { name: 'Walk through my work.' }).waitFor()
    console.log('Entered ' + name + ' from the preview in 4K Ultra')
  }
  assert.deepEqual(errorLog, [])
  await page.close()

  const fallback = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args)
    }
  })
  await fallback.goto(url)
  await fallback.getByRole('link', { name: 'Explore in 3D', exact: true }).click()
  await fallback.waitForFunction(() => location.hash === '#/map')
  await fallback.evaluate(() => { location.hash = '#/read/work' })
  await fallback.getByRole('heading', { name: 'Projects', exact: true }).waitFor()
  assert.equal(await fallback.locator('.project-index [data-project]:visible').count(), 13)
  await fallback.locator('[data-project="malera-pos"] .project-entry').click()
  await fallback.getByRole('button', { name: 'Try demo', exact: true }).tap()
  const receipt = fallback.locator('#project-demo')
  await receipt.getByRole('heading', { name: 'Checkout terminal' }).waitFor()
  await receipt.getByRole('button', { name: 'Add Espresso' }).tap()
  assert.equal(await receipt.locator('[data-total]').textContent(), '€1.50')
  console.log('Project reading and the sample checkout remained usable after a WebGL startup failure')
} finally {
  await browser.close()
}
