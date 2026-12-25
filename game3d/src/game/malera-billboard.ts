import * as T from 'three'
import type { Obstacle } from './level'
import { billboard, groundAt } from './terrain'
import type { Masonry } from './world-kit'
import logoUrl from './malera.png?url'

// On the canal side of the north walk, clear of the crossing and the tree grate.
export function addMaleraBillboard(group: T.Group, m: Masonry, obstacles: Obstacle[]) {
  const { x, z, yaw } = billboard
  const base = groundAt(x, z),
    c = Math.cos(yaw),
    s = Math.sin(yaw)
  const at = (u: number, h: number, v: number) => new T.Vector3(x + c * u + s * v, base + h, z - s * u + c * v)
  const steel = '#323b42',
    edge = '#667077'
  function box(u: number, h: number, v: number, w: number, height: number, d: number, color = steel) {
    const p = at(u, h, v)
    m.box(p.x, p.y, p.z, w, height, d, color, yaw, 'metal')
  }

  const width = 6.4,
    height = 2.4,
    low = 2.92,
    high = low + height
  m.box(x, base + 0.115, z, 0.9, 0.23, 0.82, '#b6afa3', yaw, 'quarry')
  box(0, 0.265, 0, 0.74, 0.07, 0.68)
  m.add('round', '#465158', x, base + (low + 0.26) / 2, z, 0.47, low - 0.26, 0.47, yaw, 0, 0, 'metal')
  for (const y of [0.34, low - 0.32]) m.add('round', steel, x, base + y, z, 0.55, 0.095, 0.55, yaw, 0, 0, 'metal')
  for (const sign of [-1, 1]) {
    for (const v of [-0.23, 0.23]) box(sign * 0.29, 0.327, v, 0.065, 0.055, 0.065, edge)
    m.beam(at(0, low - 0.53, 0), at(sign * 0.92, low - 0.16, 0), 0.12, steel, 'box')
  }
  obstacles.push(
    { x, z, yaw, w: 0.9, d: 0.82, minY: base, maxY: base + 0.36 },
    { x, z, yaw, w: 0.5, d: 0.5, minY: base + 0.36, maxY: base + low },
    { x, z, yaw, w: width + 0.12, d: 0.46, minY: base + low - 0.18, maxY: base + high + 0.06 }
  )

  // Twin rails, open end trusses and a narrow lip around each illuminated print.
  box(0, low - 0.11, 0, width - 0.12, 0.16, 0.29)
  for (const y of [low - 0.03, high + 0.03]) box(0, y, 0, width + 0.12, 0.06, 0.46, edge)
  for (const side of [-1, 1]) {
    box(0, low + height / 2, side * 0.19, width + 0.1, height, 0.06)
    const end = side * (width / 2 + 0.025)
    for (let i = 0; i < 6; i++) {
      const v = i % 2 ? 0.16 : -0.16
      m.beam(at(end, low + (i * height) / 6, v), at(end, low + ((i + 1) * height) / 6, -v), 0.044, edge, 'box')
    }
    for (let i = 0; i < 4; i++) {
      const u = ((i - 1.5) * width) / 4
      const elbow = at(u, high + 0.235, side * 0.18)
      m.beam(at(u, high, side * 0.18), elbow, 0.035, steel)
      m.beam(elbow, at(u, high + 0.235, side * 0.74), 0.035, steel)
      box(u, high + 0.2, side * 0.74, 0.42, 0.09, 0.19)
      box(u, high + 0.149, side * 0.74, 0.36, 0.015, 0.15, '#fff6d9')
    }
  }

  // Sample the middle band of the square artwork at its original aspect ratio.
  // Both outward-facing planes share one mip chain and one draw call.
  const sheet = document.createElement('canvas')
  sheet.width = 2048
  sheet.height = 768
  const texture = new T.CanvasTexture(sheet)
  texture.colorSpace = T.SRGBColorSpace
  texture.anisotropy = 4
  // Bake the four overlapping pools of light into the panel vertices. No
  // dynamic lights, shadow maps or per-frame canvas uploads are necessary.
  const geometry = new T.PlaneGeometry(width, height, 32, 10)
  const colors = []
  const uv = geometry.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    const tilt = 0.76 + 0.25 * v
    const spill = Math.sin(u * Math.PI * 4) ** 2 * Math.exp(-8 * (v - 0.88) ** 2)
    colors.push(tilt + 0.48 * spill, tilt + 0.44 * spill, tilt + 0.35 * spill)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const ink = new T.MeshBasicMaterial({ map: texture, toneMapped: false, vertexColors: true })
  const faces = new T.InstancedMesh(geometry, ink, 2)
  faces.name = 'Malera / canal billboard'
  faces.visible = false
  for (const i of [0, 1]) {
    const position = at(0, low + height / 2, i ? -0.224 : 0.224)
    faces.setMatrixAt(i, new T.Matrix4().makeRotationY(yaw + i * Math.PI).setPosition(position))
  }
  group.add(faces)
  let disposed = false
  async function print() {
    // Close the 4096-square decode immediately. Only the fitted print is
    // retained for WebGL context restoration, including on narrow phones.
    const image =
      typeof createImageBitmap === 'function'
        ? await fetch(logoUrl)
            .then((response) => response.blob())
            .then((blob) => createImageBitmap(blob))
            .catch(() => new T.ImageLoader().loadAsync(logoUrl))
        : await new T.ImageLoader().loadAsync(logoUrl)
    try {
      if (disposed) return
      const ctx = sheet.getContext('2d', { willReadFrequently: true })!
      const band = (image.width * height) / width
      ctx.drawImage(image, 0, (image.height - band) / 2, image.width, band, 0, 0, sheet.width, sheet.height)
      texture.needsUpdate = true
      faces.visible = true
    } finally {
      if ('close' in image) image.close()
    }
  }
  const ready = print()
  return {
    ready,
    dispose() {
      disposed = true
      faces.dispose()
      geometry.dispose()
      ink.dispose()
      texture.dispose()
    },
  }
}
