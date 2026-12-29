import './style.css'
import './world-ui.css'
import { sketchStationId, stations, type Station } from './game/stations'
import { atlasArrival, resolveArrival, storyStops } from './game/atlas'
import { createMapUI } from './map-ui'
import { profile, contact } from './content'
import { findCatalogProject, projectCatalog } from './portfolio-projects'
import {
  escapeHtml as esc,
  externalLink as link,
  folioNavigation,
  personPage,
  projectIndex,
  projectDirectoryCards,
  projectFacadeImage,
  type ProjectDirectoryView,
  projectPage,
  projectSearch,
} from './folio'
import { venues, home, type Venue } from './game/level'
import { buildingByProject, buildingName } from './game/exhibits'
import { fillIcons, icon } from './game/icons'
import { mapDrawing, mapDestinations } from './game/map'
import { DistrictSound } from './game/sound'
import {
  qualities,
  resolutions,
  readGraphics,
  saveGraphics,
  type Quality,
  type Resolution,
} from './game/graphics'
import type { startGame, Snapshot } from './game/game'
import type { IntroIntent, IntroOutcome, IntroPhase } from './game/cinematic'
import './delivery.css'
import './entry.css'
import './project-directory.css'
import './district-polish.css'
import { initEntry } from './entry'

const el = <T extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<T>(selector)!
const stage = el('#stage'),
  overlay = el<HTMLDialogElement>('#overlay'),
  content = el('#panel-content')
const prompt = el<HTMLButtonElement>('#interact'),
  touchUse = el<HTMLButtonElement>('#touch-use'),
  touchPortrait = el<HTMLButtonElement>('#touch-portrait')
const sound = new DistrictSound()
const menuLink = el('#menu-btn')
const squareGuide = el('#square-guide')
const arrivalGuide = el('#arrival-guide')
const arrivalName = el('#arrival-name')
const arrivalPrompt = el('#arrival-prompt')
const arrivalProject = el<HTMLAnchorElement>('#arrival-project')
const walkGuide = el('#walk-guide'),
  walkDestination = el('#walk-destination'),
  walkDirection = el('#walk-direction'),
  walkDistance = el('#walk-distance')
const introSkip = el<HTMLButtonElement>('#intro-skip')
const introCaption = el('#intro-caption')
const welcome = el('#district-welcome')
const entryAction = welcome.querySelector<HTMLAnchorElement>('[data-open-world]')!
const boot = el('#boot')
const bootLabel = el('#boot-label')
const playDescription = stage.getAttribute('aria-label')!

const byId = (id?: string) => venues.find((v) => v.id === id)
const byStation = (id: string) => stations.find((s) => s.id === id)
const chapters = storyStops
const approved = new Set([
  contact.url,
  ...projectCatalog.flatMap((p) => p.links.map((l) => l.url)),
])
const mapRoot = el('#world-map')
const atlasPreview = el('#atlas-preview')
const atlasLoading = el('#atlas-loading')
const text = (message: string) => {
  el('#feedback').textContent = message
}
fillIcons()
let game: Awaited<ReturnType<typeof startGame>> | undefined
let gameRequest: Promise<void> | undefined
let worldModule: Promise<typeof import('./game/game')> | undefined
let leavingDocument = false,
  fallback = false,
  hudHidden = false
let state: Snapshot = {
  ...home,
  y: 0,
  yaw: 0,
  grounded: true,
  place: 'Lantern Square',
}
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)')
let preferStill = false
try {
  preferStill = localStorage.getItem('origin-motion') === 'reduced'
} catch {}
const reduced = () => motionQuery.matches || preferStill
let introOffer: IntroIntent | undefined
let welcomePending = ['', '#/', '#/welcome'].includes(location.hash)
let launchPosterRoute = ''
let introPhase: IntroPhase | undefined
let replayIntro = false
const visited = new Set<string>()
try {
  const values = JSON.parse(sessionStorage.getItem('origin-places') ?? '[]')
  if (Array.isArray(values))
    for (const id of values) if (byId(id)) visited.add(id)
} catch {}
let mode = 'district',
  current = '',
  districtRoute = '#/district',
  transientReturn = '#/district'
type RouteVisit = { key: string; order: number }
type ReaderReturn = { url: string; order?: number }
let routeVisit: RouteVisit | undefined
let readerReturn: ReaderReturn = { url: '#/district' }
const readingViews = new Map<string, {
  offset: number; query: string; filter?: string; project?: string; view?: ProjectDirectoryView; caseLink?: boolean
}>()
let stationId = '',
  physicalNext = '',
  chosen = '',
  pendingArrival = '',
  pendingInspection = '',
  forceArrival = '',
  loadedDistrict = '#/district'
let preserveWalkingPosition = false
let arrival: { venue: Venue; exhibit: string; entered: boolean } | undefined
let walkingArrival: ReturnType<typeof atlasArrival> | undefined
let leftSquare = false
let invoker: HTMLElement | null = null,
  revision = 0
let activationTimer: number | undefined
let activation: symbol | undefined
const mapUI = createMapUI(mapRoot, {
  select: selectMap,
  zoom: (n, anchor) => game?.mapZoom(n, anchor),
  pan: (x, y) => game?.mapPan(x, y),
  center: () => game?.mapRecenter(),
})
function showHUD(value: boolean) {
  hudHidden = value
  document.body.classList.toggle('hud-hidden', value)
  el('#restore-hud').hidden = !value
}
function updateGraphicsReadout() {
  const out = document.querySelector<HTMLOutputElement>('#render-output')
  if (!out) return
  if (!stage.dataset.renderSize) {
    out.value = 'Applies when the district opens.'
    return
  }
  const detail = stage.dataset.quality
  out.value =
    (stage.dataset.native4k === 'true' ? '4K · ' : '') +
    stage.dataset.renderSize +
    ' px · ' +
    detail +
    ' detail'
}

const interactLabel = el('#interact-label')
const touchUseLabel = el('#touch-use-label')
function updateIntroUI() {
  const active = introPhase ?? (introOffer === 'play' ? 'loading' : undefined)
  if (active) document.body.dataset.intro = active
  else delete document.body.dataset.intro
  introSkip.hidden = !active
  const welcome = introPhase === 'welcome' ? 'Hi, I’m Enis. Welcome to my world.' : ''
  if (introCaption.textContent !== welcome) introCaption.textContent = welcome
  stage.setAttribute('aria-label', active ? 'Enis Qetaj’s 3D introduction' : playDescription)
}
function onIntro(phase?: IntroPhase, outcome?: IntroOutcome) {
  introPhase = phase
  if (outcome) introOffer = undefined
  updateIntroUI()
}
function setWelcome(show: boolean) {
  welcomePending = show
  welcome.hidden = !show
  stage.inert = show
}
function skipIntro() {
  if (!introPhase && introOffer !== 'play') return
  if (game && introPhase) game.finishIntro('skipped')
  else {
    introOffer = 'skip'
    updateIntroUI()
  }
  stage.focus({ preventScroll: true })
}
function onState(s: Snapshot) {
  state = s
  showWalkingHint(s.walking)
  updateArrival(s)
  if (Math.hypot(s.x - home.x, s.z - home.z) > 0.72) leftSquare = true
  const showGuide = !walkingArrival && !leftSquare && mode === 'district' && current === '#/district' &&
    !fallback && !introOffer && !introPhase && stage.dataset.renderer === 'webgl'
  if (squareGuide.hidden === showGuide) squareGuide.hidden = !showGuide
  const nearby = s.station ? byStation(s.station) : undefined
  const active = !!(s.utility || nearby || s.near) && !fallback && !introPhase && !introOffer && mode === 'district'
  if (prompt.hidden === active) prompt.hidden = !active
  if (touchUse.disabled === active) touchUse.disabled = !active
  const label = s.utility === 'map' ? 'Open district map'
    : s.utility === 'settings' ? 'Open settings'
    : s.utility === 'workspace' ? 'Open project desk'
    : nearby?.artifact ? 'Try ' + nearby.artifact
    : nearby ? 'View ' + nearby.title
    : (s.near?.action ?? 'Interact')
  if (interactLabel.textContent !== label) {
    interactLabel.textContent = label
    touchUseLabel.textContent = label
    touchUse.setAttribute('aria-label', label)
  }
  if (mode === 'controls') updateGraphicsReadout()
}
function dismissArrival() {
  arrival = undefined
  arrivalGuide.hidden = true
}
function updateArrival(s: Snapshot) {
  if (!arrival) return
  const { venue, exhibit } = arrival
  const [halfWidth, back, front] = venue.footprint
  const c = Math.cos(venue.yaw), sin = Math.sin(venue.yaw)
  const dx = s.x - venue.x, dz = s.z - venue.z
  const lateral = dx * c - dz * sin
  const depth = dx * sin + dz * c
  const doorway = (s.x - venue.entrance.x) * c - (s.z - venue.entrance.z) * sin
  if (depth < back - .2 || depth > front + 2.85 || Math.abs(lateral) > halfWidth + .25 ||
    (depth > front + .23 && Math.abs(doorway) > 1.45) ||
    (s.station && byStation(s.station)?.venueId === venue.id)) {
    dismissArrival()
    return
  }
  if (depth <= front - .14) arrival.entered = true
  else if (depth > front + .28) arrival.entered = false
  const message = arrival.entered ? 'Walk up to the ' + exhibit + ' to try it.'
    : depth - front < 1.12 ? 'The door opens as you approach.'
      : 'Go inside to try the ' + exhibit + '.'
  if (arrivalPrompt.textContent !== message) arrivalPrompt.textContent = message
}
function showArrival(venue: Venue) {
  const project = findCatalogProject('work/' + venue.id)
  const artifact = byStation('work/' + venue.id)?.artifact
  if (!project || !artifact) return
  arrival = { venue, exhibit: artifact.toLowerCase(), entered: false }
  arrivalName.textContent = venue.place
  arrivalPrompt.textContent = 'Go inside to try the ' + arrival.exhibit + '.'
  arrivalProject.hash = '/read/work/' + venue.id
  arrivalGuide.hidden = false
}
function announceArrival(arrival: ReturnType<typeof resolveArrival>) {
  if (arrival?.venue) {
    recordVisit(arrival.venue.id)
    if (!arrival.station) showArrival(arrival.venue)
  }
  text(arrival ? 'Arrived at ' + arrival.label : 'Returned to Lantern Square')
}
function stopWalking() {
  if (!walkingArrival) return
  walkingArrival = undefined
  game?.stopWalkingGuide()
  walkGuide.hidden = true
}
function showWalkingHint(hint: Snapshot['walking']) {
  if (!walkingArrival || !hint) {
    if (!walkGuide.hidden) walkGuide.hidden = true
    return
  }
  if (hint.kind === 'arrived') {
    const arrival = walkingArrival
    stopWalking()
    announceArrival(arrival)
    return
  }
  walkGuide.hidden = false
  walkGuide.toggleAttribute('data-route-unavailable', hint.kind === 'unavailable')
  const angle = hint.kind === 'turn' ? hint.angle : 0
  const turn = Math.abs(angle)
  const side = angle < 0 ? 'left' : 'right'
  const direction = hint.kind === 'unavailable' ? 'No walking route from here'
    : turn < 15 ? 'Straight ahead'
    : turn < 40 ? 'Bear ' + side
    : turn >= 150 ? 'Turn around'
    : 'Turn ' + side
  const distance = hint.kind === 'turn' ? hint.metres + ' m' : ''
  if (walkDirection.textContent !== direction) walkDirection.textContent = direction
  if (walkDistance.textContent !== distance) walkDistance.textContent = distance
  const rotation = angle + 'deg'
  if (walkGuide.style.getPropertyValue('--walk-angle') !== rotation)
    walkGuide.style.setProperty('--walk-angle', rotation)
}
el('#stop-walking').addEventListener('click', () => {
  stopWalking()
  stage.focus({ preventScroll: true })
  text('Walking directions stopped.')
})
el('#dismiss-arrival').addEventListener('click', () => {
  dismissArrival()
  stage.focus({ preventScroll: true })
})
function cancelActivation() {
  if (!activation) return
  activation = undefined
  clearTimeout(activationTimer)
  activationTimer = undefined
  if (mode === 'district') game?.pause(false)
}
function navigate(url: string) {
  cancelActivation()
  if (location.hash === url) renderRoute()
  else location.hash = url
}
function onStation(id: string) {
  if (mode !== 'district' || fallback || !byStation(id)) return
  physicalNext = id
  navigate('#/' + id)
}
function recordVisit(id: string) {
  visited.add(id)
  try {
    sessionStorage.setItem('origin-places', JSON.stringify([...visited]))
  } catch {}
}
function visitProgress() {
  return visited.size + ' / ' + mapDestinations.length + ' visited'
}
function activated(v: Venue) {
  if (
    mode !== 'district' ||
    fallback ||
    document.hidden ||
    activation
  )
    return
  recordVisit(v.id)
  text('Opening ' + v.name + '.')
  if (hudHidden) showHUD(false)
  const token = Symbol(v.id)
  activation = token
  game?.pause(true)
  const finish = (ready: boolean) => {
    if (activation !== token) return
    activation = undefined
    activationTimer = undefined
    if (ready && !document.hidden && mode === 'district')
      navigate('#/' + (stations.find(s => s.venueId === v.id)?.id ?? 'bio'))
  }
  activationTimer = window.setTimeout(() => finish(true), reduced() ? 50 : 780)
}
function openLink(id: string) {
  if (id.startsWith('work/') && mode === 'inspect' && id === stationId && stage.dataset.stationId === id) {
    const button = content.querySelector<HTMLButtonElement>('[data-project-demo]')
    if (button) showProjectDemo(button, false)
    return
  }
  const url = byStation(id)?.links?.[0]?.url
  if (
    mode === 'inspect' &&
    id === stationId &&
    stage.dataset.stationId === id &&
    url &&
    approved.has(url)
  ) {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}
function showProjectDemo(button: HTMLElement, toggle: boolean) {
  const id = button.dataset.projectDemo
  const target = content.querySelector<HTMLElement>('#project-demo')
  if (!id || !target) return
  if (!target.hidden) {
    if (toggle) {
      target.hidden = true
      button.setAttribute('aria-expanded', 'false')
      button.textContent = mode === 'reader' ? 'Try demo' : 'Try exhibit'
    }
    return
  }
  if (button.getAttribute('aria-busy') === 'true') return
  button.setAttribute('aria-busy', 'true')
  void import('./project-demos').then(({ mountProjectDemo }) => {
    if (!target.isConnected || !overlay.open || (mode !== 'inspect' && mode !== 'reader')) return
    if (!target.dataset.demoMounted) mountProjectDemo(target, id)
    target.hidden = false
    button.setAttribute('aria-expanded', 'true')
    button.textContent = 'Hide demo'
    target.querySelector('h3')?.focus({ preventScroll: true })
    if (target.getBoundingClientRect().bottom > overlay.getBoundingClientRect().bottom)
      target.scrollIntoView({ block: 'nearest' })
  }).catch(() => text('The exhibit could not open. Try again.'))
    .finally(() => button.removeAttribute('aria-busy'))
}
function saveInvoker() {
  if (
    invoker ||
    !document.activeElement ||
    overlay.contains(document.activeElement) ||
    mapRoot.contains(document.activeElement)
  )
    return
  invoker =
    document.activeElement instanceof HTMLElement &&
    document.activeElement !== document.body
      ? document.activeElement
      : stage
}
function showDialog(
  kind: string,
  kicker: string,
  titleIcon: string,
  body: string,
) {
  const modal = kind !== 'station' && kind !== 'picker'
  if (overlay.open && overlay.matches(':modal') !== modal) overlay.close()
  overlay.className = kind + '-panel'
  el('#dialog-kicker').innerHTML = icon(titleIcon) + esc(kicker)
  content.innerHTML = body
  if (!overlay.open) {
    if (modal) overlay.showModal()
    else overlay.show()
  }
  overlay.scrollTop = 0
  el('#panel-title').focus({ preventScroll: true })
}
function rememberReadingView() {
  if ((mode !== 'reader' && mode !== 'work') || !routeVisit || current !== location.hash) return
  const previous = readingViews.get(routeVisit.key)
  const active = document.activeElement?.closest<HTMLElement>('[data-project]')
  const field = content.querySelector<HTMLInputElement>('#project-search')
  // Keep state for recent entries, including Back/Forward, without growing with
  // every reading panel opened during a long visit.
  if (readingViews.size >= 50 && !previous) {
    const oldest = readingViews.keys().next().value
    if (oldest) readingViews.delete(oldest)
  }
  readingViews.set(routeVisit.key, {
    offset: overlay.scrollTop,
    query: field?.value ?? '',
    filter: content.querySelector<HTMLElement>('[data-project-filter][aria-pressed="true"]')?.dataset.projectFilter,
    view: content.querySelector('.project-index[data-directory-view="buildings"]') ? 'buildings' : 'cases',
    project: active?.dataset.project ?? previous?.project,
    caseLink: active ? document.activeElement?.hasAttribute('data-building-case') : previous?.caseLink,
  })
}
function restoreReadingView(view: ReturnType<typeof readingViews.get>) {
  if (!view) return
  const field = content.querySelector<HTMLInputElement>('#project-search')
  if (field) {
    field.value = view.query
    setProjectDirectoryView(view.view ?? 'cases')
    for (const button of content.querySelectorAll<HTMLElement>('[data-project-filter]'))
      button.setAttribute('aria-pressed', String(button.dataset.projectFilter === (view.filter ?? 'all')))
    filterProjects(field)
  }
  overlay.scrollTop = view.offset
  if (view.project) {
    const card = content.querySelector<HTMLElement>('[data-project="' + CSS.escape(view.project) + '"]')
    if (card && !card.hidden) {
      const target = view.caseLink && card.querySelector<HTMLAnchorElement>('[data-building-case]')
      const primary = card.matches('a') ? card : card.querySelector('a')
      const link = target || primary
      link?.focus({ preventScroll: true })
    }
  }
}
const returnButton =
  '<button type="button" class="ghost-action" data-return>Return</button>'
function stationControls(s: Station) {
  if (s.id === sketchStationId) return `
    <div class="station-bar sketch-station">
      <div><h2 id="panel-title" tabindex="-1">${esc(s.title)}</h2><p>Demonstration sketch · Barber Brothers</p></div>
      <div class="station-actions">
        <button class="action" type="button" data-sketch disabled>Play sketch</button>
        <a class="ghost-action" href="#/read/atelier/sketch">Read text</a>
        ${returnButton}
      </div>
    </div>`
  const story = s.id.startsWith('story/')
  const selector = story
    ? '<label class="station-chapters"><span class="sr">Story chapter</span><select id="chapter-select" aria-label="Story chapter">' +
      chapters
        .map(
          (c, i) =>
            '<option value="' +
            esc(c.id) +
            '"' +
            (c.id === s.id ? ' selected' : '') +
            '>' +
            esc(
              'Story ' + (i + 1) + ' / ' + chapters.length + ' · ' + c.title,
            ) +
            '</option>',
        )
        .join('') +
      '</select></label>'
    : ''

  if (s.id.startsWith('work/')) {
    const external = s.links?.find(({ url }) => /^https?:\/\//.test(url) && approved.has(url))
    return '<div class="exhibit-controls"><div class="exhibit-heading"><h2 id="panel-title" tabindex="-1">' + esc(s.title) +
      '</h2><p>' + esc(s.copy[0]) + '</p></div><div class="station-actions">' +
      '<button class="action" type="button" aria-expanded="false" aria-controls="project-demo" data-project-demo="' +
      esc(s.venueId) + '">Try exhibit</button>' +
      '<a class="ghost-action" data-reading href="#/read/' + esc(s.id) + '">Read case study</a>' +
      (external ? '<a class="ghost-action" href="' + esc(external.url) +
        '" target="_blank" rel="noopener noreferrer">' + esc(external.label) + '</a>' : '') +
      returnButton + '</div><section class="project-demo" id="project-demo" aria-label="Exhibit demonstration" hidden></section></div>'
  }
  const primary = s.links?.[0]
  const external =
    primary && approved.has(primary.url)
      ? '<a data-external class="action" target="_blank" rel="noopener noreferrer" href="' +
        esc(primary.url) +
        '">' +
        esc(primary.label) +
        '</a>'
      : ''
  const followups = s.launch ? s.links?.slice(1).filter(({ url }) => approved.has(url)).map(({ label, url }) =>
    `<a class="ghost-action" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${esc(label)}</a>`
  ).join('') : ''
  return (
    '<div class="station-bar' + (s.launch ? ' product-station' : '') + '"><h2 id="panel-title" tabindex="-1"' +
    (story ? ' class="sr"' : '') +
    '>' +
    esc(s.title) +
    '</h2>' +
    (s.launch ? '<p class="station-summary">' + esc(s.copy[0]) + ' ' + esc(s.launch) + '<small>Illustrative route. ' + esc(s.demoNote) + '</small></p>' : '') +
    selector +
    '<div class="station-actions">' +
    '<a data-reading class="ghost-action" href="#/read/' +
    esc(s.id) +
    '">' + (s.id.startsWith('work/') ? 'Read case study' : 'Read text') + '</a>' +
    external +
    (s.id === 'bio' ? '<a class="action" href="#/work">Browse all projects</a>' : '') +
    (followups ?? '') +
    returnButton +
    '</div></div>'
  )
}
function selectMap(id: string, stopId?: string) {
  const place = mapDestinations.find((item) => item.id === id)
  if (id && !place) return
  chosen = id
  mapUI.select(id, stopId)
  if (mode !== 'map') return
  const stop = mapUI.child()?.id
  const saved = history.state?.originAtlas
  if (saved?.place !== id || saved?.stop !== stop) {
    history.replaceState({...history.state, originAtlas: {place: id, stop}}, '')
  }
  if (!fallback) {
    if (game) game.mapReveal(id, mapUI.child()?.id)
    else atlasPreview.innerHTML = mapDrawing(false, id, state, state.yaw)
    return
  }
  const preview = el('#blueprint')
  preview.innerHTML = mapDrawing(false, id, state, state.yaw)
  for (const button of content.querySelectorAll<HTMLElement>(
    'button[data-select]',
  ))
    button.setAttribute(
      'aria-pressed',
      String(
        button.dataset.select === id,
      ),
    )
  el('#map-actions').innerHTML = place
    ? id === 'atelier'
      ? '<a class="action" href="#/read/bio">Bio</a><a class="secondary" href="#/read/story">Story</a><a class="secondary" href="#/read/contact">Contact</a>'
      : stations.filter(s => s.venueId === place.venue.id).map(s =>
        '<a class="linklike" href="#/read/' + esc(s.id) + '">' + esc(s.title) + '</a>').join(' ')
    : ''
}
function mapTravel() {
  const place = mapDestinations.find((item) => item.id === chosen)
  if (!place) return
  stopWalking()
  const arrival = atlasArrival(place.venue, mapUI.child())
  forceArrival = arrival.hash
  navigate(arrival.hash)
}
function walkFromAtlas() {
  const place = mapDestinations.find((item) => item.id === chosen)
  if (!game || !place) return
  const arrival = atlasArrival(place.venue, mapUI.child())
  if (!game.startWalkingGuide(arrival.position)) {
    text('No walking route from here.')
    return
  }
  walkingArrival = arrival
  walkDestination.textContent = arrival.label
  dismissArrival()
  squareGuide.hidden = true
  navigate(loadedDistrict)
  text('Walking route to ' + arrival.label + '.')
}
function fallbackMap(place: string, stop?: string) {
  const options = mapDestinations
    .map(
      (d) =>
        '<button type="button" class="destination" data-select="' +
        esc(d.id) +
        '"><span class="venue-icon">' +
        icon(d.icon) +
        '</span><span><strong>' +
        esc(d.name) +
        '</strong></span></button>',
    )
    .join('')
  showDialog(
    'atlas',
    'Navigation',
    'map',
    '<h2 tabindex="-1" id="panel-title">District map</h2><p class="atlas-progress">' + visitProgress() + '</p><div class="map-layout"><div id="blueprint" class="blueprint"></div><div class="destination-list">' +
      options +
      '</div></div><div class="map-actions" id="map-actions"></div><div class="atlas-footer"><span>Reading view</span><a class="linklike" id="quick-contact" href="#/read/contact">Contact</a></div>',
  )
  selectMap(place, stop)
}
function reader(id: string) {
  const s = byStation(id)
  const project = findCatalogProject(id)
  let body: string, label: string
  if (project) {
    const venue = byId(s?.venueId)
    body = projectPage(project, !fallback && !!venue)
    label = venue?.place ?? 'Portfolio'
  } else if (s && id === sketchStationId) {
    const booking = findCatalogProject('work/barber-brothers')!
    body = folioNavigation('work') +
      `<header class="folio-hero"><h2 tabindex="-1" id="panel-title">${esc(s.title)}</h2>
      <p>${esc(s.copy[0])} The sketch illustrates the transition from planning to a published interface.</p></header>
      <figure class="sketch-capture"><img src="${esc(booking.image)}" alt="${esc(booking.imageAlt)}" decoding="async">
      <figcaption>${esc(booking.imageCredit)}</figcaption></figure>
      <a class="linklike" href="#/read/work/barber-brothers">Read about Barber Brothers</a>`
    label = 'Malera Atelier'
  } else if (id === 'contact') {
    body =
      folioNavigation('contact') +
      '<header class="folio-hero"><h2 tabindex="-1" id="panel-title">Get in touch</h2><p>' +
      esc(contact.description) +
      '</p></header><section class="contact-card" aria-label="Contact through Malera Studio">' +
      '<span class="contact-mark" aria-hidden="true">' + icon('mail') + '</span>' +
      '<div><h3>' + esc(profile.studio) + '</h3>' + link(contact.label, contact.url, true) +
      '</div></section>' + (fallback ? '' : '<div class="links"><a class="linklike" href="#/contact">Visit the Atelier reception in 3D</a></div>')
    label = profile.name
  } else if (id === 'work') {
    body = projectIndex()
    label = profile.studio
  } else if (
    s &&
    id.startsWith('story/') &&
    !['#/story', '#/read/story'].includes(current)
  ) {
    const index = chapters.indexOf(s),
      next = chapters[index + 1]
    body =
      folioNavigation('story') +
      '<header class="folio-hero"><h2 tabindex="-1" id="panel-title">' +
      esc(s.title) +
      '</h2></header>' +
      s.copy.map((p) => '<p>' + esc(p) + '</p>').join('') +
      '<div class="links"><a class="linklike" href="#/read/story">Full story</a>' +
      (next
        ? '<a class="linklike" href="#/read/' +
          esc(next.id) +
          '">Next chapter</a>'
        : '') +
      '</div>'
    label = 'Malera Atelier'
  } else {
    body = personPage(id === 'bio' ? 'bio' : 'story')
    label = 'Malera Atelier'
  }
  showDialog(
    'folio',
    label,
    'book',
    body +
      '<div class="panel-foot">' +
      (fallback ? '<a href="#/map" class="linklike">District map</a>' :
        '<a href="#/district" class="linklike" data-enter-district>Explore the 3D district</a>') +
      '</div>',
  )
}
function chooser() {
  const entries = projectCatalog.map(
    (p) =>
      '<a class="project-entry" data-project="' + esc(p.id) + '" href="#/read/work/' +
      esc(p.id) +
      '">' + (p.image ? '<img class="picker-preview" src="' + esc(p.image) + '" alt="" loading="lazy" decoding="async" width="320" height="180">' : '') +
      '<span class="project-card-caption"><strong>' +
      esc(p.name) +
      '</strong><small>' +
      esc(p.category) +
      '</small></span>' + icon('next') + '</a>',
  )
  showDialog(
    'picker',
    'Portfolio',
    'book',
    '<h2 tabindex="-1" id="panel-title">Projects</h2>' + projectSearch() + '<div class="compact-projects">' +
      entries.join('') +
      '</div>' +
      returnButton,
  )
}
function controls() {
  const prefs = game?.preferences() ?? readGraphics()
  const options = (
    items: readonly string[],
    current: string,
    labels: Record<string, string>,
  ) =>
    items
      .map(
        (item) =>
          '<option value="' +
          item +
          '"' +
          (item === current ? ' selected' : '') +
          '>' +
          labels[item] +
          '</option>',
      )
      .join('')
  const graphics = fallback
    ? ''
    : '<div class="graphics-settings"><label for="quality-setting">Graphics quality</label><select id="quality-setting">' +
      options(qualities, prefs.quality, {
        auto: 'Auto',
        low: 'Low',
        high: 'High',
        ultra: 'Ultra',
      }) +
      '</select>' +
      '<label for="resolution-setting">Render resolution</label><select id="resolution-setting">' +
      options(resolutions, prefs.resolution, {
        auto: 'Auto',
        native: 'Device pixels',
        hd: '1080p target',
        qhd: '1440p target',
        '4k': '4K UHD',
      }) +
      '</select><output id="render-output" aria-label="Actual scene resolution"></output></div>'
  showDialog(
    'controls',
    'Player preferences',
    'help',
    '<h2 tabindex="-1" id="panel-title">Settings</h2><section class="settings-section"><h3>Sound and view</h3><div class="settings-adjustments">' +
      '<button type="button" id="audio-btn" class="secondary" aria-pressed="' +
      sound.enabled +
      '">' +
      icon(sound.enabled ? 'sound' : 'muted') +
      (sound.enabled ? 'Mute sound' : 'Enable sound') +
      '</button>' +
      (game && !fallback && transientReturn.startsWith('#/district')
        ? '<button type="button" class="secondary portrait-action" data-portrait>View avatar</button>'
        : '') +
      '</div><label class="switch-label"><input id="reduce-motion" type="checkbox" ' +
      (reduced() ? 'checked ' : '') +
      (motionQuery.matches ? 'disabled ' : '') +
      '>Reduce motion</label></section><section class="settings-section"><h3>District display</h3>' + graphics +
      '<div class="controls-actions">' +
      (fallback ? '' : '<button type="button" class="linklike" data-home>' + (game ? 'Return to square' : 'Enter the district') + '</button>') +
      (game && !fallback ? '<button type="button" class="linklike" data-hide>Hide interface</button>' : '') +
      '<a href="#/help" class="linklike">Help</a></div></section>',
  )
  updateGraphicsReadout()
}

const menuItems = [
  ['read/work', 'Projects', 'atelier'],
  ['read/bio', 'Bio', 'book'],
  ['read/story', 'Story', 'book'],
  ['district/enis-home', 'Enis’s house', 'marker'],
  ['settings', 'Settings', 'settings'],
  ['help', 'Help', 'help'],
] as const

function portfolioMenu() {
  const items = menuItems.map(([route, label, glyph]) =>
    `<a href="#/${route}">${icon(glyph)}<span>${label}</span>${icon('next')}</a>`)
  const portfolioItems = items.slice(0, fallback ? 3 : 4).join('')
  const replay = game && !fallback
    ? '<div class="menu-extras"><button type="button" class="ghost-action replay-intro" data-replay-intro>Replay intro</button></div>'
    : ''
  showDialog('navigation', profile.name, 'menu',
    '<div class="menu-layout"><div class="menu-scene" aria-hidden="true"></div><div class="menu-content">' +
    '<h2 tabindex="-1" id="panel-title">Portfolio</h2><nav class="menu-items" aria-label="Portfolio pages">' +
    portfolioItems + '<div class="menu-utilities">' + items.slice(4).join('') +
    '</div></nav>' + replay + '</div></div>',
  )
}

function help() {
  const controls = [
    ['Move', 'WASD / arrow keys'], ['Sprint', 'Shift'], ['Look around', 'Drag with the mouse'],
    ['Jump', 'Space'], ['Interact', 'E'], ['Map', 'M'], ['Portrait', 'V'],
    ['Return to the square', 'R'], ['Hide or show the interface', 'H'],
  ]
  showDialog('controls', 'Controls', 'help',
    '<h2 tabindex="-1" id="panel-title">Help</h2>' +
    '<div class="help-layout"><section><h3>Touch controls</h3><ul class="touch-guide">' +
    '<li><strong>Move and sprint</strong><span>Drag the joystick. Push past its inner ring to sprint.</span></li>' +
    '<li><strong>Look around</strong><span>Drag the scene with a second finger.</span></li>' +
    '<li><strong>Interact and jump</strong><span>Tap the hand to interact or the up arrow to jump.</span></li>' +
    '<li><strong>View the avatar</strong><span>Tap the eye to switch to portrait.</span></li></ul></section>' +
    '<section><h3>Keyboard and mouse</h3><dl class="keylist">' +
    controls.map(([action, key]) => `<div><dt>${action}</dt><dd><kbd>${key}</kbd></dd></div>`).join('') +
    '</dl></section></div>' + returnButton,
  )
}
function returnToWorld() {
  cancelActivation()
  if (mode === 'reader') {
    const returnUrl = readerReturn.url
    if (fallback && returnUrl.startsWith('#/district')) {
      navigate('#/map')
      return
    }
    const historyOffset = (readerReturn.order ?? Infinity) - (routeVisit?.order ?? 0)
    if (historyOffset < 0 && -historyOffset < history.length) history.go(historyOffset)
    else navigate(returnUrl === current ? '#/district' : returnUrl)
  } else if (isTransientMode(mode)) {
    if (fallback) {
      if (mode !== 'map') navigate('#/map')
      else navigate('#/bio')
      return
    }
    navigate(transientReturn || districtRoute)
  } else navigate(districtRoute)
}
function normalized(key: string) {
  if (key === 'story/qubic') return 'story/nisigma-onchain'
  if (key === 'story/hackathon') return 'story/ai-smm'
  if (key === 'atelier' || key === 'studio') return 'bio'
  if (key === 'story') return 'story/audience'
  return key
}
function renderRoute() {
  const url = location.hash,
    request = url.replace(/^#\/?/, ''),
    raw = request === 'settings' ? 'controls' : request
  if (!raw) {
    history.replaceState(history.state, '', '#/welcome')
    renderRoute()
    return
  }
  const id = normalized(raw),
    reading = raw.startsWith('read/'),
    target = reading ? normalized(raw.slice(5)) : id
  const readingProject = reading ? findCatalogProject(target) : undefined
  const arrival = resolveArrival(raw)
  if (arrival && arrival.hash !== url && raw !== 'district/enis-home') {
    history.replaceState(history.state, '', arrival.hash)
    renderRoute()
    return
  }
  const entryRoute = raw === 'welcome'
  const validDistrict = entryRoute || raw === 'district' || !!arrival
  if (
    !validDistrict &&
    !byStation(target) && !readingProject &&
    !isTransientMode(raw) && raw !== 'read/work'
  ) {
    history.replaceState(null, '', '#/district')
    renderRoute()
    return
  }
  if (current && current !== url && (introPhase || introOffer)) {
    if (introPhase && game) game.finishIntro('navigation')
    else if (introOffer) {
      introOffer = undefined
      updateIntroUI()
    }
  }
  const stamp = ++revision,
    lastMode = mode,
    old = current,
    lastStation = stationId,
    previousVisit = routeVisit
  const entry = history.state?.originVisit as RouteVisit | undefined
  if (typeof entry?.key === 'string' && Number.isFinite(entry.order)) routeVisit = entry
  else {
    routeVisit = { key: crypto.randomUUID(), order: (previousVisit?.order ?? -1) + 1 }
    history.replaceState({ ...history.state, originVisit: routeVisit }, '')
  }
  const isTransient = isTransientMode(raw)
  if (isTransient) {
    const prior = history.state?.originReturn
    if (typeof prior === 'string' && prior.startsWith('#/')) transientReturn = prior
    else {
      if (!isTransientMode(lastMode))
        transientReturn = pendingArrival
          ? loadedDistrict
          : pendingInspection
            ? resumedStation ? '#/' + resumedStation : loadedDistrict
            : old || districtRoute
      history.replaceState({...history.state, originReturn: transientReturn}, '')
    }
  }
  cancelActivation()
  if (pendingArrival && pendingArrival !== url) {
    districtRoute = loadedDistrict
    pendingArrival = ''
  }
  if (forceArrival && forceArrival !== url) forceArrival = ''
  if (physicalNext && target !== physicalNext) physicalNext = ''
  pendingInspection = ''
  game?.cancelTravel()
  if (!validDistrict && lastMode === 'district') {
    saveInvoker()
    if (game && !fallback) preserveWalkingPosition = true
  }
  current = url
  if (old !== url || entryRoute) dismissArrival()
  mapRoot.hidden = true
  atlasPreview.hidden = atlasLoading.hidden = true
  mapUI.reset()
  const activeStation = byStation(target)
  if (
    (reading && (activeStation || readingProject || target === 'work')) ||
    (fallback && activeStation)
  )
    mode = 'reader'
  else if (validDistrict) mode = 'district'
  else if (isTransient) mode = raw
  else mode = 'inspect'
  if (mode === 'reader') {
    const savedReturn = history.state?.originReaderReturn as ReaderReturn | string | undefined
    const savedUrl = typeof savedReturn === 'string' ? savedReturn : savedReturn?.url
    if (savedUrl?.startsWith('#/')) {
      readerReturn = typeof savedReturn === 'object' ? { ...savedReturn, url: savedUrl } : { url: savedUrl }
    }
    else {
      const openedProject = target.startsWith('work/') && (old === '#/read/work' || old === '#/work')
      if (old && old !== url && (lastMode !== 'reader' || openedProject)) {
        readerReturn = { url: old, order: previousVisit?.order }
      } else if (!old || old === url) {
        readerReturn = { url: fallback ? '#/map' : target === 'work' ? '#/district' : '#/read/work' }
      }
      history.replaceState({ ...history.state, originReaderReturn: readerReturn }, '')
    }
  }
  stationId = activeStation?.id ?? ''
  if (lastMode === 'inspect' && lastStation === sketchStationId &&
    (mode !== 'inspect' || stationId !== sketchStationId)) game?.stopSketch()
  stage.dataset.view = mode
  if (mode !== 'inspect' || lastStation !== stationId)
    delete stage.dataset.stationId
  document.body.dataset.sceneMode = mode
  setWelcome(entryRoute)
  const currentNav = raw.startsWith('read/') ? raw.slice(5) : raw === 'controls' ? 'settings' : raw
  const navigationPage =
    currentNav === 'atelier' || currentNav === 'studio'
      ? 'bio'
      : currentNav.split('/')[0]
  for (const a of document.querySelectorAll<HTMLAnchorElement>(
    '.quick-nav a',
  )) {
    if (a.hash.replace(/^#\/read\//, '#/') === '#/' + navigationPage) a.setAttribute('aria-current', 'page')
    else a.removeAttribute('aria-current')
  }
  menuLink.setAttribute('aria-expanded', String(mode === 'menu'))
  if (entryRoute) {
    if (overlay.open) overlay.close()
    game?.pause(true)
    stopWalking()
    invoker = null
    if (old && old !== url) el('#welcome-title').focus({ preventScroll: true })
  } else if (mode === 'district') {
    if (overlay.open) overlay.close()
    districtRoute = url
    if (fallback) {
      navigate('#/map')
      return
    }
    game?.explore()
    const explicitlyTravelled = forceArrival === url
    if (replayIntro && !game) {
      replayIntro = false
      introOffer = reduced() ? undefined : 'play'
      updateIntroUI()
    }
    if (replayIntro && game) {
      replayIntro = false
      loadedDistrict = '#/district'
      stopWalking()
      game.beginIntro()
    } else if (game && (loadedDistrict !== url || explicitlyTravelled)) {
      stopWalking()
      pendingArrival = url
      void game
        .travel(arrival?.venue, arrival?.position, arrival?.heading)
        .then((arrived) => {
          if (stamp !== revision) return
          pendingArrival = ''
          if (arrived) {
            loadedDistrict = url
            announceArrival(arrival)
          }
        })
      forceArrival = ''
    }
    if (lastMode !== 'district') {
      const focus =
        !explicitlyTravelled &&
        invoker?.isConnected &&
        !overlay.contains(invoker) &&
        !mapRoot.contains(invoker)
          ? invoker
          : stage
      focus.focus({ preventScroll: true })
      invoker = null
    }
  } else if (mode === 'inspect' && activeStation) {
    const physical = physicalNext === stationId
    const walking =
      preserveWalkingPosition || physical ||
      ((lastMode === 'reader' || isTransientMode(lastMode)) &&
        old &&
        resumedStation === stationId)
    physicalNext = ''
    showDialog(
      'station',
      activeStation.label,
      activeStation.venueId,
      stationControls(activeStation) + (game ? '' :
        '<p class="station-loading" role="status">Preparing the 3D exhibit…</p>'),
    )
    if (physical) {
      const button = content.querySelector<HTMLButtonElement>('[data-project-demo]')
      if (button) showProjectDemo(button, false)
    }
    if (game) {
      // A visitor who activated a station on foot is already at its return
      // point. They can close the panel before the exhibit camera settles.
      if (physical) {
        loadedDistrict = districtRoute = atlasArrival(byId(activeStation.venueId)!, activeStation).hash
        preserveWalkingPosition = true
      }
      pendingInspection = activeStation.id
      void game.inspect(activeStation.id, !walking).then((arrived) => {
        if (stamp !== revision || !arrived) return
        pendingInspection = ''
        stage.dataset.stationId = activeStation.id
        if (activeStation.id === sketchStationId) el<HTMLButtonElement>('[data-sketch]').disabled = false
        resumedStation = activeStation.id
        recordVisit(activeStation.venueId)
        // A bookmarked exhibit owns its safe stop once the camera arrives.
        if (!preserveWalkingPosition) {
          loadedDistrict = districtRoute = atlasArrival(
            byId(activeStation.venueId)!,
            activeStation,
          ).hash
          preserveWalkingPosition = true
        }
        text(activeStation.title + '. ' + activeStation.copy.join(' '))
      })
    }
  } else if (mode === 'map') {
    el('#atlas-progress').textContent = visitProgress()
    mapUI.markVisits(visited)
    const saved = history.state?.originAtlas ?? (walkingArrival
      ? { place: walkingArrival.venue.id, stop: walkingArrival.station?.id }
      : undefined)
    const place = mapDestinations.some(item => item.id === saved?.place) ? saved.place : ''
    if (fallback) fallbackMap(place, saved?.stop)
    else {
      if (overlay.open) overlay.close()
      mapRoot.hidden = false
      atlasPreview.hidden = atlasLoading.hidden = !!game
      game?.openMap()
      selectMap(place, saved?.stop)
      mapUI.refresh()
      el('#map-title').focus({ preventScroll: true })
    }
  } else if (mode === 'controls') {
    game?.pause(true)
    controls()
  } else if (mode === 'menu' || mode === 'help') {
    game?.pause(true)
    if (mode === 'menu') portfolioMenu()
    else help()
  } else if (mode === 'work') {
    game?.pause(true)
    const saved = readingViews.get(routeVisit.key)
    chooser()
    restoreReadingView(saved)
  } else if (mode === 'reader') {
    game?.pause(true)
    const saved = readingViews.get(routeVisit.key)
    reader(raw === 'read/story' ? 'story' : target)
    restoreReadingView(saved)
  }
  if (mode === 'district') {
    resumedStation = ''
    preserveWalkingPosition = false
  }
  onState(state)
  const title =
    mode === 'district'
      ? 'Creative District'
      : mode === 'map'
        ? 'District map'
        : mode === 'controls'
          ? 'Settings'
          : mode === 'work' || mode === 'reader' && target === 'work'
            ? 'Projects'
            : (readingProject?.name ?? activeStation?.title ?? profile.name)
  document.title = mode === 'district' ? profile.name + ' — Interactive Portfolio' :
    (mode === 'menu' ? 'Menu' : mode === 'help' ? 'Help' : title) + ' — ' + profile.name
  requestWorld()
}
function isTransientMode(value: string) {
  return value === 'map' || value === 'work' || value === 'controls' || value === 'menu' || value === 'help'
}
let resumedStation = ''
window.addEventListener('hashchange', () => {
  if (current !== location.hash) renderRoute()
})
function restoreAudio(event: Event) {
  if(event.target instanceof Element && event.target.closest('#audio-btn')) return
  window.removeEventListener('pointerdown',restoreAudio,true)
  window.removeEventListener('keydown',restoreAudio,true)
  sound.restorePreference()
}
try {
  if(localStorage.getItem('origin-sound')==='on'){
    window.addEventListener('pointerdown',restoreAudio,true)
    window.addEventListener('keydown',restoreAudio,true)
  }
} catch {}
window.addEventListener('blur', cancelActivation)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { cancelActivation(); sound.position(0,0,false) }
})
el('#close-panel').onclick = returnToWorld
overlay.addEventListener('cancel', (e) => {
  e.preventDefault()
  returnToWorld()
})
overlay.addEventListener('keydown', (e) => {
  if (e.key !== 'Tab' || !overlay.matches(':modal')) return
  const controls = [
    ...overlay.querySelectorAll<HTMLElement>(
      'button:not(:disabled),a[href],input:not(:disabled),select:not(:disabled),summary',
    ),
  ].filter((node) => node.getClientRects().length)
  const first = controls[0],
    last = controls.at(-1)
  if (
    e.shiftKey &&
    (document.activeElement === first ||
      document.activeElement === el('#panel-title'))
  ) {
    e.preventDefault()
    last?.focus()
  } else if (!e.shiftKey && document.activeElement === last) {
    e.preventDefault()
    first?.focus()
  }
})
overlay.addEventListener('click', (e) => {
  if (e.target !== overlay || !overlay.matches(':modal')) return
  const r = overlay.getBoundingClientRect()
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    returnToWorld()
})
document.addEventListener('click', (e) => {
  const item = (e.target as Element).closest<HTMLElement>(
    'button,a,[data-select]',
  )
  if (!item) return
  if (item.dataset.projectView === 'cases' || item.dataset.projectView === 'buildings') {
    const field = content.querySelector<HTMLInputElement>('#project-search')
    if (!field) return
    setProjectDirectoryView(item.dataset.projectView)
    filterProjects(field)
    rememberReadingView()
    return
  }
  if (item.dataset.projectFilter) {
    const field = content.querySelector<HTMLInputElement>('#project-search')
    if (!field) return
    for (const button of content.querySelectorAll('[data-project-filter]'))
      button.setAttribute('aria-pressed', String(button === item))
    filterProjects(field)
    rememberReadingView()
    return
  }
  if (item.dataset.projectDemo) {
    showProjectDemo(item, true)
    return
  }
  if (item instanceof HTMLAnchorElement && item.hasAttribute('data-open-world')) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    setWelcome(false)
    navigate(fallback ? '#/map' : item.hash || '#/district')
    game?.explore()
    stage.focus({ preventScroll: true })
    return
  }
  if (item.hasAttribute('data-enter-district')) {
    e.preventDefault()
    replayIntro = !game && !reduced()
    navigate('#/district')
    return
  }
  if (item.hasAttribute('data-replay-intro')) {
    replayIntro = true
    navigate('#/district')
    return
  }
  if (item.hasAttribute('data-return')) {
    returnToWorld()
    return
  }
  if (item.hasAttribute('data-sketch')) {
    game?.startSketch()
    return
  }
  if (item.dataset.storyTarget) {
    const heading = document.getElementById(item.dataset.storyTarget)
    heading?.focus({ preventScroll: true })
    heading?.scrollIntoView({ block: 'start', behavior: reduced() ? 'instant' : 'smooth' })
    return
  }
  if (item.hasAttribute('data-map-travel')) {
    mapTravel()
    return
  }
  if (item.hasAttribute('data-map-guide')) {
    walkFromAtlas()
    return
  }
  if (item.dataset.select) {
    const candidate = item.dataset.select
    selectMap(candidate)
  } else if (item.hasAttribute('data-portrait')) {
    if (!game || fallback) return
    navigate(transientReturn)
    // Resume the follow camera before presenting the avatar at the same position.
    if (current !== location.hash) renderRoute()
    game.togglePortrait()
    stage.focus({ preventScroll: true })
  } else if (item.hasAttribute('data-home')) {
    forceArrival = '#/district'
    navigate('#/district')
  } else if (item.hasAttribute('data-hide')) {
    showHUD(true)
    navigate(districtRoute)
  } else if (item.id === 'audio-btn') {
    void sound
      .toggle()
      .then((enabled) => {
        item.setAttribute('aria-pressed', String(enabled))
        item.innerHTML =
          icon(enabled ? 'sound' : 'muted') +
          (enabled ? 'Mute sound' : 'Enable sound')
      })
      .catch(() => text('Audio is unavailable on this device.'))
  } else if (item.matches('a[href^="#/"]')) cancelActivation()
})
function setProjectDirectoryView(view: ProjectDirectoryView) {
  const directory = content.querySelector<HTMLElement>('.project-index[data-directory-view]')
  if (!directory || directory.dataset.directoryView === view) return
  directory.dataset.directoryView = view
  directory.innerHTML = projectDirectoryCards(view, !fallback)
  for (const button of content.querySelectorAll<HTMLElement>('[data-project-view]'))
    button.setAttribute('aria-pressed', String(button.dataset.projectView === view))
}
function filterProjects(field: HTMLInputElement) {
  const normalize = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
  const terms = normalize(field.value.trim()).split(/\s+/).filter(Boolean)
  const selected = content.querySelector<HTMLElement>('[data-project-filter][aria-pressed="true"]')?.dataset.projectFilter ?? 'all'
  let matches = 0
  for (const card of content.querySelectorAll<HTMLElement>('[data-project]')) {
    const project = findCatalogProject('work/' + card.dataset.project)
    const building = project && buildingByProject.get(project.id)
    const searchable = project ? normalize([project.name, project.category, project.short,
      building && buildingName(building, project.name), building?.label].filter(Boolean).join(' ')) : ''
    card.hidden = (selected !== 'all' && card.dataset.projectGroup !== selected) ||
      !terms.every(term => searchable.includes(term))
    if (!card.hidden) matches++
  }
  const status = el('#project-search-status')
  status.hidden = !terms.length && selected === 'all'
  status.textContent = matches ? `${matches} matching ${matches === 1 ? 'project' : 'projects'}` : 'No projects match these filters.'
}
content.addEventListener('input', (event) => {
  const field = event.target
  if (!(field instanceof HTMLInputElement) || field.id !== 'project-search') return
  filterProjects(field)
  rememberReadingView()
})
overlay.addEventListener('scroll', rememberReadingView, { passive: true })
content.addEventListener('focusin', rememberReadingView)
content.addEventListener('change', (e) => {
  const field = e.target as HTMLInputElement | HTMLSelectElement
  if (field.id === 'chapter-select') {
    navigate('#/' + field.value)
    return
  }
  if (field.id === 'quality-setting' || field.id === 'resolution-setting') {
    const prefs = game?.preferences() ?? readGraphics()
    const next = field.id === 'quality-setting'
      ? { ...prefs, quality: field.value as Quality }
      : { ...prefs, resolution: field.value as Resolution }
    if (game) game.setGraphics(next)
    else saveGraphics(next)
    updateGraphicsReadout()
  } else if (field.id === 'reduce-motion') {
    preferStill = (field as HTMLInputElement).checked
    try {
      localStorage.setItem('origin-motion', preferStill ? 'reduced' : 'full')
    } catch {}
    game?.setReduced(reduced())
  }
})
motionQuery.addEventListener('change', () => {
  if (reduced() && introOffer === 'play' && !game) skipIntro()
  game?.setReduced(reduced())
  if (mode === 'controls') controls()
})
document.addEventListener('keydown', (e) => {
  if (welcomePending) return
  if (e.defaultPrevented || e.repeat) return
  const field = (e.target as Element).closest('input,select,textarea,[contenteditable="true"]')
  if (e.key === '/' && !field && !e.ctrlKey && !e.metaKey && !e.altKey && overlay.open) {
    const search = overlay.querySelector<HTMLInputElement>('#project-search')
    if (search) {
      e.preventDefault()
      search.focus()
      return
    }
  }
  if (
    e.code === 'KeyE' &&
    mode === 'inspect' &&
    (e.target as Element).closest('a,button,select,input,summary')
  ) {
    e.preventDefault()
    return
  }
  if (e.key === 'Escape' && !overlay.matches(':modal')) {
    if (introPhase || introOffer === 'play') {
      e.preventDefault()
      skipIntro()
    } else if (activation) {
      e.preventDefault()
      cancelActivation()
      stage.focus()
    } else if (mode !== 'district') {
      e.preventDefault()
      returnToWorld()
    }
  } else if (e.code === 'KeyM' && !field && (mode !== 'district' || !game || !!introPhase)) {
    e.preventDefault()
    if (mode === 'map') returnToWorld()
    else navigate('#/map')
  }
})
introSkip.onclick = skipIntro
el('#map-fallback').onclick = () =>
  navigate('#/map')
el('#exit-portrait').onclick = () => {
  game?.togglePortrait()
  stage.focus({ preventScroll: true })
}
touchPortrait.onclick = () => {
  game?.togglePortrait()
  stage.focus({ preventScroll: true })
}
el('#restore-hud').onclick = () => {
  showHUD(false)
  stage.focus()
}
touchUse.onclick = prompt.onclick = () => game?.interact()
function renderStatus(value: 'webgl' | 'fallback' | 'lost') {
  const wasFallback = fallback
  fallback = value !== 'webgl'
  stage.dataset.renderer = value
  touchPortrait.disabled = fallback
  document.body.classList.toggle('unavailable', fallback)
  el('#map-fallback').hidden = !fallback
  if (fallback) {
    stopWalking()
    if (welcomePending) return
    setWelcome(false)
    introOffer = undefined
    introPhase = undefined
    updateIntroUI()
    cancelActivation()
    el('#boot').hidden = true
    if (mode === 'district') navigate('#/map')
    else renderRoute()
  } else if (wasFallback) renderRoute()
}
function wantsWorld() {
  return !welcomePending && (mode === 'district' || mode === 'map' || mode === 'inspect')
}
function loadWorldModule() {
  return worldModule ??= import('./game/game').catch(error => {
    worldModule = undefined
    throw error
  })
}
function requestWorld() {
  if (game || fallback || leavingDocument) return
  if (!wantsWorld()) {
    if (!gameRequest) {
      stage.dataset.renderer = 'dormant'
      boot.hidden = true
    }
    return
  }
  const arrival = resolveArrival(location.hash.slice(2))
  if (launchPosterRoute !== location.hash) {
    launchPosterRoute = location.hash
    const project = arrival?.venue && findCatalogProject('work/' + arrival.venue.id)
    if (project) stage.style.setProperty('--launch-poster', 'url("' + projectFacadeImage(project.id) + '")')
    else if (arrival?.hash === '#/district/enis-home')
      stage.style.setProperty('--launch-poster', 'url("' + import.meta.env.BASE_URL + 'media/workspace-entry.webp")')
    else stage.style.removeProperty('--launch-poster')
  }
  el('#boot-place').textContent = arrival?.label ?? 'Creative District'
  if (gameRequest) return
  stage.dataset.renderer = 'loading'
  boot.hidden = false
  bootLabel.textContent = 'Preparing the district'
  gameRequest = Promise.resolve().then(init).finally(() => {
    gameRequest = undefined
    requestWorld()
  })
}
async function init() {
  try {
    performance.mark('origin:game-request')
    const module = await loadWorldModule()
    performance.mark('origin:game-import-end')
    if (leavingDocument || !wantsWorld()) return
    game = await module.startGame(
      stage,
      el('#joystick'),
      el('#jump'),
      sound,
      {
        loading(label) {
          boot.hidden = !label
          if (label) {
            bootLabel.textContent = label
            const stationLoading = document.querySelector('.station-loading')
            if (stationLoading) stationLoading.textContent = label
          }
        },
        state: onState,
        introIntent: () => introOffer === 'play' && reduced() ? 'skip' : introOffer,
        openingArrival: () => mode === 'district' && !introOffer
          ? resolveArrival(location.hash.slice(2))
          : undefined,
        intro: onIntro,
        sketch(state) {
          const play = document.querySelector<HTMLButtonElement>('[data-sketch]')
          if (!play) return
          play.textContent = state === 'complete' ? 'Replay sketch' : 'Play sketch'
          play.setAttribute('aria-disabled', String(state === 'playing'))
          if (state === 'complete') text('The published Barber Brothers website is visible.')
        },
        use: activated,
        station: onStation,
        utility: (action) => navigate(action === 'workspace' ? '#/read/work' : '#/' + action),
        openLink,
        mapFrame: mapUI.render,
        map: () => navigate('#/map'),
        hud: () => showHUD(!hudHidden),
        reset: () => {
          pendingArrival = forceArrival = ''
          loadedDistrict = districtRoute = '#/district'
          if (mode === 'district') {
            current = districtRoute
            history.replaceState({ originVisit: routeVisit }, '', districtRoute)
          }
          text('Returned to Lantern Square')
        },
        renderer: renderStatus,
      },
      reduced(),
    )
    if (leavingDocument) {
      game.dispose()
      return
    }
    if (game.openingArrival && current === game.openingArrival && location.hash === current) {
      loadedDistrict = current
      announceArrival(resolveArrival(current.slice(2)))
    }
    if (mode === 'reader' && overlay.open && current === location.hash) {
      // The reader is already usable while the scene starts. Keep its scroll,
      // focus, and search results when the game becomes ready behind the panel.
      game.pause(true)
      onState(state)
    } else if (introPhase) onState(state)
    else renderRoute()
  } catch (err) {
    console.warn('3D district unavailable', err)
    renderStatus('fallback')
  }
}
setWelcome(welcomePending)
initEntry(welcome)
let entryIntent = 0
entryAction.addEventListener('pointerenter', event => {
  if (event.pointerType !== 'mouse' || worldModule) return
  entryIntent = window.setTimeout(() => {
    if (welcomePending) void loadWorldModule().catch(() => {})
  }, 300)
})
entryAction.addEventListener('pointerleave', () => window.clearTimeout(entryIntent))
updateIntroUI()
renderRoute()
performance.mark('district:ui-ready')
window.addEventListener('pagehide', (e) => {
  cancelActivation()
  if (!e.persisted) {
    leavingDocument = true
    game?.dispose()
    sound.dispose()
  }
})
