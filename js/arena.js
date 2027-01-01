import * as T from 'three'
import {material} from './lighting.js'

export function buildArena(scene){
  scene.background=new T.Color(0xade4e6)
  scene.fog=new T.FogExp2(0xbce9d7,.021)
  const sun=new T.DirectionalLight(0xffedbd,2.5)
  sun.position.set(15,24,-9)
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-24,right:24,top:24,bottom:-24,near:1,far:65})
  sun.shadow.mapSize.set(2048,2048)
  sun.shadow.normalBias=.025
  scene.add(sun,new T.HemisphereLight(0xd9ffff,0xa4ad82,1.05))
  let seed=356
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const parts=new Map(), solids=[]
  const cube=new T.BoxGeometry(), rock=new T.DodecahedronGeometry(), stem=new T.CylinderGeometry(.38,.55,1,7), leaf=new T.ConeGeometry(.5,1,4)
  function shape(base,x,y,z,w,h,d,color,rx=0,ry=0,rz=0){
    const kind=base===cube?(w===34?'sand':[0x62391f,0xae662e,0xe19847,0xd38942,0xe3994b].includes(color)?'wood':'stone'):base.uuid
    if(!parts.has(kind))parts.set(kind,[])
    const matrix=new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(w,h,d))
    parts.get(kind).push({base,matrix,c:new T.Color(color).multiplyScalar(.85+rand()*.28)})
  }
  const box=(...a)=>shape(cube,...a)
  function block(x,z,w,h,d,c){
    solids.push({x,z,w,h,d})
    box(x,h/2,z,w,h,d,c)
  }
  box(0,-.12,0,34,.24,34,0xc6ad78)
  for(let i=0;i<700;i++){
    const x=rand()*32-16,z=rand()*32-16
    shape(rock,x,-.021,z,rand()*.95,.025,rand()*.55,rand()<.5?0xb39b67:0xd4ba88,0,rand()*4)
  }
  for(const sign of [-1,1])for(const side of [false,true]){
    for(let i=-14;i<=14;i+=4){
      const x=side?16*sign:i,z=side?i:16*sign,w=side?1:4,d=side?4:1
      block(x,z,w,3.6,d,0x758376)
      box(x,3.65,z,w+.12,.25,d+.12,0x70883a)
      block(side?x:i-2,side?i-2:z,1.35,4,1.35,0x536257)
      for(let j=0;j<8;j++)shape(rock,x+rand()*w-w/2,3.6,z+rand()*d-d/2,.74,rand()*.85,.77,0x51792b)
    }
  }
  // Центральные ворота и боковые укрытия
  for(const s of [-1,1]){
    block(s*3,-7,2,5.5,2.3,0x69766c)
    for(let j=0;j<5;j++)box(s*3,.55+j,-7,2.14,.93,2.45,0x849082)
    block(s*9,1,4,1.55,1.4,0x899084)
    box(s*9,1.56,1,4.2,.16,1.55,0x515c52)
  }
  box(0,5.4,-7,9,1.2,2.7,0x53685f)
  box(0,6.1,-7,9.6,.32,3,0x87977a)
  for(let i=0;i<35;i++)shape(rock,rand()*9-4.5,6.25,-6,.57,rand()*.62,.86,0x52882f)
  for(let i=-4;i<=4;i+=.4)box(i,6,-5.55,.12,rand()*2.8,.12,0x386329)
  for(const [x,z,h] of [[4,4,1.35],[5.95,4,2.7],[5.95,2,1.35],[-3,6,1.35],[-5,5,2.7],[-6,-3,1.35],[8,-9,1.35],[-9,-11,2.7],[1,-12,1.35],[11,9,1.35]]){
    solids.push({x,z,w:1.94,h,d:1.94})
    for(let y=.675;y<h;y+=1.35){
      box(x,y,z,1.84,1.346,1.84,0x62391f)
      for(const s of [-1,1])for(const axis of [0,1]){
        function slat(a,b,w,t,c,angle=0){
          box(x+(axis?s*(.93+(t===1.15?0:angle?.025:.05)):a),y+b,z+(axis?a:s*(.93+(t===1.15?0:angle?.025:.05))),w,t,.08,c,0,axis?Math.PI/2:0,angle)
        }
        for(let i=-3;i<=3;i++)slat(i*.25,0,.238,1.15,0xae662e)
        slat(0,s*.58,1.9,.15,0xe19847)
        slat(s*.85,0,.16,1.22,0xd38942)
        slat(0,0,1.8,.15,0xe3994b,.55)
      }
    }
  }
  function palm(x,z,h){
    shape(stem,x,h/2,z,.88,h,.88,0x60412a,0,0,.12)
    x-=h*.06
    for(let j=0;j<13;j++){
      const a=j*2.4, rise=rand()*2.4-.6
      for(let k=0;k<2;k++){
        const r=k?2.8:1
        if(k && Math.hypot(x,z)<20)for(let l=1;l<=7;l++)for(const side of [-1,1]){
          const offset=side*(.53-l*.048),dist=1.75+l*.27
          shape(leaf,x+Math.sin(a)*dist+Math.cos(a)*offset,h+rise*1.25-.08*l-.13,z+Math.cos(a)*dist-Math.sin(a)*offset,.32,1.25-l*.074,.09,0x41872d,2.05,a+side*.93)
        }
        shape(leaf,x+Math.sin(a)*r,h+rise*(k?1.25:.55)-k*.55,z+Math.cos(a)*r,k?1.18:1.48,2.65,.44,j%2?0x75aa2c:0x277338,Math.PI/2+ (k?.48:-Math.atan(rise/2)),a)
      }
    }
  }
  for(let i=0;i<95;i++){
    const a=i*2.4,r=22+rand()*15,x=Math.sin(a)*r,z=Math.cos(a)*r
    shape(rock,x,1,z,5,rand()*12+3,5,0x266449)
    if(i%2)palm(x,z,8+rand()*11)
  }
  for(const [x,z,h] of [[-12,6,10],[10,6,9],[7,-6,10],[-7,-9,8],[-14,-3,12],[13,-9,13]]){
    palm(x,z,h)
    solids.push({x,z,w:1,h,d:1})
  }
  for(let i=0;i<270;i++){
    const x=rand()*30-15,z=rand()*30-15
    if(Math.max(Math.abs(x),Math.abs(z))<12 && Math.abs(x)<7)continue
    for(let j=0;j<9;j++)shape(leaf,x,.18,z,.36,.5+rand()*1.3,.13,j%3?0x65992a:0x2e732d,rand()*1.25,j*2.4)
  }
  for(const [kind,items] of parts){
    const mat=items[0].base===cube?material(kind):new T.MeshStandardMaterial({flatShading:true,envMapIntensity:.22})
    const mesh=new T.InstancedMesh(items[0].base,mat,items.length)
    items.forEach(({matrix,c},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,c)})
    mesh.userData.solid=items[0].base===cube || items[0].base===stem; mesh.castShadow=kind!=='sand'
    mesh.receiveShadow=true
    scene.add(mesh)
  }
  for(const x of [-3,3]){
    const lamp=new T.Mesh(new T.BoxGeometry(.68,.16,.22),new T.MeshStandardMaterial({emissive:0xff9c32,emissiveIntensity:4}))
    lamp.position.set(x,4.2,-5.72)
    lamp.userData.solid=true; scene.add(lamp)
  }
  return solids
}





