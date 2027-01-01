// Plan coordinates follow the 1500 x 925 layout sheet. Y is height over the forecourt.
export const PI=Math.PI, tau=2*PI, half=PI/2, {sin,cos,atan2,hypot}=Math
export const WALL=0,TRIM=1,SLATE=2,COPPER=3,WOOD=4,PAVING=5,IRON=6,BRASS=7,BLACK=8,PANE=9,GLASS=10,CARVE=11,ROCK=12,HILL=13,TREE=14,GRASS=15,PATH=16,DIAL=19,FLAME=20,VITRAIL=21,FABRIC=22,PORCELAIN=23,GLAZING=24,LEAF=25,CLAY=26,FLOWER=27,PORTRAIT=28,MARBLE=29,PLASTER=30,GILT=31
export const COBBLES=32,GRANITE=33,EMBER=34,PITCH_GOLD=41
export const clamp=(x,l=0,h=1)=>Math.min(h,Math.max(l,x))
export const mix=(a,b,t)=>a+(b-a)*t
export function smooth(a,b,x){let t=clamp((x-a)/(b-a)); return t*t*(3-2*t)}
let state=97
export function seed(v){state=v}
export function rnd(a=0,b=1){state=(Math.imul(1664525,state)+1013904223)>>>0;return a+(b-a)*state/4294967296}
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
export const scale=(a,s)=>[a[0]*s,a[1]*s,a[2]*s]
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
export const unit=a=>scale(a,1/(hypot(...a)||1))
export const normal=(a,b,c)=>unit(cross(sub(b,a),sub(c,a)))
export const up=[0,1,0]
let f=[0,0,0,1,0]
export const point=([x,y,z])=>[f[0]+x*f[3]-z*f[4],f[1]+y,f[2]+x*f[4]+z*f[3]]
export function place(x,y,z,angle,fn){
 const old=f,u=cos(angle),v=sin(angle)
 f=[...point([x,y,z]),f[3]*u-f[4]*v,f[3]*v+f[4]*u]
 fn()
 f=old
}
export function segment(x1,z1,x2,z2,fn){
 const a=atan2(z2-z1,x2-x1),l=hypot(z2-z1,x2-x1)
 place((x1+x2)*.5,0,(z1+z2)*.5,a,()=>fn(l))
}
export function radial(n,r,fn,start=0){
 for(let i=0;i<n;i++){
  const a=start+i*tau/n
  place(-r*sin(a),0,r*cos(a),a,()=>fn(i,a))
 }
}

let data=new Float32Array(12*65536),indices=new Uint32Array(98304),nv=0,ni=0
export let parts=[]
export function finish(name,category='castle'){
 if(!nv)return
 let buffer=data.slice(0,nv*12),index=nv<65536?new Uint16Array(indices.subarray(0,ni)):indices.slice(0,ni)
 parts.push({name,category,buffer,index})
 nv=ni=0
}
export function takeParts(){const p=parts;parts=[];data=new Float32Array(12*65536);indices=new Uint32Array(98304);return p}
function room(){
 if(nv*12+48>=data.length){const a=new Float32Array(data.length*2);a.set(data);data=a}
 if(ni+6>=indices.length){const a=new Uint32Array(indices.length*2);a.set(indices);indices=a}
}
// The last four floats encode surface, tone, local occlusion and a material-specific parameter.
function put(p,n,u,v,m,g,o,s){
 let i=nv++*12
 data[i++]=f[0]+p[0]*f[3]-p[2]*f[4];data[i++]=f[1]+p[1];data[i++]=f[2]+p[0]*f[4]+p[2]*f[3]
 data[i++]=n[0]*f[3]-n[2]*f[4];data[i++]=n[1];data[i++]=n[0]*f[4]+n[2]*f[3]
 data[i++]=u;data[i++]=v;data[i++]=m;data[i++]=g;data[i++]=o;data[i]=s
}
export function vertex(p,n,u,v,m,g=1,o=1,s=0){room();put(p,n,u,v,m,g,o,s);return nv-1}
export function tri(a,b,c){room();indices[ni++]=a;indices[ni++]=b;indices[ni++]=c}
export function quad(a,b,c,d){tri(a,b,c);tri(a,c,d)}
export function face(a,b,c,d,m=WALL,g=1,uv=null,o=1,s=0){
 room()
 const n=normal(a,b,c),top=Math.abs(n[1])>.78,z=Math.abs(n[0])>.708&&!top
 const i=nv
 function vert(p,j){
  put(p,n,uv?uv[j*2]:(z?p[2]:p[0]),uv?uv[j*2+1]:(top?p[2]:p[1]),m,g,typeof o==='number'?o:o[j],typeof s==='number'?s:s[j])
 }
 vert(a,0);vert(b,1);vert(c,2);tri(i,i+1,i+2)
 if(d){vert(d,3);tri(i,i+2,i+3)}
}
export function plane(x,y,z,w,h,m,g=1,o=1,s=0){
 face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],m,g,null,o,s)
}
// Boxes use the center of the lower surface as origin.
export function block(x,y,z,w,h,d,m=WALL,g=1,ao=1){
 let l=x-w/2,r=x+w/2,b=z-d/2,t=z+d/2,Y=y+h
 let a=[l,y,t],b0=[r,y,t],c=[r,Y,t],e=[l,Y,t],a1=[l,y,b],b1=[r,y,b],c1=[r,Y,b],e1=[l,Y,b]
 // The scanned grain runs up the V axis. Follow the long dimension of
 // individual oak boards, including horizontal rails and tabletops.
 const alongX=m===WOOD&&w>h,alongZ=m===WOOD&&d>h,topX=m===WOOD&&w>d
 face(a,b0,c,e,m,g,alongX?[y,l,y,r,Y,r,Y,l]:null,ao)
 face(b1,a1,e1,c1,m,g,alongX?[y,r,y,l,Y,l,Y,r]:null,ao)
 face(b0,b1,c1,c,m,g,alongZ?[y,t,y,b,Y,b,Y,t]:null,ao)
 face(a1,a,e,e1,m,g,alongZ?[y,b,y,t,Y,t,Y,b]:null,ao)
 face(e,c,c1,e1,m,g,topX?[t,l,t,r,b,r,b,l]:null)
 face(a1,b1,b0,a,m,g*.79,topX?[b,l,b,r,t,r,t,l]:null)
}
export function beam(a,b,w,d=w,m=TRIM,g=1){
 const u=unit(sub(b,a)),v=unit(cross(u,Math.abs(u[1])>.995?[0,0,1]:up)),k=cross(v,u)
 let p=[],q=[]
 for(let [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]]){
  let s=add(scale(v,i*w*.5),scale(k,j*d*.5));p.push(add(a,s));q.push(add(b,s))
 }
 const run=m===WOOD?hypot(...sub(b,a)):0
 for(let i=0;i<4;i++){
  const width=i%2?w:d,U=a[0]+a[2]*.78+i*.63,V=a[1]+a[0]*.37
  const grain=run?[U,V,U+width,V,U+width,V+run,U,V+run]:null
  face(p[i],p[(i+1)%4],q[(i+1)%4],q[i],m,g,grain)
 }
 face(...p,m,g);face(...q,m,g)
}
export function turn(x,y,z,r,R,h,m=WALL,n=24,g=1,cap=true,smoothSides=n>11,offset=0){
 const slope=(r-R)/h,di=1/hypot(1,slope),arc=tau/n, l=hypot(h,r-R)
 // Close the last masonry joint onto the first. Conical roofs use the local
 // circumference instead, so the slater can reduce the count up the slope.
 const wrap=m===WALL||m===TRIM||m===CARVE||m===SLATE||m===COPPER?tau*r:0
 const a=[],b=[]
 for(let i=0;i<=n;i++){
  const ang=offset+i*arc,s=sin(ang),c=cos(ang)
  a.push([x+s*r,y,z+c*r]);b.push([x+s*R,y+h,z+c*R])
  const u=i*arc*(m===SLATE?(r+R)*.65:r),vv=m===SLATE?0:y
  if(smoothSides){
   const norm=[s*di,slope*di,c*di]
   let p=vertex(a[i],norm,u,vv,m,g,1,wrap),q=vertex(b[i],norm,u,vv+l,m,g,1,m===SLATE?tau*R:wrap)
   if(i)quad(p-2,p,q,q-2)
  }else if(i){
   let du=arc*r;face(a[i-1],a[i],b[i],b[i-1],m,g,[u-du,vv,u,vv,u,vv+l,u-du,vv+l],1,m===SLATE?0:wrap)
  }
 }
 if(cap){
  for(let i=1;i<n-1;i++){
   if(R>.001)face(b[0],b[i],b[i+1],null,m,g)
   if(r>.001)face(a[0],a[i+1],a[i],null,m,g*.78)
  }
 }
}
export function profile(x,y,z,p,m,n=24,g=1){
 for(let i=1;i<p.length;i++){
  const [y0,r]=p[i-1],[y1,R,mat=m,tone=g]=p[i]
  turn(x,y+y0,z,r,R,y1-y0,mat,n,tone,false)
 }
}
export function ridge(x,y,z,w,d,h,hip=0,m=SLATE,g=1){
 const l=x-w/2,r=x+w/2,t=z+d/2,b=z-d/2,Y=y+h
 const a=[l,y,t],c=[r,y,t],e=[r,y,b],j=[l,y,b],p=[l+hip,Y,z],q=[r-hip,Y,z]
 const length=hypot(d/2,h),uv=[0,0,w,0,w-hip,length,hip,length]
 face(a,c,q,p,m,g,uv);face(e,j,p,q,m,g,uv)
 const edge=[0,0,d,0,d/2,hypot(h,hip)]
 face(j,a,p,null,hip?m:WALL,hip?g:1,edge)
 face(c,e,q,null,hip?m:WALL,hip?g:1,edge)
 face(j,e,c,a,m,g*.7)
}
export function spire(x,y,z,w,d,h,m=SLATE,g=1){
 const r=w/2,b=d/2
 let a=[x-r,y,z+b],c=[x+r,y,z+b],e=[x+r,y,z-b],j=[x-r,y,z-b],p=[x,y+h,z]
 let u=[0,0,w,0,r,hypot(b,h)],v=[0,0,d,0,b,hypot(r,h)]
 face(a,c,p,null,m,g,u);face(c,e,p,null,m,g,v);face(e,j,p,null,m,g,u);face(j,a,p,null,m,g,v)
}
// Ring or medallion on a facade, facing +Z.
export function disk(x,y,z,r,R,m,n=32,g=1){
 for(let i=0;i<n;i++){
  let a=tau*i/n,b=tau*(i+1)/n
  const at=(t,d)=>[x+cos(t)*d,y+sin(t)*d,z]
  face(at(a,r),at(b,r),at(b,R),R?at(a,R):null,m,g)
 }
}
