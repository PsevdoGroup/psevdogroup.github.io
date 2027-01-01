const {chromium}=require('playwright');
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon'};
const server=http.createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname);
  let file=path.resolve(root,'.'+pathname);
  if(!file.startsWith(root+path.sep)&&file!==root){res.writeHead(403);return res.end()}
  if((await fs.stat(file)).isDirectory())file=path.join(file,'index.html');
  const data=await fs.readFile(file);res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(data);
 }catch{res.writeHead(404);res.end('Not found')}
});
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 let browser,checks=0;
 try{
  browser=await chromium.launch({headless:true});
  await fs.mkdir('browser-check-output',{recursive:true});
  for(const lang of ['ru','en']){
   for(const width of [320,360,375,720,721,999,1000,1149,1150,1440,1920,2560]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://127.0.0.1')&&!r.url().includes('favicon.ico'))errors.push(r.status()+' '+r.url())});
    await page.goto('http://127.0.0.1:'+server.address().port+(lang==='ru'?'/':'/en/'));
    await page.waitForSelector('.chapter-nav[data-ready]');
    await page.evaluate(()=>document.fonts.ready);
    const layout=await page.evaluate(()=>{
     const root=document.documentElement;
     const word=document.querySelector('.wordmark');
     const range=document.createRange();range.selectNodeContents(word);
     const a=word.getBoundingClientRect(),b=range.getBoundingClientRect();
     const panels=[...document.querySelectorAll('.world-panel')].map(p=>{const r=p.getBoundingClientRect();return [...p.querySelectorAll('.panel-content h3,.panel-content .button')].every(e=>{const q=e.getBoundingClientRect();return q.left>=r.left-1&&q.right<=r.right+1})});
     const icon=document.querySelector('.app-panel .panel-visual img').getBoundingClientRect();const art=document.querySelector('.app-panel .panel-visual').getBoundingClientRect();const nav=[...document.querySelectorAll('.site-nav a')].map(e=>e.getBoundingClientRect());const arrows=[...document.querySelectorAll('.signal-link')].map(e=>{const a=e.querySelector('.signal-icon').getBoundingClientRect(),t=e.querySelector('div').getBoundingClientRect();return a.left>=t.right-1&&Math.abs((a.top+a.bottom-t.top-t.bottom)/2)<3});return {iconRatio:icon.width/art.width,menuOneRow:nav.every(r=>Math.abs(r.top-nav[0].top)<2),arrows,viewport:root.clientWidth,scroll:root.scrollWidth,titleFits:b.left>=a.left-2&&b.right<=a.right+2,panels,active:document.querySelectorAll('.chapter-nav [aria-current=location]').length,canvasHidden:getComputedStyle(document.querySelector('.spatial-canvas')).display==='none'};
    });
    const label=lang+' '+width;
    if([320,721,1440].includes(width))await page.screenshot({path:'browser-check-output/'+lang+'-'+width+'.png',fullPage:true});
    assert.ok(layout.scroll<=layout.viewport+1,label+' horizontal overflow '+JSON.stringify(layout));checks++;
    assert.ok(layout.titleFits,label+' wordmark overflow '+JSON.stringify(layout));checks++;
    assert.ok(layout.panels.every(Boolean),label+' panel overflow');checks++;
    assert.equal(layout.active,1,label+' unique active chapter');checks++;
    assert.ok(layout.canvasHidden,label+' reduced-motion canvas');checks++;
    assert.deepEqual(errors,[],label+' runtime/resource errors');checks++;
    assert.ok(layout.iconRatio>=.24&&layout.iconRatio<=.46,label+' app icon ratio '+layout.iconRatio);checks++;
    assert.ok(layout.arrows.every(Boolean),label+' detached arrow');checks++;
    if(width>=721&&width<=1149){assert.ok(layout.menuOneRow,label+' wrapped navigation');checks++;}
    await page.close();
   }
   const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto('http://127.0.0.1:'+server.address().port+(lang==='ru'?'/':'/en/'));
   await page.waitForSelector('.brand-stage.spatial-ready');
   await page.locator('.chapter-nav a[href="#project-neposeda"]').click();
   await page.waitForFunction(()=>document.querySelector('.chapter-nav a[href="#project-neposeda"]').getAttribute('aria-current')==='location');
   assert.equal(await page.evaluate(()=>location.hash),'#project-neposeda');checks++;
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.spatial-canvas')).display==='none');
   checks++;
   assert.deepEqual(errors,[]);checks++;
   await page.close();
  }
  console.log('Passed '+checks+' browser assertions');
 }finally{if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
