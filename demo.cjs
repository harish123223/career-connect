// Offline preview of the production build. No credentials or database needed.
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const dir=path.resolve(__dirname,'client','dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml','.txt':'text/plain; charset=utf-8','.woff2':'font/woff2'};
if(!fs.existsSync(path.join(dir,'index.html')))throw new Error('Run npm --prefix client ci and npm run build first.');
const server=http.createServer((req,res)=>{
  const name=new URL(req.url,'http://localhost').pathname;
  if(name.startsWith('/api/')){
    res.writeHead(503,{'Content-Type':'application/json'});
    return res.end(JSON.stringify({message:'This is the offline preview. Select a demo role to continue.'}));
  }
  const file=path.resolve(dir,'.'+(path.extname(name)?name:'/index.html'));
  if(!file.startsWith(dir+path.sep)||!types[path.extname(file)]||!fs.existsSync(file)){res.writeHead(404);return res.end();}
  res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'});
  fs.createReadStream(file).pipe(res);
});
server.listen(Number(process.env.DEMO_PORT||4173),'127.0.0.1',()=>{
  const address='http://127.0.0.1:'+server.address().port+'/demo';
  console.log('Open '+address+' and leave this window open during the demo.');
  if(process.platform==='win32')require('node:child_process').spawn('cmd.exe',['/c','start','',address],{windowsHide:true});
});
