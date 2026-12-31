const $=id=>document.getElementById(id)
if(location.protocol==='file:'){
 for(const link of document.querySelectorAll('header a[href="../"]'))link.href='http://127.0.0.1:4640/'
}
const {bakes,before,final}=window.results
const looks={
 classroom:['Defence','Daylight crosses the desks and picks out the raised teaching platform.','detail'],
 stairs:['Grand Staircase','Light through the tall window catches the stone steps and the undersides of the next flight.','wide'],
 common:['Gryffindor','Firelight falls off behind the armchairs. The moving flames sit behind the iron grate.','wide'],
 library:['Library','Warm light gathers along the arches. Cooler light reaches the reading desks and floor.','detail'],
 office:['The office','The quietest change. Look at the shadow under the instruments and the cooler stone beneath the desk.','detail']
}
const slider=document.querySelector('#compare input')
let key='classroom'
function split(){
 $('compare').style.setProperty('--split',slider.value+'%')
 $('from').hidden=slider.value<16
 document.querySelector('.right').hidden=slider.value>85
 slider.setAttribute('aria-valuetext',slider.value+' percent earlier image')
}
slider.oninput=split
function render(){
 const phone=$('device').value==='phone',live=$('comparison').value==='live'
 const detail=$('angle').value==='detail'
 const shot=key+(detail?'-detail':'')+'.jpg'
 const asset=prefix=>'rooms/'+prefix+'-'+shot
 $('title').textContent=bakes[key].title
 $('note').textContent=looks[key][1]
 $('compare').classList.toggle('mobile',phone)
 $('from').textContent=live?'Live only':'Before'
 $('prior').src=$('before').href=asset(phone?'prior':live?'live':'old')
 $('prior').alt=bakes[key].title+(live?' with live effects only':' at 10a70cc')
 $('next').src=$('after').href=asset(phone?'mobile':'new')
 $('next').alt=bakes[key].title+' with baked and live lighting'
 $('before').textContent=live?'Open live only ↗':'Open before ↗'
 $('visit').href=(location.protocol==='file:'?'http://127.0.0.1:4640/':'../')+'?room='+key+(detail?'&detail':'')+(phone?'&quality=lite':'')
 $('visit').textContent='Fly here ↗'
 for(const el of $('tabs').children)el.setAttribute('aria-pressed',el.dataset.key===key)
 split()
}
for(const [id,[name,,view]] of Object.entries(looks)){
 const button=document.createElement('button')
 button.textContent=name
 button.dataset.key=id
 button.style.backgroundImage='url(rooms/new-'+id+(view==='detail'?'-detail':'')+'.jpg)'
 button.onclick=()=>{key=id;$('angle').value=view;render()}
 $('tabs').append(button)
}
$('angle').value=looks[key][2]
$('angle').onchange=render
$('comparison').onchange=()=>{
 if($('comparison').value==='live')$('device').value='desktop'
 render()
}
$('device').onchange=()=>{
 if($('device').value==='phone')$('comparison').value='base'
 render()
}
render()

const mb=n=>(n/1e6).toFixed(2)
const fmt=n=>n.toLocaleString('en-US')
const pair=(a,b)=>fmt(a)+'<span>→</span><b>'+fmt(b)+'</b>'
function table(section,title,columns,rows){
 const body=rows.map(row=>'<tr>'+row.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')
 const heads=columns.map(v=>'<th scope="col">'+v+'</th>').join('')
 $(section).insertAdjacentHTML('beforeend','<h3>'+title+'</h3><div class="scroll" tabindex="0"><table><thead><tr>'+heads+'</tr></thead><tbody>'+body+'</tbody></table></div>')
}
const keys=Object.keys(looks)
table('bakes','Cost per room',['Room','Lights','Bake time, s','Full, kB','Lite, kB','UVs included, kB'],
 keys.map(k=>{const {title,lights,seconds,full,lite,uv}=bakes[k];return [title,lights,seconds,...[full,lite,uv].map(n=>fmt(Math.round(n/1000)))]}))
const loads=[],frames=[]
function frameRow(name,a,b){
 return [name,...['fps','p95','p99','max','over33'].map(k=>pair(a[k],b[k])),pair(a.calls[1],b.calls[1]),pair(a.triangles[1],b.triangles[1])]
}
const labels=['Scene','FPS','p95 ms','p99 ms','Worst ms','>33.4 ms','Peak draws','Peak triangles']
for(const [mode,name] of [['desktop','Desktop'],['phone','Phone'],['desktop-slow','Desktop 4× CPU']]){
 for(const task of ['flight','match']){
  const a=before[mode][task],b=final[mode][task]
  const title=name+' · '+task
  loads.push([title,pair(a.ms,b.ms),...['readyBytes','startTransfer','bytes','transfer'].map(k=>pair(mb(a[k]),mb(b[k])))])
  if(task==='flight'){
   frames.push(frameRow(name+' · first 10 s',a.opening,b.opening),frameRow(name+' · Hall',a.hall,b.hall))
  }
  frames.push(frameRow(title,a.overall,b.overall))
 }
}
table('loads','Cold start and route totals',['Run','Ready, ms','Initial MB','Initial transfer MB','Route MB','Route transfer MB'],loads)
table('frames','Frame pacing',['Scene',...labels.slice(1)],frames)
table('interiors','Room entry at 4× CPU slowdown',labels,keys.flatMap(k=>['arrival','steady'].map(when=>frameRow(looks[k][0]+' · '+when,before.indoor.stats[k][when],final.indoor.stats[k][when]))))
const stressRows=['before','final'].map(k=>{
 const series=results[k].stress.history
 const sizes=[...new Set(series.map(f=>f[2]+' × '+f[3]))]
 return [k==='final'?'Current':'10a70cc',Math.min(...series.map(f=>f[1])),sizes.join(' → '),series.at(-1)[1],series.at(-1).slice(2,4).join(' × ')]
})
table('stress','Adaptive resolution at 24× CPU slowdown',['Build','Lowest 1 s FPS','Render sizes observed','Final FPS','Recovered size'],stressRows)
const aa=before.play.overview,bb=final.play.overview
$('play').innerHTML='<p>Full zoom-out recorded '+pair(aa.calls.join('–'),bb.calls.join('–'))+' draw calls at '+pair(aa.fps,bb.fps)+' FPS over 240 samples. The guided flight reached the pitch with '+pair(before.desktop.flight.contacts,final.desktop.flight.contacts)+' contacts. All nine routes passed the collision sweep.</p>'
table('play','Keyboard and touch',['Device','Outcome','Score','Seconds'],final.play.games.map((g,i)=>{
 const a=before.play.games[i]
 return [g.mode,g.winner?'Lost':'Won',pair(a.score.join('–'),g.score.join('–')),pair(a.seconds.toFixed(2),g.seconds.toFixed(2))]
}))
function photos(){
 const d=$('device').value
 $('other').innerHTML=Object.entries({flight:'Over the lake',hall:'Great Hall',match:'Quidditch',loss:'Loss',win:'Win'}).map(([k,v])=>{
  const file='-'+d+'-'+k+'.jpg'
  return '<div><a target="_blank" href="rooms/final'+file+'"><img loading="lazy" alt="'+v+'" src="rooms/final'+file+'"></a><b>'+v+'</b><a target="_blank" href="rooms/before'+file+'">Before</a><a target="_blank" href="rooms/final'+file+'">After</a></div>'
 }).join('')
}
photos()
for(const id of ['comparison','device'])$(id).addEventListener('change',photos)
