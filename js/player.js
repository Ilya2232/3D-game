const radius=.32, height=1.78
export class Player {
  constructor(solids){
    this.solids=solids
    this.reset()
  }
  reset(){
    Object.assign(this,{x:0,y:0,z:11,yaw:0,pitch:0,vy:0,ground:true})
  }
  look(dx,dy){
    this.yaw-=dx*.002
    this.pitch=Math.max(-1.53,Math.min(1.53,this.pitch-dy*.002))
  }
  jump(){
    if(this.ground){this.vy=8.3;this.ground=false}
  }
  axis(a,b,w,d,delta){
    this[a]+=delta
    for(const o of this.solids){
      if(this.y>=o.h || Math.abs(this[b]-o[b])>=o[d]/2+radius-1e-8)continue
      const limit=o[w]/2+radius
      if(Math.abs(this[a]-o[a])<limit)this[a]=o[a]-Math.sign(delta)*limit
    }
  }
  update(dt,keys){
    const forward=+keys.has('KeyW')-keys.has('KeyS')
    const right=+keys.has('KeyD')-keys.has('KeyA')
    const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight')?8:4.6)/Math.max(1,Math.hypot(right,forward))
    const c=Math.cos(this.yaw),s=Math.sin(this.yaw)
    const count=Math.max(1,Math.ceil(dt*120)),t=dt/count
    for(let i=0;i<count;i++){
      const dx=(right*c-forward*s)*speed*t,dz=(-forward*c-right*s)*speed*t
      if(dx)this.axis('x','z','w','d',dx)
      if(dz)this.axis('z','x','d','w',dz)
      let floor=0
      for(const o of this.solids){
        if(this.y>=o.h && Math.abs(this.x-o.x)<o.w/2+radius-1e-8 && Math.abs(this.z-o.z)<o.d/2+radius-1e-8)floor=Math.max(floor,o.h)
      }
      this.y+=this.vy*t-10*t*t
      this.vy-=20*t
      this.ground=this.y<=floor
      if(this.ground){this.y=floor;this.vy=0}
    }
  }
  apply(camera){
    camera.position.set(this.x,this.y+height-.15,this.z)
    camera.rotation.set(this.pitch,this.yaw,0,'YXZ')
  }
}
