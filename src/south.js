import {greatHall} from './hall.js'
import {entranceCourt} from './court.js'
import {longBridge} from './viaduct.js'
import {baseX,baseZ,bearing,galleryFloor} from './survey.js'
import {lamp} from './lanterns.js'
import {
  tau,half,sin,cos,seed,place,radial,face,block,beam,turn,profile,ridge,disk,finish,WALL,
  TRIM,SLATE,COPPER,PAVING,BRASS,BLACK,PANE,CARVE
} from './mesh.js'
import {arch,opening,windowAt,slit,gate,finial,buttress,dormer,ring,corbels,turret} from './detail.js'

export function rose(x,y,z,r,count=12,clock=false){
 disk(x,y,z,r,0,BLACK,48)
 disk(x,y,z+.08,r,r*.89,CARVE,48)
 disk(x,y,z+.15,r*.85,r*.806,BRASS,48)
 for(let i=0;i<count;i++){
  let a=i*tau/count,c=cos(a),s=sin(a)
  if(!clock){
   disk(x+r*.61*c,y+r*.61*s,z+.16,r*.177,0,PANE,14,.91)
   disk(x+r*.61*c,y+r*.61*s,z+.18,r*.186,r*.15,TRIM,14)
   beam([x+c*r*.23,y+s*r*.23,z+.21],[x+c*r*.45,y+s*r*.45,z+.21],.21,.2,TRIM)
  }else{
   beam([x+c*r*.65,y+s*r*.65,z+.22],[x+c*r*.78,y+s*r*.78,z+.22],r*.04,.17,BRASS)
  }
 }
 disk(x,y,z+.2,r*.33,r*.276,BRASS,28)
 if(clock){
  for(let a of [.84,2.71])beam([x-r*.14*cos(a),y-r*.14*sin(a),z+.4],[x+r*.67*cos(a),y+r*.67*sin(a),z+.4],r*.04,.23,BRASS)
 }
 disk(x,y,z+.55,.12*r,0,BRASS,16)
}
function entry(){
 place(baseX,0,baseZ,bearing,()=>{
  // F1114C. The through-porch widens in steps between the double doors and
  // the top of the granite stair. Successive orders share a spring line.
  place(78.36,0,0,-half,()=>{
   const d=15.54
   gate(0,galleryFloor,.05,10.56,19.67,2)
   block(0,-.24,d*.5,24,galleryFloor-.07,d,PAVING)
   block(0,galleryFloor-.46,4.813,16,.46,9.626,PAVING)
   for(const [front,back,w,span] of [[9.58,0,14.1,28],[10.42,9.58,14.9,28],[11.37,10.42,15.94,28],[12.46,11.37,17.68,28],[13.86,12.46,19.01,28],[d,13.86,20.78,28]]){
    const height=16.3+w*.495
    opening(0,0,(back+front)*.5,w,height,front-back,span,40.53,WALL,.91,true,0,22)
    arch(0,0,front+.018,w,height,.46,TRIM,.84,true,22,.23)
    arch(0,0,front+.052,w+.77,height+.37,.32,CARVE,1,true,22,.15)
    for(let k of [-1,1]){
     let x=k*(w*.5+.33)
     turn(x,0,front+.12,.32,.32,height-.84*w,TRIM,10)
     for(let [yy,r,h] of [[.06,.69,3.02],[3.07,.55,.5],[height-.84*w-.57,.55,.59]])ring(x,yy,front+.12,r,h,8,CARVE)
    }
   }
   for(let k of [-1,1]){
    block(k*19.12,0,5.98,10.46,40.32,11.95)
    for(let j of [2.36,7.85]){
     const X=k*6.78
     block(X,3.27,j,.93,.67,1.77,TRIM)
     turn(X,3.86,j,.41,.41,10.41,TRIM,10)
     ring(X,13.92,j,.59,.72,10,TRIM)
    }
    lamp(k*6.03,galleryFloor,4.96,5.58,.597)
   }
   ridge(0,39.91,6.47,49.87,18.73,17,6.96)
  })
  place(93.9,0,0,-half,()=>{
   rose(0,30.86,.4,3.49,12,true)
   for(const k of [-1,1]){
    lamp(k*13.45,0,4.24,8.06,.84)
    buttress(k*12.39,0,0,3.57,3,39.6,3,13)
    windowAt(k*17.55,9,-3.51,4,20,1)
    beam([12.6*k,33,1],[0,58,1],1.37,1.35,TRIM)
    for(let i=0;i<9;i++)block(k*(12-i*1.4),33+i*2.76,.19,1.55,3.62,1.08,TRIM)
   }
   face([-12,34.1,.26],[12,34.1,.26],[0,57.5,.26],null,WALL)
   rose(0,44,.39,4.68)
   finial(0,57.5,1,8,.59)
   for(let k of [-1,1])turret(k*23,0,-5.31,2.94,41,18,{levels:3})
  })
 })
 finish('Entrance Hall')
}
function staircaseTower(){
 place(838,0,733,0,()=>{
  const r=39.7,N=96
  turn(0,-99,0,r+6,r,91,WALL,N,1,false)
  turn(0,-8,0,r,r,164,WALL,N,1,false)
  profile(0,0,0,[[59,39.66],[60,41.3],[61.3,41.3],[61.8,39.64],[63,39.64],[63.55,40.6],[64.27,40.6],[64.6,r]],TRIM,N)
  // Recessed sandstone band at the level of the upper stair landings.
  radial(64,r,()=>block(0,60.8,1.16,1.82,.78,1.3,TRIM,.8))
  // Stacks of slit windows and the slightly larger windows at the stair landings.
  for(let row=0;row<10;row++){
   let y=row===3?71:row===0?25:27+row*13
   radial(26,r, (i)=>{
    if(row===1||row===2) return
    if((row===0||row===3)&&i%2) return
    slit(0,y,.045,row===0?2.75:1.82,row===0?7:4.65)
   },.14)
  }
  corbels(0,154,0,r,6.7,3.9,64,true)
  turn(0,160.5,0,44.78,44.78,27,WALL,N,1,false)
  radial(28,44.76,()=>slit(0,169,.04,2.05,4.6))
  profile(0,0,0,[[185,44.78],[186,45.4],[186.9,45.4],[187.6,46.6],[188.8,46.6]],TRIM,N)
  turn(0,188.55,0,48.25,.79,138.45,SLATE,N,.94,false)
  // Eight lines of progressively smaller dormers on the conical cap.
  for(let j=0;j<10;j++){
   let yy=194+j*11.43,rr=48.25-(yy-188.55)*.343,w=3.66-j*.154
   radial(8,rr+.49,()=>dormer(0,yy,.1,w,w*1.58,w*1.27),-.4)
  }
  turn(0,314,0,5.3,1.4,15,COPPER,48)
  finial(0,325,0,39,1.57)
  // Arrow and pierced pennant on the tall green terminal.
  place(0,361.41,0,-.55,()=>{
   beam([-4.34,0,0],[4.48,0,0],.15,.15,BRASS)
   for(let s of [-1,1]){
    beam([-4.39,0,0],[-2.56,1.17*s,0],.19,.16,BRASS)
    face([1.76,0,0],[2.88,1.19*s,0],[4.42,.94*s,0],[3.79,0,0],COPPER)
   }
   disk(-.98,0,0,.78,.52,BRASS,20)
  })
  // The round base emerges gradually from the slate pitch. Each of the
  // three upper rooms projects again on its own stepped, pointed corbel.
  place(0,0,0,1.89,()=>{
   turn(0,204,26.03,9.48,9.19,59.86,WALL,40)
   ring(0,262.36,26.03,9.49,1.68,40,TRIM)
   turn(0,264.03,26.03,9.78,.14,21.88,SLATE,40)
   finial(0,285.46,26.03,4.27,.31)
   radialOffice()
   for(let k=-1;k<=1;k++)place(k*6.65,k?239.71:248.17,k?32.38:36.9,0,()=>{
    const r=k?4.49:4.73,h=k?25.31:25.63
    profile(0,0,0,[[0,.12],[1.64,.88],[2,1.31],[2.37,1.13],[3.61,2.45],[3.88,2.79],[4.31,2.54],[5.69,r],[6.11,r+.22],[6.47,r]],TRIM,24)
    turn(0,6.43,0,r,r,h,WALL,32)
    for(let t of [7.42,7.96,19.75,6.41+h-1.49])ring(0,t,0,r+.16,.27,32,TRIM)
    radial(8,r,(i,a)=>{
     if(cos(a)<-.26)return
     slit(0,11,.083,1.39,5.14)
     windowAt(0,21.5,.02,1.62,5.81,1,true,i%3===0?.77:.12)
    })
    corbels(0,h+5.4,0,r,1.21,1.41,22)
    turn(0,h+7.3,0,r+1.14,.14,k?13.86:16.02,SLATE,32)
    finial(0,h+(k?21.08:23.15),0,4.91,.27)
   })
   function radialOffice(){
    place(0,0,26.03,0,()=>radial(14,9.3,(i,a)=>{
     if(cos(a)<.17)return
     for(let h of [239,249])slit(0,h,.052,1.33,4.47)
    }))
   }
  })
 })
 finish('Grand Staircase Tower & Headmaster’s Office')
}
export function south(){
 seed(183)
 greatHall();seed(183);entry();staircaseTower();entranceCourt();longBridge()
}
