import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const workspaceName = 'Freskim workspace animation'
export const projectDeskScreen = -1
type Workspace = { update(frame: number, chairProgress: number): void }
const workspaces = new WeakMap<T.Object3D, Workspace>()

export function setFreskimWorkspace(scene: T.Object3D, frame: number, chairProgress: number) {
  let workspace = workspaces.get(scene)
  if (!workspace) {
    workspace = scene.getObjectByName(workspaceName)?.userData.workspace as Workspace | undefined
    if (!workspace) return
    workspaces.set(scene, workspace)
  }
  workspace.update(frame, chairProgress)
}

const cellWidth = 512, cellHeight = 288, edge = 5
const paper = '#e3e7e0', blue = '#9dccde', ochre = '#e7b58d', green = '#c4d1a4'

function screenMap(canvas: HTMLCanvasElement, density: number) {
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = density * 2
  return map
}

function projectTexture(density: number) {
  const canvas = document.createElement('canvas')
  canvas.width = cellWidth * density
  canvas.height = cellHeight * density
  const ink = canvas.getContext('2d')!
  ink.scale(density, density)
  ink.fillStyle = '#182e26'
  ink.fillRect(0, 0, cellWidth, cellHeight)
  ink.fillStyle = '#284638'
  ink.fillRect(0, 0, cellWidth, 48)
  ink.fillStyle = '#fff5d7'
  ink.font = '600 21px Arial, sans-serif'
  ink.fillText('Enis Qetaj', 25, 32)
  ink.font = '700 58px Georgia, serif'
  ink.fillStyle = '#ffdd7c'
  ink.fillText('Project desk', 24, 122, 468)
  ink.fillStyle = '#f7efd4'
  ink.font = '20px Arial, sans-serif'
  ink.fillText('Websites, apps and research tools', 27, 154, 452)
  ink.fillStyle = '#314b3e'
  ink.fillRect(25, 179, 222, 46)
  ink.fillRect(264, 179, 223, 46)
  ink.fillStyle = '#fff5d7'
  ink.font = '600 20px Arial, sans-serif'
  ink.fillText('Malera POS', 42, 208, 184)
  ink.fillText('ChainLogic', 281, 208, 184)
  ink.fillStyle = '#ffdd7c'
  ink.font = '600 22px Arial, sans-serif'
  ink.fillText(density === 1 ? 'Tap the hand to browse projects' : 'E   Browse projects', 26, 266, 452)
  return screenMap(canvas, density)
}

function codeTexture(density: number) {
  const atlas = document.createElement('canvas')
  atlas.width = cellWidth * 2 * density
  atlas.height = cellHeight * 2 * density
  const ink = atlas.getContext('2d')!
  ink.scale(density, density)
  for (let frame = 0; frame < 4; frame++) {
    ink.save()
    ink.translate(frame % 2 * cellWidth, Math.floor(frame / 2) * cellHeight)
    ink.fillStyle = '#162126'
    ink.fillRect(0, 0, cellWidth, cellHeight)
    ink.fillStyle = '#26363a'
    ink.fillRect(0, 0, cellWidth, 42)
    ink.fillStyle = '#1d2b31'
    ink.fillRect(19, 12, 175, 28)
    ink.fillStyle = '#7c9fa2'
    ink.fillRect(19, 40, 175, 2)
    ink.fillStyle = paper
    ink.font = '600 18px monospace'
    ink.fillText('district-view.ts', 30, 32)
    ink.font = '17px monospace'
    ink.fillStyle = '#b5c2b8'
    ink.fillText('TypeScript', 385, 32)
    ink.fillStyle = '#19282c'
    ink.fillRect(0, 42, 49, 212)
    const typed = ['draw', 'draw(route', 'draw(route.points', 'draw(route.points);'][frame]
    const lines: [string, string][][] = [
      [['const', blue], [' district = ', paper], ['buildDistrict', ochre], ['();', paper]],
      [['const', blue], [' route = district.', paper], ['route', ochre], ['({', paper]],
      [['  from: ', paper], ["'atelier'", green], [',', paper]],
      [['  to: ', paper], ["'malera-pos'", green], [',', paper]],
      [['});', paper]],
      [['camera.', paper], ['follow', ochre], ['(explorer);', paper]],
      [[typed, frame > 0 ? paper : ochre]],
    ]
    ink.fillStyle = '#22343a'
    ink.fillRect(49, 217, cellWidth - 49, 26)
    lines.forEach((tokens, line) => {
      const y = 76 + line * 26
      ink.fillStyle = '#92a3a4'
      ink.fillText(String(line + 1).padStart(2, ' '), 17, y)
      let x = 62
      for (const [token, color] of tokens) {
        ink.fillStyle = color
        ink.fillText(token, x, y)
        x += ink.measureText(token).width
      }
      if (line === 6) {
        ink.fillStyle = '#e6c29b'
        ink.fillRect(x + 2, y - 14, 2, 17)
      }
    })
    ink.fillStyle = '#354848'
    ink.fillRect(0, 253, cellWidth, 35)
    ink.font = '16px monospace'
    ink.fillStyle = paper
    ink.fillText('Illustrative workspace', 25, 276)
    ink.fillText(`Ln 7  Col ${typed.length + 1}`, 360, 276)
    ink.restore()
  }
  return screenMap(atlas, density)
}

function buildChair() {
  const chair = new T.Group()
  const batches = new Map<'fabric' | 'trim', T.BufferGeometry[]>()
  function piece(kind: 'fabric' | 'trim', geometry: T.BufferGeometry, color: string,
    x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    const tint = new T.Color(color)
    const vertices = geometry.getAttribute('position').count
    const colors = new Float32Array(vertices * 3)
    for (let i = 0; i < vertices; i++) tint.toArray(colors, i * 3)
    geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
    geometry.rotateX(rx).rotateZ(rz).rotateY(ry).translate(x, y, z)
    const bucket = batches.get(kind) ?? []
    bucket.push(geometry.index ? geometry.toNonIndexed() : geometry)
    if (geometry.index) geometry.dispose()
    batches.set(kind, bucket)
  }
  const cushioned = (w: number, h: number, d: number, r: number) => new RoundedBoxGeometry(w, h, d, 2, r)
  piece('fabric', cushioned(.51, .105, .49, .046), '#3e4b4d', 0, .4625, -.018)
  piece('fabric', cushioned(.457, .578, .094, .045), '#475657', 0, .820, .219, .15)
  piece('trim', cushioned(.48, .039, .46, .015), '#222a2d', 0, .405, -.015)
  piece('trim', cushioned(.06, .34, .064, .018), '#394043', 0, .524, .241, .15)
  piece('trim', new T.CylinderGeometry(.027, .035, .299, 12), '#535c5d', 0, .237, 0)
  piece('trim', new T.CylinderGeometry(.054, .054, .051, 12), '#293438', 0, .114, 0)
  for (let n = 0; n < 5; n++) {
    const angle = n * Math.PI * 2 / 5
    const x = Math.sin(angle), z = Math.cos(angle)
    piece('trim', cushioned(.052, .040, .253, .014), '#374247', x * .139, .092, z * .139, -.09, angle)
    piece('trim', new T.CylinderGeometry(.033, .033, .047, 10), '#24282a', x * .264, .055, z * .264,
      0, angle, Math.PI / 2)
  }

  for (const [kind, parts] of batches) {
    const geometry = mergeGeometries(parts)!
    for (const part of parts) part.dispose()
    const material = new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: kind === 'fabric' ? .92 : .58,
      metalness: kind === 'fabric' ? 0 : .16,
    })
    const mesh = new T.Mesh(geometry, material)
    mesh.receiveShadow = true
    chair.add(mesh)
  }
  return chair
}

export function createWorkspaceProps(scene: T.Group, point: (u: number, y: number, v: number) => T.Vector3,
  yaw: number, deskZ: number, screenTurn: number) {
  const actorProps = new T.Group()
  actorProps.name = workspaceName
  scene.add(actorProps)
  const density = matchMedia('(pointer: coarse)').matches ? 1 : 2
  const deskMap = projectTexture(density)
  let editorMap: T.CanvasTexture | undefined
  const screenMaterial = new T.MeshBasicMaterial({ map: deskMap, toneMapped: false })
  const screen = new T.Mesh(new T.PlaneGeometry(.932, .524), screenMaterial)
  const screenFace = .037
  screen.position.copy(point(-.34 + Math.sin(screenTurn) * screenFace, 1.27,
    deskZ - .18 + Math.cos(screenTurn) * screenFace))
  screen.rotation.y = yaw + screenTurn
  actorProps.add(screen)
  const chair = buildChair()
  chair.name = 'Workspace chair'
  actorProps.add(chair)

  const seated = point(-.24, 0, -.77), parked = point(-.60, 0, -.47)
  let lastFrame = projectDeskScreen, lastProgress = -1
  const workspace: Workspace = {
    update(frame, chairProgress) {
      const index = Math.max(projectDeskScreen, Math.min(3, Math.floor(frame)))
      if (index !== lastFrame) {
        if (index === projectDeskScreen) screenMaterial.map = deskMap
        else {
          const map = editorMap ??= codeTexture(density)
          map.repeat.set((cellWidth - edge * 2) / (cellWidth * 2), (cellHeight - edge * 2) / (cellHeight * 2))
          map.offset.set((index % 2 * cellWidth + edge) / (cellWidth * 2),
            1 - ((Math.floor(index / 2) + 1) * cellHeight - edge) / (cellHeight * 2))
          screenMaterial.map = map
        }
        lastFrame = index
      }
      if (chairProgress !== lastProgress) {
        const progress = Math.max(0, Math.min(1, chairProgress))
        chair.position.lerpVectors(seated, parked, progress)
        chair.rotation.y = yaw - .40 * progress
        // The district freezes world matrices after setup. Commit the rolling prop explicitly.
        chair.updateMatrix()
        chair.matrixWorld.multiplyMatrices(actorProps.matrixWorld, chair.matrix)
        for (const part of chair.children) part.matrixWorld.multiplyMatrices(chair.matrixWorld, part.matrix)
        lastProgress = chairProgress
      }
    },
  }
  actorProps.userData.workspace = workspace
  workspace.update(projectDeskScreen, 1)
  return {
    dispose() {
      deskMap.dispose()
      editorMap?.dispose()
      screen.geometry.dispose()
      screenMaterial.dispose()
      for (const object of chair.children) {
        const mesh = object as T.Mesh<T.BufferGeometry, T.Material>
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    },
  }
}
