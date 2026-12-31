import {traceSky} from './skylight.js'
self.onmessage=({data})=>{
 const grid=traceSky(...data)
 self.postMessage(grid,[grid.buffer])
}
