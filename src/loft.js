import * as T from '../vendor/three.module.js'
const {sin,cos,PI,min,max}=Math,tau=2*PI,cloth=0
const V=(...args)=>new T.Vector3(...args)
export const pleating=(phi,t)=>.73*sin(7*phi+t*2)+.32*cos(4*phi-t*3.1)

// Make continuous lofts rather than stacking primitives at seams. 'path' is
// a series of [x,y,z,radius,depth?] sections, with optional pleats.
export function batch(){
 const p=[],c=[],uv=[],part=[],idx=[]
 let joint=0
 function point(x,y,z,col,id,u,v,lightness=1){
  p.push(x,y,z);uv.push(u,v);part.push(joint,id)
  c.push((col>>16)*lightness/255,((col>>8)&255)*lightness/255,(col&255)*lightness/255)
 }
 function quad(a,b,d,e){idx.push(a,b,d,b,e,d)}
 function tube(path,col,id=cloth,n=12,pleat=0,open=false){
  const start=p.length/3,points=path.map(a=>V(...a))
  const tangent=V(),u=V(1,0,0),v=V(),q=V()
  for(let i=0;i<points.length;i++){
   tangent.subVectors(points[min(i+1,points.length-1)],points[max(0,i-1)]).normalize()
   if(Math.abs(tangent.dot(u))>.999)u.set(0,0,1)
   v.crossVectors(tangent,u).normalize()
   u.crossVectors(v,tangent)
   const t=i/(points.length-1),a=path[i]
   for(let j=0;j<n;j++){
    const phi=tau*j/n
    const f=pleat*pleating(phi,a[6]??t)
    q.copy(points[i]).addScaledVector(u,a[3]*cos(phi)*(1+f)).addScaledVector(v,(a[4]??a[3])*sin(phi)*(1+f))
    point(q.x,q.y,q.z,col,id,j/n,t,(a[5]??1)*(.965+f*1.8))
    if(i){
     const k=start+(i-1)*n, m=(j+1)%n
     quad(k+j,k+m,k+n+j,k+n+m)
    }
   }
  }
  if(open)return
  const end=start+(path.length-1)*n
  for(let j=2;j<n;j++)idx.push(start,start+j,start+j-1,end,end+j-1,end+j)
 }
 function oval(x,y,z,w,h,d,col,id=cloth,n=12,m=8){
  const path=[]
  for(let i=0;i<=m;i++){
   const a=(i/m-.5)*3.132
   path.push([x,y+h*sin(a),z,w*cos(a),d*cos(a)])
  }
  tube(path,col,id,n)
 }
 function mesh(mat,dynamic=false){
  const g=new T.BufferGeometry()
  for(const [name,a,k] of [['position',p,3],['dye',c,3],['uv',uv,2],['part',part,2]])g.setAttribute(name,new T.Float32BufferAttribute(a,k))
  g.setIndex(idx);g.computeVertexNormals()
  if(dynamic)for(const key of ['position','normal'])g.attributes[key].setUsage(T.DynamicDrawUsage)
  const obj=new T.Mesh(g,mat)
  // Skinning changes the rest bounds. Use one conservative rider sphere.
  g.boundingSphere=new T.Sphere(V(),5.6)
  return obj
 }
 return {tube,oval,point,quad,mesh,bone(n){joint=n},count:()=>p.length/3}
}
