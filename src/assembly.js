import {hut} from './hut.js'
import {stadium} from './pitch.js'
import {eastRooms} from './eastRooms.js'
import {westRooms} from './westRooms.js'
// The game and collision tests use the same construction
// order. The sky, lake surface and instanced woodland belong to the renderer.
import {south} from './south.js'
import {north} from './north.js'
import {west} from './west.js'
import {grounds} from './grounds.js'
import {land} from './land.js'
import {staircase} from './stairs.js'
import {parts} from './mesh.js'
import {cutDoors} from './apertures.js'
import {galleries} from './galleries.js'
import {resetLights} from './lanterns.js'

export function assemble(){
 resetLights()
 south()
 north()
 west()
 grounds()
 land()
 staircase()
 cutDoors(parts)
 galleries()
 eastRooms()
 westRooms()
 stadium()
 hut()
}
