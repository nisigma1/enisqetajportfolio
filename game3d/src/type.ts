/** These weights and optical designs are the actual v4.1 static files in /fonts. */
export const textFace = (px: number, weight: 400 | 600 = 400) => weight + ' ' + px + 'px Inter'
export const displayFace = (px: number) => '600 ' + px + 'px "Inter Display"'

const faces = [textFace(18), textFace(18, 600), displayFace(28)]
let ready: Promise<void> | undefined

export function loadDistrictFonts() {
  return ready ??= Promise.all(faces.map(async descriptor => {
    const matches = await document.fonts.load(descriptor, 'Enis Qetaj · Pronën · çÇ ëË 01–9')
    if (!matches.some(face => face.status === 'loaded')) throw new Error('District typeface unavailable: ' + descriptor)
  })).then(() => {
    performance.mark('origin:district-fonts-ready')
    document.documentElement.dataset.fontsReady = 'true'
  }).catch(error => {
    ready = undefined
    throw error
  })
}
