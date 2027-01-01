import * as T from 'three'

function buildGun(){
  const gun=new T.Group()
  const dark=0x405056, steel=0x78888c, amber=0xf49b21
  function box(x,y,z,w,h,d,color){
    const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color,metalness:.36,roughness:.42,emissive:color,emissiveIntensity:.22}))
    mesh.position.set(x,y,z)
    gun.add(mesh)
    return mesh
  }
  box(0,0,0,.112,.13,.44,dark)
  box(0,.04,-.04,.118,.065,.38,steel)
  box(0,-.012,-.327,.095,.092,.24,dark)
  box(0,.037,-.32,.098,.026,.226,amber)
  box(0,-.105,-.13,.084,.17,.098,steel).rotation.x=.19
  for(let i=0;i<10;i++)box(0,.079,.106-i*.032,.078,.015,.019,dark)
  for(let i=0;i<6;i++)box(0,-.014,-.23-i*.036,.104,.047,.016,steel)
  for(const side of [-1,1]){
    box(side*.044,.126,.025,.014,.091,.052,dark)
    box(side*.045,.159,.025,.015,.01,.054,amber)
  }
  box(0,.174,.025,.099,.015,.052,dark)
  box(0,.098,-.392,.014,.072,.015,dark)
  box(0,.135,-.392,.009,.012,.013,amber)
  box(0,.021,.16,.12,.11,.026,amber)
  for(const [z,r,d] of [[-.496,.029,.127],[-.566,.04,.072]]){
    const m=new T.Mesh(new T.CylinderGeometry(r,r,d,16),new T.MeshStandardMaterial({color:dark}))
    m.rotation.x=Math.PI/2
    m.position.z=z
    gun.add(m)
  }
  const flare=new T.Group()
  for(let i=0;i<5;i++){
    const spark=new T.Mesh(new T.OctahedronGeometry(1),new T.MeshBasicMaterial({color:new T.Color(6,2,.17)}))
    spark.scale.set(.026,.028,i?.098:.2)
    spark.rotation.set(i?.65:0,0,i*1.57,'ZXY')
    flare.add(spark)
  }
  flare.position.z=-.69
  flare.add(new T.PointLight(0xffaf44,.38,1))
  gun.add(flare)
  gun.scale.setScalar(.265)
  return {gun,flare}
}

export function createWeapon(scene,camera,battle){
  const walls=scene.children.filter(o=>o.userData.solid)

  const {gun,flare}=buildGun()
  camera.add(gun)
  scene.add(camera)
  const ray=new T.Raycaster(), center=new T.Vector2()
  const marks=[],hole=new T.CircleGeometry(.055,10)
  const black=new T.MeshBasicMaterial({color:0x251d17,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})
  const state={marks}
  function reset(){
    Object.assign(state,{ammo:30,loading:false,wait:0,reload:0,held:false,queued:false,kick:0,flash:0,hit:0})
    gun.visible=false
    for(const mark of marks)scene.remove(mark)
    marks.length=0

  }
  function fire(){
    state.ammo--
    state.wait=.125
    state.flash=.056
    state.kick=1
    camera.updateMatrixWorld()
    ray.setFromCamera(center,camera)
    const objects=walls.concat(battle.active.flatMap(b=>[b.body,b.eye]))
    const hit=ray.intersectObjects(objects,false)[0]
    if(!hit)return
    const t=hit.object.userData.bot
    if(t){
      battle.hit(t)
      state.hit=.15
      return
    }
    const matrix=hit.object.matrixWorld.clone()
    if(hit.instanceId!==undefined){
      const local=new T.Matrix4()
      hit.object.getMatrixAt(hit.instanceId,local)
      matrix.multiply(local)
    }
    const normal=hit.face.normal.clone().applyNormalMatrix(new T.Matrix3().getNormalMatrix(matrix))
    const mark=marks.length===50?marks.shift():new T.Mesh(hole,black)
    mark.position.copy(hit.point).addScaledVector(normal,.003)
    mark.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),normal)
    if(!mark.parent)scene.add(mark)
    marks.push(mark)
  }
  function update(dt){
    gun.visible=true
    if(dt>0)for(const key of ['wait','flash','hit','reload'])state[key]=Math.max(0,state[key]-dt-1e-10)
    state.kick*=Math.exp(-21*dt)
    if(state.loading&&!state.reload){state.ammo=30;state.loading=false}
    camera.rotation.x+=state.kick*.014

    if((state.held||state.queued)&&state.ammo&&!state.wait&&!state.reload){
      fire()
      camera.rotation.x+=.014
    }
    state.queued=false

    const dip=Math.sin(Math.PI*state.reload/1.5)
    gun.position.set(.057*Math.min(camera.aspect,1),-.07-.034*dip,-.126+.021*state.kick)
    gun.rotation.set(.098+.105*state.kick-.37*dip,.112,-.62*dip)
    flare.visible=state.flash>0
  }
  reset()
  return Object.assign(state,{reset,update,
    trigger(down){state.held=down;if(down&&!state.reload)state.queued=true},
    release(){state.held=state.queued=false},
    refill(){
      if(state.ammo<30&&!state.reload){state.reload=1.5;state.loading=true;state.queued=false}
    }
  })
}




