// Exact assembly names also define the order of the per-mesh UV buffers.
export const rooms=[
 {key:'stairs',title:'Grand Staircase',origin:[838,0,733],half:[31.5,93,13.5],centerY:83,parts:['Stairwell ·','Grand Staircase · east','Grand Staircase · west']},
 {key:'library',title:'Library',origin:[731.5,34.54,730],half:[50.5,10,12],parts:['Library ·']},
 {key:'common',title:'Gryffindor common room',origin:[640,69.08,747],half:[14,9,14],parts:['Gryffindor common room ·']},
 {key:'classroom',title:'Defence classroom',origin:[812,51.81,595],half:[17,12.5,16],parts:['Defence classroom ·']},
 {key:'office',title:'Dumbledore’s office',origin:[813.3,239,724.83],half:[9,10.5,9],parts:['Headmaster’s Office ·']}
]

// Stream these separately. Short corridors shouldn't make a neighbouring
// classroom request an entire floor's lighting.
export const walkMaps=[
 {key:'entrance',origin:[865.68,3.454,763.4],half:[16.9,8,22.1],parts:['Entrance gallery']},
 {key:'reading',origin:[794.325,34.54,731.5],half:[13.5,9,6.1],parts:['Reading gallery']},
 {key:'cloister',origin:[730.075,69.08,740],half:[77.8,9,12.4],parts:['South cloister']},
 {key:'passage',origin:[825,51.81,665.32],half:[19,7.7,56],parts:['School passage']},
 {key:'landing',origin:[826.325,239,727.165],half:[7,6.6,6.6],parts:['Study landing']},
 {key:'lantern',origin:[838,169,733],half:[8,43,8],parts:['Headmaster’s lantern']},
 {key:'hut',origin:[-12,-16,765],half:[34,14,34],parts:['Hagrid’s Hut']}
]
