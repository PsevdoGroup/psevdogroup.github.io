/* Capture exact historical trees, not current pages with old CSS. */
'use strict';
const fs=require('node:fs/promises');
const path=require('node:path');
const os=require('node:os');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
const revisions=[
 ['first-published','1f288968166872518f6d76f0b13e7c1913390ddd'],
 ['brand-theme','ee8e1828f4f114fda8ee5cb8dda8b356b71a06db'],
 ['first-studio','e1117702ef8622e23e80e0d9bc8688446c7ceb74'],
 ['vibrant-sections','75a5f1e5ae6bd6af869c2993fff5fccaf1d958f9'],
 ['approved-home','acaba806d8a35f4307ca31c4ba26c42962deb3bd'],
 ['restored-header','a915d46c07354db8202be5ab94cfc1fd6090f2c8'],
 ['digital-future','538dfe3637c422c50e89446334f1ad9c692f9d3b'],
 ['index46','1c2fb1bce88b910019c75b9a14ca14ddde9e4d31']
];
const git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim();
const out=path.resolve('design-history-output');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.jpg':'image/jpeg','.woff2':'font/woff2','.ttf':'font/ttf','.ico':'image/x-icon'};
const viewports=[{width:1440,height:900},{width:375,height:812},{width:320,height:900}];
async function serve(root){
 const server=http.createServer(async(req,res)=>{
  try{
   let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
   if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end();}
   if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
   res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(await fs.readFile(file));
  }catch{res.writeHead(404);res.end('Not found');}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 return server;
}
(async()=>{
 await fs.mkdir(out,{recursive:true});
 const tmp=await fs.mkdtemp(path.join(os.tmpdir(),'studio-history-'));
 const browser=await chromium.launch();
 const manifest={captureCommit:git('rev-parse','HEAD'),runId:process.env.GITHUB_RUN_ID||null,browser:'chromium',motion:'reduced',revisions:[]};
 try{
  for(const [name,sha] of revisions){
   const root=path.join(tmp,name);
   git('worktree','add','--detach',root,sha);
   let server;
   const revision={name,sha:git('-C',root,'rev-parse','HEAD'),files:[],issues:[]};
   manifest.revisions.push(revision);
   try{
    if(revision.sha!==sha)throw Error('Historical revision mismatch');
    server=await serve(root);
    const base='http://127.0.0.1:'+server.address().port;
    // Capture only routes that existed in each historical tree.
    for(const route of ['/','/en/','/mods/','/apps/','/neposeda/']){
     try{await fs.access(path.join(root,route.slice(1),'index.html'));}catch{continue}
     const slug=route==='/'?'home':route.split('/').filter(Boolean).join('-');
     for(const viewport of viewports){
      // Capture the full history on desktop and a standard phone; smallest
      // phone is used for the homepage, where composition changed most.
      if(viewport.width===320&&slug!=='home')continue;
      const page=await browser.newPage({viewport,reducedMotion:'reduce'});
      const errors=[];
      page.on('pageerror',e=>errors.push(String(e)));
      page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+new URL(r.url()).pathname)});
      await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
      try{
       const response=await page.goto(base+route,{waitUntil:'load'});
       if(!response||!response.ok())throw Error('Page unavailable: '+route);
       await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode().catch(()=>{})));window.scrollTo(0,0)});
       const prefix=name+'-'+slug+'-'+viewport.width;
       const metrics=await page.evaluate(()=>({title:document.title,width:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,height:document.documentElement.scrollHeight,heading:document.querySelector('h1')?.textContent.trim()||''}));
       for(const fullPage of [false,true]){
        const filename=prefix+(fullPage?'-full':'-viewport')+'.png';
        await page.screenshot({path:path.join(out,filename),fullPage,animations:'disabled'});
        revision.files.push(filename);
       }
       revision.issues.push({route,viewport,metrics,errors});
       if(name==='index46'&&slug==='home'){
        await page.locator('[data-project="project-neposeda"]').click();
        await page.locator('#project-neposeda').waitFor({state:'visible'});
        await page.evaluate(()=>scrollTo(0,0));
        for(const fullPage of [false,true]){
         const filename=prefix+'-neposeda-'+(fullPage?'full':'viewport')+'.png';
         await page.screenshot({path:path.join(out,filename),fullPage,animations:'disabled'});
         revision.files.push(filename);
        }
       }
      }finally{await page.close()}
     }
    }
   }finally{
    if(server)await new Promise(resolve=>server.close(resolve));
    git('worktree','remove','--force',root);
    await fs.writeFile(path.join(out,'history-manifest.json'),JSON.stringify(manifest,null,2));
   }
  }
  console.log('Captured '+manifest.revisions.length+' historical revisions; '+manifest.revisions.reduce((n,r)=>n+r.files.length,0)+' screenshots');
 }finally{
  await browser.close();
  await fs.rm(tmp,{recursive:true,force:true});
 }
})().catch(error=>{console.error(error);process.exitCode=1});
