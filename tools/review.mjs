// Store compact summaries and the real match captures with the offline viewer.
import {readFile,writeFile,copyFile} from 'node:fs/promises'
const [original,build]=process.argv.slice(2)
if(!build)throw Error('Pass baseline and new Chrome profile directories')
const json=async path=>JSON.parse(await readFile(path,'utf8'))
const results={before:{},after:{},controls:{},play:await json(build+'/play.json')}
for(const [key,path] of [['before',original],['after',build]]){
 for(const screen of ['desktop','phone'])for(const run of ['flight','match']){
  const id=screen+'-'+run
  results[key][id]=(await json(path+'/'+id+'.json')).summary
 }
 results.controls[key]=(await readFile(path+'/control.txt','utf8')).trim().split('\n').map(s=>s.split(' ').filter((_,i)=>!(i%2)).map(Number))
}
for(const name of ['desktop-win','desktop-loss','phone-win','phone-loss','phone-landscape'])
 await copyFile(build+'/'+name+'.jpg','review/after/'+name+'.jpg')
await writeFile('review/results.js','const results='+JSON.stringify(results,null,2)+'\n')
