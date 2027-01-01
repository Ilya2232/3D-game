import {createBattle} from './robots.js'
import {createWeapon} from './weapon.js'
import * as T from 'three'
import {buildArena} from './arena.js'
import {Player} from './player.js'
import {lighting} from './lighting.js'

const scene=new T.Scene()
const camera=new T.PerspectiveCamera(72,1,.08,110)
const renderer=new T.WebGLRenderer()
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
renderer.shadowMap.needsUpdate=true
document.body.prepend(renderer.domElement)
const player=new Player(buildArena(scene))
const draw=lighting(scene,camera,renderer)
const battle=createBattle(scene,player)
const weapon=createWeapon(scene,camera,battle)
let finish
const canvas=renderer.domElement,keys=new Set()
let state='menu',last=0,frame
function render(dt=0){
  if(state==='menu'){
    camera.position.set(1,2.8,11)
    camera.lookAt(-4,2,-4)
  }else{
    player.apply(camera)
    if(dt>0)battle.update(dt)
    if(battle.health)weapon.update(dt)
    for(const [id,value] of Object.entries({hp:battle.health,wave:battle.wave,score:battle.score,remaining:battle.pending+battle.active.length,rest:battle.rest?'Следующая волна через '+Math.ceil(battle.rest)+' с':''})){
      const el=document.getElementById(id)
      if(el.textContent!==String(value))el.textContent=value
    }
    document.getElementById('damage').style.opacity=battle.damage/.35
    const ammo=document.querySelector('#ammo')
    if(ammo.textContent!==String(weapon.ammo))ammo.textContent=weapon.ammo
    const message=weapon.reload?'Перезарядка…':weapon.ammo?'':'R — перезарядить'
    const hint=document.querySelector('#hint')
    if(hint.textContent!==message)hint.textContent=message
    document.querySelector('#reticle').classList.toggle('hit',weapon.hit>0)
  }
  draw()
}
// Keep HUD at native resolution. Adjust only the WebGL drawing buffer.
let scale=1, sampleTime=0, sampleFrames=0
function resolution(){
  const base=Math.min(devicePixelRatio,1,Math.sqrt(1280*720/(innerWidth*innerHeight)))
  renderer.setPixelRatio(base*scale)
}
function adjustResolution(seconds){
  sampleTime+=seconds
  sampleFrames++
  if(sampleTime<.8)return
  const rate=sampleFrames/sampleTime
  const next=rate<38?Math.max(.65,scale-.15):rate>65?Math.min(1,scale+.05):scale
  sampleTime=sampleFrames=0
  if(next!==scale){scale=next;resolution()}
}
function resize(){
  sampleTime=sampleFrames=0
  scale=1
  resolution()
  renderer.setSize(innerWidth,innerHeight)
  camera.aspect=innerWidth/innerHeight
  camera.updateProjectionMatrix()
  render()
}
function loop(now){
  if(state!=='playing')return
  const dt=Math.min(.1,Math.max(0,(now-last)/1000))
  adjustResolution(dt)
  player.update(dt,keys)
  last=now
  render(dt)
  if(!battle.health)return finish()
  frame=requestAnimationFrame(loop)
}
export function connect(display){
  function change(next){
    cancelAnimationFrame(frame)
    keys.clear()
    weapon.release()
    state=next
    display(state,battle)
    if(state==='playing'){
      sampleTime=sampleFrames=0
      last=performance.now()
      frame=requestAnimationFrame(loop)
    }else{
      if(document.pointerLockElement===canvas)document.exitPointerLock()
      if(state==='menu'){reset();render()}
    }
  }
  function reset(){player.reset();weapon.reset();battle.reset()}
  finish=()=>change('over')
  function pause(){if(state==='playing')change('paused')}
  document.addEventListener('pointerlockchange',()=>{
    if(document.pointerLockElement===canvas){
      if(document.hidden||!document.hasFocus())document.exitPointerLock()
      else {if(state==='over')reset();change('playing')}
    }else pause()
  })
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
  window.addEventListener('keydown',e=>{
    if(state!=='playing')return
    if(e.code==='Escape')return pause()
    if(e.code==='KeyR'&&!e.repeat)weapon.refill()
    if(e.code==='Space'){e.preventDefault();if(!e.repeat)player.jump()}
    keys.add(e.code)
  })
  window.addEventListener('keyup',e=>keys.delete(e.code))
  document.addEventListener('mousemove',e=>{if(state==='playing')player.look(e.movementX,e.movementY)})
  document.addEventListener('mousedown',e=>{if(state==='playing'&&e.button===0)weapon.trigger(true)})
  document.addEventListener('mouseup',e=>{if(e.button===0)weapon.trigger(false)})
  window.addEventListener('resize',resize)
  resize()
  return {play:()=>canvas.requestPointerLock(),menu:()=>change('menu')}
}





