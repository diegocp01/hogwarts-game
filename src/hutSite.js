// West of the standing stones. The doorstep faces back up the trail.
// Local +z points out of the door. All terrain, flight and map references
// are tied to this frame so the hut can move as one unit.
export const site={x:-12,y:-16,z:765,angle:Math.atan2(-.8,-.6)}
export const hutName='Hagrid’s Hut'
export const hutPoint=(x,y,z)=>[site.x-.6*x+.8*z,site.y+y,site.z-.8*x-.6*z]
export function inHut(p){
 const dx=p.x-site.x,dz=p.z-site.z
 if(Math.abs(dx)>34||Math.abs(dz)>34||p.y<site.y)return false
 const x=-.6*dx-.8*dz,z=.8*dx-.6*dz
 const octagon=(u,r)=>Math.max(Math.abs(u),Math.abs(z),.707107*(Math.abs(u)+Math.abs(z)))<r
 return octagon(x,12.2)&&p.y<site.y+14||octagon(x+20.6,8.4)&&p.y<site.y+10
}

export const hutTrail=[
 [46,662,-.55],[29,670,-2.7],[22,687,-6.5],[29,709,-11],[28,735,site.y],door(16)
]
function door(d){
 const [x,y,z]=hutPoint(0,0,d)
 return [x,z,y]
}
