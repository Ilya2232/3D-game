import {Player} from './js/player.js'
import assert from 'node:assert/strict'
for(const fps of [10,30,60,144]){
 const p=new Player([{x:0,z:0,w:32,d:1,h:4},{x:5,z:5,w:1,d:12,h:4},{x:-3,z:5,w:2,d:2,h:1.35}])
 function go(seconds,...keys){for(let i=0;i<seconds*fps;i++)p.update(1/fps,new Set(keys))}
 go(1,'KeyW')
 assert(Math.abs(p.z-6.4)<1e-6)
 go(3,'KeyW','KeyD','ShiftLeft')
 assert(Math.abs(p.z-.82)<1e-6 && Math.abs(p.x-4.18)<1e-6)
 p.jump();go(1,'KeyW','ShiftLeft')
 assert(p.ground && p.z>=.8199)
 p.reset();p.x=-3;go(1,'KeyW')
 assert(p.z>=6.32-1e-6)
 p.jump();go(.5,'KeyW');go(1)
 assert(p.ground && p.y===1.35)
 go(1,'KeyS');assert(p.ground && p.y===0)
 console.log(fps,'OK')
}
