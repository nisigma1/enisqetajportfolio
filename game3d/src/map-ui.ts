import { mapDestinations, type MapView } from './game/map'
import { storyStops } from './game/atlas'
import { stations } from './game/stations'
import { buildingByProject } from './game/exhibits'
import { icon } from './game/icons'
import { canal } from './game/terrain'
import { escapeHtml as esc, projectFacadeImage } from './folio'
import { findCatalogProject } from './portfolio-projects'
import './atlas-ui.css'

type MapActions = {
  select(id: string): void
  zoom(factor: number, anchor?: Point): void
  pan(dx: number, dy: number): void
  center(): void
}
type Point = { x: number; y: number }
type Box = Point & { w: number; h: number }
const ns = 'http://www.w3.org/2000/svg'
const intersects = (a: Box, b: Box, gap = 4) =>
  Math.abs(a.x - b.x) < (a.w + b.w) / 2 + gap &&
  Math.abs(a.y - b.y) < (a.h + b.h) / 2 + gap
function extent(points: Point[]): Box {
  const xs = points.map((p) => p.x),
    ys = points.map((p) => p.y)
  const left = Math.min(...xs),
    top = Math.min(...ys)
  const w = Math.max(...xs) - left,
    h = Math.max(...ys) - top
  return { x: left + w / 2, y: top + h / 2, w, h }
}
function labelPositions(
  ideal: number,
  size: number,
  limit: number,
  obstacles: Box[],
  axis: 'x' | 'y',
) {
  const min = size / 2 + 5,
    max = limit - min
  const clamp = (value: number) => Math.max(min, Math.min(max, value))
  const choices = new Set([clamp(ideal), min, max])
  for (const other of obstacles) {
    const radius = (size + (axis === 'x' ? other.w : other.h)) / 2 + 5
    choices.add(clamp(other[axis] - radius))
    choices.add(clamp(other[axis] + radius))
  }
  return [...choices].sort((a, b) => Math.abs(a - ideal) - Math.abs(b - ideal))
}

/** Orient each chevron along the projected route without relying on SVG marker scaling. */
function routeChevrons(points: Point[]) {
  const commands: string[] = []
  let spacing = 48
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    if (length < 0.01) continue
    const x = (b.x - a.x) / length, y = (b.y - a.y) / length
    while (spacing < length) {
      const cx = a.x + x * spacing, cy = a.y + y * spacing
      const left = [cx - x * 4 - y * 4, cy - y * 4 + x * 4]
      const cap = [cx + x * 2, cy + y * 2]
      const right = [cx - x * 4 + y * 4, cy - y * 4 - x * 4]
      commands.push('M' + [...left, ...cap, ...right].map(n => n.toFixed(1)).join(' '))
      spacing += 104
    }
    spacing -= length
  }
  return commands.join(' ')
}

export function createMapUI(root: HTMLElement, actions: MapActions) {
  const find = <E extends HTMLElement = HTMLElement>(id: string) =>
    root.querySelector<E>(id)!
  const layer = find('#map-pins'),
    surface = find('#map-surface')
  const tools = [
    find<HTMLButtonElement>('#map-zoom-in'),
    find<HTMLButtonElement>('#map-zoom-out'),
    find<HTMLButtonElement>('#map-recenter'),
  ]
  const selector = find<HTMLSelectElement>('#map-destination'),
    room = find<HTMLSelectElement>('#map-room'),
    exhibit = find<HTMLSelectElement>('#map-exhibit'),
    exhibitField = find('#map-exhibit-field'),
    chapter = find<HTMLSelectElement>('#map-chapter')
  const north = find('#atlas-north'),
    scale = find('#atlas-scale-line'),
    scaleText = find('#atlas-scale-value'),
    openProject = find<HTMLAnchorElement>('[data-map-open]')
  const walkGuide = find<HTMLButtonElement>('[data-map-guide]')
  const summary = find('#map-summary')
  const preview = find('.map-destination-preview')
  const photo = find<HTMLImageElement>('#map-destination-photo')
  const cataloguePanel = document.createElement('details')
  cataloguePanel.className = 'map-catalogue-panel'
  const catalogueButton = document.createElement('summary')
  catalogueButton.textContent = 'Choose a destination'
  cataloguePanel.append(catalogueButton)
  const catalogue = document.createElement('div')
  catalogue.className = 'map-catalogue'
  catalogue.setAttribute('role', 'group')
  catalogue.setAttribute('aria-label', 'Choose a destination')
  cataloguePanel.append(catalogue)
  find('.map-select-field').before(cataloguePanel)
  // One set of destination controls. Move it into the unused right margin
  // on widescreen, or the collapsible drawer when space is limited.
  const wide = matchMedia('(min-width: 1024px) and (min-height: 555px) and (min-aspect-ratio: 3/2)')
  const guide = document.createElement('aside')
  guide.className = 'atlas-guide'
  guide.setAttribute('aria-label', 'District directory')
  guide.innerHTML = '<h3>Places</h3>'
  find('.map-console').before(guide)
  function layoutGuide() {
    guide.hidden = !wide.matches
    cataloguePanel.open = false
    const parent = wide.matches ? guide : cataloguePanel
    parent.append(catalogue)
  }
  layoutGuide()
  wide.addEventListener('change', () => {
    layoutGuide()
    if (latest) render(latest, true)
  })
  const routeInfo = document.createElement('p')
  routeInfo.className = 'map-route-info'
  routeInfo.setAttribute('role', 'status')
  routeInfo.hidden = true
  preview.after(routeInfo)
  const group = document.createElementNS(ns, 'svg')
  group.setAttribute('aria-hidden', 'true')
  layer.append(group)
  const channel = document.createElementNS(ns, 'path')
  channel.classList.add('map-channel')
  const trail = document.createElementNS(ns,'polyline')
  const ink = document.createElementNS(ns,'polyline')
  ink.classList.add('trail-ground')
  trail.classList.add('trail-stitches')
  const chevrons = document.createElementNS(ns, 'path')
  chevrons.classList.add('trail-chevrons')
  group.append(channel, ink, trail, chevrons)
  const ring = document.createElementNS(ns, 'polygon')
  ring.classList.add('arrival-ring')
  group.append(ring)
  const pins = new Map<
    string,
    {
      button: HTMLButtonElement
      choice: HTMLButtonElement
      line: SVGLineElement
      dot: SVGCircleElement
    }
  >()
  const texts = new Map<string, HTMLSpanElement>()
  const pinSizes = new Map<string, { full: Point; compact: Point }>()
  let pinSizeLayout = ''

  let selected = '',
    latest: MapView | undefined,
    ready = false
  // Match the catalogue to the west-to-east order on each bank.
  const shore = (canal.north + canal.south) / 2
  const places = [...mapDestinations].sort((a, b) =>
    Number(a.venue.z > shore) - Number(b.venue.z > shore) || a.venue.x - b.venue.x)
  let lastBank = ''
  for (const [i, item] of places.entries()) {
    const bank = item.venue.z > shore ? 'South' : 'North'
    if (lastBank !== bank) {
      const heading = document.createElement('h4')
      heading.textContent = bank + ' bank'
      catalogue.append(heading)
      lastBank = bank
    }
    const number = String(i + 1).padStart(2, '0')
    const badge = '<i aria-hidden="true">' + number + '</i>'
    selector.add(new Option(item.name, item.id))
    const line = document.createElementNS(ns, 'line'),
      dot = document.createElementNS(ns, 'circle')
    dot.setAttribute('r', '3.2')
    group.append(line, dot)
    const button = document.createElement('button')
    button.className = 'world-pin'
    button.type = 'button'
    button.dataset.pin = item.id
    button.hidden = true
    button.setAttribute('aria-label', item.name)
    button.title = item.name
    button.style.setProperty('--pin', item.color)
    button.dataset.bank = bank
    button.innerHTML = badge + '<span>' + esc(item.name) + '</span>'
    button.onclick = () => actions.select(item.id)
    layer.append(button)
    const choice = document.createElement('button')
    choice.type = 'button'
    choice.className = 'map-catalogue-place'
    choice.style.setProperty('--pin', item.color)
    choice.dataset.bank = bank
    choice.innerHTML = badge + '<span>' + esc(item.name) + '</span>'
    const pair = (highlight: boolean) => {
      for (const node of [choice, button]) node.classList.toggle('paired', highlight)
    }
    for (const node of [choice, button]) {
      node.onmouseenter = node.onfocus = () => pair(true)
      node.onmouseleave = node.onblur = () => pair(false)
    }
    choice.onclick = () => {
      cataloguePanel.open = false
      actions.select(item.id)
      if (!wide.matches) catalogueButton.focus({ preventScroll: true })
    }
    catalogue.append(choice)
    pins.set(item.id, { button, choice, line, dot })
  }
  for (const item of storyStops) chapter.add(new Option(item.title, item.id))
  const headings = [
    'north',
    'northeast',
    'east',
    'southeast',
    'south',
    'southwest',
    'west',
    'northwest',
  ]
  const player = document.createElement('div')
  player.className = 'world-player'
  player.innerHTML =
    '<svg viewBox="0 0 36 36" aria-hidden="true"><g class="map-camera-ray"><path d="m8.2 -.7 9.8 -4.2 9.8 4.2" fill="none" stroke="#283b39" stroke-width="5"/><path d="m8.2 -.7 9.8 -4.2 9.8 4.2" fill="none" stroke="#f4d39d" stroke-width="2.5"/></g><circle cx="18" cy="18" r="15" fill="#173b3c" stroke="#bcf0df" stroke-width="1.85"/><path class="map-avatar-arrow" d="m18 3.3 8.3 23.8-8.3-5.3-8.3 5.3z" fill="#c8f3e3" stroke="#f1fff7" stroke-width=".9"/></svg>'
  player.setAttribute('role', 'img')
  player.setAttribute('aria-label', 'Your position and facing direction')
  player.hidden = true
  layer.append(player)
  function child() {
    const id = selected === 'atelier' ? (room.value === 'story' ? chapter.value : room.value) : exhibit.value
    return stations.find((s) => s.venueId === selected && s.id === id)
  }
  function selectionText() {
    const place = mapDestinations.find((item) => item.id === selected),
      station = child()
    const main = find('#map-place')
    main.textContent = place?.name ?? 'Choose a place'
    catalogueButton.textContent = place?.name ?? 'Choose a destination'
    const glyph = find('.map-destination-icon')
    glyph.hidden = !place
    glyph.innerHTML = place ? icon(place.icon) : ''
    const field = glyph.parentElement!
    if (place) field.style.setProperty('--destination-tone', place.color)
    else field.style.removeProperty('--destination-tone')
    preview.hidden = !place
    const building = place && buildingByProject.get(place.id)
    summary.textContent = station?.label ?? building?.label ?? place?.summary ?? ''
    root.dataset.selection = place ? 'selected' : 'overview'
    find('#map-atelier').hidden = selected !== 'atelier'
    find('#map-chapter-field').hidden =
      selected !== 'atelier' || room.value !== 'story'
    const travel = find('[data-map-travel]')
    walkGuide.hidden = true
    walkGuide.disabled = true
    travel.hidden = !place
    travel.textContent = station ? 'Go to exhibit' : 'Go to entrance'
    exhibitField.hidden = !place || selected === 'atelier'
    const project = place && findCatalogProject('work/' + place.id)
    openProject.hidden = !project
    photo.hidden = !project
    if (project) {
      const src = projectFacadeImage(project.id)
      if (photo.getAttribute('src') !== src) {
        delete photo.dataset.ready
        photo.setAttribute('src', src)
        void photo.decode().then(() => {
          if (photo.getAttribute('src') === src) photo.dataset.ready = 'true'
        }).catch(() => {})
      }
      openProject.setAttribute('href', '#/read/work/' + project.id)
    } else {
      delete photo.dataset.ready
      photo.removeAttribute('src')
      openProject.removeAttribute('href')
    }
    if (latest) render(latest, true)
  }
  function select(id: string, savedStop?: string) {
    if (id !== selected || !id) {
      room.value = 'entrance'
      chapter.selectedIndex = 0
      exhibit.replaceChildren(new Option('Entrance', ''), ...stations.filter(s =>
        s.venueId === id && s.id.startsWith('work/')).map(s => new Option(s.title, s.id)))
    }
    const restored = savedStop && id === 'atelier' && stations.find(s => s.id === savedStop && s.venueId === 'atelier')
    if (restored) {
      room.value = restored.id.startsWith('story/') ? 'story' : restored.id
      if (room.value === 'story') chapter.value = restored.id
    }
    if (savedStop && id !== 'atelier' && stations.some(s => s.venueId === id && s.id === savedStop)) exhibit.value = savedStop
    selected = id
    selector.value = id
    if (!id) selector.selectedIndex = -1
    for (const [key, { button, choice }] of pins) {
      const pressed = String(key === id)
      button.setAttribute('aria-pressed', pressed)
      choice.setAttribute('aria-pressed', pressed)
      if (key === id && wide.matches && !root.hidden) choice.scrollIntoView({block: 'nearest'})
    }
    selectionText()
  }
  room.onchange = chapter.onchange = exhibit.onchange = () => actions.select(selected)
  const locate = (node: HTMLElement, x: number, y: number) => {
    node.style.left = x + 'px'
    node.style.top = y + 'px'
  }
  function render(view: MapView, reflow = false) {
    if (view === latest && !reflow) return
    latest = view
    if (root.hidden) return
    setReady(true)
    group.style.display = ''
    const frame = layer.getBoundingClientRect()
    const w = layer.clientWidth,
      h = layer.clientHeight
    if (!w || !h) return
    const px = (p: Point) => ({ x: (p.x * w) / 100, y: (p.y * h) / 100 })
    const destination = view.destination?.id === selected && view.destination.stop === child()?.id
      ? view.destination : undefined
    channel.setAttribute('d', view.channel.map(segment => 'M' + segment.map(px)
      .map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join('L') + 'Z').join(' '))
    const routePoints = destination ? view.trail.map(px) : []
    const route = routePoints.map(p => p.x.toFixed(1) + ',' + p.y.toFixed(1)).join(' ')
    ink.setAttribute('points', route)
    trail.setAttribute('points', route)
    chevrons.setAttribute('d', routeChevrons(routePoints))
    const distance = destination?.walkingMetres
    walkGuide.hidden = walkGuide.disabled = distance === undefined || distance < 1
    const caption = !destination ? '' : distance === undefined
      ? 'No walking route from here' : distance < 1 ? 'At the destination'
      : 'Walking route · ' + Math.round(distance) + ' m'
    if (routeInfo.textContent !== caption) routeInfo.textContent = caption
    routeInfo.hidden = !caption
    routeInfo.classList.toggle('has-route', distance !== undefined && distance >= 1)
    // Measure the label dimensions in two layout passes, then reuse them
    // while the player, camera or projected route moves.
    const pinLayout = w + 'x' + h + ':' + document.fonts.status + ':' + selected
    if (pinSizeLayout !== pinLayout) {
      pinSizeLayout = pinLayout
      const buttons = [...pins.values()].map(({ button }) => button)
      const hidden = buttons.map(button => button.hidden)
      for (const button of buttons) {
        button.hidden = false
        button.classList.remove('compact-pin')
      }
      const dimensions = (button: HTMLButtonElement) =>
        ({ x: button.offsetWidth, y: button.offsetHeight })
      const full = buttons.map(dimensions)
      for (const button of buttons) button.classList.add('compact-pin')
      const compact = buttons.map(dimensions)
      buttons.forEach((button, index) => {
        button.hidden = hidden[index]
        pinSizes.set(button.dataset.pin!, { full: full[index], compact: compact[index] })
      })
    }
    const dense = w < 720 || h < 475
    const angleDelta = Math.abs(((view.player.cameraBearing - view.player.bearing + 540) % 360) - 180)
    const split = angleDelta > 7.5
    player.classList.toggle('split-bearing', split)
    find('#atlas-view-key').hidden = !split
    const reserved: Box[] = []
    for (const node of [
      guide,
      find('.atlas-heading'),
      find('.map-console'),
      find('.map-tools'),
    ]) {
      if (node.hidden) continue
      const b = node.getBoundingClientRect()
      reserved.push({
        x: b.x - frame.left + b.width / 2,
        y: b.y - frame.top + b.height / 2,
        w: b.width,
        h: b.height,
      })
    }
    const here = px(view.player)
    reserved.push({
      ...here,
      w: (player.offsetWidth || 32) + (split ? 10 : 0),
      h: (player.offsetHeight || 32) + (split ? 10 : 0),
    })
    const corridors = view.routes.map((route) => {
      const polygon = route.map(px)
      const bounds = extent(polygon)
      const axes = polygon.map((p, i) => {
        const q = polygon[(i + 1) % polygon.length]
        const x = p.y - q.y,
          y = q.x - p.x
        const projected = polygon.map((point) => point.x * x + point.y * y)
        return {
          x,
          y,
          min: Math.min(...projected),
          max: Math.max(...projected),
        }
      })
      const crosses = (label: Box) =>
        intersects(bounds, label, 0) &&
        axes.every((axis) => {
          const center = label.x * axis.x + label.y * axis.y
          const radius =
            (label.w * Math.abs(axis.x) + label.h * Math.abs(axis.y)) / 2
          return center + radius > axis.min && center - radius < axis.max
        })
      return { bounds, crosses }
    })
    // Keep every ground point exposed, including the arrival footprint on a selected stop.
    for (const pin of view.pins) {
      reserved.push(
        pin.id === selected
          ? extent(pin.ring.map(px))
          : { ...px(pin), w: 7, h: 7 },
      )
    }
    player.hidden =
      view.player.x < 0 ||
      view.player.x > 100 ||
      view.player.y < 0 ||
      view.player.y > 100
    locate(player, here.x, here.y)
    player.style.setProperty('--angle', view.player.angle + 'deg')
    const bearing = headings[Math.round(view.player.bearing / 45) % 8]
    const cameraBearing = headings[Math.round(view.player.cameraBearing / 45) % 8]
    player.style.setProperty('--camera-angle', view.player.cameraAngle + 'deg')
    const degrees = split && cameraBearing === bearing
    const direction = 'Your position, facing ' + bearing +
      (degrees ? ' (' + Math.round(view.player.bearing) % 360 + '°)' : '') +
      (split ? '. Camera facing ' + cameraBearing : '') +
      (degrees ? ' (' + Math.round(view.player.cameraBearing) % 360 + '°)' : '')
    player.setAttribute('aria-label', direction)
    player.title = direction
    north.style.transform = 'rotate(' + view.north + 'deg)'
    const metres = [1, 2, 5, 10, 20, 50].reduce(
      (best, v) => (v / view.metresPerPixel <= 68 ? v : best),
      1,
    )
    scale.style.width = metres / view.metresPerPixel + 'px'
    scaleText.textContent = metres + ' m'
    ring.style.display = 'none'
    const ordered = [...view.pins].sort(
      (a, b) => Number(b.id === selected) - Number(a.id === selected),
    )
    for (const [index, pin] of ordered.entries()) {
      const parts = pins.get(pin.id)
      if (!parts) continue
      const { button, line, dot } = parts
      const off = pin.x < -4 || pin.x > 104 || pin.y < -4 || pin.y > 104
      button.hidden = off
      line.style.display = dot.style.display = off ? 'none' : ''
      if (off) continue
      const anchor = px(pin),
        rooftop = px(pin.roof)
      button.classList.toggle('compact-pin', pin.id !== selected)
      // Candidate edges include true targets, nearby controls and projected bridge bounds.
      const edges = [
        ...reserved,
        ...corridors.map((corridor) => corridor.bounds),
      ]
      const size = pinSizes.get(pin.id)!
      const placePin = ({ x: bw, y: bh }: Point) => {
        const xs = labelPositions(rooftop.x, bw, w, edges, 'x')
        const ys = labelPositions(rooftop.y, bh, h, edges, 'y')
        const nextRoofs = dense
          ? ordered.slice(index + 1).map((next) => ({ ...px(next.roof), w: bw, h: bh }))
          : []
        let box: Box | undefined, bestScore = Infinity
        for (const y of ys) {
          if (Math.abs(y - rooftop.y) > bestScore) break
          for (const x of xs) {
            const distance = Math.hypot(x - rooftop.x, y - rooftop.y)
            if (distance > bestScore) break
            const candidate = { x, y, w: bw, h: bh }
            if (reserved.some((other) => intersects(other, candidate))) continue
            // Leave room over the next building when two near-equivalent positions fit.
            const crowd = nextRoofs.some((other) => intersects(other, candidate, 0))
              ? bh * 0.7 : 0
            const score = distance + 0.45 * Math.hypot(x - anchor.x, y - anchor.y) + crowd
            if (score >= bestScore) continue
            const cost = score + (corridors.some((road) => road.crosses(candidate)) ? 2 * Math.max(w, h) : 0)
            if (cost < bestScore) {
              box = candidate
              bestScore = cost
            }
          }
        }
        return box
      }
      let box = placePin(button.classList.contains('compact-pin') ? size.compact : size.full)
      if (!box && !button.classList.contains('compact-pin')) {
        button.classList.add('compact-pin')
        box = placePin(size.compact)
      }
      if (!box) {
        button.hidden = true
        line.style.display = 'none'
      } else {
        reserved.push(box)
        locate(button, box.x, box.y)
        line.setAttribute('x1', String(anchor.x))
        line.setAttribute('y1', String(anchor.y))
        line.setAttribute('x2', String(box.x))
        line.setAttribute('y2', String(box.y))
      }
      dot.setAttribute('cx', String(anchor.x))
      dot.setAttribute('cy', String(anchor.y))
      dot.classList.toggle('selected', pin.id === selected)
      line.classList.toggle('selected', pin.id === selected)
      if (pin.id === selected) {
        ring.style.display = ''
        ring.setAttribute(
          'points',
          pin.ring
            .map((q) => {
              const b = px(q)
              return b.x + ',' + b.y
            })
            .join(' '),
        )
      }
    }
    for (const place of view.landmarks) {
      let label = texts.get(place.id)
      if (!label) {
        label = document.createElement('span')
        label.className = 'map-landmark'
        label.textContent = place.name
        texts.set(place.id, label)
        layer.append(label)
      }
      const pt = px(place),
        b = { ...pt, w: dense ? 78 : 98, h: 15 }
      label.hidden =
        b.x - b.w / 2 < 0 ||
        b.x + b.w / 2 > w ||
        b.y < 10 ||
        b.y > h - 10 ||
        reserved.some((o) => intersects(o, b))
      if (!label.hidden) {
        locate(label, b.x, b.y)
        reserved.push(b)
      }
    }
  }
  selector.onchange = () => actions.select(selector.value)
  tools[0].onclick = () => actions.zoom(1.25)
  tools[1].onclick = () => actions.zoom(0.8)
  tools[2].onclick = actions.center
  surface.addEventListener(
    'wheel',
    (e) => {
      if (!ready) return
      e.preventDefault()
      if (!e.deltaY) return
      const rect = surface.getBoundingClientRect()
      actions.zoom(e.deltaY < 0 ? 1.12 : 1 / 1.12, {
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      })
    },
    { passive: false },
  )
  const fingers = new Map<number, { x: number; y: number }>()
  surface.onpointerdown = (e) => {
    if (!ready || e.button !== 0 || fingers.size >= 2) return
    surface.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
    surface.focus({ preventScroll: true })
  }
  surface.onpointermove = (e) => {
    const last = fingers.get(e.pointerId)
    if (!last) return
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
    if (other) {
      const a = Math.hypot(last.x - other.x, last.y - other.y),
        b = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      if (a > 8 && b > 8) {
        const rect = surface.getBoundingClientRect()
        const anchor = {
          x: (last.x + other.x) / 2 - rect.left,
          y: (last.y + other.y) / 2 - rect.top,
        }
        actions.zoom(b / a, anchor)
        actions.pan((e.clientX - last.x) / 2, (e.clientY - last.y) / 2)
      }
    } else actions.pan(e.clientX - last.x, e.clientY - last.y)
    fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  surface.onpointerup =
    surface.onpointercancel =
    surface.onlostpointercapture =
      (e) => {
        fingers.delete(e.pointerId)
      }
  function clearPointers() {
    for (const id of fingers.keys()) {
      if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id)
    }
    fingers.clear()
  }
  function setReady(value: boolean) {
    if (value === ready) return
    ready = value
    surface.tabIndex = ready ? 0 : -1
    surface.setAttribute('aria-disabled', String(!ready))
    for (const button of tools) button.disabled = !ready
  }
  function reset() {
    cataloguePanel.open = false
    clearPointers()
    setReady(false)
    latest = undefined
    player.hidden = true
    walkGuide.hidden = true
    walkGuide.disabled = true
    group.style.display = 'none'
    for (const { button } of pins.values()) button.hidden = true
    for (const label of texts.values()) label.hidden = true
  }
  window.addEventListener('blur', clearPointers)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearPointers()
  })
  const arrows: Record<string, [number, number]> = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  }
  root.onkeydown = (e) => {
    if (!ready) return
    const target = e.target as HTMLElement
    if (e.key === 'Escape' && cataloguePanel.open) {
      e.preventDefault()
      e.stopPropagation()
      cataloguePanel.open = false
      catalogueButton.focus({preventScroll:true})
      return
    }
    const direction = arrows[e.key]
    const pin = target.closest<HTMLButtonElement>('.world-pin')
    if (direction && pin) {
      e.preventDefault()
      const [x, y] = direction
      const origin = pin.getBoundingClientRect()
      let next: HTMLButtonElement | undefined,
        distance = Infinity
      for (const { button } of pins.values()) {
        if (button === pin || button.hidden) continue
        const r = button.getBoundingClientRect()
        const dx = r.x + r.width / 2 - origin.x - origin.width / 2
        const dy = r.y + r.height / 2 - origin.y - origin.height / 2
        const ahead = dx * x + dy * y,
          across = Math.abs(dx * y - dy * x)
        const score = Math.hypot(dx, dy) + across
        if (ahead > 0 && ahead >= across * 0.55 && score < distance) {
          next = button
          distance = score
        }
      }
      next?.focus({ preventScroll: true })
      return
    }
    if (target.closest('button,select,input,a,summary')) return
    const factor = e.shiftKey ? 100 : 40
    if (direction) actions.pan(-direction[0] * factor, -direction[1] * factor)
    else if (e.key === '+' || e.key === '=') actions.zoom(1.25)
    else if (e.key === '-') actions.zoom(0.8)
    else if (e.key === 'Home') actions.center()
    else return
    e.preventDefault()
  }
  cataloguePanel.ontoggle = () => {
    if (latest) render(latest, true)
  }
  // A swapped-in local font can change a two-line chip after the map has stopped drawing.
  void document.fonts?.ready.then(() => {
    if (latest) render(latest, true)
  })
  return {
    render,
    select,
    child,
    reset,
    markVisits(visited: ReadonlySet<string>) {
      for (const { id, name } of places) {
        const pair = pins.get(id)!
        for (const node of [pair.choice, pair.button]) {
          node.classList.toggle('visited', visited.has(id))
          node.setAttribute('aria-label', name + (visited.has(id) ? ', visited' : ''))
        }
      }
    },
    refresh() {
      if (latest) render(latest, true)
    },
  }
}
