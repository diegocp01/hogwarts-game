// Measure real frame time before the physics clamp. A single slow frame
// should not change detail. Sustained headroom is required for recovery.
export function frameBudget(){
 let level=0,seconds=0,frames=0,stable=0
 return dt=>{
  if(!Number.isFinite(dt)||dt<=0||dt>.5){
   seconds=frames=stable=0
   return level
  }
  seconds+=dt
  if(++frames<4||seconds<1)return level
  const fps=frames/seconds
  stable=fps>55?stable+seconds:0
  if(fps<45)level=Math.min(2,level+1)
  else if(stable>=10){level=Math.max(0,level-1);stable=0}
  frames=seconds=0
  return level
 }
}
