const {chromium,firefox,webkit}=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const root=process.cwd(),engine=process.env.BROWSER||'chromium';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png'};
const server=http.createServer(async(req,res)=>{try{
 let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);return res.end()}
 if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(await fs.readFile(p));
}catch{res.writeHead(404);res.end('Not found')}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;let browser,checks=0;
 try{browser=await ({chromium,firefox,webkit}[engine]).launch();await fs.mkdir('browser-check-output',{recursive:true});
 for(const lang of ['ru','en']){const route=lang==='ru'?'/':'/en/';
  for(const width of [320,360,375,720,721,999,1000,1150,1440,1920,2560]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});const errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().includes('favicon'))errors.push(r.url())});
   await page.goto(base+route);await page.evaluate(()=>document.fonts.ready);
   const layout=await page.evaluate(()=>{const root=document.documentElement,h=document.querySelector('h1'),r=h.getBoundingClientRect();return {w:root.clientWidth,s:root.scrollWidth,colors:[...h.children].map(e=>getComputedStyle(e).color),title:[...h.children].every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1}),project:[...document.querySelectorAll('.os-project')].every(e=>{const p=e.getBoundingClientRect();return [...e.querySelectorAll('h3,p,a,.os-art')].every(n=>{const b=n.getBoundingClientRect();return b.left>=p.left-1&&b.right<=p.right+1})}),images:[...document.images].filter(e=>e.loading!=='lazy').every(e=>e.complete&&e.naturalWidth>0),sections:document.querySelectorAll('main>section').length,mark:!!document.querySelector('.bd-aperture')}});
   assert.ok(layout.s<=layout.w+1,lang+' '+width+' overflow '+JSON.stringify(layout));checks++;
   assert.ok(layout.title&&layout.project,lang+' '+width+' clipped content');checks++;
   assert.deepEqual(layout.colors,['rgb(128, 255, 0)','rgb(200, 102, 255)']);checks++;
   assert.ok(layout.images&&layout.sections===4&&!layout.mark);checks++;
   assert.deepEqual(errors,[]);checks++;
   const spread=await page.evaluate(()=>{
    const first=document.querySelector('#project-freeride .os-art').getBoundingClientRect();
    const second=document.querySelector('#project-neposeda .os-art').getBoundingClientRect();
    const hero=document.querySelector('.os-hero').getBoundingClientRect();
    const index=[...document.querySelectorAll('.os-index a')];
    return {landscape:first.width/first.height,appRatio:second.width/second.height,index:index.length===3&&index.every(a=>{const r=a.getBoundingClientRect();return r.left>=hero.left&&r.right<=hero.right&&r.height>=44}),info:document.querySelectorAll('.os-project-info').length};
   });
   assert.ok(spread.index&&spread.info===2,lang+' '+width+' editorial navigation and project structure');checks++;
   if(width>720){assert.ok(spread.landscape>1.8&&spread.appRatio<spread.landscape,lang+' '+width+' distinct project composition');checks++;}

   if([320,721,1440].includes(width))await page.screenshot({path:'browser-check-output/open-studio-'+lang+'-'+width+'.png',fullPage:true});
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});await page.goto(base+route);
  const menu=page.locator('.nav-toggle');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');checks++;
  await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');checks++;
  await page.locator('.os-hero a[href="#projects"]').click();assert.ok(page.url().endsWith('#projects'));checks++;
  await page.close();
  const nojs=await browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false,reducedMotion:'reduce'});await nojs.goto(base+route);assert.equal(await nojs.locator('.site-nav a:visible').count(),5);checks++;await nojs.close();
  for(const kind of ['mods','apps','news','about','neposeda']){
   const p=await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});const dest=kind==='neposeda'?'/neposeda/'+(lang==='en'?'en/':''):route+kind+'/';
   const response=await p.goto(base+dest);assert.ok(response.ok());checks++;assert.ok(await p.locator('main h1').isVisible());checks++;await p.close();
  }
 }
 console.log('Open Studio: '+checks+' assertions passed in '+engine);
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
