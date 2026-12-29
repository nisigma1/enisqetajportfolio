import { canal, bridgeApproaches } from './terrain'
import { V, type Masonry } from './world-kit'

type Register = (x: number, z: number, w: number, d: number, minY: number, maxY: number) => void
const iron = '#244246',
  gold = '#c89956'
const stone = ['#d5cab4', '#b8b3a4', '#c8bea8', '#dfd2ba']

/** A continuous handrail with an inset stone kerb, tied into the quay at both ends.
 * The same stations drive the rake, the pier seats and the camera blockers. */
export function bridgeRails(m: Masonry, bridge: (typeof bridgeApproaches)[number], reg: Register) {
  const { north, south, northHeight: deck, pavement, threshold, rampStart } = canal
  const pitch = Math.atan2(pavement - deck, threshold)
  const length = Math.hypot(pavement - deck, threshold)
  const y = (pavement + deck) / 2 - 0.018 * Math.cos(pitch)
  const z = north + threshold / 2 - 0.018 * Math.sin(pitch)
  m.add('box', iron, bridge.x, y, z, bridge.width - 0.11, 0.036, length, 0, 0, pitch, 'metal')
  for (const t of [-0.115, 0.115]) {
    m.add(
      'box',
      gold,
      bridge.x,
      y + 0.017 - t * Math.sin(pitch),
      z + t * Math.cos(pitch),
      bridge.width - 0.18,
      0.009,
      0.025,
      0,
      0,
      pitch,
      'metal'
    )
  }
  for (const side of [-1, 1]) {
    const x = bridge.x + side * (bridge.width / 2 - 0.108)
    function pier(z: number, y: number, lantern: boolean) {
      m.box(x, y + 0.063, z, 0.418, 0.18, 0.44, stone[1], 0, 'quarry')
      m.box(x, y + 0.536, z, 0.325, 0.767, 0.348, stone[0], 0, 'quarry')
      m.box(x, y + 0.226, z, 0.355, 0.088, 0.377, stone[2], 0, 'quarry')
      m.box(x, y + 0.894, z, 0.361, 0.06, 0.38, stone[2], 0, 'quarry')
      m.box(x, y + 0.96, z, 0.436, 0.085, 0.45, stone[3], 0, 'quarry')
      m.box(x, y + 1.018, z, 0.374, 0.036, 0.384, iron, 0, 'metal')
      // Flush brass medallions facing the towpath.
      const face = z + (z < south ? -0.18 : 0.18)
      m.add('column', iron, x, y + 0.573, face, 0.22, 0.025, 0.22, 0, 0, Math.PI / 2, 'metal')
      m.add(
        'column',
        gold,
        x,
        y + 0.573,
        face + Math.sign(face - z) * 0.016,
        0.143,
        0.02,
        0.143,
        0,
        0,
        Math.PI / 2,
        'metal'
      )
      if (lantern) {
        m.add('tapered', iron, x, y + 1.1, z, 0.32, 0.14, 0.32, 0, 0, 0, 'metal')
        m.box(x, y + 1.187, z, 0.31, 0.057, 0.31, gold, 0, 'metal')
        m.box(x, y + 1.418, z, 0.242, 0.408, 0.242, '#ffe9b8', 0, 'neutral')
        for (const u of [-0.123, 0.123])
          for (const v of [-0.123, 0.123]) {
            m.box(x + u, y + 1.418, z + v, 0.029, 0.419, 0.029, iron, 0, 'metal')
          }
        m.box(x, y + 1.634, z, 0.374, 0.042, 0.374, iron, 0, 'metal')
        m.add('coping', iron, x, y + 1.714, z, 0.36, 0.136, 0.36, 0, 0, 0, 'metal')
        m.add('column', gold, x, y + 1.807, z, 0.101, 0.058, 0.101, 0, 0, 0, 'metal')
      } else {
        m.add('coping', stone[3], x, y + 1.09, z, 0.355, 0.118, 0.355, 0, 0, 0, 'quarry')
      }
      reg(x, z, 0.436, 0.45, y - 0.082, y + (lantern ? 1.84 : 1.15))
    }
    function rail(z0: number, y0: number, z1: number, y1: number) {
      const dz = z1 - z0,
        rise = y1 - y0,
        pitch = -Math.atan2(rise, dz)
      const span = Math.hypot(dz, rise)
      const at = (u: number, h: number) => V(x, y0 + rise * u + h, z0 + dz * u)
      function band(h: number, w: number, height: number, color: string) {
        const p = at(0.5, h)
        m.add('box', color, x, p.y, p.z, w, height, span, 0, 0, pitch, 'metal')
      }
      band(0.994, 0.087, 0.061, gold)
      band(0.932, 0.067, 0.069, iron)
      band(0.297, 0.064, 0.059, iron)
      band(0.167, 0.215, 0.026, iron)
      for (let i = 0; i < 6; i++) {
        const c = at((i + 0.5) / 6, 0.036)
        m.add('box', stone[i % 4], x, c.y, c.z, 0.214, 0.247, span / 6 - 0.006, 0, 0, pitch, 'quarry')
        reg(x, c.z, 0.214, dz / 6, c.y - 0.18, c.y + 1.026)
      }
      for (let i = 0; i < 3; i++) {
        const u = i / 3,
          mid = u + 1 / 6
        if (i) {
          const p = at(u, 0.548)
          m.box(x, p.y, p.z, 0.073, 0.798, 0.073, iron, 0, 'metal')
          m.box(x, p.y + 0.308, p.z, 0.098, 0.06, 0.098, gold, 0, 'metal')
        }
        const lo = at(mid, 0.305),
          hi = at(mid, 0.912)
        for (const v of [u + 0.027, u + 1 / 3 - 0.027]) {
          const outer = at(v, 0.608)
          m.beam(lo, outer, 0.034, iron, 'box')
          m.beam(outer, hi, 0.034, iron, 'box')
        }
        m.beam(hi, lo, 0.031, iron, 'box')
        const p = at(mid, 0.61)
        m.add('box', gold, x, p.y, p.z, 0.055, 0.118, 0.118, 0, 0, Math.PI / 4, 'metal')
      }
    }
    pier(north - 0.19, pavement, false)
    pier(south, deck, !bridge.steps)
    pier(rampStart, bridge.base, false)
    rail(north - 0.19, pavement, south, deck)
    rail(south, deck, rampStart, bridge.base)
  }
}
