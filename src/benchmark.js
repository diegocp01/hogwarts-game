// Optional, local-only hardware check. Use actual RAF timestamps before
// physics clamping. Abandon partial flights rather than reporting them as wins.
export function benchmark(game){
 const {state}=game.flight
 const route=state.auto
 if(!route)return
 const dialog=document.querySelector('dialog'),sheet=document.querySelector('#sheet')
 const badge=document.createElement('output')
 badge.className='timing'
 document.querySelector('#hud').appendChild(badge)
 const interrupted=()=>{invalid=true}
 let invalid=false,start=0,last=0,lastZone='',ready=0,next=0
 const samples=[],hall=[],opening=[],levels=new Set()
 let maxCalls=0
 document.addEventListener('visibilitychange',interrupted)
 function stats(data){
  if(!data.length)return null
  const sorted=data.slice().sort((a,b)=>a-b)
  return {frames:data.length,fps:+(data.length*1000/data.reduce((a,b)=>a+b)).toFixed(2),
   p95:+sorted[Math.floor((data.length-1)*.95)].toFixed(2),worst:+sorted.at(-1).toFixed(2)}
 }
 function finish(){
  document.removeEventListener('visibilitychange',interrupted)
  badge.remove()
  if(invalid||dialog.open||state.clock<route.duration||game.zone(state.p)!=='Quidditch Pitch')return
  const result={viewport:[innerWidth,innerHeight],readyMs:ready,qualityLevels:[...levels],
   peakDrawCalls:maxCalls,contacts:state.contacts,flight:stats(samples),opening:stats(opening),hall:stats(hall)}
  if(!result.hall||!result.opening)return
  sheet.innerHTML='<small>Black Lake · Great Hall · Pitch</small><h2>Flight results</h2>'+
   '<p>Measured on this device. No data leaves your browser.</p>'+
   '<table><thead><tr><th>Segment</th><th>FPS</th><th>95th %</th><th>Worst</th></tr></thead><tbody>'+
   [['First 10 s',result.opening],['Great Hall',result.hall],['Full flight',result.flight]].map(([label,s])=>
    '<tr><td>'+label+'</td><td>'+s.fps.toFixed(1)+'</td><td>'+s.p95.toFixed(1)+' ms</td><td>'+s.worst.toFixed(1)+' ms</td></tr>').join('')+
   '</tbody></table><p>Ready in '+(ready/1000).toFixed(2)+' s · Peak '+maxCalls+' draw calls</p>'+
   '<div class="settings"><button id="saveRun">Save results</button><button id="flyAgain">Run again</button><button id="carryOn">Continue</button></div>'
  document.getElementById('flyAgain').onclick=()=>location.reload()
  document.getElementById('carryOn').onclick=()=>dialog.close()
  document.getElementById('saveRun').onclick=()=>{
   const a=document.createElement('a')
   a.download='flight-results.json'
   a.href=URL.createObjectURL(new Blob([JSON.stringify(result,null,2)],{type:'application/json'}))
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),5000)
  }
  dialog.showModal()
 }
 function tick(now){
  if(invalid||state.auto!==route&&state.auto)return finish()
  if(!start){start=now;ready=Math.round(performance.now())}
  if(last){
   const dt=now-last
   samples.push(dt)
   if(now-start<=10000)opening.push(dt)
   if(lastZone==='Great Hall')hall.push(dt)
  }
  last=now
  lastZone=game.zone(state.p)
  maxCalls=Math.max(maxCalls,game.renderer.info.render.calls)
  levels.add(game.quality)
  if(now>next){
   next=now+500
   badge.textContent='Testing flight · '+Math.ceil(Math.max(0,route.duration-state.clock))+' s'
  }
  if(!state.auto)return finish()
  requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
