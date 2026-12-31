// Serve only the review and its linked media. No source tree, test profile or save data.
import {createServer} from 'node:http'
import {createReadStream,statSync} from 'node:fs'
import {resolve} from 'node:path'
const root=resolve('qa-output/showcase-20261231')
const mime={html:'text/html; charset=utf-8',log:'text/plain; charset=utf-8',json:'application/json',mp4:'video/mp4',png:'image/png'}
createServer((req,res)=>{
  const fail=code=>{res.writeHead(code);res.end()}
  if(!['GET','HEAD'].includes(req.method))return fail(405)
  const path=req.url==='/'?'/review.html':req.url.split('?')[0]
  if(!/^\/(?:review\.html|(?:after|baseline|samples)\/[a-zA-Z0-9_-]+\.(?:png|mp4|json|log))$/.test(path))return fail(404)
  const file=resolve(root,path.slice(1)),stat=statSync(file,{throwIfNoEntry:false})
  if(!stat?.isFile())return fail(404)
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  const start=range?Number(range[1]):0,end=Math.min(stat.size-1,range?.[2]?Number(range[2]):stat.size-1)
  if(start>end)return fail(416)
  if(range)res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+stat.size)
  res.writeHead(range?206:200,{'Content-Type':mime[path.split('.').at(-1)],'Content-Length':end-start+1,
    'Accept-Ranges':'bytes','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'})
  if(req.method==='HEAD')return res.end()
  const data=createReadStream(file,{start,end})
  data.on('error',()=>res.destroy())
  res.on('close',()=>data.destroy())
  data.pipe(res)
}).listen(46208,'127.0.0.1',()=>console.log('http://127.0.0.1:46208/review.html'))
