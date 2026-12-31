export const round=v=>Math.round(v*100)/100
export function metrics(list){
 const ms=list.slice(1).map((v,i)=>v[0]-list[i][0]).sort((a,b)=>a-b)
 const q=p=>ms[Math.floor((ms.length-1)*p)]
 const range=i=>[Math.min(...list.map(v=>v[i])),Math.max(...list.map(v=>v[i]))]
 return {frames:list.length,seconds:round((list.at(-1)[0]-list[0][0])/1000),fps:round(1000*(list.length-1)/(list.at(-1)[0]-list[0][0])),
  p95:round(q(.95)),p99:round(q(.99)),max:round(q(1)),over33:ms.filter(x=>x>33.4).length,calls:range(1),triangles:range(2)}
}
