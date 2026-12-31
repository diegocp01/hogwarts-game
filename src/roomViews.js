// These same two viewpoints per interior are used in the comparison gallery.
// Local offsets keep the poses registered to the game geometry.
import {rooms} from './rooms.js'
export const shots={
 stairs:[[[0,24,0],[26,30,-8]],[[0,47,0],[-25,37,-8]]],
 library:[[[39,6.4,0],[-25,7.1,0]],[[9.2,5.1,.1],[.5,3.75,-8.6]]],
 classroom:[[[0,7.1,13],[0,7.4,-12]],[[2.7,6,8.2],[-8,3.8,-3]]],
 common:[[[10.4,5.9,0],[-7,5.4,0]],[[1.3,4.77,-.55],[-10.3,2.89,3.3]]],
 // Offset both points of the close view so the broom tail clears the shelf.
 office:[[[7.15,5.31,0],[-3.3,5,0]],[[3.49,4.58,-2.56],[-2.33,2.81,1.14]]]
}

export function startView(flight,params){
 const room=rooms.find(r=>r.key===params.get('room'))
 if(!room)return
 const shot=shots[room.key][params.has('detail')?1:0]
 flight.guide(shot.map(p=>[...p.map((v,j)=>v+room.origin[j]),.01]))
 flight.state.first=true
 flight.take()
 flight.state.speed=0
}
