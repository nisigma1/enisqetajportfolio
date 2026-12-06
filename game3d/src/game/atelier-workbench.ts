import { displayFace, textFace } from '../type'
import { projects } from '../content'
import { cutBlock } from './street-model'
import type { VenueKit } from './venue-kit'

const vrapoCapture = projects.find((project) => project.id === 'vrapo')!.image

function drawRouteStudy(ctx: CanvasRenderingContext2D) {
  const width = 512, height = 512
  ctx.fillStyle = '#eee3c8'
  ctx.fillRect(0, 0, width, height)
  ctx.fillStyle = '#36413c'
  ctx.font = textFace(29, 600)
  ctx.fillText('ILLUSTRATIVE STUDY', 30, 52)
  ctx.font = displayFace(46)
  ctx.fillText('Walking route', 28, 104)

  ctx.strokeStyle = '#c4bfab'
  ctx.lineWidth = 1.6
  for (let i = 0; i < 8; i++) {
    const step = i * 58
    ctx.beginPath()
    ctx.moveTo(29 + step, 132)
    ctx.lineTo(29 + step, 416)
    ctx.moveTo(29, 138 + i * 39)
    ctx.lineTo(483, 138 + i * 39)
    ctx.stroke()
  }
  ctx.strokeStyle = '#95a9a0'
  ctx.lineWidth = 4
  for (const offset of [0, 13]) {
    ctx.beginPath()
    ctx.moveTo(31, 282 + offset)
    ctx.bezierCurveTo(139, 272 + offset, 139, 204 + offset, 237, 212 + offset)
    ctx.bezierCurveTo(347, 221 + offset, 368, 343 + offset, 483, 310 + offset)
    ctx.stroke()
  }

  ctx.strokeStyle = '#ae4c3a'
  ctx.fillStyle = '#ae4c3a'
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(89, 354)
  ctx.bezierCurveTo(115, 336, 177, 359, 189, 303)
  ctx.bezierCurveTo(196, 267, 214, 247, 252, 243)
  ctx.bezierCurveTo(326, 235, 358, 301, 406, 278)
  ctx.bezierCurveTo(442, 262, 434, 212, 450, 173)
  ctx.stroke()
  for (const [x, y] of [[89, 354], [189, 303], [252, 243], [406, 278], [450, 173]]) {
    ctx.beginPath()
    ctx.arc(x, y, 9, 0, 2 * Math.PI)
    ctx.fill()
  }
  ctx.fillStyle = '#36413c'
  ctx.fillRect(29, 430, 454, 2)
  ctx.font = textFace(25, 600)
  ctx.fillText('Vrapo · route concept', 29, 476)
}

export function buildAtelierWorkbench(k: VenueKit, top: number, tableZ: number) {
  const centre = 0.025, hingeZ = tableZ + 0.086
  const paperW = 0.348, paperH = 0.456
  // The folio is drawn to the same print atlas as the editions on the wall.
  const paper = k.dynamic(() => {
    k.box(paperW / 2, paperH / 2, 0, paperW + 0.012, paperH + 0.01, 0.007, '#a79877')
    k.plate(paperW / 2, paperH / 2, 0.004, paperW, paperH, drawRouteStudy)
  })
  paper.name = 'Illustrative route study'
  paper.rotation.order = 'YXZ'
  paper.position.set(centre - paperW / 2, top + 0.019, hingeZ + 0.024)
  paper.rotation.x = -Math.PI / 2

  k.box(centre, top + 0.008, tableZ - 0.112, 0.413, 0.016, 0.509, '#666859', [0, 0, 0], 'wood')
  for (const side of [-1, 1]) {
    const x = centre + side * 0.163
    k.box(x, top + 0.022, hingeZ + 0.038, 0.065, 0.026, 0.052, '#866248', [0, 0, 0], 'metal')
    k.box(x, top + 0.039, hingeZ + 0.045, 0.041, 0.009, 0.023, '#c39465', [0, 0, 0], 'metal')
  }

  const deviceW = 0.328, deviceH = 0.427, screenW = 0.291
  const screenH = screenW * (940 / 780)
  const centreY = deviceH / 2
  const device = k.dynamic(() => {
    const bezel = cutBlock(deviceW, 0.027, deviceH, 0.012)
    k.ge(bezel, '#32383a', [0, centreY, -0.004], [1, 1, 1], [Math.PI / 2, 0, 0], 'metal')
    bezel.dispose()
    k.box(0, centreY + 0.005, 0.009, screenW + 0.011, screenH + 0.010, 0.003, '#17201f')
    k.box(0, deviceH - 0.014, 0.010, 0.044, 0.003, 0.004, '#6d746b', [0, 0, 0], 'metal')
    k.box(-deviceW / 2, deviceH * 0.73, -0.006, 0.004, 0.027, 0.011, '#686c63', [0, 0, 0], 'metal')
  })
  device.name = 'Vrapo product display'
  device.add(k.picture(0, centreY + 0.005, 0.012, screenW, screenH, vrapoCapture, true))
  device.visible = false

  let lastProgress: number | undefined
  const ease = (n: number) => {
    const clamped = Math.max(0, Math.min(1, n))
    return clamped * clamped * (3 - 2 * clamped)
  }
  return (progress?: number) => {
    if (progress === lastProgress) return
    lastProgress = progress
    const t = progress ?? 0
    const rise = ease(t / 0.63)
    const fold = ease((t - 0.49) / 0.45)
    const settle = ease((t - 0.68) / 0.32)
    const tilt = -Math.PI / 2 + rise * (Math.PI / 2 - 0.095)
    paper.visible = fold < 1
    paper.position.y = top + 0.019 + 0.026 * rise
    paper.rotation.set(tilt, -2.02 * fold, 0)
    paper.scale.x = 1 - 0.91 * fold
    device.visible = t > 0.37
    if (device.visible) {
      device.position.set(centre, top + 0.034 + 0.013 * settle, hingeZ - 0.009)
      device.rotation.x = tilt - 0.015 * (1 - settle)
    }
  }
}
