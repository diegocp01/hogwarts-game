// Short original exchanges with alternating speakers. Place, subject, time
// of day and a recent fly-by all feed the choice of conversation.
const lines={
 hall:[
  ['Pass the potatoes, would you?','Only if I can have the last roll.','Half each.'],
  ['Is that your third helping?','Second. The first was mostly gravy.'],
  ['My spoon’s gone missing again.','Look in your other hand.'],
  ['There’s a candle dripping into my cup.','Swap with me. I’ve finished.'],
  ['Save me a place at supper, {friend}.','Here, or closer to the fire?','Here. It’s quieter.']
 ],
 defence:[
  ['How many points on that star?','Seven. Start at the top.','Oh! I was counting the crossings.'],
  ['I can’t see the bottom line.','It’s just the date.'],
  ['How do you draw those circles so neatly?','String round the end of my quill.'],
  ['{friend}, would you lend me your notes?','I’ve only got as far as the title.'],
  ['Do you think those bones are real?','Go on, ask it.']
 ],
 library:[
  ['Where did you find that atlas?','Third shelf up, by the window.'],
  ['You’ve got two bookmarks in there.','One for me and one for the footnotes.'],
  ['Did you hear that?','Just the pages turning.','But nobody’s reading it.'],
  ['It says to see the other volume.','I’ve brought it. It says to see this one.'],
  ['Could you turn the page a bit more quietly?','I’m trying. It keeps turning back.']
 ],
 court:[
  ['Race you to the far arch, {friend}.','You had a head start last time.'],
  ['I left my gloves on the bridge.','Both of them?','No, both left ones.'],
  ['Which way to the library?','Through the Hall. First west passage upstairs.'],
  ['You can see the hoops from up there.','Better still from the stands.'],
  ['Look at those clouds over the lake.','Give it five minutes and we’ll be soaked.']
 ],
 common:[
  ['Your knight’s in trouble.','He’s been telling me that for five minutes.'],
  ['Whose turn is it?','Yours. I took your bishop.','I was keeping that!'],
  ['Rematch after supper?','Only if I get the seat by the fire.'],
  ['That rook can see all the way across.','So can my queen.']
 ],
 entrance:[
  ['Shall we take the stairs together?','You go first. I’ll catch up.'],
  ['Did you bring the spare quills?','They’re in my left pocket.']
 ],
 study:[
  ['Would you quiz me on {subject}?','Close your notes first.','You’re a strict one.'],
  ['How did you get on with {subject}?','Better once I stopped guessing.'],
  ['Can I borrow your notes on {subject}?','Fine. Mind the ink on the last page.'],
  ['What are you revising, {friend}?','{subject}. Would you check my answers?']
 ],
 air:[
  ['Did you see that turn?','Felt it. My hair’s still moving.'],
  ['There goes Potter!','Think he’ll show us how to do that?'],
  ['I could do that.','You won’t even come up to the top row.']
 ],
 late:[
  ['Was that the bell?','We’ve still got time. Just.'],
  ['I thought we had {subject} next.','We do. Where’s your bag?']
 ]
}
const aside={
 defence:'Can you see the board from there?',
 library:'Keep your voice down. The sound carries.',
 hall:'There’s a seat at the end if you like.',
 court:'Watch the wind as you cross the bridge.',
 entrance:'The stairs are just inside on your right.',
 viaduct:'Mind the edge. It’s a long way down.',
 cloister:'The common room is at the far end.'
}
const {abs,min,max}=Math
const distance=(a,b)=>(a.x-b.x)**2+(a.y-b.y)**2+(a.z-b.z)**2

export function conversations(people){
 let exchange=null,until=0,next=0
 const last=Object.create(null)
 for(const a of people){a.next=a.delay*3;a.turns=0}
 function finish(){
  if(exchange){
   const {a,b}=exchange
   a.speaking=a.listening=false
   if(b)b.speaking=b.listening=false
   exchange=null
  }
 }
 function start(a,b,t){
  let topic=a.room
  if(t<a.flyBy)topic='air'
  else if(a.period==='study'||!lines[topic])topic='study'
  else if(a.period==='lessons'&&topic==='court')topic='late'
  // Advance each speaker's own topic history, even after visiting a
  // different pair. Avoid immediately repeating a line to a returning rider.
  const bank=lines[topic]
  const counts=a.history??=Object.create(null)
  let index=counts[topic]??a.id%bank.length
  if(index===last[topic])index=(index+1)%bank.length
  last[topic]=index
  counts[topic]=(index+1)%bank.length
  const solo=t<a.flyBy?'That was close, Potter!':a.heard?'Have you finished the work on {subject}?':aside[a.room]
  const script=b?bank[index]:[solo]
  const messages=script.map((text,i)=>{
   const who=i%2?b:a,other=i%2?a:b
   return text.replace('{subject}',who.subject).replace('{friend}',other?.name.split(' ')[0]).replace(/^./,c=>c.toUpperCase())
  })
  a.flyBy=0
  a.heard=t
  if(b)b.heard=t
  exchange={a,b,messages,topic,turn:-1}
  until=t
 }
 function update(t,state,canHear){
  if(t<next)return
  next=t+.1
  // Students carry on talking when the camera is elsewhere. Only a nearby
  // exchange needs text. The other pairs schedule short gestures and nods.
  for(const a of people){
   if(a.id>=a.partner)continue
   const b=people[a.partner]
   if(exchange&&(a===exchange.a||b===exchange.a))continue
   if(t>=a.next){
    a.turns++
    const rest=a.social||b.social||a.pose==='talk'?0:3.2
    a.next=t+2.5+a.attention+rest
    a.talkingUntil=t+2.04+a.delay
   }
   const speaking=t<a.talkingUntil&&a.pose!=='walk'&&b.pose!=='walk'
   a.speaking=b.listening=!!(speaking&&a.turns%2)
   b.speaking=a.listening=!!(speaking&&!(a.turns%2))
  }
  if(state.playing||state.auto||abs(state.speed)>13){finish();return}
  const pos=state.p
  if(exchange){
   const {a,b}=exchange
   if(distance(a,pos)>21**2||!canHear(a)||b&&(a.partner!==b.id||distance(a,b)>9**2||!canHear(b))){
    finish();until=t+.25
   }
  }
  if(t<until)return
  if(!exchange){
   let speaker=null,partner=null,best=Infinity
   for(const p of people){
    const d=distance(p,pos)
    if(d>16**2||t-p.heard<10||abs(p.y-pos.y)>9)continue
    const friend=people[p.partner]
    const score=d+(friend?0:118)+(p.pose==='walk'?76:0)-(t<p.flyBy?65:0)
    if(score>=best||!canHear(p)||friend&&!canHear(friend))continue
    speaker=p;partner=friend;best=score
   }
   if(!speaker){until=t+.25;return}
   start(speaker,partner,t)
  }
  const e=exchange
  if(++e.turn===e.messages.length){finish();until=t+2.5;return}
  const first=e.turn%2===0
  e.a.speaking=first;e.a.listening=!first
  if(e.b){e.b.speaking=!first;e.b.listening=first}
  e.speaker=first?e.a:e.b
  e.text=e.messages[e.turn]
  until=t+min(4.2,max(2.35,.84+e.text.length*.065))
 }
 return {update,get current(){return exchange}}
}
