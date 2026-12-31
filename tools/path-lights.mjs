// Blender uses the same transformed centres as the game. Distances and
// directions are in scene coordinates, relative to each exported GLB.
import {links} from '../src/apertures.js'
import {locate} from '../src/survey.js'
import {hutPoint} from '../src/hutSite.js'

export function fixturePlan({key,origin}){
 const lights=[]
 function source(p,power,width,normal,height){
  lights.push({xyz:p.map((v,i)=>v-origin[i]),power,width,normal,height})
 }
 if(key==='hut'){
  const fire=(x,y,z,power,w)=>source(hutPoint(x,y,z),power,w)
  for(const z of [-1.6,-.36,.9])fire(7.86,2.1,z,180,.64)
  fire(6.79,3.85,-.36,78,.88)
  fire(-6.58,5.25,-6.64,110,.25)
  fire(-19,4.32,4.8,168,.38)
  fire(3.95,5.9,13.25,160,.32)
  for(const [c,r,panes] of [[0,12.2,[1,3,5,7]],[-20.6,8.4,[0,2,4]]]){
   for(const i of panes){
    const a=i*Math.PI/4,x=-Math.sin(a),z=Math.cos(a)
    const at=hutPoint(c+x*(r-.93),5.95,z*(r-.93))
    const [X,,Z]=hutPoint(c,0,0)
    source(at,196,3.6,[(X-at[0])/r,(Z-at[2])/r],4.2)
   }
  }
  source(hutPoint(0,6,11.4),275,5.4,[-.8,.6],7.6)
 }else if(key==='lantern'){
  for(let i=0;i<4;i++){
   const a=i*Math.PI/2,s=Math.sin(a),c=Math.cos(a)
   for(let j=0;j<(i===1?4:5);j++){
    const at=(x,y,z)=>[838+c*x-s*z,171+16*j+y,733+s*x+c*z]
    source(at(0,7.3,6.95),870,5.95,[s,-c],11.5)
    for(const k of [-1,1])source(at(5.47*k,6.38,6.39),84,.35)
   }
  }
  source([838,252,733],171,.75)
 }else{
  const index=['reading','cloister','passage','landing'].indexOf(key)
  const [x,z,X,Z,w,y]=index>=0?links[index]:[...locate(69.85,-57.75),...locate(69.85,-16.53),11.47,3.454]
  const span=Math.hypot(X-x,Z-z),dx=(X-x)/span,dz=(Z-z)/span
  const length=span+(index>=0?.34:0),n=Math.ceil(length/10.8)
  for(let j=0;j<n;j++)for(const k of [-1,1]){
   const pane=j%3===1,u=length*((j+.5)/n-.5),v=k*(w*.5-(pane?.6:1.18))
   const at=[origin[0]+dx*u-dz*v,y+(pane?7.25:6.69),origin[2]+dz*u+dx*v]
   if(pane)source(at,349,3,[k*dz,-k*dx],6)
   else source(at,93,.29)
  }
 }
 return lights
}
