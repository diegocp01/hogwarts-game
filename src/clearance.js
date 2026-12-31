// The planting mask follows the same cliff, paving and roof triangles as the renderer.
export function roofMap(){
 const n=800,step=3,offset=480
 const {min,max,ceil,floor}=Math
 const grid=new Float32Array(n*n).fill(-250)
 const footprint=new Uint8Array(n*n)
 function add(buffer,faces,category){
  if(category!=='castle'&&category!=='land'&&category!=='glass')return
  const built=category!=='land'
  const b=buffer,at=k=>(b[k]+offset)/step
  for(let i=0;i<faces.length;i+=3){
   let A=faces[i]*12,B=faces[i+1]*12,C=faces[i+2]*12
   if(b[A+2]>b[B+2]){const t=A;A=B;B=t}
   if(b[B+2]>b[C+2]){const t=B;B=C;C=t}
   if(b[A+2]>b[B+2]){const t=A;A=B;B=t}
   const z0=at(A+2),z1=at(B+2),z2=at(C+2)
   if(z0>=n||z2<0)continue
   const x0=at(A),x1=at(B),x2=at(C)
   const peak=max(b[A+1],b[B+1],b[C+1])
   const lo=max(0,floor(z0)),hi=min(n-1,floor(z2))
   if(lo===hi){
    const end=min(n-1,floor(max(x0,x1,x2)))
    for(let x=max(0,floor(min(x0,x1,x2)));x<=end;x++){
     const k=x+lo*n
     if(peak>grid[k])grid[k]=peak
     if(built)footprint[k]=1
    }
    continue
   }
   // Scan-convert horizontal strips and include both narrow end points.
   for(let z=lo;z<=hi;z++){
    const a=max(z,z0),c=min(z+1,z2)
    const u=x0+(x2-x0)*(a-z0)/(z2-z0),v=x0+(x2-x0)*(c-z0)/(z2-z0)
    const l=a<=z1?x0+(x1-x0)*(a-z0)/(z1-z0||1):x1+(x2-x1)*(a-z1)/(z2-z1||1)
    const r=c>=z1?x2+(x1-x2)*(z2-c)/(z2-z1||1):x1+(x0-x1)*(z1-c)/(z1-z0||1)
    const mid=z1>=a&&z1<=c?x1:u
    const from=max(0,floor(min(u,v,l,r,mid))),end=min(n-1,floor(max(u,v,l,r,mid)))
    for(let x=from;x<=end;x++){
     const k=x+z*n
     if(peak>grid[k])grid[k]=peak
     if(built)footprint[k]=1
    }
   }
  }
 }
 // Reserve the actual columns occupied by walls, bridges, stairs and paving.
 // Include neighbours to allow room for the spread of a large shrub.
 function occupied(x,z){
  const u=floor((x+offset)/step),v=floor((z+offset)/step)
  if(u<1||v<1||u>=n-1||v>=n-1)return false
  const k=u+v*n
  for(let i=-1;i<=1;i++){
   const h=k+n*i
   if(footprint[h]||footprint[h-1]||footprint[h+1])return true
  }
  return false
 }
 function height(x,z){
  const u=floor((x+offset)/step),v=floor((z+offset)/step)
  if(u<1||v<1||u>=n-1||v>=n-1)return -250
  const k=u+v*n
  return max(grid[k],grid[k+1],grid[k-1],grid[k+n],grid[k-n],
   grid[k-n-1],grid[k-n+1],grid[k+n-1],grid[k+n+1])
 }
 return {add,height,occupied}
}
