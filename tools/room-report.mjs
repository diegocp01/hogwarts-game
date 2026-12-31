// Assemble the offline comparison from Chrome's results. The report and
// screenshots are intentionally outside the static host build.
import {mkdir,copyFile,readFile,stat,writeFile} from 'node:fs/promises'
import {rooms} from '../src/rooms.js'
import assert from 'node:assert/strict'
import {join} from 'node:path'
const base=process.argv[2],dest='review/rooms'
const json=async file=>JSON.parse(await readFile(join(base,file+'.json'),'utf8'))
const data={bakes:{}}
const bakes=JSON.parse(await readFile('art/room-bakes.json','utf8'))
const poses={}
const files=Object.fromEntries(rooms.map(r=>[r.key,r.title]))
await mkdir(dest,{recursive:true})
for(const [folder,tag] of [['views-before','old'],['views-final','new'],['views-live','live'],['views-phone','mobile'],['views-phone-before','prior']]){
 const {log,errors}=await json(folder+'/views')
 assert.deepEqual(errors,[])
 assert.equal(log.length,rooms.length*2)
 const size=tag==='mobile'||tag==='prior'?'phone':'desktop'
 const cameras=log.map(v=>v.p)
 if(poses[size])assert.deepEqual(cameras,poses[size])
 else poses[size]=cameras
 for(const view of log){
  if(!['old','prior'].includes(tag))assert.equal(view.status,'ready')
  assert.equal(view.room.toLowerCase(),files[view.key].toLowerCase())
 }
 for(const {key} of rooms)for(const angle of ['','-detail']){
  const name=key+angle+'.jpg'
  await copyFile(join(base,folder,name),join(dest,tag+'-'+name))
 }
}
for(const {key,title} of rooms){
 const size=async suffix=>(await stat('assets/rooms/'+key+suffix)).size
 const {seconds,lights,samples,resolution}=bakes[key]
 const uv=await size('.bin')
 data.bakes[key]={title,lights,samples,resolution,seconds:+seconds.toFixed(2),uv,
  full:uv+await size('-flight.webp'),lite:uv+await size('-lite.webp')}
}
for(const name of ['before','final']){
 const result=data[name]={}
 for(const [key,group] of [['desktop',''],['phone',''],['desktop','-slow']]){
  const mode=result[key+group]={}
  for(const task of ['flight','match']){
   const {summary:s,resources}=await json(name+group+'/'+key+'-'+task)
   assert.deepEqual(s.errors,[])
   const loaded=resources.filter(r=>r[2]<=s.ms)
   s.startTransfer=loaded.reduce((n,r)=>n+r[3],0)
   s.maps=resources.filter(r=>/great-hall|rooms\//.test(r[0]))
   if(name==='final'){
    assert(!loaded.some(r=>/great-hall|rooms\//.test(r[0])))
    assert(s.startTransfer<(key==='phone'?12:15)*1e6)
    assert.equal(s.maps.length,+(task==='flight'))
    for(const b of Object.values(data.bakes)){
     assert(s.startTransfer+(key==='phone'?b.lite:b.full)+3000<(key==='phone'?12:15)*1e6)
    }
    if(task==='flight')assert(s.maps[0][0].endsWith('great-hall.webp'))
   }
   delete s.browser
   mode[task]=s
  }
 }
 result.play=await json(name+'/play')
 result.indoor=await json(name+'/indoor')
 result.stress=await json(name+'/stress')
 assert.deepEqual(result.indoor.errors,[])
 assert.deepEqual(result.play.errors,[])
 assert.deepEqual(result.play.games.map(g=>g.winner),[1,0,1,0])
 for(const device of ['desktop','phone'])for(const scene of ['flight','hall','match','loss','win']){
  const file=device+'-'+scene+'.jpg'
  await copyFile(join(base,name,file),join(dest,name+'-'+file))
 }
}
await writeFile(dest+'/results.js','window.results='+JSON.stringify(data,null,1)+'\n')
