const $=id=>document.getElementById(id)
const slider=document.querySelector('input')
function show(){
 const [source,key]=$('scene').value.split('/')
 const device=$('device').value,name=device+'-'+key+'.jpg'
 $('left').src=$('previous').href=source+'/'+name
 $('right').src=$('current').href='after/'+name
 $('b').textContent=source==='off'?'Bake off':'Before'
 $('a').textContent=source==='off'?'Bake on':'After'
 $('compare').classList.toggle('phone',device==='phone')
}
slider.oninput=()=>$('compare').style.setProperty('--split',slider.value+'%')
$('scene').onchange=$('device').onchange=show
show()
const pair=(a,b)=>'<span>'+a+' → </span>'+b
const number=n=>n.toLocaleString('en-US')
const mb=n=>(n/1e6).toFixed(2)
const spread=range=>range.map(number).join('–')
const table=(head,rows)=>'<div class="scroll"><table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(d=>'<td>'+d+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
const {before,after,play,controls}=results
const groups=['desktop','phone']
const match='phone-match',flight='phone-flight'
$('findings').innerHTML=[
 [mb(before[flight].bytes)+' → '+mb(after[flight].bytes)+' MB','The original phone download included the full portrait and desktop textures. Lite uses smaller maps and the existing lighter head mesh in flight.'],
 [(before[match].overall.triangles[1]/1e6).toFixed(2)+' → '+(after[match].overall.triangles[1]/1e6).toFixed(2)+' M','Peak triangles per phone match frame fell after avoiding a second render of the whole landscape for distant water.'],
 ['0 of 2 → 2 of 2','The first assisted match lost on both displays when the simulation changed its step count with frame timing. Both won with fixed 120 Hz physics.']
].map(([n,t])=>'<div><b>'+n+'</b><p>'+t+'</p></div>').join('')
const loads=[],frames=[],counts=[],details=[]
for(const device of groups){
 const label=device==='phone'?'Phone':'Desktop'
 for(const game of ['flight','match']){
  const id=device+'-'+game,a=before[id],b=after[id],title=label+' '+game
  const delta=(k,f=String)=>pair(f(a[k]),f(b[k]))
  loads.push([title,delta('ms',number),delta('bytes',mb),delta('resolution',v=>v.join(' × '))])
  details.push([title,delta('readyBytes',number),delta('bytes',number),delta('transfer',number),delta('contacts'),delta('errors',v=>v.length)])
  const scenes=game==='match'?[['overall','Full match']]:[['opening','Opening 10 s'],['hall','Great Hall'],['overall','Full flight']]
  for(const [part,title] of scenes){
   const get=(k,f=String)=>pair(f(a[part][k]),f(b[part][k]))
   const scene=label+' · '+title
   frames.push([scene,...['fps','p95','p99','max','over33'].map(k=>get(k))])
   counts.push([scene,get('calls',spread),get('triangles',spread),get('frames',number),get('seconds')])
  }
 }
}
$('numbers').innerHTML=table(['Cold start','Ready (ms)','Download (MB)','Render size'],loads)+
 table(['Scene','FPS','P95 (ms)','P99 (ms)','Worst (ms)','Over 33.4 ms'],frames)+
 table(['Scene','Draw calls','Triangles','Frames','Seconds'],counts)+
 '<details><summary>Encoded bytes, transfer sizes, collisions and errors</summary>'+
 table(['Run','Ready bytes','Total bytes','Transfer bytes','Contacts','Errors'],details)+'</details>'+
 '<h3>Holding W or Fly with steering assist</h3>'+table(['Screen','Catch time (s)','Gryffindor – Slytherin'],groups.map(d=>{
  const a=before[d+'-match'],b=after[d+'-match']
  return [d,pair(a.playTime,b.playTime),pair(a.score.join(' – '),b.score.join(' – '))]
 }))
$('response').innerHTML=table(['Input time','Turn (°)','Bank (°)','Speed (units/s)','Field of view (°)'],controls.before.map(([frame,...v],i)=>[Math.round(frame/60*1000)+' ms',...v.map((n,j)=>pair(n,controls.after[i][j+1]))]))
$('play').innerHTML='<p>Chrome '+play.version+' · Tested take-over, steering, simultaneous touch input, a short start followed by a deliberate coast, rematch, replay, skip and return to free flight. Full zoom-out used '+spread(play.overview.calls)+' draw calls at '+play.overview.fps+' FPS. A separate four-second aerial check measured 60.01 FPS on each build with the same 112–219 draw calls and a worst rounded interval of 17 ms. The browser logged '+play.errors.length+' errors.</p>'+
 table(['Screen','Test','Result','Score','Seconds'],play.games.map(g=>[g.mode,g.attempt?'Rematch '+g.attempt:'Coast',g.winner?'Loss':'Win',g.score.join(' – '),g.seconds.toFixed(2)]))
$('gallery').innerHTML=groups.flatMap(d=>['loss','win'].map(key=>{
 const name='after/'+d+'-'+key+'.jpg'
 return '<a href="'+name+'"><img loading="lazy" src="'+name+'" alt="'+d+' '+key+'">'+d+' · '+key+'</a>'
})).join('')+'<a href="after/phone-landscape.jpg"><img loading="lazy" src="after/phone-landscape.jpg" alt="Landscape touch controls">Phone · landscape</a>'
