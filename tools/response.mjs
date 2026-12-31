// Pass a checkout root as BASE to replay the same inputs against the baseline.
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const root=process.env.BASE||process.cwd()
const source=path=>import(pathToFileURL(resolve(root,path)))
const {pilot}=await source('src/flight.js')
const {PerspectiveCamera,Group}=await source('vendor/three.module.js')
const {field}=await source('src/path.js')
const world={move(p,v){p.add(v)},boom(){return 1},ground(){return 50}}
const camera=new PerspectiveCamera(56,1.6,.18,18000),r={root:new Group(),update(){}}
const f=pilot(camera,r,world),s=f.state
f.guide([field(0,56),field(100,56)]);f.take();s.speed=0
s.keys.add('KeyW');s.keys.add('KeyA')
const base=s.yaw,rad=180/Math.PI
let t=0
for(let i=1;i<=180;i++){
 if(i===16)s.keys.delete('KeyA')
 f.update(1/60,t+=1/60,false)
 if([1,6,15,180].includes(i))console.log(i,'yaw',((s.yaw-base)*rad).toFixed(2),'bank',(s.bank*rad).toFixed(2),'speed',s.speed.toFixed(2),'fov',camera.fov.toFixed(2))
}
