import { buildingByProject } from './exhibits'
/** Locally synthesized sound. The audio device is opened only by the visitor's sound switch. */
import { canal, venues } from './level'
const studio=venues.find(v=>v.id==='atelier')!
function studioFloor(x:number,z:number){
  const dx=x-studio.x,dz=z-studio.z,c=Math.cos(studio.yaw),s=Math.sin(studio.yaw)
  const localZ=dx*s+dz*c
  return Math.abs(dx*c-dz*s)<3.32 && localZ<-.15 && localZ>-4.9
}
export class DistrictSound {
  private water?: GainNode
  private waterPan?: StereoPannerNode
  private river?: AudioBufferSourceNode
  private footTexture?: AudioBuffer
  private waterLevel=-1
  restorePreference() {
    try { if(localStorage.getItem('origin-sound')==='on' && !this.enabled) void this.toggle().catch(()=>{}) } catch {}
  }
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  enabled = false
  private busy = false
  async toggle() {
    if (this.busy) return this.enabled
    this.busy = true
    try {
      if (!this.ctx) {
        this.ctx = new AudioContext()
        this.master = this.ctx.createGain()
        this.master.gain.value = 0.16
        this.master.connect(this.ctx.destination)
        const ctx=this.ctx,source=ctx.createBufferSource(),filter=ctx.createBiquadFilter()
        const buffer=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate),samples=buffer.getChannelData(0)
        let previous=0
        for(let i=0;i<samples.length;i++){
          previous=(previous+.06*(Math.random()*2-1))/1.06
          samples[i]=previous*(.79+.21*Math.sin(2*Math.PI*i/samples.length))
        }
        source.buffer=buffer
        source.loop=true
        filter.type='bandpass'
        filter.frequency.value=1100
        filter.Q.value=.65
        this.water=ctx.createGain()
        this.waterPan=ctx.createStereoPanner()
        this.water.gain.value=0
        source.connect(filter).connect(this.water).connect(this.waterPan).connect(this.master)
        source.start()
        this.river=source
        this.footTexture = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
        const grain = this.footTexture.getChannelData(0)
        for (let i = 0; i < grain.length; i++) grain[i] = Math.random() * 2 - 1
      }
      if (this.enabled) {
        await this.ctx.suspend()
        this.enabled = false
      } else {
        await this.ctx.resume()
        this.enabled = true
        this.signal('welcome')
      }
      try { localStorage.setItem('origin-sound',this.enabled?'on':'off') } catch {}
      return this.enabled
    } finally {
      this.busy = false
    }
  }
  private note(
    freq: number,
    start: number,
    duration: number,
    loudness: number,
    wave: OscillatorType = 'sine',
  ) {
    const ctx = this.ctx
    if (!this.enabled || !ctx || !this.master || ctx.state !== 'running') return
    const sound = ctx.createOscillator(),
      env = ctx.createGain(),
      t = ctx.currentTime + start
    sound.type = wave
    sound.frequency.setValueAtTime(freq, t)
    env.gain.setValueAtTime(0.0001, t)
    env.gain.exponentialRampToValueAtTime(loudness, t + 0.019)
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    sound.connect(env)
    env.connect(this.master)
    sound.start(t)
    sound.stop(t + duration + 0.012)
    sound.onended = () => {
      sound.disconnect()
      env.disconnect()
    }
  }
  position(x:number,z:number,open:boolean,yaw=0){
    if(!this.ctx || !this.water || !this.enabled)return
    const fromCanal = z - (canal.south + canal.north) / 2
    const distance = Math.abs(fromCanal)
    const level=!open || document.hidden?0:Math.max(0,1-distance/8)*(studioFloor(x,z)?.12:.76)
    if (this.waterPan && level > 0)
      this.waterPan.pan.setTargetAtTime(Math.sin(yaw) * Math.tanh(fromCanal) * .68, this.ctx.currentTime, .18)
    if(Math.abs(level-this.waterLevel)<.012)return
    this.waterLevel=level
    this.water.gain.setTargetAtTime(level,this.ctx.currentTime,.25)
  }
  step(running: boolean,x:number,z:number) {
    const ctx = this.ctx
    if (!this.enabled || !ctx || !this.master || !this.footTexture || ctx.state !== 'running') return
    const timber=studioFloor(x,z)
    const tread = ctx.createBufferSource(), surface = ctx.createBiquadFilter(), volume = ctx.createGain()
    const t = ctx.currentTime, duration = timber ? .075 : .092
    tread.buffer = this.footTexture
    surface.type = 'bandpass'
    surface.frequency.value = (timber ? 470 : 1220) * (.84 + Math.random() * .32)
    surface.Q.value = timber ? .72 : .47
    volume.gain.setValueAtTime(.0001, t)
    volume.gain.exponentialRampToValueAtTime(running ? .20 : .14, t + .008)
    volume.gain.exponentialRampToValueAtTime(.0001, t + duration)
    tread.connect(surface).connect(volume).connect(this.master)
    tread.start(t, Math.random() * .84, duration + .008)
    tread.onended = () => { tread.disconnect(); surface.disconnect(); volume.disconnect() }
    this.note((timber ? 131 : 64) + Math.random() * 15, 0, duration, .054)
  }
  signal(id: string) {
    const notes: Record<string, number[]> = {
      'service-hall': [261.63, 392, 523.25],
      'client-studios': [329.63, 440, 659.25],
      'design-house': [293.66, 369.99, 440],
      'gallery-court': [440, 587.33],
      'digital-pavilion': [392, 523.25],
      atelier: [349.23, 440, 523.25],
      welcome: [293.66, 440],
    }
    ;(notes[buildingByProject.get(id)?.icon ?? id] ?? notes.welcome).forEach((n, i) =>
      this.note(n, i * 0.085, 0.68, 0.22),
    )
  }
  dispose() {
    this.river?.stop()
    void this.ctx?.close()
  }
}
