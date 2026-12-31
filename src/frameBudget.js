// Keep canvas pixels aligned with the display. Spend extra samples on scene
// edges at 1x, where a diagonal broom shaft may be only one pixel across.
export function renderBudget(width,height,dpr,lite,level){
 const pixels=width*height
 const output=Math.min(dpr,2,Math.sqrt((lite?1100000:5600000)/pixels))
 // A Retina canvas needs more source detail even at the lowest Full level.
 const floor=Math.min(1800000,Math.max(1100000,pixels*output*output/3))
 const limit=(lite?[980000,570000,340000]:[5600000,2800000,floor])[level]
 const density=lite?output:Math.max(output,[2,1.35,1][level])
 return {output,scene:Math.min(limit,pixels*density*density)}
}

// Measure real frame time before the physics clamp. A single slow frame
// should not change detail. Sustained headroom is required for recovery.
export function frameBudget(){
 let level=0,seconds=0,frames=0,stable=0
 return dt=>{
  if(!Number.isFinite(dt)||dt<=0||dt>.5){
   seconds=frames=stable=0
   return level
  }
  // Bound a one-off upload or OS pause to a single 15 FPS sample. It
  // still contributes, but cannot cost a full tier for the next ten seconds.
  seconds+=Math.min(dt,1/15)
  if(++frames<4||seconds<1)return level
  const fps=frames/seconds
  stable=fps>55?stable+seconds:0
  if(fps<45)level=Math.min(2,level+1)
  else if(stable>=10){level=Math.max(0,level-1);stable=0}
  frames=seconds=0
  return level
 }
}
