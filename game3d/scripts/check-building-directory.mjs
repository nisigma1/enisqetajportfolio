import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.argv[2] ?? 'http://127.0.0.1:4173'
const url = new URL('/explore-3d/#/read/work', origin)
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({
  executablePath: process.env.BENCH_BROWSER ?? (existsSync(edge) ? edge : undefined),
  args: ['--enable-webgl', '--ignore-gpu-blocklist'],
})
const errors = []
const ids = [
  'nisigma-onchain', 'albion-selmanaj', 'malera-pos', 'besastore', 'besiana-photography',
  'leonita-bajrami', 'gramoz-shala', 'alvento', 'chainlogic', 'hixhame-tina', 'la-sicilia',
  'duo-bar', 'barber-brothers',
]
const walking = '#stage[data-renderer=webgl][data-view=walk][data-paused=false]'

try {
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 320, height: 568 }]) {
    const mobile = viewport.width < 800
    const page = await browser.newPage({ viewport, isMobile: mobile, hasTouch: mobile, reducedMotion: 'reduce' })
    page.on('pageerror', error => errors.push(error.message))
    page.on('response', response => {
      if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
    })
    let worldRequests = 0
    page.on('request', request => {
      if (/\/game-[\w-]+\.js$/.test(new URL(request.url()).pathname)) worldRequests++
    })
    await page.goto(url.href)
    const cards = page.locator('.project-index [data-project]:visible')
    const buildings = page.getByRole('button', { name: '3D buildings', exact: true })
    assert.equal(await cards.count(), 13)
    await buildings.click()
    assert.equal(await buildings.getAttribute('aria-pressed'), 'true')
    assert.equal(await cards.count(), 13)
    assert.equal(worldRequests, 0)
    const index = await cards.evaluateAll(async cards => {
      return await Promise.all(cards.map(async card => {
        const image = card.querySelector('img')
        image.loading = 'eager'
        await image.decode()
        return [card.dataset.project, card.querySelector('.project-entry').hash,
          new URL(image.currentSrc).pathname, image.naturalWidth, image.naturalHeight]
      }))
    })
    assert.deepEqual(index.map(([id]) => id).sort(), [...ids].sort())
    for (const [id, hash, path, width, height] of index) {
      assert.equal(hash, '#/district/' + id)
      assert.equal(path, '/explore-3d/media/fronts/' + id + '.webp')
      assert.equal(width / height, 16 / 9)
    }
    const panel = page.locator('#overlay')
    assert.equal(await panel.evaluate(el => el.scrollWidth <= el.clientWidth), true)
    await page.getByRole('button', { name: 'Hospitality', exact: true }).click()
    assert.equal(await cards.count(), 3)
    const search = page.getByRole('searchbox')
    await search.fill('Hospitality Lab')
    assert.equal(await cards.count(), 1)
    assert.equal(await cards.first().getAttribute('data-project'), 'malera-pos')
    await search.fill('pizzeria')
    assert.equal(await cards.count(), 1)
    assert.equal(await cards.first().getAttribute('data-project'), 'la-sicilia')
    await search.fill('sicilia')
    assert.equal(await cards.count(), 1)
    await cards.first().getByRole('link', { name: 'Read case study for La Sicilia' }).click()
    await page.getByRole('heading', { name: 'La Sicilia', exact: true }).waitFor()
    await page.goBack()
    await buildings.waitFor()
    assert.equal(await buildings.getAttribute('aria-pressed'), 'true')
    assert.equal(await search.inputValue(), 'sicilia')
    assert.equal(await cards.count(), 1)
    assert.equal(await page.evaluate(() => document.activeElement.hasAttribute('data-building-case')), true)
    await page.getByRole('button', { name: 'Case studies', exact: true }).click()
    assert.equal(await cards.count(), 1)
    assert.equal(worldRequests, 0)
    await page.close()
    console.log('Building previews, links and browser history passed at ' + viewport.width + ' px')
  }

  const page = await browser.newPage({ viewport: { width: 1184, height: 666 }, reducedMotion: 'reduce' })
  page.on('pageerror', error => errors.push(error.message))
  await page.goto(url.href)
  await page.getByRole('button', { name: '3D buildings', exact: true }).click()
  await page.locator('[data-project="chainlogic"] .project-entry').click()
  await page.locator(walking).waitFor({ timeout: 75000 })
  await page.locator('#arrival-guide').getByRole('heading', { name: 'ChainLogic' }).waitFor()
  const raster = await page.locator(walking).evaluate(stage => {
    const gl = stage.querySelector('canvas').getContext('webgl2')
    return [gl.drawingBufferWidth, gl.drawingBufferHeight, gl.getParameter(gl.SAMPLES), stage.dataset.quality, gl.getError()]
  })
  assert.deepEqual(raster, [3840, 2160, 4, 'ultra', 0])
  await page.locator('#map-btn').click()
  await page.locator('#world-map').waitFor()
  const destination = page.locator('#map-destination')
  const photo = page.locator('#map-destination-photo')
  for (const id of ids) {
    await destination.selectOption(id)
    await photo.evaluate(img => img.decode())
    assert.match(await photo.getAttribute('src'), new RegExp('/' + id + '\\.webp$'))
    assert.equal(await page.locator('[data-map-open]').getAttribute('href'), '#/read/work/' + id)
  }
  await destination.selectOption('atelier')
  assert.equal(await photo.getAttribute('src'), null)
  await page.close()
  console.log('Direct 4K arrival and all atlas previews passed')

  const redirect = await browser.newPage({ viewport: { width: 1184, height: 666 }, reducedMotion: 'reduce' })
  const welcomeRequests = []
  redirect.on('request', request => {
    if (new URL(request.url()).pathname.includes('/media/visit-')) welcomeRequests.push(request.url())
  })
  await redirect.addInitScript(() => {
    const observer = new MutationObserver(() => {
      const stage = document.querySelector('#stage[data-first-view="submitted"]')
      if (stage) {
        window.firstDistrictPosition = [stage.dataset.x, stage.dataset.z]
        observer.disconnect()
      }
    })
    observer.observe(document, { subtree: true, attributes: true, attributeFilter: ['data-first-view'] })
  })
  let releaseModel
  const allowModel = new Promise(resolve => { releaseModel = resolve })
  await redirect.route(/district-explorer\.glb/, async route => {
    await allowModel
    await route.continue()
  })
  await Promise.all([
    redirect.waitForRequest(/district-explorer\.glb/, { timeout: 30000 }),
    redirect.goto(new URL('/explore-3d/#/district/malera-pos', origin).href, { waitUntil: 'domcontentloaded' }),
  ])
  await redirect.evaluate(() => { location.hash = '#/district/chainlogic' })
  releaseModel()
  await redirect.locator(walking).waitFor({ timeout: 75000 })
  await redirect.locator('#arrival-guide').getByRole('heading', { name: 'ChainLogic' }).waitFor()
  const firstPosition = await redirect.locator(walking).evaluate(stage => ({
    first: window.firstDistrictPosition, current: [stage.dataset.x, stage.dataset.z],
  }))
  assert.deepEqual(firstPosition.first, firstPosition.current)
  assert.deepEqual(welcomeRequests, [])
  await redirect.close()
  console.log('The first rendered frame uses the latest arrival selection')

  const fallback = await browser.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true })
  await fallback.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type.startsWith('webgl') ? null : getContext.call(this, type, ...args)
    }
  })
  await fallback.goto(new URL('/explore-3d/#/district', origin).href)
  await fallback.waitForFunction(() => location.hash === '#/map')
  await fallback.evaluate(() => { location.hash = '#/read/work' })
  await fallback.getByRole('button', { name: '3D buildings', exact: true }).click()
  await fallback.locator('[data-project="chainlogic"] .project-entry').click()
  await fallback.getByRole('heading', { name: 'ChainLogic', exact: true }).waitFor()
  assert.equal(new URL(fallback.url()).hash, '#/read/work/chainlogic')
  assert.deepEqual(errors, [])
  console.log('Building previews remain useful without WebGL')
} finally {
  await browser.close()
}
