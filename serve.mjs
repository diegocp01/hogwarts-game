import http from 'node:http';
import { stat, readFile } from 'node:fs/promises';
import { resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const preview=process.argv.includes('--dist');
const root=fileURLToPath(new URL(preview?'./dist/':'./',import.meta.url));
const mime={'.mp3':'audio/mpeg','.html':'text/html; charset=utf-8','.js':'text/javascript','.jpg':'image/jpeg','.webp':'image/webp','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.bin':'application/octet-stream','.glb':'model/gltf-binary'};
const port=Number(process.env.PORT)||(preview?4640:4638);
http.createServer(async(req,res)=>{
  try {
    let url=decodeURIComponent(new URL(req.url,'http://localhost/').pathname);
    let path=resolve(root,'.'+(url==='/'?'/index.html':url));
    if(!path.startsWith(root)||!mime[extname(path)]||!(await stat(path)).isFile()) throw Error();
    const data=await readFile(path);
    res.writeHead(200,{'Content-Type':mime[extname(path)],'Cache-Control':'no-cache'});
    res.end(data);
  }catch{res.writeHead(404);res.end('Missing file')}
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'/'));
