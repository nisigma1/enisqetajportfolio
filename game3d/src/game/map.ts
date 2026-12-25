import { bounds, localPoint, type XZ } from './level'
import { billboard, bridges, canal, canalPortalX, districtPlan, walkPads } from './terrain'
import { districtHouses, freskimHouse } from './houses'
import { icon } from './icons'
import { mapDestinations } from './atlas'
import { escapeHtml as esc } from '../folio'
export { mapDestinations } from './atlas'
export type { MapView } from './world-view'

const W = 390, H = 382, margin = 19
const scale = Math.min(
  (W - margin * 2) / (bounds.right - bounds.left),
  (H - margin * 2) / (bounds.front - bounds.back),
)
const center = { x: (bounds.left + bounds.right) / 2, z: (bounds.back + bounds.front) / 2 }
const point = (x: number, z: number) => ({
  x: W / 2 + (x - center.x) * scale,
  y: H / 2 + (z - center.z) * scale,
})
const xy = ({ x, z }: XZ) => {
  const p = point(x, z)
  return p.x.toFixed(2) + ',' + p.y.toFixed(2)
}

function rectangle(x: number, z: number, w: number, d: number, fill: string, stroke: string) {
  const p = point(x - w / 2, z - d / 2)
  return `<rect x="${p.x}" y="${p.y}" width="${w * scale}" height="${d * scale}" fill="${fill}" stroke="${stroke}" stroke-width=".85"/>`
}

function building(
  x: number, z: number, yaw: number,
  halfWidth: number, back: number, front: number, fill: string, stroke: string,
) {
  const outline = [[-halfWidth, front], [halfWidth, front], [halfWidth, back], [-halfWidth, back]]
    .map(([dx, dz]) => xy(localPoint(x, z, yaw, dx, dz))).join(' ')
  return `<polygon points="${outline}" fill="${fill}" stroke="${stroke}" stroke-width="1.1"/>`
}

export function mapDrawing(mini: boolean, selected: string, player: XZ, yaw = 0) {
  const midChannel = (canal.south + canal.north) / 2
  const { lane, axisX } = districtPlan
  const sign = point(billboard.x, billboard.z)
  const crossing = rectangle(lane.x, lane.z, lane.w, lane.d, '#35474b', '#78817a') +
    rectangle(axisX, lane.z, lane.crossingWidth, lane.d, '#99958b', '#c4b895')
  const routes = walkPads.map(pad =>
    rectangle(pad.x, pad.z, pad.w, pad.d, pad.id === 'square' ? '#899084' : '#686f69', '#a6a998'),
  ).join('')
  const water = rectangle(0, midChannel, canalPortalX * 2, canal.south - canal.north, '#31686e', '#84b3af')
  const culverts = [[bounds.left, -canalPortalX], [canalPortalX, bounds.right]]
    .map(([from, to]) => rectangle((from + to) / 2, midChannel, to - from,
      canal.south - canal.north, '#575f5c', '#78817a')).join('')
  const crossings = bridges.map(({ x, width }) =>
    rectangle(x, (canal.north + canal.rampStart) / 2, width,
      canal.rampStart - canal.north, '#99958b', '#c4b895'),
  ).join('')
  const [hx,hz,hw,hd,,hyaw] = districtHouses[freskimHouse]
  const residences = building(hx,hz,hyaw,hw/2,-hd/2,hd/2,'#655d72','#bcb1da')
  const work = mapDestinations.map(item => {
    const { x, z, yaw, footprint: [halfWidth, back, front] } = item.venue
    const { entrance } = item.venue
    const a = xy(localPoint(entrance.x,entrance.z,yaw,-.68,0))
    const b = xy(localPoint(entrance.x,entrance.z,yaw,.68,0))
    return building(x, z, yaw, halfWidth, back, front, '#4c5656', item.color) +
      `<path d="M${a} L${b}" stroke="${item.color}" stroke-width="2.25"/>`
  }).join('')
  const pins = mapDestinations.map(item => {
    const { venue } = item
    const active = item.id === selected && !mini
    const radius = mini ? 3.8 : 6.8
    const entry = xy(item.position)
    const roof = item.roof
    const label = point(roof.x, roof.z)
    const north = venue.z < midChannel
    const y = label.y + (north ? -24 : item.id === 'atelier' ? 48 : 27)
    const labelX = Math.max(45, Math.min(W - 45, label.x))
    const showLabel = active || item.id === 'atelier'
    return `<g ${mini ? '' : `class="map-pin" data-select="${esc(item.id)}"`}>
      <title>${esc(item.name)}</title>
      ${mini || !showLabel ? '' : `<path d="M${entry} L${labelX},${y + (north ? 5 : -10)}"
        stroke="${item.color}" stroke-opacity=".62" stroke-width="1"/>`}
      <g transform="translate(${entry})">
        ${active ? `<circle r="${radius + 3}" fill="none" stroke="#fff0bf" stroke-width="1.5"/>` : ''}
        <circle r="${radius}" fill="${item.color}" stroke="#21313b" stroke-width="1.4"/>
        ${mini ? '' : `<g transform="translate(-5 -5)" color="#202c30">${icon(item.icon).replace('<svg ', '<svg width="10" height="10" ')}</g>`}
      </g>
      ${mini || !showLabel ? '' : `<text x="${labelX}" y="${y}" class="blueprint-label"
        fill="${active ? '#ffebbf' : '#e9eedc'}" text-anchor="middle">${esc(item.name)}</text>`}
    </g>`
  }).join('')
  const plaza = point(districtPlan.square.x, districtPlan.square.z)
  const canalLabel = point(11.5, midChannel)
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
    <style>.blueprint-label{font:600 11px Inter,system-ui,sans-serif;paint-order:stroke;stroke:#1a2b30;stroke-width:4;stroke-linejoin:round}</style>
    <rect width="${W}" height="${H}" fill="#1a2b30"/>
    ${rectangle(0, center.z, bounds.right - bounds.left, bounds.front - bounds.back, '#293d40', '#5c6b69')}
    ${routes}${crossing}${water}${culverts}${crossings}${residences}${work}
    <rect x="-10" y="-1.5" width="20" height="3" fill="#260995" stroke="#e3fc14"
      transform="translate(${sign.x} ${sign.y}) rotate(${-billboard.yaw * 180 / Math.PI})"/>
    ${mini ? '' : `<text x="${point(hx,hz).x}" y="${point(hx,hz).y+3}" class="blueprint-label" fill="#eee5ff" text-anchor="middle">Home</text>`}
    ${mini ? '' : `<g fill="#f5ebd2" font-family="Inter, system-ui, sans-serif" font-size="8" text-anchor="middle" letter-spacing=".5">
      <text x="${canalLabel.x}" y="${canalLabel.y + 2.8}">CANAL</text>
      <text x="${plaza.x}" y="${plaza.y + 2.8}">LANTERN SQUARE</text>
    </g>`}
    ${pins}
    <g class="map-player" transform="translate(${xy(player)}) rotate(${-yaw * 180 / Math.PI})">
      <circle r="9" fill="#173b3c" stroke="#bcf0df" stroke-width="1.4"/>
      <path d="m0-7 5 12-5-2.8L-5 5z" fill="#c8f3e3" stroke="#f1fff7" stroke-width=".65"/>
    </g>
    <g transform="translate(365 27)" fill="#e4e7db" text-anchor="middle" font-family="Inter, system-ui, sans-serif">
      <path d="m0 0-4 11 4-2 4 2z"/><text y="22" font-size="9">N</text>
    </g>
    ${mini ? '' : `<g transform="translate(29 ${H - 28})" fill="#e4e7db" font-family="Inter, system-ui, sans-serif" font-size="8">
      <path d="M0 3V0H${scale * 5}V3" fill="none" stroke="#d5dfd8"/>
      <text x="0" y="-3">5 m</text>
    </g>`}
  </svg>`
}

export function moveMapMarker(root: ParentNode, p: XZ, yaw: number) {
  root.querySelector('.map-player')
    ?.setAttribute('transform', `translate(${xy(p)}) rotate(${-yaw * 180 / Math.PI})`)
}
