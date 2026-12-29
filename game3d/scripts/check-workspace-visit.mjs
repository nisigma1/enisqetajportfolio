import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { chromium } from 'playwright-core'

const origin = process.argv[2] ?? 'http://127.0.0.1:4173'
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({
  executablePath: process.env.BENCH_BROWSER ?? (existsSync(edge) ? edge : undefined),
  args: ['--enable-webgl', '--ignore-gpu-blocklist'],
})
const walking = '#stage[data-renderer="webgl"][data-view="walk"][data-paused="false"]'
const position = page => page.locator('#stage').evaluate(stage => [Number(stage.dataset.x), Number(stage.dataset.z)])

async function approachDesk(page, mobile) {
  const waitForDesk = () => page.waitForFunction(() =>
    document.querySelector('#interact-label')?.textContent === 'Open project desk', undefined, { timeout: 11000 })
  if (mobile) {
    const cdp = await page.context().newCDPSession(page)
    const stick = await page.locator('#joystick').boundingBox()
    assert(stick)
    const x = stick.x + stick.width / 2, y = stick.y + stick.height / 2
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y, id: 1 }] })
    try {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove', touchPoints: [{ x, y: y - Math.min(28, stick.height * .35), id: 1 }],
      })
      await waitForDesk()
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
      await cdp.detach()
    }
  } else {
    await page.locator(walking).focus()
    await page.keyboard.down('w')
    try {
      await waitForDesk()
    } finally {
      await page.keyboard.up('w')
    }
  }
  await page.waitForTimeout(150)
}

try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1184, height: 666 },
      hasTouch: mobile, isMobile: mobile, reducedMotion: 'reduce',
    })
    const issues = []
    page.on('pageerror', error => issues.push(error.message))
    await page.addInitScript(mobile => {
      localStorage.setItem('origin-graphics', JSON.stringify({ profile: 2, quality: 'ultra', resolution: '4k' }))
      if (mobile) Object.defineProperty(globalThis, 'DecompressionStream', { value: undefined, configurable: true })
    }, mobile)
    await page.goto(new URL('/explore-3d/#/district/enis-home', origin).href)
    await page.locator(walking).waitFor({ timeout: 75000 })
    assert.equal(await page.locator('#stage').getAttribute('data-reflections-ready'), 'true')
    const street = await position(page)
    assert(Math.abs(street[0]-1.4)<.25 && Math.abs(street[1]-7.75)<.35)
    await approachDesk(page, mobile)
    const inside = await position(page)
    assert(inside[1] - street[1] > 3.40, 'The visitor did not enter the house')
    if (mobile) await page.getByRole('button', { name: 'Open project desk', exact: true }).tap()
    else await page.keyboard.press('e')
    await page.getByRole('heading', { name: 'Projects', exact: true }).waitFor()
    assert.equal(await page.locator('.project-index [data-project]:visible').count(), 13)
    assert.equal(await page.locator('#stage').getAttribute('data-paused'), 'true')
    await page.locator('#close-panel').click()
    await page.locator(walking).waitFor()
    const returned = await position(page)
    assert.equal(new URL(page.url()).hash, '#/district/enis-home')
    assert(Math.hypot(returned[0]-inside[0],returned[1]-inside[1])<.2, 'Closing the desk moved the avatar')
    const raster = await page.locator(walking).evaluate(stage => {
      const gl = stage.querySelector('canvas').getContext('webgl2')
      return [gl.drawingBufferWidth, gl.drawingBufferHeight, gl.getParameter(gl.SAMPLES), stage.dataset.quality]
    })
    assert.deepEqual(raster, mobile ? [2160,3840,4,'ultra'] : [3840,2160,4,'ultra'])
    assert.deepEqual(issues, [])
    await page.close()
    console.log((mobile ? 'Touch without native gzip streams' : 'Keyboard') +
      ' opened the workstation in 4K Ultra and returned to the same pose.')
  }

  const replay = await browser.newPage({ viewport: { width: 1184, height: 666 }, reducedMotion: 'no-preference' })
  await replay.goto(new URL('/explore-3d/#/district/enis-home', origin).href)
  await replay.locator(walking).waitFor({ timeout: 75000 })
  await replay.locator('#menu-btn').click()
  await replay.getByRole('button', { name: 'Replay intro' }).click()
  await replay.locator('#stage[data-intro-phase="working"]').waitFor({ timeout: 35000 })
  await replay.locator(walking).waitFor({ timeout: 45000 })
  assert.equal(await replay.locator('#stage').getAttribute('data-renderer'), 'webgl')
  await replay.close()
  console.log('The cinematic passed through the workspace and returned control.')
} finally {
  await browser.close()
}
