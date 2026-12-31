import {attention} from './attention.js'
import {scholars} from './scholars.js'
import {campus} from './campus.js'
import {conversations} from './conversations.js'
const key='hogwarts.student-subtitles'
let subtitles=true
try{subtitles=localStorage.getItem(key)!=='off'}catch{}

export function captionToggle(button){
 function label(){
  button.textContent='Student subtitles '+(subtitles?'on':'off')
  button.setAttribute('aria-pressed',String(subtitles))
 }
 button.onclick=()=>{
  subtitles=!subtitles
  try{localStorage.setItem(key,subtitles?'on':'off')}catch{}
  label()
 }
 label()
}

export function school(scene,uniforms,solid){
 const day=campus(),{people}=day
 const talk=conversations(people)
 const caption=document.getElementById('conversation')
 const animate=scholars(scene,uniforms,people)
 const watch=attention(people,talk,solid)
 let lastLine='',lastSpeaker
 function update(t,dt,camera,state,quality=0){
  day.update(t,dt,state.p)
  watch(t,dt,state)
  const e=talk.current
  if(caption){
   const visible=subtitles&&e&&camera.position.distanceToSquared(state.p)<43**2
   if(!!visible===caption.hidden)caption.hidden=!visible
   if(visible&&(e.text!==lastLine||e.speaker!==lastSpeaker)){
    caption.firstElementChild.textContent=e.speaker.name
    caption.lastElementChild.textContent=e.text
    lastLine=e.text;lastSpeaker=e.speaker
   }
  }
  animate(t,dt,camera,quality)
 }
 return {people,update,get overheard(){return talk.current}}
}
