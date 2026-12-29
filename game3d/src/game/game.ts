import * as T from 'three'
import { SunShadowCache } from './shadow-cache'
import { RestingView } from './resting-view'
import { HouseVisibility } from './house-visibility'
import { setSurfaceReflectionBasis } from './surface-light'
import { Graphics, readGraphics, type GraphicsPreferences } from './graphics'
import { districtMeshURL, loadDistrictMeshes } from './baked-mesh'
import { aerialGroundLayer, createWorld } from './world'
import { createVenues } from './venues'
import { initPhysics, DistrictPhysics, stepTime } from './physics'
import { FollowCamera } from './camera'
import { DistrictCinematic, introDuration, introExit, introHeading, type IntroIntent, type IntroOutcome, type IntroPhase } from './cinematic'
import { projectDeskScreen, setFreskimWorkspace } from './house-interior'
import { WorldView, closestStation, type MapView } from './world-view'
import { sketchStationId, stations } from './stations'
export type { MapView } from './world-view'
import { Player } from './player'
import { GameInput, orbitSlop } from './input'
import { currentPlace, interactionAt } from './interactions'
import { groundAt, home, venues, type Obstacle, type Venue, type XZ } from './level'
import type { DistrictSound } from './sound'
import { usePreparedAssets } from './startup'
import { endSurfacePriming, primeSurfaces, restoreSurfaceSources } from './surfaces'
import { frameComplete, queueExhibitUploads, uploadFirstView } from './startup'
import { nearestDirectory, type DirectoryAction } from './directory'
import { loadDistrictFonts } from '../type'
import type { resolveArrival } from './atlas'
import { WalkGuide, type WalkHint } from './walk-guide'
import { workspaceInReach } from './workspace-location'

type WorldAction = DirectoryAction | 'workspace'
const nearbyUtility = (x: number, y: number, z: number): WorldAction | undefined =>
  workspaceInReach(x, y, z) ? 'workspace' : nearestDirectory(x, y, z)

export interface Snapshot {
  x: number
  y: number
  z: number
  yaw: number
  grounded: boolean
  movementIntent?: GameInput['intent']
  utility?: WorldAction
  near?: Venue
  station?: string
  place: string
  walking?: WalkHint
}
export interface GameEvents {
  loading: (label: string) => void
  state: (s: Snapshot) => void
  introIntent: () => IntroIntent | undefined
  openingArrival: () => ReturnType<typeof resolveArrival>
  intro: (phase?: IntroPhase, outcome?: IntroOutcome) => void
  use: (v: Venue) => void
  station: (id: string) => void
  openLink: (id: string) => void
  sketch: (state: 'idle' | 'playing' | 'complete') => void
  utility: (id: WorldAction) => void
  mapFrame: (view: MapView) => void
  map: () => void
  hud: () => void
  reset: () => void
  renderer: (value: 'webgl' | 'lost') => void
}
export async function startGame(
  host: HTMLElement,
  stick: HTMLElement,
  jump: HTMLElement,
  sound: DistrictSound,
  events: GameEvents,
  reduce: boolean,
) {
  performance.mark('origin:game-module-ready')
  events.loading('Preparing your character and the street')
  const mobile = matchMedia('(pointer: coarse)').matches
  const preference = readGraphics().quality
  const firstQuality = preference === 'auto' ? mobile ? 'low' : 'high' : preference
  const fastDelivery = usePreparedAssets(import.meta.url)
  const meshes = fastDelivery ? loadDistrictMeshes().catch(() => undefined) : undefined
  const fonts = loadDistrictFonts()
  const essential = Promise.all([
    initPhysics().then(() => performance.mark('origin:physics-decoded')),
    Player.preload(mobile && firstQuality === 'low').then(() => performance.mark('origin:avatar-decoded')),
  ])
  void essential.catch(() => {})
  // Driver startup is synchronous. Let physics, the character and district bytes
  // start travelling before the main thread enters the graphics driver.
  let renderer: T.WebGLRenderer
  try {
    renderer = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    })
  } catch (error) {
    void essential.finally(() => Player.releasePreload()).catch(() => {})
    throw error
  }
  const gpuBlocks = renderer.extensions.has('EXT_texture_compression_bptc')
  const largeColor = meshes
    ? meshes.then(() => usePreparedAssets(new URL(districtMeshURL, location.href).href, true))
    : Promise.resolve(false)
  primeSurfaces(firstQuality, renderer, fastDelivery && gpuBlocks, largeColor, mobile)
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.setOpaqueSort((a, b) =>
    a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder ||
    a.z - b.z || a.material.id - b.material.id || a.id - b.id,
  )
  renderer.debug.checkShaderErrors = import.meta.env.DEV
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  renderer.info.autoReset = false
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  renderer.shadowMap.autoUpdate = false
  renderer.shadowMap.needsUpdate = true
  const canvas = renderer.domElement
  canvas.setAttribute('aria-hidden', 'true')
  host.append(canvas)
  const scene = new T.Scene(),
    obstacles: Obstacle[] = []
  const baked = await meshes
  if (baked) performance.mark('origin:district-pack-loaded')
  const district = createWorld(scene, obstacles, baked, gpuBlocks, !mobile)
  if (firstQuality !== 'low') void district.prepareGlass().catch(() => {})
  performance.mark('origin:district-geometry-built')
  try {
    await fonts
    host.dataset.fontsReady = 'true'
    performance.mark('origin:district-fonts-ready')
  } catch (error) {
    Player.releasePreload()
    district.dispose()
    renderer.dispose()
    canvas.remove()
    throw error
  }
  const sites = createVenues(scene, obstacles, queueExhibitUploads(renderer, () =>
    startCompleted && !paused && !transferring && !document.hidden && !streetIdle(performance.now()),
  ), baked, !mobile)
  performance.mark('origin:street-geometry-built')
  const assetWarnings = new Set<string>()
  function unavailable(name: string) {
    assetWarnings.add(name)
    host.dataset.assetWarnings = [...assetWarnings].join(', ')
  }
  let visibleAvatar: Player | undefined
  let shadows: SunShadowCache | undefined
  let startCompleted = false
  let requestRedraw: (() => void) | undefined
  const detailExtras = district.ready.then((results) => {
    results.forEach((r, i) => { if (r.status === 'rejected') unavailable(['sky','joinery','trees','billboard'][i]) })
    shadows?.invalidate()
    host.dataset.streetReady = 'true'
    performance.mark('origin:street-extras-settled')
    requestRedraw?.()
  })
  let glass: Promise<void> | undefined
  const prepareGlass = () =>
    glass ??= district.prepareGlass().then(() => {
      if (host.dataset.reflectionsReady !== 'true') performance.mark('origin:glass-ready')
      host.dataset.reflectionsReady = 'true'
      requestRedraw?.()
    }, () => {
      glass = undefined
      unavailable('window reflections')
    })
  let lightingReady: Promise<unknown> = Promise.resolve()
  let detailRevision = 0,
    detailLoading = false
  let onDetailReady: (() => void) | undefined
  const graphics = new Graphics(renderer, host, (detail) => {
    visibleAvatar?.setQuality(detail)
    shadows?.invalidate()
    if (startCompleted && detail !== 'low') void prepareGlass()
    const revision = ++detailRevision
    detailLoading = true
    host.dataset.detailReady = 'false'
    lightingReady = Promise.resolve(district.setQuality(detail)).finally(() => {
      if (revision !== detailRevision) return
      detailLoading = false
      host.dataset.detailReady = 'true'
      if (!startCompleted) performance.mark('origin:street-materials-decoded')
      onDetailReady?.()
    })
    lightingReady.catch((error) =>
      console.warn('Surface detail unavailable', error),
    )
    renderer.shadowMap.needsUpdate = true
  })
  const glassReady = graphics.detail === 'low' ? Promise.resolve() : prepareGlass()
  try {
    events.loading('Loading light and street materials')
    await essential
    performance.mark('origin:essential-assets-ready')
    await Promise.all([detailExtras, lightingReady, glassReady])
    performance.mark('origin:lantern-assets-ready')
  } catch (error) {
    Player.releasePreload()
    sites.dispose()
    district.dispose()
    renderer.dispose()
    canvas.remove()
    throw error
  }
  events.loading('Preparing Lantern Square')
  const physics = new DistrictPhysics(obstacles),
    avatar = new Player(scene),
    cam = new FollowCamera(),
    view = new WorldView(obstacles)
  performance.mark('origin:collision-and-avatar-ready')
  // Object close-ups have their own lens. The sun still sees the photographer's body.
  cam.camera.layers.enable(Player.bodyLayer)
  view.atlas.layers.enable(Player.bodyLayer)
  district.sun.shadow.camera.layers.enable(Player.bodyLayer)
  const interiors = new HouseVisibility(scene)
  interiors.illuminate(district.sun.shadow.camera)
  avatar.root.userData.dynamicShadow = true
  visibleAvatar = avatar
  avatar.setQuality(graphics.detail)
  if (import.meta.env.VITE_FULL_SHADOW_PASS !== '1')
    shadows = new SunShadowCache(renderer, scene, district.sun)
  let starting = true
  let cinema: DistrictCinematic | undefined
  let reduced = reduce,
    paused = false,
    lost = false,
    destroyed = false,
    frozen = false,
    unfocused = false,
    raf = 0,
    prior = 0,
    lastPresentation = 0,
    accum = 0,
    elapsed = 0,
    waterSeconds = 0,
    nextHud = 0
  let xVel = 0,
    zVel = 0,
    oldX = physics.x,
    oldY = physics.y,
    oldZ = physics.z
  let nextPausedFrame = 0,
    nextShadow = 0,
    travelId = 0,
    transferring = false
  let stopArrivalWait: (() => void) | undefined
  let panelDirty = true
  let lastShadowX = Infinity,
    lastShadowZ = Infinity,
    shadowUntil = 0
  const doorShadows = obstacles.filter(door => door.enabled !== undefined)
    .map(door => ({ door, x: door.x, z: door.z }))
  const atlasFacing = new T.Vector3()
  const reception = stations.find((station) => station.id === 'contact')!
  const markerCentre = new T.Vector3().fromArray(reception.look)
  const markerNormal = new T.Vector3().fromArray(reception.eye).sub(markerCentre).normalize()
  const markerRight = new T.Vector3(0, 1, 0).cross(markerNormal).normalize()
  const markerUp = new T.Vector3().crossVectors(markerNormal, markerRight)
  const markerCorners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => markerCentre.clone()
    .addScaledVector(markerNormal, 0.012)
    .addScaledVector(markerRight, u * reception.width * 0.47)
    .addScaledVector(markerUp, v * reception.height * 0.48))
  const receptionFocus = new T.LineLoop(new T.BufferGeometry().setFromPoints(markerCorners),
    new T.LineBasicMaterial({color: '#ffc37f', toneMapped: false}))
  receptionFocus.visible = false
  scene.add(receptionFocus)
  let atlasCameraYaw = 0
  const input = new GameInput(
    host,
    stick,
    jump,
    (dx, dy) => cam.orbit(dx, dy),
    (cmd) => {
      if (cmd === 'map') events.map()
      else if (cmd === 'hud') events.hud()
      else if (cmd === 'portrait') cam.togglePortrait(avatar.root.rotation.y)
      else if (cmd === 'home') {
        travel()
        events.reset()
      } else interact()
    },
  )
  const resting = new RestingView()
  requestRedraw = () => {
    resting.reset()
    panelDirty = true
    nextPausedFrame = 0
    schedule()
  }
  onDetailReady = () => {
    nextShadow = 0
    requestRedraw?.()
  }
  let inspectedPrint: string | undefined
  const queuedFrames: WebGLSync[] = []
  function releaseFrameFences() {
    for (const fence of queuedFrames) graphics.gl.deleteSync(fence)
    queuedFrames.length = 0
  }
  const focusPrint = (id?: string) => {
    inspectedPrint = id
    sites.focusPrint(id, canvas.width, canvas.height)
  }
  let lastWidth = 0, lastHeight = 0, resizeFrame = 0
  const resize = (force = false) => {
    const w = Math.max(1, host.clientWidth),
      h = Math.max(1, host.clientHeight)
    if (!force && w === lastWidth && h === lastHeight) return
    if (lastWidth && (w < h) !== (lastWidth < lastHeight)) clearMotion()
    lastWidth = w
    lastHeight = h
    graphics.resize()
    cam.resize(w, h)
    cinema?.resize(w, h)
    view.resize(w, h)
    focusPrint(view.mode === 'inspect' ? inspectedPrint : undefined)
    requestRedraw?.()
  }
  const observer = new ResizeObserver(() => {
    if (resizeFrame) return
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0
      resize()
    })
  })
  observer.observe(host)
  const nearbyLoaded = new Set<string>()
  const painted = new Set<string>()
  let walkingGuide: WalkGuide | undefined
  let nextExhibitLoad = 0, exhibitLoading = false, lastMotion = -Infinity
  const moving = () => input.intent !== 'idle' || Math.abs(xVel) + Math.abs(zVel) >= .08 || !physics.grounded
  const streetIdle = (now: number) => !moving() && now - lastMotion >= 200
  async function prepareVenue(v: Venue) {
    if (painted.has(v.id)) return
    await sites.prepare(v.id)
    painted.add(v.id)
    if (painted.size === venues.length && host.dataset.exhibitsReady !== 'true') {
      host.dataset.exhibitsReady = 'true'
      performance.mark('origin:exhibits-ready')
    }
  }
  function prepareArrivalArtwork(venue: Venue) {
    return prepareVenue(venue).catch(() => unavailable(venue.name + ' image'))
  }
  function status() {
    const { x, y, z, grounded } = physics,
      near = interactionAt(x, y, z)
    const now = performance.now()
    if (moving()) lastMotion = now
    // Artwork loading can paint a canvas and upload a texture in the next
    // frame. Leave speculative work until the visitor has come to a stop.
    // Explicit travel and inspection still prepare the venue immediately.
    if (startCompleted && !paused && !transferring && !exhibitLoading &&
      now >= nextExhibitLoad && streetIdle(now)) {
      let upcoming: Venue | undefined
      let range = 10
      for (const venue of venues) {
        const distance = Math.hypot(x - venue.x, z - venue.z)
        if (distance >= range || nearbyLoaded.has(venue.id)) continue
        range = distance
        upcoming = venue
      }
      if (upcoming) {
        nearbyLoaded.add(upcoming.id)
        exhibitLoading = true
        void prepareVenue(upcoming).catch(() => {}).finally(() => { exhibitLoading = false })
      }
    }
    const walking = !paused && !transferring && !cinema && view.mode === 'walk' && !cam.isPortrait
      ? walkingGuide?.update(physics, cam.movementYaw, input.intent !== 'idle') : undefined
    if (walking?.kind === 'arrived') walkingGuide = undefined
    events.state({
      x,
      y,
      z,
      yaw: avatar.root.rotation.y,
      grounded,
      movementIntent: input.intent,
      near,
      utility: nearbyUtility(x, y, z),
      station: closestStation(x, y, z)?.id,
      place: currentPlace(x, z),
      walking,
    })
    const readings = {
      x: x.toFixed(3),
      y: y.toFixed(3),
      z: z.toFixed(3),
      yaw: cam.yaw.toFixed(3),
      playerHeading: avatar.root.rotation.y.toFixed(3),
      grounded: String(grounded),
      near: near?.id ?? '',
      cameraDistance: cam.distance.toFixed(3),
      locomotion: avatar.root.userData.locomotion ?? 'Idle',
      followView: cam.isPortrait ? 'portrait' : 'normal',
      verticalVelocity: physics.vy.toFixed(3),
      horizontalSpeed: Math.hypot(xVel, zVel).toFixed(3),
      requestedSpeed: input.requestedSpeed.toFixed(3),
      movementIntent: input.intent,
    }
    for (const [name, value] of Object.entries(readings))
      if (host.dataset[name] !== value) host.dataset[name] = value
  }
  function cancelTravel() {
    travelId++
    stopArrivalWait?.()
    stopArrivalWait = undefined
    const wasTransferring = transferring
    transferring = false
    if (wasTransferring && !starting) events.loading('')
    input.pause(starting || paused || lost || !!cinema)
  }
  async function travel(v?: Venue, spawn?: XZ, heading = v?.yaw ?? 0, movePlayer = true) {
    cancelTravel()
    const ticket = travelId
    transferring = true
    input.pause(true)
    graphics.commitDetail()
    if (v) {
      events.loading('Preparing ' + v.place)
      const artwork = prepareArrivalArtwork(v)
      await Promise.race([
        artwork,
        new Promise<void>((resolve) => {
          stopArrivalWait = resolve
        }),
      ])
    }
    if (ticket !== travelId || destroyed) return false
    stopArrivalWait = undefined
    transferring = false
    input.pause(paused || lost)
    if (!starting) events.loading('')
    if (!movePlayer) return true
    const arrival = spawn ?? v?.spawn ?? home
    sites.updateDoors(arrival, stepTime, reduced)
    physics.warp(arrival)
    input.clear()
    xVel = zVel = 0
    accum = 0
    oldX = physics.x
    oldY = physics.y
    oldZ = physics.z
    cam.reset(heading)
    avatar.face(heading)
    nextShadow = 0
    nextHud = nextPausedFrame = 0
    status()
    requestRedraw?.()
    return true
  }
  function useContactOrProduct() {
    const selected = view.station
    if (selected?.id === sketchStationId) {
      startSketch()
      return
    }
    if (selected?.links?.length && !selected.launch && !transferring && !lost) events.openLink(selected.id)
  }
  function updateSketchState() {
    const state = sites.sketchState()
    if (host.dataset.sketchState === state) return
    host.dataset.sketchState = state
    events.sketch(state)
  }
  function startSketch() {
    if (view.station?.id !== sketchStationId || transferring || lost || sites.sketchState() === 'playing') return
    sites.startSketch(reduced)
    prior = 0
    nextPausedFrame = 0
    updateSketchState()
    requestRedraw?.()
  }
  function stopSketch() {
    if (sites.sketchState() === 'idle') return
    sites.resetSketch()
    updateSketchState()
    requestRedraw?.()
  }
  async function inspect(id: string, warp = true) {
    const station = stations.find(s => s.id === id)
    if (!station || destroyed || lost) return false
    const venue = venues.find(v => v.id === station.venueId)!
    pause(true)
    if (warp) {
      const dx = station.spawn.x - station.look[0], dz = station.spawn.z - station.look[2]
      const yaw = Math.hypot(dx, dz) > 0.1 ? Math.atan2(dx, dz) : venue.yaw
      if (!await travel(venue, station.spawn, yaw)) return false
      cam.update(physics.x, physics.y, physics.z, stepTime, obstacles, true)
    } else if (!await travel(venue, undefined, 0, false)) return false
    graphics.setInspection(true)
    focusPrint(station.id)
    view.focus(station)
    if (id.startsWith('work/')) {
      shadowUntil = performance.now() + (reduced ? 120 : 1400)
      renderer.shadowMap.needsUpdate = true
    }
    host.dataset.view = 'inspect'
    host.dataset.stationId = id
    requestRedraw?.()
    return true
  }
  function explore() {
    cancelTravel()
    focusPrint()
    graphics.setInspection(false)
    view.explore()
    host.dataset.view = 'walk'
    delete host.dataset.stationId
    pause(false)
    clearMotion()
    requestRedraw?.()
  }
  function openMap() {
    focusPrint()
    if (view.mode !== 'map') {
      view.camera(cam.camera).getWorldDirection(atlasFacing)
      atlasCameraYaw = Math.atan2(-atlasFacing.x, -atlasFacing.z)
    }
    cancelTravel()
    pause(true)
    graphics.setInspection(false)
    shadowUntil = 0
    view.openAtlas()
    host.dataset.view = 'map'
    delete host.dataset.stationId
    requestRedraw?.()
  }
  function interact() {
    if (cinema) return
    if (lost || transferring) return
    if (view.station) { useContactOrProduct(); return }
    if (paused) return
    const utility = nearbyUtility(physics.x, physics.y, physics.z)
    if (utility) { events.utility(utility); return }
    const station = closestStation(physics.x, physics.y, physics.z)
    if (station) { sound.signal(station.venueId); events.station(station.id); return }
    const venue = interactionAt(physics.x, physics.y, physics.z)
    if (venue) activateVenue(venue)
  }
  function activateVenue(venue: Venue) {
    sites.activate(venue.id, reduced)
    shadowUntil = performance.now() + 1500
    host.dataset.activated = venue.id
    sound.signal(venue.id)
    events.use(venue)
  }
  function drawView(c: T.Camera, idle = false) {
    renderer.info.reset()
    if (idle) resting.align(c, avatar.root.position)
    shadows?.beforeRender()
    const partial = resting.begin(renderer, c, avatar.root.position, idle)
    interiors.prepare(c, partial ? resting.crop : undefined)
    setSurfaceReflectionBasis(scene,c)
    renderer.render(scene, c)
    resting.finish(renderer, partial)
    // On touch browsers, retain the default attachment lifecycle for the
    // compositor. Each camera still clears depth at the start of its frame.
    if (!mobile) graphics.gl.invalidateFramebuffer(graphics.gl.FRAMEBUFFER,[graphics.gl.DEPTH])
    shadows?.afterRender()
  }
  function queuePresentation() {
    const gl = graphics.gl
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    if (!fence) return
    queuedFrames.push(fence)
    // Submit the fence with the draw. Waiting for presentation to flush the
    // command stream can leave the next animation tick polling unsubmitted work.
    gl.flush()
  }
  function prepareFollow(position = introExit, heading = introHeading) {
    cam.reset(heading)
    cam.update(position.x, groundAt(position.x, position.z) + .022, position.z, stepTime, obstacles, true, true)
  }
  function alignPlayer(position = introExit, heading = introHeading) {
    physics.warp(position)
    prepareFollow(position, heading)
    avatar.face(heading)
    avatar.update(physics.x, physics.y, physics.z, 0, 0, true, 0, reduced, groundAt(physics.x, physics.z))
    avatar.root.visible = true
  }
  function announceIntro(phase: IntroPhase) {
    if (host.dataset.introPhase === phase) return
    host.dataset.introPhase = phase
    performance.mark('origin:intro-' + phase)
    events.intro(phase)
  }
  function prepareIntro() {
    cinema = new DistrictCinematic()
    cinema.camera.layers.enable(Player.bodyLayer)
    cinema.camera.layers.enable(aerialGroundLayer)
    cinema.resize(lastWidth, lastHeight)
    prepareFollow()
    const shot = cinema.drawPose(avatar, cam.camera, 0)
    setFreskimWorkspace(scene, shot.screen, shot.chair)
    avatar.root.visible = true
  }
  function showIntro() {
    host.dataset.view = 'intro'
    host.dataset.paused = 'true'
    host.dataset.introSeconds = '0.00'
    input.pause(true)
    announceIntro('overview')
    requestRedraw?.()
  }
  function finishIntro(outcome: IntroOutcome, pendingSkip = false) {
    if (!cinema && !pendingSkip) return
    cinema = undefined
    setFreskimWorkspace(scene, projectDeskScreen, 1)
    alignPlayer()
    clearMotion()
    input.pause(starting || paused || lost)
    host.dataset.view = 'walk'
    host.dataset.paused = String(paused)
    delete host.dataset.introPhase
    delete host.dataset.introSeconds
    nextShadow = nextHud = 0
    if (!starting) performance.mark('origin:controls-ready')
    performance.mark('origin:intro-' + outcome)
    events.intro(undefined, outcome)
    status()
    requestRedraw?.()
  }
  function beginIntro() {
    if (starting || lost || destroyed || cinema) return
    cancelTravel()
    clearMotion()
    if (reduced) {
      finishIntro('skipped', true)
      return
    }
    prepareIntro()
    showIntro()
  }
  function pause(value: boolean) {
    if (value) cam.holdView()
    paused = value
    panelDirty = true
    schedule()
    if (value) graphics.commitDetail()
    input.pause(value || transferring || lost || !!cinema)
    graphics.resetTiming()
    physics.stop()
    xVel = zVel = 0
    accum = 0
    prior = 0
    nextPausedFrame = 0
    // An exhibit can suspend draws between two HUD samples. Publish the
    // controller's stopped pose before the dialog can be read or dismissed.
    if (value) status()
    host.dataset.paused = String(value)
  }
  function frame(now: number) {
    raf = 0
    if (destroyed || lost || frozen || unfocused || document.hidden) return
    const sketchRunning = view.station?.id === sketchStationId && sites.sketchState() === 'playing'
    if (!cinema && paused && !sketchRunning && !panelDirty && now > shadowUntil) return
    raf = requestAnimationFrame(frame)
    // Limit queued 4K draws without delaying a new input or its physics step.
    const limitQueue = canvas.width * canvas.height >= 3840 * 2000
    let canDraw = true
    if (queuedFrames.length >= 2) {
      const oldest = queuedFrames[0]
      canDraw = !limitQueue || graphics.gl.clientWaitSync(oldest, 0, 0) !== graphics.gl.TIMEOUT_EXPIRED
      if (canDraw) graphics.gl.deleteSync(queuedFrames.shift()!)
    }
    if (cinema) {
      if (!canDraw) return
      const delta = prior ? (now - prior) / 1000 : 0
      prior = now
      // A driver stall or missed lifecycle notification must not jump the
      // actor through a doorway or skip a beat of the introduction.
      const animationStep = delta > .48 ? Math.min(delta, .12) : delta
      cinema.time = Math.min(introDuration, cinema.time + animationStep)
      const shot = cinema.drawPose(avatar, cam.camera, Math.min(delta, .25))
      setFreskimWorkspace(scene, shot.screen, shot.chair)
      waterSeconds += Math.min(delta, .35)
      district.update(waterSeconds, reduced, false)
      if (now >= nextShadow) {
        renderer.shadowMap.needsUpdate = true
        nextShadow = now + (graphics.detail === 'low' ? 75 : 38)
      }
      drawView(cinema.camera)
      if (limitQueue) queuePresentation()
      host.dataset.introSeconds = cinema.time.toFixed(2)
      announceIntro(shot.phase)
      if (cinema.time >= introDuration) finishIntro('complete')
      return
    }
    if (paused && (!canDraw || now < nextPausedFrame)) return
    if (paused) nextPausedFrame = now + 1000 / 25
    if (!prior) lastPresentation = 0
    const tickSeconds = prior ? (now - prior) / 1000 : stepTime
    const simulationSeconds = Math.min(tickSeconds, 0.25)
    prior = now
    elapsed += simulationSeconds
    // Input/physics catch-up is capped independently from the canal clock.
    // Do not accumulate time while no frames are requested in the atlas.
    if (!paused && !reduced) waterSeconds += Math.min(tickSeconds, .35)
    if (!paused && !transferring) {
      accum += simulationSeconds
      while (accum >= stepTime) {
        oldX = physics.x
        oldY = physics.y
        oldZ = physics.z
        const { dx, dz, jump } = input.read(cam.movementYaw)
        if (dx || dz || jump) cam.resumeFollow()
        if (sites.updateDoors(physics, stepTime, reduced)) resting.reset()
        const v = physics.step(dx, dz, jump)
        if (physics.respawned) {
          cam.reset()
          avatar.face(0)
          input.clear()
          oldX = physics.x
          oldY = physics.y
          oldZ = physics.z
          events.reset()
        }
        xVel = v.vx
        zVel = v.vz
        accum -= stepTime
      }
    }
    if (!canDraw) return
    panelDirty = false
    const raw = lastPresentation ? (now - lastPresentation) / 1000 : tickSeconds
    const dt = Math.min(raw, .25)
    lastPresentation = now
    const blend = paused ? 1 : Math.min(1, accum / stepTime)
    const x = T.MathUtils.lerp(oldX, physics.x, blend),
      y = T.MathUtils.lerp(oldY, physics.y, blend),
      z = T.MathUtils.lerp(oldZ, physics.z, blend)
    const strike = avatar.update(
      x,
      y,
      z,
      paused ? 0 : xVel,
      paused ? 0 : zVel,
      physics.grounded,
      paused || transferring ? 0 : dt,
      reduced || paused,
      groundAt(x, z),
      physics.vy,
    )
    if (strike && !paused && !transferring) sound.step(Math.hypot(xVel, zVel) > 4, strike.x, strike.z)
    receptionFocus.visible = view.mode === 'walk' && !paused && !transferring &&
      Math.hypot(x - reception.spawn.x, z - reception.spawn.z) <= reception.radius &&
      closestStation(x, y, z, 'atelier') === reception
    district.update(waterSeconds, reduced, view.mode === 'map')
    sites.update(elapsed, dt, physics, reduced, sketchRunning ? raw : 0)
    if (sketchRunning) updateSketchState()
    if (view.mode === 'walk' && !paused && !transferring)
      cam.update(x, y, z, dt, obstacles, reduced, physics.grounded, xVel, zVel)
    avatar.root.visible = view.mode !== 'walk' || cam.distance > 0.48
    if (now >= nextShadow) {
      const playerMoved = Math.abs(x - lastShadowX) + Math.abs(z - lastShadowZ) > .025
      const doorMoved = doorShadows.some(mark => Math.abs(mark.x - mark.door.x) + Math.abs(mark.z - mark.door.z) > .012)
      if (playerMoved || doorMoved || !physics.grounded || now < shadowUntil || !nextShadow) {
        renderer.shadowMap.needsUpdate = true
        lastShadowX = x
        lastShadowZ = z
        for (const mark of doorShadows) {
          mark.x = mark.door.x
          mark.z = mark.door.z
        }
        nextShadow = now + (graphics.detail === 'low' ? 75 : graphics.detail === 'ultra' ? 20 : 34)
      }
    }
    drawView(view.camera(cam.camera), startCompleted && !mobile && !paused && !transferring &&
      !detailLoading && !exhibitLoading && !sketchRunning && view.mode === 'walk' &&
      avatar.root.visible && now > shadowUntil && now - lastMotion > 1200 && !moving())
    if (limitQueue) queuePresentation()
    if (view.mode === 'map') events.mapFrame(view.projectMap(physics, avatar.root.rotation.y, atlasCameraYaw))
    if (host.dataset.renderer !== 'webgl') {
      host.dataset.renderer = 'webgl'
      events.renderer('webgl')
    }
    if (now >= nextHud) {
      sound.position(x,z,view.mode === 'walk' || view.mode === 'inspect',cam.movementYaw)
      status()
      nextHud = now + 85
      host.dataset.resources = JSON.stringify({
        ...renderer.info.memory, programs: renderer.info.programs?.length ?? 0,
      })
      host.dataset.drawCalls = String(renderer.info.render.calls)
      host.dataset.triangles = String(renderer.info.render.triangles)
    }
    if (!paused && !transferring && !detailLoading) graphics.tick(raw, now)
  }
  function schedule() {
    if (!starting && !raf && !destroyed && !lost && !frozen && !unfocused && !document.hidden)
      raf = requestAnimationFrame(frame)
  }
  const scope = new AbortController(),
    { signal } = scope
  let pressed: { pointer: number; x: number; y: number; trip: number } | undefined
  host.addEventListener('pointerdown', e => {
    if (e.isPrimary && e.button === 0 && !lost && !transferring && !cinema && view.mode !== 'map') {
      pressed = { pointer: e.pointerId, x: e.clientX, y: e.clientY, trip: travelId }
    }
  }, { signal })
  host.addEventListener('pointermove', e => {
    if (pressed?.pointer === e.pointerId && Math.hypot(e.clientX - pressed.x, e.clientY - pressed.y) > orbitSlop)
      pressed = undefined
  }, { signal })
  const clearPress = (e: PointerEvent) => {
    if (pressed?.pointer === e.pointerId) pressed = undefined
  }
  host.addEventListener('pointercancel', clearPress, { signal })
  host.addEventListener('lostpointercapture', clearPress, { signal })
  host.addEventListener('pointerup', e => {
    const start = pressed
    if (start?.pointer !== e.pointerId) return
    pressed = undefined
    if (start.trip !== travelId || Math.hypot(e.clientX - start.x, e.clientY - start.y) > orbitSlop || lost || transferring) return
    if (paused && view.mode !== 'inspect') return
    const box = host.getBoundingClientRect()
    const u = (e.clientX - box.left) / box.width, v = (e.clientY - box.top) / box.height
    if (!paused) {
      const directory = view.pickDirectory(u, v, cam.camera, physics)
      if (directory) { events.utility(directory); return }
    }
    const selection = view.pick(u, v, cam.camera, physics)
    if (!selection) return
    if (view.station) { useContactOrProduct(); return }
    events.station(selection.id)
  }, { signal })
  window.addEventListener('keydown', e => {
    const station = view.station
    if (e.code !== 'KeyE' || e.repeat || e.defaultPrevented || !station ||
      (station.id !== sketchStationId && (station.launch || !station.links?.length))) return
    if (e.ctrlKey || e.altKey || e.metaKey || (e.target as HTMLElement)?.closest('input,select,textarea,[contenteditable=true],dialog:modal')) return
    e.preventDefault()
    useContactOrProduct()
  }, { signal })
  function clearMotion() {
    cam.holdView()
    pressed = undefined
    input.clear()
    physics.stop()
    xVel = zVel = prior = accum = 0
    oldX = physics.x
    oldY = physics.y
    oldZ = physics.z
  }
  function stopDrawing() {
    clearMotion()
    cancelAnimationFrame(raf)
    raf = 0
  }
  function suspend() {
    frozen = true
    stopDrawing()
  }
  function resume() {
    frozen = false
    clearMotion()
    schedule()
  }
  document.addEventListener(
    'visibilitychange',
    () => {
      if (document.hidden) stopDrawing()
      else {
        clearMotion()
        schedule()
      }
    },
    { signal },
  )
  document.addEventListener('freeze', suspend, { signal })
  document.addEventListener('resume', resume, { signal })
  // Two side-by-side windows may both be visible. Let the active one use
  // the GPU, retaining the last presented frame and the current intro pose.
  window.addEventListener('blur', () => {
    unfocused = true
    stopDrawing()
  }, { signal })
  window.addEventListener('focus', () => {
    unfocused = false
    graphics.resetTiming()
    schedule()
  }, { signal })
  window.addEventListener('pagehide', suspend, { signal })
  window.addEventListener('pageshow', resume, { signal })
  let contextGeneration = 0
  canvas.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault()
      resting.reset()
      contextGeneration++
      releaseFrameFences()
      lost = true
      finishIntro('unavailable')
      cancelTravel()
      clearMotion()
      input.pause(true)
      physics.stop()
      cancelAnimationFrame(raf)
      raf = 0
      host.dataset.renderer = 'lost'
      events.renderer('lost')
    },
    { signal },
  )
  canvas.addEventListener(
    'webglcontextrestored',
    () => {
      const generation = ++contextGeneration
      void restoreSurfaceSources().then(() => {
        if (destroyed || generation !== contextGeneration) return
        sites.restorePrints()
        lost = false
        prior = accum = nextShadow = 0
        shadows?.invalidate()
        panelDirty = true
        input.pause(paused || transferring || !!cinema)
        resize(true)
        schedule()
      }, () => { if (!destroyed) unavailable('restored street materials') })
    },
    { signal },
  )
  let openingArrival = events.openingArrival()
  async function positionOpening(arrival: typeof openingArrival) {
    await travel(undefined, arrival?.position, arrival?.heading)
    avatar.update(physics.x, physics.y, physics.z, 0, 0, true, 0, reduced, groundAt(physics.x, physics.z))
    cam.update(physics.x, physics.y, physics.z, stepTime, obstacles, true, physics.grounded)
  }
  try {
    resize()
    await positionOpening(openingArrival)
    events.loading('Preparing graphics and textures')
    performance.mark('origin:shader-preparation-start')
    if (events.introIntent() === 'play') prepareIntro()
    const openingCamera = cinema?.camera ?? cam.camera
    interiors.prepare(openingCamera)
    // Materials that enter the frame a few steps later belong in the shader
    // warmup. Compiling just the opening lens delayed one link into the walk.
    const programs = renderer.compileAsync(scene, openingCamera).catch(() => {})
      .finally(() => performance.mark('origin:shader-preparation-end'))
    endSurfacePriming()
    await uploadFirstView(renderer, scene, openingCamera)
    await programs
    const firstIntent = events.introIntent()
    if (cinema && firstIntent !== 'play') {
      openingArrival = undefined
      if (firstIntent === 'skip') finishIntro('skipped')
      else {
        cinema = undefined
        setFreskimWorkspace(scene, projectDeskScreen, 1)
        alignPlayer(home, 0)
      }
    } else if (!cinema && firstIntent === 'skip') finishIntro('skipped', true)
    if (!firstIntent) {
      const requested = events.openingArrival()
      if (requested?.hash !== openingArrival?.hash) {
        openingArrival = requested
        await positionOpening(openingArrival)
        interiors.prepare(cam.camera)
        await uploadFirstView(renderer, scene, cam.camera)
      }
    } else openingArrival = undefined
    const firstCamera = cinema?.camera ?? cam.camera
    events.loading('Drawing the district')
    performance.mark('origin:first-gpu-submit-start')
    if (shadows && !(mobile && graphics.detail === 'low')) {
      shadows.prime(firstCamera)
      performance.mark('origin:static-sun-submitted')
    }
    drawView(firstCamera)
    performance.mark('origin:first-gpu-submit-end')
    // Let the compositor see the completed street before accepting movement.
    // Initial presentation and the existing GPU fence can advance together.
    host.dataset.firstView = 'submitted'
    const presentation = new Promise<void>(resolve => {
      requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
    })
    await Promise.all([frameComplete(graphics.gl), presentation])
  } catch (error) {
    dispose()
    throw error
  }
  startCompleted = true
  nextExhibitLoad = performance.now() + 2600
  events.loading('')
  starting = false
  if (cinema && events.introIntent() !== 'play') finishIntro(events.introIntent() === 'skip' ? 'skipped' : 'navigation')
  if (cinema) showIntro()
  else {
    input.pause(paused || lost)
    host.dataset.paused = 'false'
    if (!performance.getEntriesByName('origin:controls-ready').length) performance.mark('origin:controls-ready')
  }
  host.dataset.renderer = 'webgl'
  events.renderer('webgl')
  performance.mark('district:first-world-frame')
  if (openingArrival?.venue)
    void prepareArrivalArtwork(openingArrival.venue).then(() => requestRedraw?.())
  schedule()
  function dispose() {
    destroyed = true
    releaseFrameFences()
    cancelTravel()
    requestRedraw = undefined
    onDetailReady = undefined
    cancelAnimationFrame(raf)
    cancelAnimationFrame(resizeFrame)
    observer.disconnect()
    scope.abort()
    input.dispose()
    shadows?.dispose()
    interiors.dispose()
    district.dispose()
    sites.dispose()
    avatar.dispose()
    receptionFocus.geometry.dispose()
    receptionFocus.material.dispose()
    physics.dispose()
    resting.dispose()
    renderer.dispose()
    canvas.remove()
  }
  return {
    openingArrival: openingArrival?.hash,
    startWalkingGuide(destination: XZ) {
      const guide = new WalkGuide(physics, destination, obstacles)
      if (!guide.available) return false
      walkingGuide = guide
      return true
    },
    stopWalkingGuide() { walkingGuide = undefined },
    travel,
    beginIntro,
    finishIntro,
    togglePortrait() { cam.togglePortrait(avatar.root.rotation.y); requestRedraw?.() },
    inspect,
    startSketch,
    stopSketch,
    explore,
    openMap,
    mapZoom(factor: number, anchor?: { x: number; y: number }) {
      view.mapZoom(factor, anchor)
      requestRedraw?.()
    },
    mapPan(dx: number, dy: number) { view.mapPan(dx, dy); requestRedraw?.() },
    mapRecenter() { view.recenter(physics); requestRedraw?.() },
    mapReveal(id: string, stationId?: string) {
      view.reveal(id, stations.find(s => s.id === stationId))
      requestRedraw?.()
    },
    cancelTravel,
    pause,
    interact,
    preferences: () => ({ ...graphics.preferences }),
    setGraphics(preferences: GraphicsPreferences) {
      graphics.set(preferences)
      nextPausedFrame = nextShadow = 0
      requestRedraw?.()
    },
    setReduced(v: boolean) {
      reduced = v
      if (v && cinema) finishIntro('skipped')
      if (v && sites.sketchState() === 'playing') {
        sites.startSketch(true)
        updateSketchState()
        requestRedraw?.()
      }
    },
    dispose,
  }
}
