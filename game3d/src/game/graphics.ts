import type { WebGLRenderer } from 'three'

export const qualities = ['auto', 'low', 'high', 'ultra'] as const
export const resolutions = ['auto', 'native', 'hd', 'qhd', '4k'] as const
export type Quality = (typeof qualities)[number]
export type Detail = Exclude<Quality, 'auto'>
export type Resolution = (typeof resolutions)[number]

export interface GraphicsPreferences {
  quality: Quality
  resolution: Resolution
}
const graphicsProfile = 2
export function saveGraphics(preferences: GraphicsPreferences) {
  try {
    localStorage.setItem('origin-graphics', JSON.stringify({ ...preferences, profile: graphicsProfile }))
  } catch {}
}
export function readGraphics(): GraphicsPreferences {
  const mobile = matchMedia('(pointer: coarse)').matches
  const defaults: GraphicsPreferences = mobile
    ? { quality: 'auto', resolution: 'auto' }
    : { quality: 'ultra', resolution: '4k' }
  try {
    const saved = JSON.parse(localStorage.getItem('origin-graphics') ?? '{}')
    const oldAutomatic = !mobile && saved?.profile !== graphicsProfile
    return {
      quality: qualities.includes(saved?.quality) && !(oldAutomatic && saved.quality === 'auto')
        ? saved.quality
        : defaults.quality,
      resolution: resolutions.includes(saved?.resolution) && !(oldAutomatic && saved.resolution === 'auto')
        ? saved.resolution
        : defaults.resolution,
    }
  } catch {
    return defaults
  }
}

const uhd = { long: 3840, short: 2160 }
const targetPixels = { hd: 1920 * 1080, qhd: 2560 * 1440, '4k': uhd.long * uhd.short }
const scales = [0.72, 0.85, 1]
const mobilePixels = [340000, 485000, 620000]
export class Graphics {
  preferences = readGraphics()
  readonly gl: WebGL2RenderingContext
  readonly maxWidth: number
  readonly maxHeight: number
  readonly mobile = matchMedia('(pointer: coarse)').matches
  private scaleIndex = this.mobile ? 1 : scales.length - 1
  private sample: number[] = []
  private sampleSeconds = 0
  private changedAt = 0
  private resolutionChangedAt = 0
  private automaticDetail: Detail
  private pendingDetail?: Detail
  private inspecting = false
  detail: Detail

  constructor(
    private renderer: WebGLRenderer,
    private host: HTMLElement,
    private onDetail: (detail: Detail) => void,
  ) {
    this.gl = renderer.getContext() as WebGL2RenderingContext
    const dims = this.gl.getParameter(this.gl.MAX_VIEWPORT_DIMS)
    const rb = this.gl.getParameter(this.gl.MAX_RENDERBUFFER_SIZE)
    this.maxWidth = Math.min(dims[0], rb)
    this.maxHeight = Math.min(dims[1], rb)
    this.automaticDetail = this.mobile ? 'low' : 'high'
    this.detail =
      this.preferences.quality === 'auto'
        ? this.automaticDetail
        : this.preferences.quality
    onDetail(this.detail)
  }
  resize() {
    const w = Math.max(1, this.host.clientWidth),
      h = Math.max(1, this.host.clientHeight)
    const res = this.preferences.resolution,
      dpr = window.devicePixelRatio || 1
    // The camera follows the pane aspect. The canvas resolves an exact UHD
    // raster and the browser maps it back to that same pane, including portrait.
    const targetW = res === '4k' ? (w >= h ? uhd.long : uhd.short) : w
    const targetH = res === '4k' ? (w >= h ? uhd.short : uhd.long) : h
    let scale: number
    if (res === '4k') scale = 1
    else if (res === 'native') scale = dpr
    else if (res === 'auto') {
      // Inspection is mostly still and includes small print. Give it the
      // display's pixel density without carrying that cost into walking.
      const pixels = this.inspecting
        ? this.mobile ? 1100000 : targetPixels['4k']
        : this.mobile ? mobilePixels[this.scaleIndex] : targetPixels.hd
      scale = Math.min(dpr, Math.sqrt(pixels / (w * h)))
      if (!this.inspecting && !this.mobile) scale *= scales[this.scaleIndex]
    }
    else scale = Math.sqrt(targetPixels[res] / (w * h))
    scale = Math.min(scale, this.maxWidth / targetW, this.maxHeight / targetH)
    const width = Math.max(1, Math.round(targetW * scale)),
      height = Math.max(1, Math.round(targetH * scale))
    if (
      this.renderer.domElement.width !== width ||
      this.renderer.domElement.height !== height
    )
      this.renderer.setSize(width, height, false)
    const bw = this.gl.drawingBufferWidth,
      bh = this.gl.drawingBufferHeight
    Object.assign(this.host.dataset, {
      quality: this.detail,
      qualityMode: this.preferences.quality,
      resolutionMode: res,
      bufferWidth: String(bw),
      bufferHeight: String(bh),
      renderSize: bw + ' × ' + bh,
      native4k: String(Math.max(bw, bh) === uhd.long && Math.min(bw, bh) === uhd.short),
    })
  }
  set(next: GraphicsPreferences) {
    if (
      !qualities.includes(next.quality) ||
      !resolutions.includes(next.resolution)
    )
      return
    this.preferences = next
    if (next.quality !== 'auto') this.pendingDetail = undefined
    this.commitDetail()
    this.resetTiming()
    this.resize()
    saveGraphics(next)
  }
  setInspection(value: boolean) {
    if (value === this.inspecting) return
    this.inspecting = value
    if (this.preferences.resolution === 'auto') this.resize()
  }
  // Textures, shadow maps and geometry only change at startup or with player input suspended.
  commitDetail() {
    if (this.pendingDetail && this.preferences.quality === 'auto')
      this.automaticDetail = this.pendingDetail
    this.pendingDetail = undefined
    const detail =
      this.preferences.quality === 'auto'
        ? this.automaticDetail
        : this.preferences.quality
    if (detail !== this.detail) {
      this.detail = detail
      this.onDetail(detail)
    }
    this.host.dataset.quality = detail
  }
  resetTiming() {
    this.sample.length = 0
    this.sampleSeconds = 0
    this.changedAt = performance.now()
  }
  tick(seconds: number, now: number) {
    if (
      (this.preferences.resolution !== 'auto' &&
        this.preferences.quality !== 'auto') ||
      now - this.changedAt < (this.mobile ? 750 : 4500) ||
      seconds <= 0 ||
      seconds > 0.35
    )
      return
    this.sample.push(seconds)
    this.sampleSeconds += seconds
    if (this.sampleSeconds < (this.mobile ? 1.8 : 6) || this.sample.length < (this.mobile ? 22 : 75)) return
    const sorted = this.sample.sort((a, b) => a - b)
    const median = sorted[Math.floor(sorted.length * 0.5)],
      p85 = sorted[Math.floor(sorted.length * 0.85)]
    const old = this.scaleIndex
    if (this.preferences.resolution === 'auto') {
      // Below these factors the display stretches the street by more than
      // one third, obscuring brick, paving and signs even at rest.
      if (median > 0.029 || p85 > 0.046) this.scaleIndex = Math.max(this.mobile ? 0 : 1, old - 1)
      else if (p85 < 0.02 && (!this.mobile || now - this.resolutionChangedAt > 9500))
        this.scaleIndex = Math.min(scales.length - 1, old + 1)
    }
    if (this.preferences.quality === 'auto') {
      if (median > 0.039 && this.scaleIndex === old) this.pendingDetail = 'low'
      else if (!this.mobile && p85 < 0.021 && this.scaleIndex >= 1)
        this.pendingDetail = 'high'
    }
    if (this.scaleIndex !== old) {
      this.resolutionChangedAt = now
      this.resize()
    }
    this.resetTiming()
  }
}
