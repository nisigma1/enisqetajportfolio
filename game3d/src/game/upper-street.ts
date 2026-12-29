import type { Exhibit } from './exhibits'
import type { Masonry } from './world-kit'

type Kind = Exhibit['kind'] | 'home'
type Finish = keyof Masonry['finishes']
type Part = (
  u: number,
  depth: number,
  y: number,
  w: number,
  h: number,
  d: number,
  color: string,
  material?: Finish,
  pitch?: number,
  yaw?: number
) => void

// Colour, trim and roof belong to the project, independent of its street number.
const palette: Record<Kind, [string, string, string, string]> = {
  chart: ['#486376', '#233849', '#c1d1cf', '#43515a'],
  ledger: ['#ece0c5', '#2d594e', '#b99159', '#6f837c'],
  terminal: ['#d4d6d3', '#322277', '#c6d93a', '#5c5e72'],
  rack: ['#db967b', '#833f43', '#ffe2bb', '#ba7055'],
  lightbox: ['#f3ede1', '#273539', '#e8d1ae', '#555d60'],
  easel: ['#8fb8aa', '#305e5a', '#ecd8ac', '#62817a'],
  workbench: ['#b16b4d', '#353f44', '#c8bbaa', '#514b47'],
  facade: ['#d5d3ca', '#454d51', '#ae7246', '#6f787c'],
  verification: ['#c6d7dd', '#233c54', '#a0c4c4', '#4d6371'],
  chair: ['#455258', '#252c34', '#d8ac72', '#474a4d'],
  counter: ['#39635b', '#273f3c', '#ddb679', '#805d4f'],
  reception: ['#f1cbb9', '#79535a', '#fff0d6', '#b67c6a'],
  table: ['#e4ac7a', '#386451', '#fce4b2', '#ad5d3e'],
  home: ['#e2dcc7', '#375348', '#ab794d', '#775749'],
}

export function upperStreet(
  kind: Kind,
  box: Part,
  w: number,
  depth: number,
  front: number,
  storey: number,
  h: number,
  count: number
) {
  const [wall, frame, trim, roof] = palette[kind]
  const bay = w / count
  const modern = ['chart', 'terminal', 'verification', 'facade', 'workbench'].includes(kind)
  const deco = ['ledger', 'counter', 'chair'].includes(kind)
  const gallery = kind === 'easel' || kind === 'lightbox'
  const light = '#e6d8bc'
  const low = Math.max(storey + 0.13, 3.14)
  const band = (y: number, height: number, d: number, color: string, surface: Finish = 'metal') =>
    box(0, front + d / 2 - 0.01, y, w + 0.04, height, d, color, surface)

  function cornice() {
    if (modern) {
      // A folded metal parapet replaces the old duplicate gables and chimneys.
      const rise = kind === 'workbench' ? 0.32 : 0.48
      for (const v of [front - 0.058, -depth + 0.058]) {
        box(0, v, h + rise / 2, w, rise, 0.116, frame, 'metal')
        box(0, v, h + rise, w + 0.035, 0.055, 0.174, trim, 'metal')
      }
      for (const sign of [-1, 1]) {
        box(
          sign * (w / 2 - 0.058),
          (front - depth) / 2,
          h + rise / 2,
          0.116,
          rise,
          depth + front - 0.23,
          frame,
          'metal'
        )
        box(
          sign * (w / 2 - 0.058),
          (front - depth) / 2,
          h + rise,
          0.174,
          0.055,
          depth + front - 0.16,
          trim,
          'metal'
        )
      }
      box(0, (front - depth) / 2, h + 0.064, w - 0.24, 0.047, depth + front - 0.24, roof, 'slate')
      // Raised rooflight with a flashed curb, inset enough to leave the parapet clear.
      const span = Math.min(2.5, w * 0.5)
      box(0, -0.18, h + 0.215, span + 0.18, 0.26, 1.24, frame, 'metal')
      box(0, -0.18, h + 0.36, span, 0.052, 1.13, '#80989d', 'metal', 0.085)
      for (let j = -2; j <= 2; j++)
        box((j * span) / 4, -0.18, h + 0.395, 0.044, 0.061, 1.17, frame, 'metal', 0.085)
      band(h - 0.13, 0.17, 0.2, frame)
      band(h - 0.235, 0.035, 0.185, trim)
    } else {
      band(h - 0.205, 0.13, 0.188, gallery ? light : frame, gallery ? 'quarry' : 'wood')
      band(h - 0.292, 0.053, 0.124, trim, 'quarry')
      if (deco || kind === 'lightbox') {
        const steps = Math.ceil(w / 0.28)
        for (let i = 0; i < steps; i++)
          box(((i + 0.5) * w) / steps - w / 2, front + 0.079, h - 0.331, 0.116, 0.086, 0.12, trim, 'quarry')
      }
      if (kind === 'home' || kind === 'table') {
        for (let i = 0; i <= count * 2; i++)
          box(
            (i / count / 2 - 0.5) * (w - 0.3),
            front + 0.094,
            h - 0.342,
            0.098,
            0.195,
            0.235,
            frame,
            'wood',
            -0.39
          )
      }
    }
    if (kind === 'facade' || kind === 'workbench' || kind === 'easel' || kind === 'home')
      band(low + 0.03, 0.081, 0.11, frame, kind === 'home' ? 'wood' : 'metal')
    for (let i = 0; i <= count; i++) {
      const edge = !i || i === count
      const x = i * bay - w / 2 + (i === 0 ? 0.102 : i === count ? -0.102 : 0)
      const center = (low + h - 0.3) / 2,
        length = h - 0.3 - low
      if (kind === 'facade') {
        for (const j of [-1, 0, 1])
          box(
            x + j * 0.081,
            front + 0.128,
            center,
            0.045,
            length,
            0.288,
            j === 0 ? frame : trim,
            'metal',
            0,
            -0.27
          )
      } else if (kind === 'chart' || kind === 'workbench' || kind === 'home') {
        const surface = kind === 'home' ? 'wood' : 'metal'
        box(x, front + 0.055, center, edge ? 0.16 : 0.105, length, 0.139, frame, surface)
        if (kind === 'workbench') box(x, front + 0.139, center, 0.167, length, 0.036, '#596369', 'metal')
      } else if (deco || kind === 'lightbox') {
        const stone = kind === 'lightbox' || kind === 'ledger'
        box(x, front + 0.055, center, edge ? 0.205 : 0.15, length, 0.126, stone ? light : frame, 'quarry')
        box(x, front + 0.125, center, 0.035, length - 0.21, 0.027, trim, 'metal')
        for (const y of [low + 0.068, h - 0.37])
          box(x, front + 0.085, y, 0.241, 0.135, 0.18, stone ? light : trim, 'quarry')
      } else if (edge && kind !== 'terminal') {
        for (let j = 0; j < Math.floor(length / 0.31); j++)
          box(
            x,
            front + 0.024,
            low + 0.15 + j * 0.31,
            j % 2 ? 0.19 : 0.28,
            0.288,
            0.087,
            kind === 'verification' ? frame : light,
            'quarry'
          )
      }
    }
  }

  function windowBay(x: number, sill: number, width: number, height: number, level: number, index: number) {
    const top = sill + height,
      mid = sill + height / 2,
      half = width / 2
    const finish = modern ? 'metal' : 'wood'
    if (modern) {
      const inset = kind === 'verification' ? 0.13 : 0.08
      for (const side of [-1, 1])
        box(x + side * (half + 0.034), front + 0.044, mid, 0.077, height + 0.12, inset, frame, finish)
      box(x, front + 0.054, top + 0.038, width + 0.154, 0.085, inset + 0.06, frame, finish)
      if (kind === 'terminal' || kind === 'chart') {
        box(x, front + 0.052, sill - 0.211, width + 0.149, 0.235, 0.119, frame, 'metal')
        box(x, front + 0.119, sill - 0.277, width + 0.101, 0.024, 0.018, trim, 'metal')
      } else if (kind === 'verification') {
        for (const y of [0.072, 0.158, 0.244])
          box(x, front + 0.14, top + y, width + 0.178, 0.031, 0.269, frame, finish, -0.13)
      }
    } else if (kind === 'rack' || kind === 'reception' || kind === 'table') {
      const open = Math.min(0.32, (bay - width) / 2 - 0.047)
      if (open > 0.105)
        for (const side of [-1, 1]) {
          const u = x + side * (half + open / 2 + 0.017)
          box(u, front + 0.043, mid, open, height, 0.073, frame, 'wood')
          for (let l = 0; l < 6; l++)
            box(u, front + 0.084, mid + (l - 2.5) * height * 0.147, open * 0.81, 0.038, 0.045, trim, 'wood', -0.28)
        }
      box(x, front + 0.055, top + 0.068, width + 0.17, 0.125, 0.147, trim, 'quarry')
      box(x, front + 0.085, top + 0.085, 0.149, 0.184, 0.168, light, 'quarry')
    } else if (gallery) {
      for (const side of [-1, 1])
        box(x + side * (half + 0.048), front + 0.041, mid, 0.094, height + 0.18, 0.103, light, 'quarry')
      box(x, front + 0.081, top + 0.069, width + 0.28, 0.131, 0.205, light, 'quarry')
      box(x, front + 0.068, sill - 0.204, width + 0.115, 0.172, 0.113, frame, 'wood')
      if (kind === 'lightbox') box(x, front + 0.095, top + 0.147, width + 0.355, 0.044, 0.239, trim, 'quarry')
    } else {
      box(x, front + 0.075, top + 0.049, width + 0.176, 0.089, 0.178, trim, 'quarry')
      for (const offset of [-1, 1])
        box(x + offset * width * 0.4, front + 0.064, top - 0.019, 0.087, 0.114, 0.112, trim, 'quarry')
    }
    const balcony =
      (kind === 'home' && level === 1) ||
      (kind === 'easel' && level === 1 && index === 1) ||
      (kind === 'table' && index === 0) ||
      (kind === 'counter' && level === 2) ||
      (kind === 'lightbox' && index === 0 && level === 1) ||
      (kind === 'ledger' && level === 1 && index === 1)
    if (!balcony) return
    const bottom = Math.max(level * storey + 0.35, 3.19),
      span = Math.min(bay - 0.11, width + 0.405)
    box(x, front + 0.296, bottom, span, 0.111, 0.716, '#ccc2ad', 'quarry')
    for (const y of [bottom + 0.174, bottom + 0.786])
      box(x, front + 0.599, y, span - 0.055, 0.037, 0.039, '#263638', 'metal')
    box(x, front + 0.599, bottom + 0.823, span, 0.042, 0.072, trim, 'wood')
    for (let j = 0; j <= 8; j++)
      box(x + (j / 8 - 0.5) * (span - 0.09), front + 0.599, bottom + 0.42, 0.024, 0.749, 0.027, '#253137', 'metal')
    for (const side of [-1, 1]) {
      box(x + side * (span / 2 - 0.045), front + 0.295, bottom + 0.805, 0.046, 0.052, 0.616, trim, 'wood')
      box(x + side * (span / 2 - 0.045), front + 0.32, bottom + 0.41, 0.027, 0.722, 0.024, frame, 'metal')
    }
  }
  return { wall, roof, modern, cornice, windowBay }
}
