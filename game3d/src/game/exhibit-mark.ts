import type { Exhibit } from './exhibits'

const shapes: Record<Exhibit['kind'], string> = {
  verification: 'M5 3h9l5 5v13H5zM14 3v6h5M8 14l3 3 5-5',
  terminal: 'M5 4h14v8H5zM9 12v4h6v-4M4 17h16v3H4z',
  counter: 'M3 4h18v16H3zM10 4v8h11M3 16h7m5-4v8',
  table: 'M12 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16Zm0 4v4h4m-9 9v2m10-2v2',
  lightbox: 'M3 7h5l2-3h4l2 3h5v13H3zM12 9a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  easel: 'M6 5h12v11H6zM12 2v3M9 16l-3 6m9-6 3 6m-6-6v4',
  facade: 'M4 5h4v14H4zM10 5h4v14h-4zM16 5h4v14h-4z',
  workbench: 'M3 8h18v4H3zM6 12v9m12-9v9M8 8V4h8v4',
  ledger: 'M6 3h12v18H6zM9 7h6m-6 4h6m-6 4h6m-6 3h4',
  chair: 'M6 3h12v18H6zM8 6h8m-8 3h2m2 0h2m-6 4h2m2 0h2m-3 5h2',
  reception: 'M3 5h12v9H9l-4 3v-3H3zM16 10h5v9h-2v2l-4-2h-4v-3',
  rack: 'M12 7a2 2 0 1 0-2-2m2 2v3L3 17v3h18v-3l-9-7z',
  chart: 'M3 4v16h18M6 15l4-5 4 2 6-6m-4 0h4v4',
}

export function printExhibitMark(ctx: CanvasRenderingContext2D, kind: Exhibit['kind'],
  x: number, y: number, size: number, color: string,
) {
  ctx.save()
  ctx.translate(x, y)
  ctx.scale(size / 24, size / 24)
  ctx.strokeStyle = color
  ctx.lineWidth = 1.5
  ctx.lineCap = ctx.lineJoin = 'round'
  ctx.stroke(new Path2D(shapes[kind]))
  ctx.restore()
}
