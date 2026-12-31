// Construction grid. +X follows the Great Hall nave toward the long viaduct.
// Register the detailed F1113D plan to the overview via the twin drums of building F.
export const foot=.8635, bearing=-Math.PI/5, baseX=831,baseZ=834.5
export const lakeLevel=-184.5*foot
export const galleryFloor=4*foot
export function locate(u,v){
 return [baseX+Math.cos(bearing)*u-Math.sin(bearing)*v,baseZ+Math.sin(bearing)*u+Math.cos(bearing)*v]
}
export function hallAxes(x,z){
 x-=baseX;z-=baseZ
 return [Math.cos(bearing)*x+Math.sin(bearing)*z,-Math.sin(bearing)*x+Math.cos(bearing)*z]
}
// Landing centres on F1155. Heights are in feet above the Black Lake. The last
// entry in each row is the number of risers on the flight descending from it.
const landings=[
 [1395,717,184.5,0],[1291,717,184.5,36],[1291,426,169.5,21],
 [1205,339,155.5,20],[1052,375,142+2/12,0],[1063,421,142+2/12,55],
 [941,743,105.5,0],[1025,743,105.5,26],[1149,864,94+8/12,33],
 [1100,1080,72+8/12,20],[929,930,64+4/12,36],[671,930,49+4/12,15],
 [671,1044,39+4/12,38],[791,1234,14,0],[602,1353,14,0],
 [540,1326,14,18],[514,1378,2,0]
]
const stairGrid=(x,y)=>locate(239.3+(y-717)*foot/5.67,74+(1395-x)*foot/5.67)
export const stairPath=landings.map(([x,y,h,n])=>[...stairGrid(x,y),lakeLevel+h*foot,n])
export const quay=stairGrid(344,1465)
export const quayAngle=bearing+26*Math.PI/180
export const approach=locate(254,0),end=locate(601,0)

// Centreline shared by the structure, manual walking and camera moves.
export const bentBridge=t=>[94+372*t,1.2*Math.sin(t*Math.PI*3)-2.6*Math.sin(t*Math.PI),662+1.69*Math.sin(t*Math.PI*4)-1.32*Math.sin(t*Math.PI*7)]
