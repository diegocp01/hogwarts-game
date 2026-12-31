import {site,inHut,hutName} from './hutSite.js'
import {hallAxes} from './survey.js'
import {hutRoute,eyrie,traverse,pitchAxes,finalApproach,entry,common,library,classroom,study,throughHall} from './path.js'

export const routes=[
 ['First Flight','Lake · Hall · Pitch',traverse],
 ['Great Hall','Through the stained glass',throughHall.slice(7)],
 ['Grand Staircase','Turn right inside the hall',entry],
 ['Library','Lower west gallery',library],
 ['Gryffindor','Upper west gallery',common],
 ['Defence classroom','North passage',classroom],
 ['Dumbledore’s office','Above the portraits',study],
 [hutName,'Beyond the standing stones',hutRoute],
 ['Quidditch','Chase the Golden Snitch',finalApproach],
 ['Hippogriff','Soar over the clock tower',eyrie]
]
const {abs,hypot}=Math
export function interior(p){
 const {x,y,z}=p
 if(x<28&&inHut(p))return hutName
 const [u,v]=hallAxes(x,z)
 if(u<79&&u> -69&&abs(v)<18&&y>3&&y<100)return 'Great Hall'
 if(abs(u-69.85)<6&&v< -17&&v> -58&&y>=3&&y<18.5)return 'Entrance Gallery'
 if(y>=238&&y<261&&hypot(x-813.3,z-724.83)<9.4)return 'Dumbledore’s Office'
 if(y>238&&y<252&&x<833&&x>820&&abs(z-727)<8)return 'Study Landing'
 if(y>=69&&y<89&&hypot(x-640,z-747)<14.7)return 'Gryffindor Common Room'
 if(y>69&&y<86.1&&x>=653&&x<807&&abs(z-733-(807-x)*.091)<5.2)return 'South Cloister'
 if(y>=34.5&&y<55&&x>=681&&x<=782&&abs(z-730)<=12.2)return 'Library'
 if(y>34&&y<52&&x>782&&x<807&&abs(z-731.5)<6.2)return 'Reading Gallery'
 if(y>51.7&&y<77&&x>=795&&x<829&&z>=579&&z<=611)return 'Defence Classroom'
 if(y>51.7&&y<66&&z>611&&z<720&&abs(x-812-(z-611)*.239)<5.6)return 'School Passage'
 if(y<176&&y> -10&&abs(x-838)<31.5&&abs(z-733)<13.7)return 'Grand Staircase'
 if(y>=176&&y<254&&abs(x-838)<7.5&&abs(z-733)<7.5)return 'Headmaster’s Lantern'
 return ''
}
export function zone(p){
 const [x,z]=hallAxes(p.x,p.z),room=interior(p)
 if(room)return room
 if(x>=79&&x<247&&abs(z)<58&&p.y<65)return 'Entrance Court'
 if(x>=247&&x<609&&abs(z)<34)return 'Viaduct'
 if(hypot(p.x-1254,p.z-816)<78&&p.y< -55)return 'Boathouse'
 if(p.y<site.y+67&&hypot(p.x-site.x,p.z-site.z)<56)return hutName
 if(p.y< -35||p.z>955||p.x>1310&&p.z>520)return 'Black Lake'
 const [along,cross]=pitchAxes(p.x,p.z)
 if(hypot(along/265,cross/134)<1.05)return 'Quidditch Pitch'
 if(p.x<450)return 'West Grounds'
 if(hypot(p.x-838,p.z-733)<61)return 'Grand Tower'
 if(hypot(p.x-833,p.z-436)<57)return 'Astronomy Tower'
 if(hypot(p.x-565,p.z-662)<72)return 'Clock Tower'
 if(p.z<405)return 'North Grounds'
 return 'Hogwarts Castle'
}
