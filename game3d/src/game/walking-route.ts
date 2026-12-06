import { bounds, groundAt, playerCollisionRadius, playerContactOffset, type Obstacle, type XZ } from './level'

/** A footprint grid uses the same doors, quay and furniture as the character controller. */
export function walkingRoute(from: XZ, to: XZ, obstacles: Obstacle[]): XZ[] {
  const pitch = .37, width = Math.floor((bounds.right-bounds.left)/pitch)+1
  const height = Math.floor((bounds.front-bounds.back)/pitch)+1
  const walls = new Uint8Array(width*height)
  const point = (id:number) => ({x:bounds.left+id%width*pitch,z:bounds.back+Math.floor(id/width)*pitch})
  for(let id=0;id<walls.length;id++){
    const {x,z}=point(id)
    if(groundAt(x,z)<-.1) walls[id]=1
  }
  for(const b of obstacles){
    // Pocket doors clear the entrance on approach. The surrounding fixed
    // frame still constrains the route to the aperture.
    if(b.enabled===false || b.cameraOnly || b.opensOnApproach)continue
    const clearance = playerCollisionRadius + playerContactOffset
    const c=Math.cos(b.yaw??0),s=Math.sin(b.yaw??0),w=b.w/2,d=b.d/2
    const rx=Math.abs(c)*w+Math.abs(s)*d+clearance, rz=Math.abs(s)*w+Math.abs(c)*d+clearance
    const x0=Math.max(0,Math.ceil((b.x-rx-bounds.left)/pitch)),x1=Math.min(width-1,Math.floor((b.x+rx-bounds.left)/pitch))
    const z0=Math.max(0,Math.ceil((b.z-rz-bounds.back)/pitch)),z1=Math.min(height-1,Math.floor((b.z+rz-bounds.back)/pitch))
    for(let row=z0;row<=z1;row++) for(let col=x0;col<=x1;col++){
      const id=row*width+col,{x,z}=point(id),dx=x-b.x,dz=z-b.z,y=groundAt(x,z)
      const outsideX = Math.max(0, Math.abs(c * dx - s * dz) - w)
      const outsideZ = Math.max(0, Math.abs(s * dx + c * dz) - d)
      if(b.maxY>y+.20 && b.minY<y+1.72 && outsideX ** 2 + outsideZ ** 2 <= clearance ** 2)walls[id]=1
    }
  }
  function nearest(p:XZ){
    let best=-1,dist=.65**2
    for(let i=0;i<walls.length;i++){
      if(walls[i])continue
      const q=point(i),r=(p.x-q.x)**2+(p.z-q.z)**2
      if(r<dist){dist=r;best=i}
    }
    return best
  }
  const start=nearest(from),end=nearest(to)
  if(start<0 || end<0)return []
  const queue=[start], parent=new Int32Array(walls.length).fill(-1)
  parent[start]=start
  for(let i=0;i<queue.length && parent[end]===-1;i++){
    const id=queue[i],col=id%width
    for(const [dx,dz] of [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[-1,-1],[1,1],[-1,1]]){
      const next=id+dx+dz*width
      if(col+dx<0||col+dx>=width||next<0||next>=walls.length||walls[next]||parent[next]!==-1)continue
      if(dx&&dz&&(walls[id+dx]||walls[id+dz*width]))continue
      parent[next]=id
      queue.push(next)
    }
  }
  if(parent[end]===-1)return []
  const path=[to]
  let prev=0
  for(let id=end;id!==start;){
    const next=parent[id],step=next-id
    if(prev!==step)path.push(point(id))
    prev=step;id=next
  }
  path.push(point(start),from)
  return path.reverse()
}
