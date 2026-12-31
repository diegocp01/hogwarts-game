// From the running game console: await (await import('/tools/benchmark.js')).run()
export async function run(){
 const f=window.flight
 const wait=()=>new Promise(resolve=>requestAnimationFrame(resolve))
 if(!f||document.hidden||document.querySelector('dialog[open]'))throw Error('Open the game and close the guide first.')
 const {flight,renderer,pass}=f
 const course=[],aerial=[]
 function log(target){
  const [time,calls,triangles,t]=f.samples.at(-1)
  target.push({time,calls,triangles,t,where:f.zone(flight.state.p)})
 }
 function summarize(list){
  const elapsed=list.at(-1).time-list[0].time
  const gaps=list.slice(1).map(({time},i)=>time-list[i].time).sort((a,b)=>a-b)
  const calls=list.map(a=>a.calls)
  return {frames:list.length,elapsed,averageFPS:(1000*(list.length-1)/elapsed).toFixed(2),
   p95ms:gaps[Math.floor(.95*gaps.length)],maxGap:Math.max(...gaps),minCalls:Math.min(...calls),maxCalls:Math.max(...calls)}
 }
 f.overview(false);flight.guide()
 while(flight.state.auto){
  await wait();log(course)
 }
 if(course.at(-1).t<47)throw Error('Flight interrupted. Run again without steering.')
 f.overview(true)
 try{
  for(let i=0;i<30;i++)await wait()
  const start=performance.now()
  while(performance.now()-start<4000){await wait();log(aerial)}
  const gl=renderer.getContext()
  const report={sceneResolution:pass.resolution,canvas:[gl.drawingBufferWidth,gl.drawingBufferHeight],
   course:summarize(course),first10s:summarize(course.filter(s=>s.t<=10)),
   hall:summarize(course.filter(s=>s.where==='Great Hall')),aerial:summarize(aerial)}
  console.table(report);return report
 }finally{
  // Return only after the first playable frame has restored the pitch HUD
  // and targeting. A key sent in the aerial frame would have no target.
  f.overview(false)
  await wait()
 }
}
