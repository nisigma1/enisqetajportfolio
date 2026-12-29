import { existsSync } from 'node:fs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { writeFileSync } from 'node:fs'

const buildings=[
 ['nisigma-onchain',-22.5,-26.5,6.2,5,0,0],
 ['albion-selmanaj',-16,-26.6,5.8,5.2,0,1],
 ['duo-bar',-9.5,-26.85,5.6,5.7,0,2],
 ['besastore',-4,-26.6,4.4,5.2,0,3],
 ['besiana-photography',1.5,-26.45,5.4,4.9,0,4],
 ['leonita-bajrami',7.5,-26.25,5.9,4.5,0,5],
 ['gramoz-shala',14.5,-26.55,6.6,5.1,0,6],
 ['alvento',21,-26.2,4.5,4.4,0,7],
  [[20.1,-19.5],[1.4,-19.5],[1.4,-10.3],[-18.8,-10.3]],
 ['chainlogic',-21.5,-15.05,6.1,5.1,0,8],
 [[-18.8,-10.3],[1.4,-10.3],[1.4,.9],[1.4,6.6],[13,6.6],[14,2.6],[16.5,2.6]],
 ['hixhame-tina',22.2,1,5.8,4.4,-Math.PI/2,13],
 [[16.2,3],[16.2,10.2]],
 ['la-sicilia',22.05,11.5,6.9,4.1,-Math.PI/2,14],
 [[16.2,10.5],[16.2,7.1],[11,6.6],[1.4,6.6],[-8,6.6],[-16.0,6.6],[-16.7,10.0]],
 ['malera-pos',-22.4,11.5,6.8,4.8,Math.PI/2,10],
 [[-16.5,10.0],[-16.5,3.0]],
 ['barber-brothers',-22.4,1,6.7,4.8,Math.PI/2,9]
]
const target = process.argv[2] ?? 'http://127.0.0.1:4173'
const output = process.argv[3] ?? 'route-benchmark.json'
const edge = 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const executablePath = process.env.BENCH_BROWSER ?? (existsSync(edge) ? edge : undefined)
const browser=await chromium.launch({executablePath,args:['--enable-webgl','--ignore-gpu-blocklist','--disable-gpu-watchdog','--enable-webgl-developer-extensions']})
const url=new URL('/explore-3d/#/district/nisigma-onchain', target).href
try{
 const page=await browser.newPage({viewport:{width:1184,height:666},reducedMotion:'no-preference'})
 const errors=[]
 page.on('pageerror', error => errors.push(error.message))
 page.on('console', message => {
   if (message.type() === 'error') errors.push(message.text().slice(0, 200))
 })
 page.on('response', response => {
   if (response.status() >= 400) errors.push(response.status() + ' ' + response.url())
 })
 await page.addInitScript(()=>{
   localStorage.setItem('origin-graphics',JSON.stringify({profile:2,quality:'ultra',resolution:'4k'}))
   const discard=WebGL2RenderingContext.prototype.invalidateFramebuffer
   window.drawTimes=[]
   window.drawZones=[]
   window.timings=[]
   const proto=WebGL2RenderingContext.prototype
   const clear=proto.clear, bind=proto.bindFramebuffer
   let bound=null, active, ext, start, queue=[]
   proto.bindFramebuffer=function(target,fbo){
     if(target!==this.READ_FRAMEBUFFER) bound=fbo
     return bind.call(this,target,fbo)
   }
   proto.clear=function(bits){
     if(!bound && !active && this.canvas.closest('#stage') && window.drawTimes.length%8===0){
       ext??=this.getExtension('EXT_disjoint_timer_query_webgl2')
       if(ext){
         if(this.getParameter(ext.GPU_DISJOINT_EXT)){queue.forEach(v=>this.deleteQuery(v.q));queue=[]}
         while(queue.length && this.getQueryParameter(queue[0].q,this.QUERY_RESULT_AVAILABLE)){
           const {q,cpu,zone}=queue.shift()
           window.timings.push([zone,cpu,this.getQueryParameter(q,this.QUERY_RESULT)/1e6])
           this.deleteQuery(q)
         }
         active=this.createQuery()
         this.beginQuery(ext.TIME_ELAPSED_EXT,active)
         start=performance.now()
       }
     }
     return clear.call(this,bits)
   }
   WebGL2RenderingContext.prototype.invalidateFramebuffer=function(...args){
     if(this.canvas.closest('#stage') && args[1]?.[0]===this.DEPTH) {
       window.drawTimes.push(performance.now())
       window.drawZones.push(window.zone??'start')
       if(active){this.endQuery(ext.TIME_ELAPSED_EXT);queue.push({q:active,cpu:performance.now()-start,zone:window.zone??'start'});active=null}
     }
     return discard.apply(this,args)
   }
 })
 const stage=page.locator('#stage')
 const active=page.locator('#stage[data-renderer=webgl][data-view=walk][data-paused=false]')
 await page.goto(url,{waitUntil:'domcontentloaded', timeout:120000})
 await active.waitFor({timeout:105000})
 await page.reload({waitUntil:'domcontentloaded', timeout:120000})
 await active.waitFor({timeout:105000})
 const warmControlsMs = await page.evaluate(() => performance.getEntriesByName('origin:controls-ready').at(-1)?.startTime)
 assert.ok(Number.isFinite(warmControlsMs), 'No warm control-ready mark')
 await stage.focus()
 const sample=()=>stage.evaluate(s=>[+s.dataset.x,+s.dataset.z,+s.dataset.yaw,+s.dataset.cameraDistance])
 const raster=()=>stage.evaluate(s=>{const gl=s.querySelector('canvas').getContext('webgl2');return [gl.drawingBufferWidth,gl.drawingBufferHeight,gl.getParameter(gl.SAMPLES),s.dataset.quality,gl.getError()]})
 assert.deepEqual(await raster(),[3840,2160,4,'ultra',0])
 const turn=async(wanted)=>{
   for(let repeat=0;repeat<5;repeat++){
     const [,,yaw]=await sample()
     const delta=Math.atan2(Math.sin(wanted-yaw),Math.cos(wanted-yaw))
     if(Math.abs(delta)<.045)return
     const drag=Math.sign(delta)*Math.min(Math.abs(delta),2.25)/.0052
     await page.mouse.move(572,343)
     await page.mouse.down()
     await page.mouse.move(572-drag,343,{steps:4})
     await page.mouse.up()
     await page.waitForTimeout(Math.abs(delta)>1?650:400)
   }
 }
 const move=async(target,radius=.27)=>{
   for(let pass=0;pass<4;pass++){
     const [x,z]=await sample()
     const distance=Math.hypot(x-target[0],z-target[1])
     if(distance<radius+.10) return
     await turn(Math.atan2(x-target[0],z-target[1]))
     if(distance>6) await page.keyboard.down('Shift')
     await page.keyboard.down('w')
     try{
       await page.waitForFunction(({target,origin,radius})=>{
         const el=document.querySelector('#stage').dataset
         const x=Number(el.x),z=Number(el.z)
         const d=Math.hypot(x-target[0],z-target[1])
         return d<=radius||((x-target[0])*(origin[0]-target[0])+(z-target[1])*(origin[1]-target[1]))<=0
       },{target,origin:[x,z],radius},{timeout:Math.max(5500,distance*850)})
     }catch{}
     await page.keyboard.up('w')
     if(distance>6) await page.keyboard.up('Shift')
     await page.waitForTimeout(180)
   }
   const current=await sample()
   if(Math.hypot(current[0]-target[0],current[1]-target[1])>radius+.13)throw Error('Unreached '+JSON.stringify({target,current}))
 }
 await page.waitForTimeout(1000)
 const startFrame = await page.evaluate(() => window.drawTimes.length)
 const results=[]
 let lastBuilding = 'start'
 for(const data of buildings){
   const connectingStreet = Array.isArray(data[0])
   await page.evaluate(z=>window.zone=z,connectingStreet?'street-after-'+lastBuilding:data[0])
   if(connectingStreet){
     for(const coordinate of data){await move(coordinate,.54);console.log('Waypoint',coordinate)}
     continue
   }
   const [id,x,z,w,d,yaw,index]=data
   const cols=Math.max(2,Math.floor(w/1.83)), door=((index%cols+.5)/cols-.5)*w
   const target=offset=>[x+Math.cos(yaw)*door+Math.sin(yaw)*(d/2+offset),z-Math.sin(yaw)*door+Math.cos(yaw)*(d/2+offset)]
   const [px,pz]=await sample()
   if(yaw===0 && id!=='nisigma-onchain' && id!=='chainlogic') {
     if(pz < -22.2) await move([px,-21.45],.35)
     await move([target(1.65)[0],-21.45],.31)
   }
   await move(target(1.57),.19)
   await turn(yaw)
   const coordinates=await sample()
   const side=(coordinates[0]-x)*Math.cos(yaw)-(coordinates[1]-z)*Math.sin(yaw)-door
   assert.ok(Math.abs(side)<.35,id+' alignment: '+JSON.stringify(coordinates))
   const walk=async(key,limit,inside)=>{
     await page.keyboard.down(key)
     try{await page.waitForFunction(({x,z,yaw,front,limit,inside})=>{
       const a=document.querySelector('#stage').dataset
       const depth=(+a.x-x)*Math.sin(yaw)+(+a.z-z)*Math.cos(yaw)-front
       return inside ? depth<limit : depth>limit
     },{x,z,yaw,front:d/2,limit,inside},{timeout:9500})}
     catch(error){throw Error(id+' '+(inside?'entry':'exit')+' at '+JSON.stringify(await sample()), { cause:error })}
     finally{await page.keyboard.up(key)}
   }
   await walk('w',-.53,true)
   assert.deepEqual(await raster(),[3840,2160,4,'ultra',0])
   await page.waitForTimeout(550)
   await walk('s',.63,false)
   const point=await sample()
   const frame=await page.evaluate(()=>window.drawTimes.length)
   console.log(id,point,frame)
   results.push({id,frame:frame-startFrame})
   lastBuilding = id
 }
 const [frames,frameZones] = await page.evaluate(start => [
   window.drawTimes.slice(start),
   window.drawZones.slice(start),
 ], startFrame)
 assert.ok(frames.length > 1, 'No frame intervals collected')
 const durations=frames.slice(1).map((t,i)=>t-frames[i])
 const sorted=durations.slice().sort((a,b)=>a-b)
 const timings=(await page.evaluate(()=>window.timings)).filter(([zone]) => zone!=='start');
 const median = values => values.length ? values.sort((a,b) => a-b)[Math.floor(values.length/2)] : null
 const intervalsByZone = new Map()
 durations.forEach((ms,i)=>{
   const name = frameZones[i+1]
   if (!intervalsByZone.has(name)) intervalsByZone.set(name, [])
   intervalsByZone.get(name).push(ms)
 })
 const zone = timings.reduce((zones, [name, cpu, gpu]) => {
   const entry = zones[name] ??= { device: [], submission: [] }
   entry.device.push(gpu)
   entry.submission.push(cpu)
   return zones
 }, {})
 const stats = {
   url, raster: await raster(), timings, buildings: results,
   fps: 1000 * durations.length / (frames.at(-1) - frames[0]),
   frames: durations.length,
   warmControlsMs,
   p95: sorted[Math.floor(sorted.length * .95)],
   p99: sorted[Math.floor(sorted.length * .99)],
   stallsOver100ms: durations.filter(ms => ms > 100).length,
   // The CPU timer covers draw submission only. GPU queries are optional.
   medianSubmissionMs: median(timings.map(t => t[1])),
   medianGpuMs: median(timings.map(t => t[2])),
   zones: Object.fromEntries(Object.entries(zone).map(([name,{ device, submission }]) => [
     name, { samples: device.length, medianGpuMs: median(device), medianSubmissionMs: median(submission) }
   ])),
   frameZones: Object.fromEntries([...intervalsByZone].map(([name,samples]) => {
     samples.sort((a,b)=>a-b)
     return [name, {
       frames: samples.length,
       p95: samples[Math.floor(samples.length*.95)],
       stallsOver100ms: samples.filter(ms=>ms>100).length,
     }]
   })),
 }
 assert.equal(results.length,13)
 assert.deepEqual(stats.raster,[3840,2160,4,'ultra',0])
 assert.deepEqual(errors,[])
 writeFileSync(output,JSON.stringify(stats,null,2))
 console.log(JSON.stringify({...stats,timings:stats.timings.length,zones:undefined,frameZones:undefined}))
}finally{await browser.close()}
