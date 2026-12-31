// A low frequency light probe grid, regenerated from the same triangles that
// the viewer displays. Shadowing inside a court must survive a camera turn,
// even when the entire occluding wing is out of the picture. Each voxel is
// about 1.8 metres across. Screen-space occlusion handles the finer relief.
export function skyField(parts,nx,ny,nz){
 const x0=240,y0=-220,z0=-45,cell=5
 const slice=nx*nz,count=slice*ny
 const solid=new Uint8Array(count)
 for(const {category,buffer:b,index} of parts){
  if(category!=='land'&&category!=='castle')continue
  for(let i=0;i<index.length;i+=3){
   const a=index[i]*12,c=index[i+1]*12,d=index[i+2]*12,id=b[a+8]
   if(id>5&&id!==11&&id!==12&&id!==15&&id!==33)continue
   const x=(b[a]-x0)/cell,y=(b[a+1]-y0)/cell,z=(b[a+2]-z0)/cell
   const dx=(b[c]-b[a])/cell,dy=(b[c+1]-b[a+1])/cell,dz=(b[c+2]-b[a+2])/cell
   const ex=(b[d]-b[a])/cell,ey=(b[d+1]-b[a+1])/cell,ez=(b[d+2]-b[a+2])/cell
   // Fine tracery, twigs and the edges of mouldings are not solid walls.
   const ax=dy*ez-dz*ey,ay=dz*ex-dx*ez,az=dx*ey-dy*ex
   if(ax*ax+ay*ay+az*az<.0016)continue
   const across=Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dz))
   const length=Math.max(Math.abs(ex),Math.abs(ey),Math.abs(ez))
   const rows=Math.ceil(length*1.56)
   for(let j=0;j<=rows;j++){
    const f=j/rows,u=x+ex*f,v=y+ey*f,w=z+ez*f
    const steps=Math.ceil(across*(1-f)*1.56),inc=(1-f)/(steps||1)
    for(let k=0;k<=steps;k++){
     const t=k*inc,X=Math.floor(u+dx*t),Y=Math.floor(v+dy*t),Z=Math.floor(w+dz*t)
     if(X>=0&&Y>=0&&Z>=0&&X<nx&&Y<ny&&Z<nz)solid[X+Z*nx+Y*slice]=1
    }
   }
  }
 }
 return {solid,origin:[x0,y0,z0],size:[nx*cell,ny*cell,nz*cell]}
}

// About 110 million voxel visits. Run in parallel with the roof map,
// vegetation, static sun atlas, audio setup and GPU resource creation.
export function traceSky(solid,grid,nx,ny,nz){
 const slice=nx*nz,count=slice*ny
 // March sixteen bundles of parallel rays down the volume. The second
 // channel tracks nearby blockage more strongly than the distant skyline.
 // Padded slices allow rays entering from outside to begin in open air.
 const loss=new Uint16Array(count),local=new Uint16Array(count)
 const stride=nx+4,ray=new Uint8Array((nz+4)*stride*2),plane=ray.length/2
 const dirs=[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1],
  [1,2],[2,1],[-1,2],[-2,1],[1,-2],[2,-1],[-1,-2],[-2,-1]]
 for(const [dx,dz] of dirs){
  ray.fill(0)
  const delta=dx+dz*stride,falloff=Math.round(3.9*Math.hypot(dx,1,dz))
  for(let y=ny-1;y>=0;y--){
   const dst=(y&1)*plane
   let p=y*slice
   for(let z=0;z<nz;z++){
    let i=dst+(z+2)*stride+2,src=plane-dst+(z+2)*stride+2+delta
    for(let end=i+nx;i<end;i++,p++,src++){
     const shade=ray[src]
     loss[p]+=shade
     local[p]+=Math.max(0,shade-188)
     ray[i]=solid[p]?255:Math.max(0,shade-falloff)
    }
   }
  }
 }
 // A three-tap separable tent softens grid steps across diagonals. Store
 // alongside window energy to keep within WebGL's 16 fragment texture slots.
 function smooth(field,offset,scale){
  const scratch=new Uint16Array(count)
  for(let i=1;i<count-1;i++)scratch[i]=(field[i-1]+2*field[i]+field[i+1])>>2
  for(let i=nx;i<count-nx;i++)field[i]=(scratch[i-nx]+2*scratch[i]+scratch[i+nx])>>2
  for(let y=1;y<ny-1;y++)for(let z=1;z<nz-1;z++){
   let i=y*slice+z*nx,ptr=offset+4*nx*(y+z*ny)
   for(let end=i+nx;i<end;i++,ptr+=4)grid[ptr]=(field[i-slice]+2*field[i]+field[i+slice])*scale
  }
 }
 smooth(loss,2,.25/dirs.length)
 smooth(local,3,.25*255/(67*dirs.length))
 return grid
}
