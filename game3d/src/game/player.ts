import * as T from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js'
import { lightAvatar } from './avatar-light'
import { groundAt } from './level'
import { FootPlacement } from './foot-placement'
import { IntroPose, type IntroPlayerPose } from './intro-pose'
import { FingerPose } from './finger-pose'

const names = ['Idle', 'Walk', 'Run', 'Takeoff', 'Fall', 'Land'] as const
type ActionName = (typeof names)[number]
type Actions = Record<ActionName, T.AnimationAction>
const url = '/avatar/district-explorer.glb?v=a1b5e3a8b0b8'
const compactURL = '/avatar/district-explorer-mobile.glb?v=8942793da1e5'
let template: GLTF | undefined
let loading: Promise<void> | undefined
let instances = 0
let requested = 0

function cloneAvatar(source: T.Object3D) {
  const model = cloneSkinned(source)
  const original: T.Skeleton[] = []
  source.traverse(node => {
    if (node instanceof T.SkinnedMesh) original.push(node.skeleton)
  })
  const copied = new Map<T.Skeleton, T.Skeleton>()
  let index = 0
  model.traverse(node => {
    if (!(node instanceof T.SkinnedMesh)) return
    // The clothing, skin and hair use the same GLB skin. Their bind matrices
    // stay on the meshes while one GPU bone texture serves that shared pose.
    const sourceSkeleton = original[index++]
    const skeleton = copied.get(sourceSkeleton)
    if (skeleton) node.skeleton = skeleton
    else copied.set(sourceSkeleton, node.skeleton)
  })
  return {model, skeletons: [...copied.values()]}
}

function disposeTemplate() {
  if (!template || instances) return
  const meshes = new Set<T.BufferGeometry>()
  const materials = new Set<T.Material>()
  const maps = new Set<T.Texture>()
  const skeletons = new Set<T.Skeleton>()
  template.scene.traverse((item) => {
    if (item instanceof T.Mesh) {
      meshes.add(item.geometry)
      for (const m of Array.isArray(item.material)
        ? item.material
        : [item.material])
        materials.add(m)
    }
    if (item instanceof T.SkinnedMesh) skeletons.add(item.skeleton)
  })
  skeletons.forEach(skeleton => skeleton.dispose())
  for (const m of materials) {
    for (const v of Object.values(m)) if (v instanceof T.Texture) maps.add(v)
    m.dispose()
  }
  meshes.forEach((g) => g.dispose())
  maps.forEach((map) => {
    map.dispose()
    if (
      typeof ImageBitmap !== 'undefined' &&
      map.source.data instanceof ImageBitmap
    )
      map.source.data.close()
  })
  template = undefined
  loading = undefined
}

function footShadow() {
  const geometry = new T.PlaneGeometry(1, 1)
  const opacity = new T.InstancedBufferAttribute(new Float32Array(2), 1).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('contactOpacity', opacity)
  const material = new T.ShaderMaterial({
    vertexShader: `
      attribute float contactOpacity;
      varying vec2 vSole;
      varying float vContact;
      void main() {
        vSole = 2.0 * uv - 1.0;
        vContact = contactOpacity;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vSole;
      varying float vContact;
      void main() {
        float edge = max(0.0, 1.0 - dot(vSole, vSole));
        gl_FragColor = vec4(0.017, 0.015, 0.014, vContact * edge * edge);
        #include <colorspace_fragment>
      }`,
    transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2,
  })
  const mesh = new T.InstancedMesh(geometry, material, 2)
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.frustumCulled = false
  mesh.name = 'Boot contact'
  return { mesh, opacity }
}

/** A metre-scale skinned visitor. Gameplay owns translation; the GLB supplies only local poses. */
export class Player {
  static preload(compact = false, progress?: (fraction: number) => void): Promise<void> {
    requested++
    if (template) {
      progress?.(1)
      return Promise.resolve()
    }
    if (!loading) {
      const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
      const bytes = new T.FileLoader().setResponseType('arraybuffer')
      const fetch = (source: string) => bytes.loadAsync(source, (e) => {
        if (e.lengthComputable && e.total)
          progress?.(Math.min(0.95, e.loaded / e.total))
      })
      const avatar = compact ? fetch(compactURL).catch(() => fetch(url)) : fetch(url)
      loading = avatar
        .then((buffer) => {
          performance.mark('origin:avatar-bytes-ready')
          return loader.parseAsync(buffer as ArrayBuffer, '/avatar/')
        })
        .then((gltf) => {
          performance.mark('origin:avatar-gltf-parsed')
          performance.measure('origin:avatar-decode', 'origin:avatar-bytes-ready', 'origin:avatar-gltf-parsed')
          // The baked roughness maps describe cloth, leather, skin and hair.
          // All are dielectrics. Control reflections independently of the
          // sculpted character's complexion and fabric colours.
          gltf.scene.traverse((node) => {
            if (!(node instanceof T.Mesh)) return
            for (const material of Array.isArray(node.material) ? node.material : [node.material]) {
              if (!(material instanceof T.MeshStandardMaterial)) continue
              lightAvatar(material)
              material.metalness = 0
              if (material.name === 'Anatomical character skin') {
                material.envMapIntensity = .72
                material.roughness = .86
                material.normalScale.setScalar(.58)
              } else if (material.name === 'Short side part') {
                material.envMapIntensity = .57
                material.roughness = .87
                material.alphaToCoverage = true
              } else {
                material.envMapIntensity = .72
                material.normalScale.setScalar(.30)
              }
            }
          })
          template = gltf
          for (const name of names) {
            if (!gltf.animations.some((a) => a.name === name)) {
              disposeTemplate()
              throw new Error('Missing avatar motion: ' + name)
            }
          }
          progress?.(1)
        })
        .catch((error) => {
          loading = undefined
          throw error
        })
    }
    return loading
  }

  static releasePreload() {
    if (instances) return
    const ticket = ++requested
    if (template) disposeTemplate()
    else if (loading) {
      // A second essential asset may fail while the avatar is still decoding.
      // A later game start takes ownership of the same pending request.
      void loading.then(() => {
        if (requested === ticket && !instances) disposeTemplate()
      }, () => {})
    }
  }

  static readonly bodyLayer = 1
  readonly root = new T.Group()
  private model: T.Object3D
  private skeletons: T.Skeleton[]
  private mixer: T.AnimationMixer
  private actions: Actions
  private shadow = footShadow()
  private feet: { heel: T.Object3D; toe: T.Object3D }[]
  private footPlacement: FootPlacement
  private readonly fingers: FingerPose
  private readonly expression?: T.Mesh
  private intro?: IntroPose
  private readonly heel = new T.Vector3()
  private readonly toe = new T.Vector3()
  private readonly across = new T.Vector3()
  private readonly along = new T.Vector3()
  private readonly normal = new T.Vector3()
  private readonly imprint = new T.Matrix4()
  private readonly worldToRoot = new T.Matrix4()
  private bank = 0
  private turnSense = 1
  private phase = 0
  private hasPosition = false
  private idleTime = 0
  private airTime = 0
  private landTime = Infinity
  private disposed = false
  private readonly weights: Record<ActionName, number> = {
    Idle: 1,
    Walk: 0,
    Run: 0,
    Takeoff: 0,
    Fall: 0,
    Land: 0,
  }

  constructor(scene: T.Scene) {
    if (!template)
      throw new Error('Load the district avatar before creating the player.')
    instances++
    this.root.name = 'District explorer'
    this.root.userData.dynamicShadow = true
    const {model, skeletons} = cloneAvatar(template.scene)
    this.model = model
    this.skeletons = skeletons
    this.model.rotation.y = Math.PI
    let expression: T.Mesh | undefined
    this.model.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.layers.set(Player.bodyLayer)
        o.castShadow = true
        o.receiveShadow = true
        if (o.morphTargetDictionary?.Blink !== undefined && o.morphTargetDictionary.Smile !== undefined) expression = o
      }
    })
    this.expression = expression
    this.shadow.mesh.layers.set(Player.bodyLayer)
    this.root.add(this.model, this.shadow.mesh)
    scene.add(this.root)
    this.feet = ['Left', 'Right'].map((side) => ({
      heel: this.model.getObjectByName(side + 'Foot')!,
      toe: this.model.getObjectByName(side + 'ToeBase')!,
    }))
    this.footPlacement = new FootPlacement(this.root, this.feet)
    this.fingers = new FingerPose(this.model)
    this.fingers.locomotion(0)
    this.mixer = new T.AnimationMixer(this.model)
    this.actions = Object.fromEntries(
      names.map((name) => {
        const clip = template!.animations.find((clip) => clip.name === name)!
        const action = this.mixer.clipAction(clip).play()
        action.paused = true
        action.setEffectiveWeight(this.weights[name])
        return [name, action]
      }),
    ) as Actions
    this.mixer.update(0)
  }

  setQuality(level: string) {
    const anisotropy =
      level === 'ultra' ? 8 : level === 'high' ? 4 : level === 'low' ? 1 : 2
    this.model.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) {
        for (const tex of [mat.map, mat.normalMap, mat.roughnessMap]) {
          if (tex && tex.anisotropy !== anisotropy) {
            tex.anisotropy = anisotropy
            tex.needsUpdate = true
          }
        }
      }
    })
  }

  face(heading: number) {
    this.intro?.restore()
    this.footPlacement.restore(true)
    this.root.rotation.y = heading
    this.bank = this.model.rotation.z = 0
    this.turnSense = 1
    this.airTime = 0
    this.landTime = Infinity
    this.phase = this.idleTime = 0
    this.hasPosition = false
    for (const name of names) {
      this.weights[name] = name === 'Idle' ? 1 : 0
      this.actions[name].time = 0
      this.actions[name].setEffectiveWeight(this.weights[name])
    }
    this.root.userData.locomotion = 'Idle'
    this.mixer.update(0)
    this.fingers.locomotion(0)
    this.setExpression(0, 0)
  }

  introPose(pose: IntroPlayerPose) {
    if (this.intro?.active) this.intro.restore()
    else this.face(pose.heading)
    this.root.position.set(pose.x, pose.y, pose.z)
    this.root.rotation.y = pose.heading
    this.hasPosition = true
    this.idleTime = pose.time * .32
    this.actions.Idle.time = this.idleTime % this.actions.Idle.getClip().duration
    this.mixer.update(0)
    this.intro ??= new IntroPose(this.root, this.model)
    this.intro.apply(pose)
    this.fingers.seated(pose.time, pose.greeting, pose.stand)
    this.setExpression(pose.time, pose.greeting * (1 - T.MathUtils.smoothstep(pose.stand, .15, .69)), true)
    this.root.userData.locomotion = pose.stand >= 1 ? 'Idle' : pose.stand > 0 ? 'Standing' : pose.greeting > .15 ? 'Greeting' : 'Working'
    this.updateContacts(pose.y, true)
  }

  update(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    grounded: boolean,
    delta: number,
    reduced: boolean,
    floor: number,
    verticalVelocity = 0,
  ) {
    this.intro?.restore()
    const dt = T.MathUtils.clamp(delta, 0, 0.25)
    const speed = Math.hypot(vx, vz)
    const travel = this.hasPosition && dt > 0
      ? Math.hypot(x - this.root.position.x, z - this.root.position.z)
      : 0
    this.root.position.set(x, y, z)
    this.hasPosition = true
    let turnRate = 0
    let strideAlignment = 1
    if (speed > 0.065) {
      const h = Math.atan2(-vx, -vz)
      let turn = Math.atan2(
        Math.sin(h - this.root.rotation.y),
        Math.cos(h - this.root.rotation.y),
      )
      // A 180° reversal has two equally short paths. Keep the previous
      // turning sense across that seam and limit the pivot to a human cadence.
      if (Math.abs(turn) > Math.PI - 0.07) turn = this.turnSense * Math.abs(turn)
      if (Math.abs(turn) > 0.015) this.turnSense = Math.sign(turn)
      const pivot = grounded ? T.MathUtils.smoothstep(Math.abs(turn), 1.05, 2.25) : 0
      const step = Math.min(Math.abs(turn) * (1 - Math.exp(-dt * (15 + 5 * pivot))), dt * (7.5 + 5.2 * pivot))
      this.root.rotation.y += Math.sign(turn) * step
      turnRate = dt > 0 ? Math.sign(turn) * step / dt : 0
      // A rapid change of direction needs shorter footing until the stance
      // meets the solved motion. Don't play a full forward sprint across it.
      if (grounded) strideAlignment = T.MathUtils.smoothstep(Math.cos(turn - Math.sign(turn) * step), -.5, .63)
    }
    const lean = grounded && !reduced ? T.MathUtils.clamp(turnRate * speed * .012, -.085, .085) : 0
    this.bank = T.MathUtils.damp(this.bank, lean, 10, dt)
    this.model.rotation.z = this.bank
    if (grounded) {
      if (this.airTime > 0.085) this.landTime = 0
      this.airTime = 0
    } else {
      this.airTime += dt
      this.landTime = Infinity
    }
    const walkRun = T.MathUtils.smoothstep(speed, 2.12, 4.6) * strideAlignment
    const moving = T.MathUtils.smoothstep(speed, 0.038, 0.58) * (.34 + .66 * strideAlignment)
    const walkDuration = this.actions.Walk.getClip().duration
    const runDuration = this.actions.Run.getClip().duration
    // A blended pose interpolates distance covered per cycle. Averaging the
    // rates would advance the supports too quickly at the intermediate speeds.
    const stride = T.MathUtils.lerp(1.4202 * walkDuration, 5.0445 * runDuration, walkRun)
    if (grounded) this.phase = (this.phase + travel * (.52 + .48 * strideAlignment) / stride) % 1
    this.idleTime += reduced ? 0 : dt
    const landingDuration = this.actions.Land.getClip().duration
    const landing =
      this.landTime < landingDuration
        ? 1 -
          T.MathUtils.smoothstep(
            this.landTime,
            landingDuration * 0.44,
            landingDuration,
          )
        : 0
    const offGround =
      !grounded && (this.airTime > 0.048 || verticalVelocity > 0.28)
    const takeoff =
      offGround && verticalVelocity > 0.18
        ? 1 - T.MathUtils.smoothstep(this.airTime, 0.115, 0.23)
        : 0
    const groundMix = offGround ? 0 : 1 - landing
    const target: Record<ActionName, number> = {
      Idle: groundMix * (1 - moving),
      Walk: groundMix * moving * (1 - walkRun),
      Run: groundMix * moving * walkRun,
      Takeoff: takeoff,
      Fall: offGround ? 1 - takeoff : 0,
      Land: offGround ? 0 : landing,
    }
    this.actions.Idle.time =
      this.idleTime % this.actions.Idle.getClip().duration
    this.actions.Walk.time = this.phase * walkDuration
    // Line up the heel strikes in the two in-place clips before fading.
    this.actions.Run.time = ((this.phase + .95) % 1) * runDuration
    this.actions.Takeoff.time = Math.min(
      this.airTime,
      this.actions.Takeoff.getClip().duration - 0.0001,
    )
    this.actions.Fall.time = this.airTime % this.actions.Fall.getClip().duration
    this.actions.Land.time = Math.min(this.landTime, landingDuration - 0.0001)
    const alpha = 1 - Math.exp(-dt * (landing || offGround ? 25 : 15))
    let state: ActionName = 'Idle'
    for (const name of names) {
      this.weights[name] = T.MathUtils.lerp(
        this.weights[name],
        target[name],
        alpha,
      )
      this.actions[name].setEffectiveWeight(this.weights[name])
      if (this.weights[name] > this.weights[state]) state = name
    }
    this.root.userData.locomotion = state
    this.footPlacement.restore()
    this.mixer.update(0)
    this.fingers.locomotion(
      walkRun * this.weights.Run + .23 * (this.weights.Takeoff + this.weights.Fall),
      this.phase,
      moving * (1 - this.weights.Takeoff - this.weights.Fall),
    )
    this.setExpression(reduced ? 0 : this.idleTime, 0)
    const strike = this.footPlacement.update(dt, grounded, floor, verticalVelocity, speed)
    if (grounded) this.landTime += dt
    this.updateContacts(floor, grounded, this.footPlacement.poseReady)
    return strike
  }

  private setExpression(time: number, greeting: number, intro = false) {
    const face = this.expression
    const weights = face?.morphTargetInfluences
    const targets = face?.morphTargetDictionary
    if (!weights || !targets) return
    // Blink on the same authored clock as the wave. Use a slower opening so
    // the lids finish their movement even if a frame lands near peak closure.
    const cycle = time % 19.4
    const phase = intro
      ? Math.min(Math.abs(time - 9.81), Math.abs(time - 12.69), Math.abs(time - 14.61))
      : Math.min(Math.abs(cycle - 2.85), Math.abs(cycle - 6.81), Math.abs(cycle - 12.03), Math.abs(cycle - 16.42))
    weights[targets.Blink] = 1 - T.MathUtils.smoothstep(phase, .018, .112)
    weights[targets.Smile] = .52 * greeting
  }

  private updateContacts(floor: number, grounded: boolean, poseReady = false) {
    const { mesh, opacity } = this.shadow
    const bodyY = this.root.position.y
    mesh.visible = floor > -0.6 && (grounded || bodyY - floor < 1.5)
    if (!mesh.visible) return
    if (!poseReady) this.root.updateWorldMatrix(true, false)
    this.worldToRoot.copy(this.root.matrixWorld).invert()
    for (let i = 0; i < this.feet.length; i++) {
      const foot = this.feet[i]
      if (!poseReady) foot.toe.updateWorldMatrix(true, false)
      this.heel.setFromMatrixPosition(foot.heel.matrixWorld)
      this.toe.setFromMatrixPosition(foot.toe.matrixWorld)
      const x = T.MathUtils.lerp(this.heel.x, this.toe.x, 0.55)
      const z = T.MathUtils.lerp(this.heel.z, this.toe.z, 0.55)
      const surface = groundAt(x, z)
      // Clamp the normal over a tread edge so the contact decal stays shallow.
      const grade = T.MathUtils.clamp((groundAt(x, z + 0.07) - groundAt(x, z - 0.07)) / 0.14, -0.28, 0.28)
      this.normal.set(0, 1, -grade).normalize()
      this.along.subVectors(this.toe, this.heel).projectOnPlane(this.normal).normalize()
      this.across.crossVectors(this.along, this.normal)
      const clearance = Math.max(0, Math.min(this.heel.y - 0.065, this.toe.y - 0.027) - surface)
      const spread = 1 + Math.min(0.36, clearance * 0.51)
      this.imprint.makeBasis(this.across.multiplyScalar(0.27 * spread), this.along.multiplyScalar(0.43 * spread), this.normal)
      this.imprint.setPosition(x, surface + 0.008, z)
      mesh.setMatrixAt(i, this.imprint.premultiply(this.worldToRoot))
      opacity.setX(i, 0.46 * Math.exp(-clearance * 4.4))
    }
    mesh.instanceMatrix.needsUpdate = opacity.needsUpdate = true
  }

  dispose() {
    if (this.disposed) return
    this.disposed = true
    this.mixer.stopAllAction()
    this.mixer.uncacheRoot(this.model)
    this.skeletons.forEach(skeleton => skeleton.dispose())
    this.root.removeFromParent()
    this.shadow.mesh.removeFromParent()
    this.shadow.mesh.dispose()
    this.shadow.mesh.material.dispose()
    this.shadow.mesh.geometry.dispose()
    instances--
    disposeTemplate()
  }
}
