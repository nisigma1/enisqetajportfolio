import { MathUtils } from 'three'

const directions = new Set([
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
])
const commands = new Set(['Space', 'KeyE', 'KeyM', 'KeyR', 'KeyH', 'KeyV'])
const walkSpeed = 1.95
const sprintSpeed = 5.05
const stickDeadZone = 0.08
/** Shared by world picking and orbit. A tap can move a little on glass. */
export const orbitSlop = 7

export class GameInput {
  private keys = new Set<string>()
  private shiftHeld = false
  private heldJump = false
  private stickSprint = false
  private stick = { x: 0, y: 0 }
  private orbitPointer: number | null = null
  private stickPointer: number | null = null
  private lastX = 0
  private lastY = 0
  private orbiting = false
  private lookScale = 1
  private verticalScale = 1
  private enabled = true
  private scope = new AbortController()
  intent: 'idle' | 'walk' | 'run' = 'idle'
  requestedSpeed = 0
  constructor(
    private stage: HTMLElement,
    private joystick: HTMLElement,
    jumpButton: HTMLElement,
    orbit: (dx: number, dy: number) => void,
    command: (name: 'interact' | 'map' | 'home' | 'hud' | 'portrait') => void,
  ) {
    const signal = this.scope.signal
    const keyInput = (e: KeyboardEvent, down: boolean) => {
      const { code } = e
      const movement = directions.has(code)
      const shift = code === 'ShiftLeft' || code === 'ShiftRight'
      if (!down) {
        this.keys.delete(code)
        if (this.enabled && (shift || movement)) this.shiftHeld = e.shiftKey
        return
      }
      if (!this.enabled || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return
      const origin = e.target instanceof Element ? e.target : null
      if (origin?.matches('input,textarea,select,[contenteditable=true]'))
        return
      if (shift) {
        this.shiftHeld = e.shiftKey
        return
      }
      if (code === 'Space' && origin?.closest('button,a,summary')) return
      if (!movement && !commands.has(code)) return
      e.preventDefault()
      // A held key can keep repeating after a dialog, blur or touch interruption.
      if (e.repeat) return
      if (movement) {
        // A fresh direction key carries Shift's physical state even if the
        // modifier was already held when a menu or focus change cleared input.
        this.shiftHeld = e.shiftKey
        this.keys.add(code)
        return
      }
      switch (code) {
        case 'Space':
          this.heldJump = true
          break
        case 'KeyE':
          command('interact')
          break
        case 'KeyM':
          command('map')
          break
        case 'KeyR':
          command('home')
          break
        case 'KeyH':
          command('hud')
          break
        case 'KeyV':
          command('portrait')
          break
      }
    }
    window.addEventListener('keydown', (e) => keyInput(e, true), { signal })
    window.addEventListener('keyup', (e) => keyInput(e, false), { signal })
    window.addEventListener('blur', () => this.clear(), { signal })
    document.addEventListener('visibilitychange', () => this.clear(), {
      signal,
    })
    stage.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.enabled || this.orbitPointer !== null || e.button !== 0)
          return
        this.orbitPointer = e.pointerId
        this.lastX = e.clientX
        this.lastY = e.clientY
        this.orbiting = false
        const touch = e.pointerType === 'touch'
        this.lookScale = touch ? MathUtils.clamp(375 / Math.max(1, stage.clientWidth), 0.5, 1.45) : 1
        this.verticalScale = touch ? 0.8 : 1
        stage.setPointerCapture(e.pointerId)
        stage.focus({ preventScroll: true })
      },
      { signal },
    )
    stage.addEventListener(
      'pointermove',
      (e) => {
        if (!this.enabled || this.orbitPointer !== e.pointerId) return
        const dx = e.clientX - this.lastX, dy = e.clientY - this.lastY
        if (!this.orbiting) {
          if (Math.hypot(dx, dy) <= orbitSlop) return
          this.orbiting = true
          stage.classList.add('dragging')
        }
        orbit(dx * this.lookScale, dy * this.verticalScale)
        this.lastX = e.clientX
        this.lastY = e.clientY
      },
      { signal },
    )
    const endOrbit = (e: PointerEvent) => {
      if (e.pointerId !== this.orbitPointer) return
      this.orbitPointer = null
      this.orbiting = false
      stage.classList.remove('dragging')
    }
    stage.addEventListener('lostpointercapture', endOrbit, { signal })
    stage.addEventListener('pointerup', endOrbit, { signal })
    stage.addEventListener('pointercancel', endOrbit, { signal })
    let stickX = 0, stickY = 0, stickRadius = 1
    const setStick = (e: PointerEvent) => {
      const r = stickRadius
      const dx = (e.clientX - stickX) / r,
        dy = (e.clientY - stickY) / r
      const length = Math.max(1, Math.hypot(dx, dy))
      this.stick.x = dx / length
      this.stick.y = dy / length
      const throwDistance = Math.hypot(this.stick.x, this.stick.y)
      this.stickSprint = throwDistance > (this.stickSprint ? 0.79 : 0.86)
      joystick.style.setProperty('--stick-x', this.stick.x * r + 'px')
      joystick.style.setProperty('--stick-y', this.stick.y * r + 'px')
    }
    joystick.addEventListener(
      'pointerdown',
      (e) => {
        if (!this.enabled || this.stickPointer !== null) return
        e.preventDefault()
        const rect = joystick.getBoundingClientRect()
        stickX = rect.x + rect.width / 2
        stickY = rect.y + rect.height / 2
        stickRadius = Math.max(1, rect.width * .36)
        this.stickPointer = e.pointerId
        joystick.setPointerCapture(e.pointerId)
        setStick(e)
      },
      { signal },
    )
    joystick.addEventListener(
      'pointermove',
      (e) => {
        if (this.enabled && this.stickPointer === e.pointerId) setStick(e)
      },
      { signal },
    )
    const endStick = (e: PointerEvent) => {
      if (e.pointerId !== this.stickPointer) return
      this.stickPointer = null
      this.stick.x = this.stick.y = 0
      this.stickSprint = false
      joystick.style.setProperty('--stick-x', '0px')
      joystick.style.setProperty('--stick-y', '0px')
    }
    joystick.addEventListener('lostpointercapture', endStick, { signal })
    joystick.addEventListener('pointerup', endStick, { signal })
    joystick.addEventListener('pointercancel', endStick, { signal })
    jumpButton.addEventListener(
      'click',
      () => {
        if (this.enabled) {
          this.heldJump = true
          stage.focus({ preventScroll: true })
        }
      },
      { signal },
    )
  }
  clear() {
    this.keys.clear()
    this.shiftHeld = this.stickSprint = false
    this.heldJump = false
    this.intent = 'idle'
    this.requestedSpeed = 0
    if (
      this.orbitPointer !== null &&
      this.stage.hasPointerCapture(this.orbitPointer)
    )
      this.stage.releasePointerCapture(this.orbitPointer)
    if (
      this.stickPointer !== null &&
      this.joystick.hasPointerCapture(this.stickPointer)
    )
      this.joystick.releasePointerCapture(this.stickPointer)
    this.orbitPointer = this.stickPointer = null
    this.orbiting = false
    this.stick.x = this.stick.y = 0
    this.stage.classList.remove('dragging')
    this.joystick.style.setProperty('--stick-x', '0px')
    this.joystick.style.setProperty('--stick-y', '0px')
  }
  pause(value: boolean) {
    this.enabled = !value
    this.clear()
  }
  read(yaw: number) {
    const pressed = (a: string, b: string) =>
      Number(this.keys.has(a) || this.keys.has(b))
    const stickLength = Math.hypot(this.stick.x, this.stick.y)
    const stickScale = stickLength <= stickDeadZone
      ? 0
      : (stickLength - stickDeadZone) / ((1 - stickDeadZone) * stickLength)
    let x =
      pressed('KeyD', 'ArrowRight') -
      pressed('KeyA', 'ArrowLeft') +
      this.stick.x * stickScale
    let z =
      pressed('KeyS', 'ArrowDown') - pressed('KeyW', 'ArrowUp') + this.stick.y * stickScale
    const length = Math.hypot(x, z)
    const scale = Math.max(1, length)
    x /= scale
    z /= scale
    const running = this.shiftHeld || this.stickSprint
    const speed = running ? sprintSpeed : walkSpeed,
      c = Math.cos(yaw),
      s = Math.sin(yaw)
    this.intent = length === 0 ? 'idle' : running ? 'run' : 'walk'
    this.requestedSpeed = Math.min(1, length) * speed
    const jump = this.heldJump
    this.heldJump = false
    return {
      dx: MathUtils.clamp(x * c + z * s, -1, 1) * speed,
      dz: MathUtils.clamp(-x * s + z * c, -1, 1) * speed,
      jump,
    }
  }
  dispose() {
    this.clear()
    this.scope.abort()
  }
}
