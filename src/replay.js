import {Vector3 as V,Quaternion} from '../vendor/three.module.js'
// A bounded transform history. Replaying it never advances the AI or runs
// collision, audio events or scoring twice. Local pitch space for the team,
// world transforms for Harry so even the spring and hover offsets are kept.
function actor(id){return {id,p:new V(),yaw:0,pitch:0,bank:0,reach:0,curl:0,shock:0,tuck:0,sway:0}}
export function snapshot(){
 return {clock:0,time:0,hero:{p:new V(),q:new Quaternion(),bank:0,pitch:0,speed:0,reach:0,brace:0,sway:0},
  players:Array.from({length:13},(_,i)=>actor(i)),balls:[new V(),new V(),new V()],
  axis:new V(0,1,0),carrier:-1,spin:0,snitch:new V(),score:[0,0]}
}
export function record(out,match,clock,body,state,target){
 out.clock=clock;out.time=match.time
 out.hero.p.copy(body.position);out.hero.q.copy(body.quaternion)
 for(const k of ['bank','pitch','speed','reach','brace','sway'])out.hero[k]=state[k]||0
 for(const p of match.players){
  const b=out.players[p.id]
  b.p.copy(p.p);b.yaw=p.yaw;b.pitch=p.pitch;b.bank=p.bank;b.reach=Math.max(p.present||0,p.reach);b.curl=p.curl;b.shock=p.shock;b.tuck=p.tuck;b.sway=p.sway
 }
 out.axis.copy(match.axis)
 out.carrier=match.carrier;out.spin=match.spin
 out.balls[0].copy(match.quaffle)
 for(let i=0;i<2;i++){
  out.balls[i+1].copy(match.iron[i].p)
  out.score[i]=match.score[i]
 }
 out.snitch.copy(target)
 return out
}
export function tape(){
 const frames=Array.from({length:512},snapshot)
 let head=0,count=0
 function at(i){return frames[(head+frames.length-count+i)%frames.length]}
 function sample(out,time){
  if(!count)return null
  let i=0,j=count-1
  while(i+1<j){
   const mid=(i+j)>>1
   if(at(mid).time<=time)i=mid
   else j=mid
  }
  const a=at(i),b=at(j)
  const u=Math.max(0,Math.min(1,(time-a.time)/(b.time-a.time||1)))
  const mix=(x,y)=>x+(y-x)*u
  out.time=mix(a.time,b.time);out.clock=mix(a.clock,b.clock)
  out.hero.q.slerpQuaternions(a.hero.q,b.hero.q,u)
  out.hero.p.lerpVectors(a.hero.p,b.hero.p,u)
  for(const k of ['bank','pitch','speed','reach','brace','sway'])out.hero[k]=mix(a.hero[k],b.hero[k])
  for(let n=0;n<a.players.length;n++){
   const p=a.players[n],q=b.players[n],r=out.players[n]
   r.p.lerpVectors(p.p,q.p,u)
   for(const k of ['yaw','pitch','bank','reach','tuck','sway','curl','shock'])r[k]=mix(p[k],q[k])
  }
  for(let n=0;n<3;n++)out.balls[n].lerpVectors(a.balls[n],b.balls[n],u)
  out.axis.lerpVectors(a.axis,b.axis,u).normalize()
  out.spin=mix(a.spin,b.spin)
  out.carrier=a.carrier===b.carrier||u===0?a.carrier:u===1?b.carrier:-1
  out.snitch.lerpVectors(a.snitch,b.snitch,u)
  for(let n=0;n<2;n++)out.score[n]=(u<1?a:b).score[n]
  return out
 }
 function write(match,...args){
  if(count&&match.time-at(count-1).time<.015&&match.winner<0)return
  record(frames[head],match,...args)
  head=(head+1)%frames.length
  count=Math.min(count+1,frames.length)
 }
 return {sample,write,clear(){head=count=0},get start(){return count?at(0).time:0}}
}
