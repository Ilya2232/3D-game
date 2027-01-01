import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

function chassis(){
  const parts=[], graphite=0x273238, white=0xe2e9db, orange=0xff5718
  function box(x,y,z,w,h,d,color){
    const g=new T.BoxGeometry(w,h,d).translate(x,y,z)
    const c=new T.Color(color), a=new T.BufferAttribute(new Float32Array(72),3)
    for(let i=0;i<a.count;i++)a.setXYZ(i,c.r,c.g,c.b)
    parts.push(g.setAttribute('color',a))
  }
  box(0,1,0,.74,.76,.54,graphite)
  box(0,1.63,0,.83,.47,.63,white)
  box(0,1.62,.303,.75,.26,.1,graphite)
  box(0,1.88,0,.32,.06,.55,orange)
  box(0,1.12,.25,.65,.35,.16,orange)
  box(0,.63,0,.56,.24,.48,white)
  box(0,.44,0,.43,.16,.39,graphite)
  box(0,.325,0,.34,.07,.31,orange)
  for(const s of [-1,1]){
    box(.49*s,1.19,0,.25,.37,.56,white)
    box(.49*s,1.23,.28,.25,.1,.03,orange)
    box(.49*s,.9,.15,.213,.22,.67,graphite)
    box(.49*s,.9,.49,.13,.13,.08,orange)
    box(.32*s,1.98,-.16,.038,.29,.04,graphite)
  }
  return mergeGeometries(parts)
}

// One shared distance field leads all drones around cover.
function navigation(solids){
  const nodes=[],grid=new Map()
  const clear=(x,z)=>!solids.some(o=>Math.abs(x-o.x)<o.w/2+.65&&Math.abs(z-o.z)<o.d/2+.65)
  for(let x=-14;x<=14;x++)for(let z=-14;z<=14;z++)if(clear(x,z)){
    const node={x,z,cost:Infinity}
    nodes.push(node)
    grid.set(x*100+z,node)
  }
  for(const n of nodes)n.edges=[1,-1,100,-100].map(i=>grid.get(n.x*100+n.z+i)).filter(Boolean)
  let goal
  function route(p){
    let best=Infinity,root
    for(const n of nodes){
      const d=(p.x-n.x)**2+(p.z-n.z)**2
      if(d<best){best=d;root=n}
    }
    if(goal===root)return
    goal=root
    for(const n of nodes)n.cost=Infinity
    root.cost=0
    const queue=[root]
    for(const n of queue)for(const other of n.edges)if(other.cost===Infinity){
      other.cost=n.cost+1

      queue.push(other)
    }
  }
  return {nodes,route}
}

export function createBattle(scene,player){
  const nav=navigation(player.solids)
  const walls=scene.children.filter(o=>o.userData.solid)
  const sight=new T.Raycaster(), aim=new T.Vector3()
  const model=chassis(), lens=new T.BoxGeometry(.55,.095,.04)
  const shadowGeo=new T.CircleGeometry(.52,20)
  const shadowMat=new T.MeshBasicMaterial({color:0x10251a,transparent:true,opacity:.35,depthWrite:false})
  const pool=Array.from({length:12},()=>{
    const body=new T.Mesh(model,new T.MeshStandardMaterial({vertexColors:true,roughness:.48,metalness:.24}))
    const eye=new T.Mesh(lens,new T.MeshBasicMaterial({color:new T.Color(4,.08,.01)}))
    eye.position.set(0,1.63,.37)
    body.add(eye)
    const shadow=new T.Mesh(shadowGeo,shadowMat)
    shadow.rotation.x=-Math.PI/2
    const beam=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(),new T.Vector3()]),new T.LineBasicMaterial({color:new T.Color(5,.15,.02)}))
    beam.frustumCulled=false
    const bot={body,eye,shadow,beam}
    body.userData.bot=eye.userData.bot=bot
    return bot
  })
  const game={active:[]}
  function remove(b){
    scene.remove(b.body,b.beam,b.shadow)
    game.active.splice(game.active.indexOf(b),1)
  }
  function reset(){
    for(const b of [...game.active])remove(b)
    Object.assign(game,{wave:1,score:0,health:100,damage:0,rest:0,pending:3})
  }
  function spawn(){
    const spots=nav.nodes.filter(n=>n.cost<Infinity&&Math.hypot(n.x-player.x,n.z-player.z)>=10)
    while(game.pending&&game.active.length<12){
      const b=pool.find(bot=>!game.active.includes(bot))
      const first=[[0,-2],[-4,0],[5,-4]][3-game.pending]
      const start=game.wave===1&&first&&spots.find(n=>n.x===first[0]&&n.z===first[1])
      const offset=Math.floor(Math.random()*spots.length)
      let spot=start
      for(let i=0;!spot&&i<spots.length;i++){
        const n=spots[(offset+i)%spots.length]
        if(game.active.every(o=>Math.hypot(n.x-o.body.position.x,n.z-o.body.position.z)>2))spot=n
      }
      if(!spot)return
      Object.assign(b,{hp:3,node:spot,cool:1.6+game.active.length*.45,charge:0,flash:0,trace:0,age:0})
      b.body.position.set(spot.x,0,spot.z)
      b.body.material.emissive.setScalar(0)
      b.beam.visible=false
      scene.add(b.body,b.shadow,b.beam)
      game.active.push(b)
      game.pending--
    }
  }
  function hit(b){
    b.flash=.11
    b.body.material.emissive.setScalar(2)
    if(--b.hp)return
    remove(b)
    game.score+=100
    if(!game.active.length&&!game.pending)game.rest=5
  }
  function update(dt){
    if(!game.health)return
    game.damage=Math.max(0,game.damage-dt)
    if(game.rest){
      game.rest=Math.max(0,game.rest-dt-1e-10)
      if(game.rest)return
      game.pending=2*(++game.wave)+1
    }
    nav.route(player)
    if(game.pending&&game.active.length<12)spawn()
    aim.set(player.x,player.y+1.63,player.z)
    for(const b of game.active){
      const pos=b.body.position
      b.age+=dt
      pos.y=.065*Math.sin(b.age*4+pool.indexOf(b))
      b.body.rotation.y=Math.atan2(player.x-pos.x,player.z-pos.z)
      b.flash=Math.max(0,b.flash-dt)
      b.trace=Math.max(0,b.trace-dt)
      b.cool=Math.max(0,b.cool-dt)
      const origin=sight.ray.origin.set(pos.x,pos.y+1.63,pos.z)
      sight.ray.direction.subVectors(aim,origin).normalize()
      sight.far=origin.distanceTo(aim)
      const visible=!sight.intersectObjects(walls,false).length
      if(!visible)b.charge=0
      if(visible&&!b.cool&&sight.far<19){
        if(!b.charge)b.charge=.5
        else if((b.charge-=dt)<=1e-9){
          b.charge=0
          b.cool=2.7+Math.random()*.9
          b.trace=.105
          const line=b.beam.geometry.attributes.position
          line.setXYZ(0,origin.x,origin.y,origin.z)
          line.setXYZ(1,aim.x,aim.y-.12,aim.z)
          line.needsUpdate=true
          game.damage=.35
          game.health=Math.max(0,game.health-10)
        }
      }
      if(!b.charge&&(!visible||sight.far>4)){
        const n=b.node
        const dx=n.x-pos.x,dz=n.z-pos.z,d=Math.hypot(dx,dz)
        const step=Math.min(d,dt*1.65)
        if(d<.001){
          const free=other=>game.active.every(o=>o===b||(
            o.node!==other&&Math.hypot(o.body.position.x-other.x,o.body.position.z-other.z)>.99
          ))
          // Reserve the destination until the next intersection.
          const options=n.edges.filter(other=>other.cost<n.cost&&free(other))
          if(options.length)b.node=options[pool.indexOf(b)%options.length]
        }
        else{
          pos.x+=dx/d*step
          pos.z+=dz/d*step
        }
      }
      b.shadow.position.set(pos.x,.012,pos.z)
      b.body.material.emissive.setRGB(...(b.flash?[2,2,2]:b.charge?[1.7,.13,.005]:[0,0,0]))
      b.eye.scale.y=b.charge?2:1
      b.beam.visible=b.trace>0
      b.body.updateMatrixWorld()
      if(!game.health)break
    }
  }
  reset()
  return Object.assign(game,{reset,update,hit})
}


