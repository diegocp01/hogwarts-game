import {teamFace} from './teamFaces.js'
import {quaffle} from './matchBalls.js'
import * as T from 'three'
import {supportGlove,seat,gloveSurface,quaffleRadius,snitchRadius} from './ballContact.js'
import {riderRig,shaft,saddle,upper,lower,rows} from './broom.js'
import {batch} from './loft.js'
import {embroidery} from './rider.js'
const {sin,cos,PI}=Math
export function squad(scene,lights){
 const root=new T.Group()
 root.name='House teams'
 root.rotation.y=-PI*2/3;root.position.set(-25,0,365)
 scene.add(root)
 const solve=riderRig(),palette=new Float32Array(16*16*rows)
 const joints=new T.DataTexture(palette,4,16*rows,T.RGBAFormat,T.FloatType)
 const material=embroidery(lights,[])
 material.defines={SQUAD:1}
 material.uniforms.joints={value:joints}
 material.uniforms.tempo={value:0}
 material.defaultAttributeValues.shut=[0,0,0]
 material.defaultAttributeValues.lift=[0]
 const hands=[],parts=batch(),{bone,tube,oval,mesh,point,quad,count}=parts
 const skin=[0xae6140,0xd48a5f,0x874528,0xe8ae83,0xb56940,0x8b4b34,0xdf9b71]
 const hair=[0x311c16,0x201312,0x864127,0xb6813f,0x241716,0x502819,0x382220]
 const boot=0x301819,tan=0x774123
 for(let i=0;i<13;i++){
  bone(i)
  const green=i>=6,n=green?i-6:i,dye=green?0x086444:0xab2121,trim=green?0xd4e5da:0xf9b643
  const face=skin[(i*5)%7],locks=hair[(i+3)%7],beater=n===4||n===5
  // Ash, willow twigs, bindings and leather saddle.
  const line=(z,r)=>[0,shaft(z),z,r]
  tube(Array.from({length:47},(_,j)=>line(-3.31+j*.095,.067+.006*cos(j*.45))),0x8f4922,5,16)
  for(let j=0;j<19;j++){
   const z=-2.01+.055*j
   tube([line(z,.075),line(z+.01,.083),line(z+.054,.078)],j%2?boot:0x452219,2,12)
  }
  for(const z of [-3.284,-3.135,-2.084,-.948,.71]){
   tube([line(z,.071),line(z+.01,.089),line(z+.051,.09),line(z+.065,.071)],0xde9d44,1,16)
  }
  oval(0,shaft(-3.31),-3.31,.074,.075,.112,0xdca553,1,14)
  tube([line(.76,.088),line(1.38,.219),line(2.51,.312),line(3.56,.028)],0x64321c,5,22,.115)
  for(let j=0;j<25;j++){
   const a=2.4*j
   tube([[.14*cos(a),shaft(1.16)+.14*sin(a),1.16,.028],[.299*cos(a),shaft(2.33)+.299*sin(a),2.33,.044],[.075*cos(a),shaft(3.47+.16*cos(3*a))+.073*sin(a),3.47+.16*cos(3*a),.007]],j%2?tan:boot,5,5)
  }
  for(const z of [.97,1.12,1.29])tube([line(z,.112*z+.068),line(z+.059,.113*z+.073)],0xe4aa57,1)
  saddle(tube,oval)
  oval(0,.104,0,.432,.264,.33,0xc7ae8b,0,20,12)
  tube([[0,.074,0,.475,.355],[0,.208,0,.491,.381],[0,.355,0,.45,.34]],dye,0,24,.027)
  bone(i+16)
  tube([[0,.128,0,.455,.39],[0,.44,-.146,.454,.36],[0,1,-.55,.563,.4],[0,1.31,-.717,.48,.27],[0,1.39,-.8,.2]],dye,0,28,.044)
  oval(0,1.31,-.759,.38,.193,.38,trim)
  oval(0,1.57,-.853,.219,.319,.254,face,3)
  bone(i+16*8)
  const h=1.848+(i%3)*.034
  if(i===12)vesper({oval,tube},h)
  else teamFace(parts,h,face,locks,i)
  bone(i+16)
  // Shoulder braid, laced placket and the small house shield.
  tube([[0,1.3,-1.105,.127],[0,1.12,-1.012,.085],[0,.844,-.874,.038]],green?0x103a34:0x682018,0,17)
  for(let j=0;j<5;j++){
   const y=1.239-j*.072,z=-1.211+j*.043
   tube([[-.082,y,z,.012],[0,y-.016,z-.009,.013],[.082,y+.02,z,.01]],trim,0,6)
  }
  for(const k of [0,1])tube([[-.285,.882+k*.04,-.806-k*.02,.017],[-.293,.981,-.894-k*.01,.093-k*.021,.032],[-.299,1.128-k*.02,-.935-k*.017,.116-k*.03,.031]],k?dye:trim,0,12)
  for(const s of [-1,1]){
   // Each part is built once in its own joint frame. No part of a glove
   // or bracer can stretch out along the shaft as the rider reaches.
   const arm=s<0?2:5
   bone(i+16*arm)
   tube([[0,.16,0,.069],[0,.068,0,.197],[0,-.06,0,.222],[0,-.269,0,.216],[0,-.537,0,.238],[0,-.632,0,.213],[0,-upper,0,.157]],dye,0,19,.052)
   tube([[0,-.54,0,.242],[0,-.58,0,.237]],trim,0,18,.039)
   for(const k of [-1,1])tube([[s*.2,.039,k*.031,.012],[s*.221,-.25,k*.033,.012],[s*.242,-.526,k*.036,.012]],trim,0,7)
   bone(i+16*(arm+1))
   oval(0,0,0,.171,.168,.171,boot,2)
   tube([[0,.048,0,.146],[0,-.082,0,.189],[0,-.221,0,.184],[0,-.68,0,.13],[0,-lower,0,.101]],boot,2,18)
   for(let j=0;j<9;j++){
    const a=j*2*PI/9
    tube([[0,-.121,.19],[0,-.231,.183],[0,-.677,.131]].map(([,y,r])=>[r*cos(a),y,r*sin(a),.013]),0x56291a,2,6)
   }
   for(const [y,r] of [[-.076,.199],[-.214,.196],[-.63,.151],[-.736,.138]]){
    tube([[0,y,0,r],[0,y-.049,0,r-.003]],0x391e16,2,18)
    oval(r*s,y-.022,0,.018,.018,.018,0xd69c46,1,7,4)
   }
   bone(i+16*(arm+2))
   if(s<0)supportGlove(parts)
   else if(!beater)hands[i]=gloveSurface(parts,i===12?snitchRadius:quaffleRadius)
   else{
    oval(s*.064,.042,0,.108,.115,.136,0x492219,2,16)
    for(let j=0;j<4;j++){
     const z=(j-1.5)*.062
     tube([[.115*s,.04,z,.031],[.066*s,.104,z,.034],[-.045*s,.107,z,.034],[-.109*s,.047,z,.032],[-.103*s,-.031,z,.028],[-.047*s,-.079,z,.021]],0x5d3421,2,9)
    }
    tube([[.089*s,.028,-.072,.046],[.084*s,-.049,-.088,.046],[.01*s,-.106,-.086,.037],[-.065*s,-.088,-.071,.03]],boot,2,10)
   }
   if(s>0&&beater)tube([[0,0,.209,.051],[0,0,-.36,.067],[0,0,-1.16,.154],[0,0,-1.29,.129]],tan,5,14)
   // Hips and soles are fixed in the saddle frame. Knees flank the
   // straight handle and boots sit on the horizontal bars of the stirrups.
   bone(i)
   tube([[s*.301,.075,.019,.199],[s*.404,-.243,-.204,.223],[s*.507,-.633,-.517,.199],[s*.551,-.878,-.653,.188]],0xc7ae8b,0,19,.035)
   oval(s*.547,-.879,-.656,.184,.181,.193,boot,2)
   tube([[s*.551,-.87,-.638,.179],[s*.56,-.978,-.463,.19],[s*.558,-1.199,-.024,.146],[s*.55,-1.332,.373,.132]],boot,2,16)
   tube([[s*.56,-.982,-.474,.202],[s*.56,-1.014,-.41,.195]],tan,2)
   oval(s*.55,-1.375,.171,.157,.14,.344,boot,2,16)
   oval(s*.55,-1.473,.164,.16,.042,.349,0x231713,2,16)
  }
  bone(i+16)
  // Wind deforms the hem and the painted shirt number together on the GPU.
  const base=count(),rows=24,cols=20
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){
   const u=x/cols,t=y/rows,f=2*u-1
   const a=f*(.56+.349*t)
   const b=1.347-.91*t-.16*f*f+.063*sin(17*f+3*t)
   const z=-.483+2.889*t
   const dyeHere=x===1||x===cols-1||y===rows-1?trim:dye
   point(a,b,z,dyeHere,12,u,t,.93+.078*cos(16*f+t))
   if(x&&y){const k=base+x+y*(cols+1);quad(k-cols-2,k-cols-1,k-1,k)}
  }
 }
 const team=mesh(material)
 team.frustumCulled=false;team.name='13 riders • 1 draw'
 root.add(team)
 const leather=quaffle(),up=new T.Vector3(0,1,0)
 root.add(leather)
 // The two iron balls share the riders’ joint palette.
 const balls=batch()
 for(let i=1;i<3;i++){
  balls.bone(13+i)
  const r=.49
  balls.oval(0,0,0,r,r,r,0x271e25,1,22,14)
  for(let j=0;j<3;j++){
   const a=j*PI/3,path=[]
   for(let k=0;k<=28;k++){
    const b=k*PI/14
    path.push([r*sin(b)*cos(a),r*cos(b),r*sin(a)*sin(b),.023])
   }
   balls.tube(path,0x50474c,1,5)
  }
 }
 const orbs=balls.mesh(material)
 orbs.frustumCulled=false;root.add(orbs)
 const spin=new T.Matrix4(),glovePose=new T.Matrix4(),held=new T.Vector3()
 function update(frame,show){
  root.visible=show
  if(!show)return
  material.uniforms.tempo.value=frame.clock
  for(const p of frame.players){
   const parts=solve(p)
   for(let j=0;j<rows;j++)parts[j].toArray(palette,(j*16+p.id)*16)
   hands[p.id]?.(team,p.reach,p.curl)
   if(p.id===12)glovePose.copy(parts[7])
   // Interpolating two ball centres cuts through the arc of a turning
   // hand. Re-evaluate the constraint on the interpolated skeleton.
   if(p.id===frame.carrier){
    seat(held,parts[7],quaffleRadius)
    leather.material.uniforms.palm.value.set(0,1,0).transformDirection(parts[7]).transformDirection(root.matrixWorld)
   }
  }
  leather.position.copy(frame.carrier>=0?held:frame.balls[0])
  leather.quaternion.setFromUnitVectors(up,frame.axis)
  leather.rotateY(frame.spin)
  leather.material.uniforms.held.value=frame.carrier>=0?1:0
  for(let i=1;i<3;i++){
   spin.makeRotationZ(frame.clock*8).setPosition(frame.balls[i]).toArray(palette,(13+i)*16)
  }
  joints.needsUpdate=true
 }
 function glove(out,normal){
  normal.set(0,1,0).transformDirection(glovePose).transformDirection(root.matrixWorld)
  return seat(out,glovePose,snitchRadius).applyMatrix4(root.matrixWorld)
 }
 root.updateMatrixWorld()
 return {update,glove}
}

// Vesper has a dedicated close-up mesh for the finish camera. The tinted
// lenses, temple straps and swept fringe are surfaces in the team batch.
function vesper({oval,tube},h){
 const skin=0xbe7853,hair=0x261a1b,brass=0xb98a59
 const head=[
  [-.385,.071,.117,-1.032],[-.368,.131,.168,-1.012],[-.32,.181,.209,-.982],
  [-.246,.238,.253,-.957],[-.157,.28,.292,-.933],[-.093,.309,.307,-.915],
  [-.027,.325,.321,-.906],[.058,.318,.32,-.902],[.133,.321,.339,-.907],
  [.206,.317,.323,-.913],[.31,.281,.284,-.889],[.402,.187,.214,-.866],[.456,.067,.112,-.861]
 ]
 tube(head.map(([y,x,r,z])=>[0,h+y,z,x,r]),skin,3,56)
 // Nose bridge, cupid's bow, lower lip and slightly upturned corners.
 tube([[0,h+.035,-1.204,.039],[0,h-.049,-1.224,.039],[0,h-.11,-1.258,.048],[0,h-.139,-1.266,.052,.038],[0,h-.162,-1.234,.027]],0xc7815e,3,24)
 for(const side of [-1,1]){
  oval(side*.046,h-.139,-1.232,.031,.022,.028,skin,3,16,8)
  oval(side*.033,h-.155,-1.25,.015,.005,.01,0x532c27,3)
  oval(side*.316,h-.059,-.842,.051,.106,.059,skin,3,16,12)
  oval(side*.351,h-.058,-.862,.021,.064,.037,0x995137,3)
  oval(side*.343,h-.143,-.861,.018,.018,.018,brass,1)
  tube([[0,h-.222,-1.227,.011],[side*.037,h-.214,-1.228,.017],[side*.083,h-.221,-1.213,.012],[side*.116,h-.21,-1.191,.004]],0x903e38,3,14)
  tube([[0,h-.24,-1.226,.018],[side*.066,h-.237,-1.217,.014],[side*.112,h-.214,-1.193,.002]],0xc16c59,3)
  tube([[0,h-.229,-1.242,.004],[side*.053,h-.227,-1.233,.005],[side*.114,h-.211,-1.197,.002]],0x532323,3,8)
  for(let k=0;k<12;k++){
   const a=side*(.086+.01*k)
   oval(a,h-.104+.023*sin(k*17),-1.228+.24*a*a+.76*a*a,.005,.004,.005,0x814634,3,6,4)
  }
  const x=.15*side
  tube([[.26*side,h+.032,-1.18,.043],[.323*side,h+.042,-1.03,.045],[.359*side,h+.046,-.855,.045],[.33*side,h+.054,-.667,.042]],0x361f1a,2,16)
  tube([[.067*side,h+.149,-1.23,.013],[.138*side,h+.181,-1.216,.019],[.213*side,h+.184,-1.18,.012],[.26*side,h+.166,-1.13,.005]],hair,4)
  // Domed smoked-glass goggles with a rolled double rim and socket rivets.
  oval(x,h+.02,-1.205,.153,.122,.094,0x2c1c19,2,38,20)
  oval(x,h+.021,-1.234,.128,.096,.088,0x173234,10,42,24)
  for(const [r,z,radius,col] of [[1,-1.258,.017,brass],[.92,-1.275,.006,0xefd598]]){
   const path=[]
   for(let j=0;j<=44;j++){
    const a=j*PI/22
    path.push([x+.131*r*cos(a),h+.02+.098*r*sin(a),z+.012*side*cos(a),radius])
   }
   tube(path,col,1,10)
  }
  tube([[x-.067,h+.065,-1.3,.004],[x-.033,h+.086,-1.294,.006],[x+.03,h+.087,-1.292,.003]],0xc2dcce,1,7)
  oval(.298*side,h+.019,-1.19,.022,.027,.029,brass,1)
 }
 tube([[-.031,h+.036,-1.262,.016],[0,h+.047,-1.269,.018],[.031,h+.036,-1.262,.016]],brass,1)
 oval(0,h+.271,-.844,.36,.284,.388,hair,4,38,23)
 oval(0,h+.056,-.716,.329,.386,.266,hair,4,32,19)
 for(let j=0;j<58;j++){
  const a=2.39996*j,k=sin(a),u=cos(a),q=.015*sin(j*9)
  const path=[]
  for(let n=0;n<=13;n++){
   const t=n/13,f=t*(1.46+.71*(.5+.5*k)+q),r=.016+.049*sin(PI*t)-.012*t
   path.push([.362*u*sin(f)+.111*(1-t),h+.17+(.399+q)*cos(f)+.048*t*t,-.862+.383*k*sin(f)+.219*t*t,r])
  }
  tube(path,[0x36241f,0x24181a,0x462a20,0x281919][j%4],4,8)
 }
 for(let j=0;j<22;j++){
  const f=j/22,k=sin(j*23)*.028
  tube([[.217-.086*f,h+.508,-.963,.033],[.075-.148*f,h+.473-.065*f,-1.209,.042],[-.133-.115*f,h+.308+.09*f+k,-1.231+.049*f,.026],[-.239-.062*f,h+.104+.127*f+k,-1.169+.106*f,.004]],j%3?0x2f1c19:0x4c3026,4,9)
 }
}
