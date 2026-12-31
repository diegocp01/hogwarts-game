import {hutPoint} from './hutSite.js'
import {Vector3 as V, CatmullRomCurve3} from '../vendor/three.module.js'
import {locate} from './survey.js'
export function nave(u,h,v=0,s=30){
 const [x,z]=locate(u,v)
 return [x,h,z,s]
}
// Reproducible manual approaches at the pitch and outside the Great Hall.
export const impactRuns=new Map([
 ['hoop',[field(214,92.5,6.15),field(142,92.5,6.15)]],
 ['centre',[field(214,92,0),field(142,92,0)]],
 ['wall',[nave(50,23,80),nave(50,23,60)]],
 ['glance',[nave(58,23,52),nave(24,23,32)]]
])
export const arrival=[
 [1730,-86,1360,87],[1570,-103,1180,107],[1420,-75,977,110],
 [1317,-12,805,105],[1218,26,651,92],nave(385,18,0,69),nave(304,11,0,52),
 nave(232,10,0,42),nave(151,9,0,25),nave(101,10,0,15)
]
// Sample at equal spatial intervals and integrate dt = ds/v. Curvature and
// speed are independent, including on the tight approach to a doorway.
export function track(nodes){
 const p=nodes.map(a=>new V(...a)),c=new CatmullRomCurve3(p),times=[0],samples=[p[0]]
 for(let j=1;j<p.length;j++){
  const n=Math.ceil(p[j].distanceTo(p[j-1])*2)+5
  for(let i=1;i<=n;i++){
   const f=i/n,v=nodes[j-1][3]*(1-f)+nodes[j][3]*f
   const point=c.getPoint((j-1+f)/(p.length-1))
   times.push(times.at(-1)+point.distanceTo(samples.at(-1))/v);samples.push(point)
  }
 }
 function at(t,out=new V()){
  let a=0,b=times.length-1
  if(t>=times[b])return out.copy(samples[b])
  if(t<0)return out.copy(samples[0])
  while(b-a>1){
   const m=(a+b)>>1
   if(times[m]>t)b=m
   else a=m
  }
  return out.lerpVectors(samples[a],samples[b],(t-times[a])/(times[b]-times[a]))
 }
 return {at,duration:times.at(-1)}
}
export const throughHall=[
 ...arrival,nave(80,10,0,13),nave(63,10.4,0,13),nave(13,11.8,0,19),nave(-24,12,0,17),
 nave(-47,16.8,0,15),nave(-68,19.32,0,21),nave(-95,21,0,35),nave(-155,26,0,61)
]
export const entry=[
 nave(134,9,0,20),nave(92,9.2,0,12),nave(79,9.2,0,8),nave(71,9.2,-3,6),
 nave(69.85,9.3,-16,10),nave(69.85,9.2,-48,11),nave(69.85,9.2,-63,8),
 [844,10.8,734,6],[838,13.5,733,7]
]
const core=(h,speed=14)=>[838,h,733,speed]
export const library=[...entry,core(30),core(45.9,7),[822,46,733,10],[812,46,733,8],[806,46,733,8],[796,41,731.7,9],[782,40,730,12],[752,40,730,10]]
export const common=[...entry,core(56),core(80.6,8),[821,80.6,733,10],[812,80.6,733,8],[806,80.6,733,8],[788,75,734.6,12],[740,74,739,25],[674,74,745,20],[654,74,747,8],[644,74,747,4]]
export const classroom=[...entry,core(46),core(57,7),[838,57,719,10],[824,57,660,20],[812,57,611,11],[812,57,596,7]]
export const study=[...entry,core(30),core(130,27),core(185,18),core(233,18),core(244,6),[831,244,729.5,6],[822,244,724.83,6],[816,244,724.83,3]]

export function field(x,y,z=0,s=45){
 const root=.866025403784
 return [-25-.5*x-root*z,y,365+root*x-.5*z,s]
}
export function pitchAxes(x,z){
 const root=.866025403784
 return [-(x+25)*.5+root*(z-365),-root*(x+25)-.5*(z-365)]
}
export const finalApproach=[field(352,143,0,74),field(270,122,0,51),field(220,98,0,42),field(184,92.5,0,38),field(148,91,0,27),field(122,90,0,4)]
export const traverse=[...throughHall,[568,26,961,98],[258,74,951,129],[-92,150,889,125],[-231,151,805,82],...finalApproach]
// A high bank around the clock, timber bridge, owlery and bell towers.
export const eyrie=[
 [221,138,1110,56],[384,134,968,73],[484,114,791,68],[435,81,665,64],
 [316,137,514,59],[403,171,318,71],[620,205,189,76],
 [862,251,110,68],[1114,238,261,62],[1218,191,553,57],[1152,147,899,27]
]

// Clear the bridge ridge and standing stones, then level out over the
// pumpkin patch. The last stretch lines up with the open front door.
export const hutApproach=[
 [...hutPoint(-6,24,79),22],[...hutPoint(-2.4,12,63),16],
 [...hutPoint(0,5.5,50),10],[...hutPoint(0,5.32,40),4]
]
export const hutRoute=[
 [432,51,662,48],[317,34,661,76],[176,25,661,66],[85,24,663,39],
 [57,19,676,29],...hutApproach
]
