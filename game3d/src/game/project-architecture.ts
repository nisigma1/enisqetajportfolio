import type { Exhibit } from './exhibits'

type Material = 'quarry' | 'plaster' | 'wood' | 'metal'
export type Architecture = {
  wall: string
  frame: string
  trim: string
  panel: string
  surface: Material
  frameSurface: Material
  window: 'square' | 'arch' | 'frosted'
  sill: number
  crown: number
  lights: number
  floor: 'boards' | 'stone' | 'checker' | 'terrazzo' | 'tile' | 'concrete'
  floorTone: readonly [string, string, string]
}
export const architecture: Record<Exhibit['kind'], Architecture> = {
  terminal:  { wall:'#c2b89f',frame:'#424d45',trim:'#b19a76',panel:'#67756a',surface:'quarry',frameSurface:'metal',window:'square',sill:.43,crown:2.31,lights:2,floor:'terrazzo',floorTone:['#bdb6a1','#b4ae9d','#cbc2ab'] },
  counter:   { wall:'#674c48',frame:'#3d4c43',trim:'#b39165',panel:'#4a3931',surface:'wood',frameSurface:'wood',window:'arch',sill:.67,crown:2.26,lights:3,floor:'boards',floorTone:['#745444','#6b4e3c','#805c49'] },
  table:     { wall:'#bf9a79',frame:'#657452',trim:'#e0caa0',panel:'#995d47',surface:'plaster',frameSurface:'wood',window:'arch',sill:.55,crown:2.29,lights:2,floor:'tile',floorTone:['#a96951','#9d5e4e','#b67b5e'] },
  lightbox:  { wall:'#d2c5b3',frame:'#718286',trim:'#dbd3b7',panel:'#a49582',surface:'plaster',frameSurface:'metal',window:'square',sill:.37,crown:2.36,lights:1,floor:'boards',floorTone:['#b59e80','#beaa91','#ab9277'] },
  easel:     { wall:'#d1c5ae',frame:'#4d5751',trim:'#a58a62',panel:'#b7aa92',surface:'quarry',frameSurface:'metal',window:'square',sill:.49,crown:2.32,lights:1,floor:'stone',floorTone:['#bfb6a2','#c6bfad','#b5ae9c'] },
  facade:    { wall:'#90958a',frame:'#394642',trim:'#c0c0a9',panel:'#a0a28f',surface:'metal',frameSurface:'metal',window:'square',sill:.47,crown:2.27,lights:2,floor:'concrete',floorTone:['#94978c','#a3a495','#8b8e84'] },
  workbench: { wall:'#9f6f56',frame:'#515854',trim:'#a9a38b',panel:'#716552',surface:'quarry',frameSurface:'metal',window:'square',sill:.67,crown:2.32,lights:4,floor:'concrete',floorTone:['#a09b8e','#969384','#a9a596'] },
  verification: { wall:'#bbc4cb',frame:'#354a5c',trim:'#9fb3bc',panel:'#4e6575',surface:'quarry',frameSurface:'metal',window:'square',sill:.42,crown:2.35,lights:3,floor:'terrazzo',floorTone:['#a8b3b5','#b5bdbe','#9ca9ad'] },
  ledger:    { wall:'#b9b6a3',frame:'#505d4f',trim:'#caaf81',panel:'#6d7661',surface:'quarry',frameSurface:'wood',window:'square',sill:.77,crown:2.23,lights:2,floor:'boards',floorTone:['#8c7155','#967b5c','#7e654e'] },
  chair:     { wall:'#38494a',frame:'#323b3c',trim:'#b69765',panel:'#4d5a56',surface:'wood',frameSurface:'wood',window:'square',sill:.47,crown:2.31,lights:2,floor:'checker',floorTone:['#d4c7aa','#5b6360','#9c977f'] },
  reception: { wall:'#d5bcb2',frame:'#946f77',trim:'#e1c7b3',panel:'#bd9d95',surface:'plaster',frameSurface:'wood',window:'frosted',sill:.67,crown:2.18,lights:3,floor:'terrazzo',floorTone:['#c7afa6','#ceb8ae','#b9a39b'] },
  rack:      { wall:'#be927d',frame:'#6d504e',trim:'#d5b092',panel:'#a27e6f',surface:'wood',frameSurface:'wood',window:'square',sill:.36,crown:2.31,lights:1,floor:'tile',floorTone:['#b88872','#bd9a82','#a67d6e'] },
  chart:     { wall:'#7d929c',frame:'#3b505e',trim:'#a2b8b7',panel:'#596e79',surface:'metal',frameSurface:'metal',window:'square',sill:.50,crown:2.27,lights:3,floor:'stone',floorTone:['#7a8787','#879590','#697573'] },
}

export function storeyHeight(height: number) {
  return height / Math.max(2, Math.round(height / 2.9))
}

export function displayBays(width: number, columns: number, doorBay: number, style: Architecture, storey: number) {
  const span = width / columns
  const windowWidth = span - .39
  const top = Math.min(style.crown, storey - .14)
  return Array.from({ length: columns }, (_, index) => ({
    centre: (index + .5) * span - width / 2,
    span,
    windowWidth,
    top,
    bottom: style.sill,
    entry: index === doorBay,
  }))
}
