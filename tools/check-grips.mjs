// Sample the assembled player's meshes in Chrome, including the opening
// look-back. The node contact suite tests the individual fingers locally.
import assert from 'node:assert/strict'
const {chromium}=await import(process.env.PLAYWRIGHT_MODULE||'playwright')
const browser=await chromium.launch({channel:'chrome',args:['--enable-gpu','--ignore-gpu-blocklist']})
try{
 const page=await browser.newPage({viewport:{width:1440,height:810}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 await page.goto(process.env.GAME_URL||'http://127.0.0.1:4638/')
 await page.waitForFunction(()=>window.flight)
 const rows=await page.evaluate(async()=>{
  flight.freeze()
  const {Vector3:V,Scene}=await import('./vendor/three.module.js')
  const {gauntlets}=await import('./src/gauntlets.js')
  const {gripRadius}=await import('./src/gloves.js')
  const {shaft}=await import('./src/broom.js')
  const scene=new Scene(),fp=gauntlets(scene,flight.camera,{})
  const {rider}=flight
  const results=[]
  for(const mode of ['look back','reach','first person','hold','first person hold','first person portrait hold']){
   const first=mode.startsWith('first person'),turn=mode==='look back',hold=mode.endsWith('hold')
   flight.camera.aspect=mode.includes('portrait')?390/844:1440/810
   const mesh=first?scene.children[0]:rider.root.children[1]
   const {part,position}=mesh.geometry.attributes,pose=mesh.material.uniforms.pose.value
   const axis=new V(),tmp=new V(),offset=new V()
   let minGap=Infinity,maxLift=0,wristAngle=0,cuffAngle=0
   for(let i=0;i<=80;i++){
    const k=i/80,reach=turn?0:hold?1:k
    const motion={speed:81,reach,curl:hold?Math.min(1,k*3):0,draw:hold?Math.max(0,(k*3-1)/2):0,shock:hold?.12*(1-k):0}
    if(first)fp.update(0,{...motion,bank:0,first:true,sway:0,brace:0},true)
    else rider.update(0,1/60,{...motion,glance:turn?k:0})
    if(first)offset.setFromMatrixPosition(pose[0])
    for(const side of [-1,1]){
     const id=first?(side<0?3:4):(side<0?5:10)
     let near=Infinity,start=-1
     for(let j=0;j<position.count;j++){
      if(part.getX(j)!==id)continue
      if(start===-1)start=j
      tmp.fromBufferAttribute(position,j).applyMatrix4(pose[id]).sub(offset)
      const y=first?-.71-.139*tmp.z:shaft(tmp.z)
      const gap=Math.hypot(tmp.x,(tmp.y-y)/Math.hypot(1,first?.139:.32))-gripRadius
      near=Math.min(near,gap)
     }
     minGap=Math.min(minGap,near)
     if(!reach||side<0){
      maxLift=Math.max(maxLift,near)
      if(!first){
       // Average the two 24-vertex rings flanking the heel to get the
       // cuff direction, independent of the palm's rotation on the shaft.
       axis.set(0,0,0)
       for(let j=start+24;j<start+48;j++){
        axis.add(tmp.fromBufferAttribute(position,j+48))
        axis.sub(tmp.fromBufferAttribute(position,j))
       }
       axis.transformDirection(pose[id])
       tmp.set(0,-1,0).transformDirection(pose[id-1])
       cuffAngle=Math.max(cuffAngle,axis.angleTo(tmp)*180/Math.PI)
      }
     }
     else if(reach>=.8){
      // The rendered palm itself must stay straight. Checking only the
      // joint transform misses a bend modelled into the glove mesh.
      axis.set(0,0,0)
      for(let j=start+48;j<start+72;j++){
       axis.add(tmp.fromBufferAttribute(position,j+96))
       axis.sub(tmp.fromBufferAttribute(position,j))
      }
      axis.transformDirection(pose[id])
      if(first)tmp.set(0,0,-1).transformDirection(pose[2])
      else tmp.set(0,-1,0).transformDirection(pose[9])
      wristAngle=Math.max(wristAngle,axis.angleTo(tmp)*180/Math.PI)
      if(hold){
       if(tmp.set(0,1,0).transformDirection(pose[id]).y>=-.5)throw Error(mode+' palm facing up')
       if(tmp.set(1,0,0).transformDirection(pose[id]).x>=0)throw Error(mode+' thumb facing out')
      }
     }
    }
   }
   results.push({mode,minGap,maxLift,wristAngle,cuffAngle})
  }
  return results
 })
 console.table(rows)
 for(const row of rows){
  assert.ok(row.minGap>=-1e-6,row.mode+' pierced the handle')
  assert.ok(row.maxLift<.002,row.mode+' lifted a supporting glove')
  assert.ok(row.wristAngle<.01,row.mode+' folded the catching wrist')
  assert.ok(row.cuffAngle<30,row.mode+' bent the cuff away from the bracer')
 }
 // Check the requested angle in the winning close-up, after perspective
 // projection. A straight wrist alone cannot catch drooping fingertips.
 await page.goto(new URL('?quidditch',page.url()).href)
 await page.waitForFunction(()=>window.flight?.game.phase==='ready')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>flight.game.phase==='result',undefined,{timeout:80000})
 await page.keyboard.up('w')
 assert.equal(await page.evaluate(()=>flight.game.sim.winner),0,'Missed the reference catch')
 const dips=await page.evaluate(function measureTips(){
  const {rider,camera}=window.flight,body=rider.root,mesh=body.children[1]
  const {position,part}=mesh.geometry.attributes,palm=mesh.material.uniforms.pose.value[10]
  // The hand ends with five digits. Each section of a digit is a ring
  // of twelve vertices. Compare its last joint (.74) with its fingertip.
  let end=part.count-1
  while(end>=0&&part.getX(end)!==10)end--
  if(end<0)throw Error('Catching glove missing')
  const centre=(digit,section)=>{
   const p=body.position.clone().setScalar(0),v=p.clone()
   const offset=end-((4-digit)*18+17-section)*12
   for(let i=0;i<12;i++)p.add(v.fromBufferAttribute(position,offset-i))
   return body.localToWorld(p.multiplyScalar(1/12).applyMatrix4(palm)).project(camera)
  }
  return [0,1,2,3].map(i=>{
   const tip=centre(i,17),joint=centre(i,11)
   return Math.atan2(joint.y-tip.y,(tip.x-joint.x)*camera.aspect)*180/Math.PI
  })
 })
 console.log('Fingertips below horizontal (degrees)',dips.map(n=>+n.toFixed(1)))
 for(const angle of dips)assert.ok(Math.abs(angle-15)<3,'Fingertip angle '+angle)
 assert.deepEqual(errors,[])
}finally{await browser.close()}
