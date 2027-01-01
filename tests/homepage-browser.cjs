const {chromium,firefox,webkit}=require('playwright');
const engine=process.env.BROWSER||'chromium';
const browserType={chromium,firefox,webkit}[engine];
if(!browserType)throw Error('Unknown browser: '+engine);
const fs=require('node:fs/promises');
const http=require('node:http');
const path=require('node:path');
const assert=require('node:assert/strict');
const root=process.cwd();
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.ico':'image/x-icon','.ttf':'font/ttf'};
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
  browser=await browserType.launch({headless:true});
  console.log('Engine: '+engine);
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
    const concept=await page.evaluate(()=>{
     const stories=[...document.querySelectorAll('.bd-story')];
     const footer=document.querySelector('.bd-footer');
     const fr=footer.getBoundingClientRect();
     const children=[...footer.querySelectorAll('a')].map(e=>{const r=e.getBoundingClientRect();return r.left>=fr.left-1&&r.right<=fr.right+1&&r.height>=30});
     const art=[...document.querySelectorAll('.bd-art-band')].map(e=>{const r=e.getBoundingClientRect(),p=e.parentElement.getBoundingClientRect();return r.left>=p.left-1&&r.right<=p.right+1&&r.bottom<=p.bottom+1});
     return {stories:stories.map(e=>e.children.length),art,children,fold:!!document.querySelector('.bd-fold-upper')&&!!document.querySelector('.bd-fold-lower'),lab:document.querySelectorAll('.bd-lab-art').length};
    });
    assert.deepEqual(concept.stories,[3,2],label+' missing product features');checks++;
    assert.ok(concept.art.length===2&&concept.art.every(Boolean),label+' art label overflow');checks++;
    assert.ok(concept.children.length===5&&concept.children.every(Boolean),label+' footer link overflow');checks++;
    assert.ok(concept.fold&&concept.lab===2,label+' missing brand art');checks++;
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
  for(const lang of ['ru','en']){
   const base='http://127.0.0.1:'+server.address().port+(lang==='ru'?'/about/':'/en/about/');
   for(const width of [320,360,375,480,720,721,999,1000,1001,1149,1150,1440,1920,2560]){
    const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('response',r=>{if(r.status()>=400&&r.url().startsWith('http://127.0.0.1')&&!r.url().includes('favicon.ico'))errors.push(r.status()+' '+r.url())});
    await page.goto(base);
    await page.evaluate(()=>document.fonts.ready);
    const layout=await page.evaluate(()=>{
     const root=document.documentElement;
     const entries=[...document.querySelectorAll('.support-entry')];
     const buttons=entries.map(e=>{const r=e.getBoundingClientRect();return [...e.querySelectorAll('.button')].map(b=>{const a=b.getBoundingClientRect();return a.left>=r.left&&a.right<=r.right+1&&a.top>=r.top&&a.bottom<=r.bottom+1&&a.height>=43})});
     const actions=entries.map(e=>e.querySelector('.actions').getBoundingClientRect());
     const nav=[...document.querySelectorAll('.site-nav a')].map(e=>e.getBoundingClientRect());
     const title=document.querySelector('#about-title'),range=document.createRange();range.selectNodeContents(title);
     const t=title.getBoundingClientRect(),r=range.getBoundingClientRect();
     const textNode=title.firstChild;const words=[...textNode.textContent.matchAll(/\S+/g)];const wholeWords=words.every(m=>{const wordRange=document.createRange();wordRange.setStart(textNode,m.index);wordRange.setEnd(textNode,m.index+m[0].length);return wordRange.getClientRects().length===1});
     const fullDescription=entries.every(e=>{const p=e.querySelector('p').getBoundingClientRect(),a=e.querySelector('.actions').getBoundingClientRect();return Math.abs(p.left-a.left)<2&&Math.abs(p.width-a.width)<2});
     return {wholeWords,fullDescription,viewport:root.clientWidth,scroll:root.scrollWidth,buttons,aligned:Math.abs(actions[0].left-actions[1].left)<2&&Math.abs(actions[0].width-actions[1].width)<2,menuOneRow:nav.every(r=>Math.abs(r.top-nav[0].top)<2),titleFits:r.left>=t.left-2&&r.right<=t.right+2,anchors:['support','support-freeride','support-neposeda','support-development'].every(id=>document.getElementById(id)),email:document.querySelectorAll('a[href="mailto:psevdogroup.supp0rt@yandex.ru"]').length};
    });
    const label='about '+lang+' '+width;
    if([320,721,1440].includes(width))await page.screenshot({path:'browser-check-output/about-'+lang+'-'+width+'.png',fullPage:true});
    assert.ok(layout.scroll<=layout.viewport+1,label+' horizontal overflow');checks++;
    assert.ok(layout.titleFits,label+' heading overflow');checks++;
    assert.ok(layout.wholeWords,label+' fragmented heading');checks++;
    if(width<=720){assert.ok(layout.fullDescription,label+' narrow description');checks++;}
    assert.ok(layout.buttons.flat().every(Boolean),label+' action overflow');checks++;
    assert.ok(layout.aligned,label+' uneven action columns');checks++;
    assert.ok(layout.anchors&&layout.email===2,label+' missing support anchor or email');checks++;
    assert.deepEqual(errors,[],label+' runtime/resource errors');checks++;
    if(width>=721&&width<=1149){assert.ok(layout.menuOneRow,label+' wrapped navigation');checks++;}
    const details=page.locator('.support-notes details'),summary=details.locator('summary');
    await summary.click();assert.equal(await details.getAttribute('open'),'');checks++;
    await summary.focus();await page.keyboard.press('Enter');assert.equal(await details.getAttribute('open'),null);checks++;
    await page.close();
   }
   const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   await page.goto(base+'#support-neposeda');
   assert.equal(await page.locator(':target').getAttribute('id'),'support-neposeda');checks++;
   await page.close();
  }
  // Test actual user journeys, not just element geometry.
  for(const lang of ['ru','en']){
   for(const kind of ['home','about']){
    const base='http://127.0.0.1:'+server.address().port+(lang==='ru'?'/':'/en/')+(kind==='about'?'about/':'');
    const label='usability '+lang+' '+kind;
    const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
    await page.goto(base);
    const menu=page.locator('.nav-toggle'),nav=page.locator('.site-nav');
    assert.equal(await menu.getAttribute('aria-expanded'),'false',label+' initial menu');checks++;
    assert.ok(!(await nav.isVisible()),label+' collapsed menu');checks++;
    await menu.focus();await page.keyboard.press('Enter');
    assert.equal(await menu.getAttribute('aria-expanded'),'true',label+' keyboard open');checks++;
    assert.ok(await nav.isVisible(),label+' menu visible');checks++;
    await page.keyboard.press('Tab');
    assert.ok(await nav.evaluate(n=>n.contains(document.activeElement)),label+' keyboard reaches menu links');checks++;
    await page.keyboard.press('Escape');
    assert.equal(await menu.getAttribute('aria-expanded'),'false',label+' escape closes');checks++;
    assert.ok(await menu.evaluate(n=>n===document.activeElement),label+' escape restores focus');checks++;
    await menu.click();await page.locator('main h1').click();
    assert.equal(await menu.getAttribute('aria-expanded'),'false',label+' outside click closes');checks++;
    await menu.click();await page.setViewportSize({width:1440,height:900});
    await page.waitForFunction(()=>!document.querySelector('.site-nav').hidden);
    assert.ok(!(await menu.isVisible()),label+' desktop toggle hidden');checks++;
    await page.setViewportSize({width:375,height:812});
    await page.waitForFunction(()=>document.querySelector('.site-nav').hidden);
    assert.equal(await menu.getAttribute('aria-expanded'),'false',label+' resize resets menu');checks++;
    await page.goto(base);
    await page.keyboard.press('Tab');
    assert.ok(await page.locator('.skip').evaluate(a=>a===document.activeElement),label+' skip first focus');checks++;
    await page.keyboard.press('Enter');await page.keyboard.press('Tab');
    assert.ok(await page.locator('main').evaluate(n=>n.contains(document.activeElement)),label+' skip bypasses header');checks++;
    await page.close();
    const fallback=await browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false,reducedMotion:'reduce'});
    await fallback.goto(base);
    assert.equal(await fallback.locator('.site-nav a:visible').count(),5,label+' navigation without JS');checks++;
    assert.ok(await fallback.locator('main h1').isVisible(),label+' content without JS');checks++;
    if(kind==='home'){
     await fallback.locator('.chapter-nav a[href="#project-neposeda"]').click();
     assert.ok(fallback.url().endsWith('#project-neposeda'),label+' native project anchor');checks++;
    }else{
     await fallback.locator('.support-notes summary').click();
     assert.equal(await fallback.locator('.support-notes details').getAttribute('open'),'',label+' native disclosure');checks++;
    }
    await fallback.close();
   }
  }

  // Shared shell: catalogue routes, product page, navigation and native deep links.
  for(const lang of ['ru','en']){
   for(const kind of ['mods','apps','news','about','neposeda']){
    for(const width of [320,375,721,1440]){
     const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
     const errors=[];page.on('pageerror',e=>errors.push(e.message));
     const route=kind==='neposeda'?'/neposeda/'+(lang==='en'?'en/':''):(lang==='en'?'/en/':'/')+kind+'/';
     await page.goto('http://127.0.0.1:'+server.address().port+route);
     const label='shell '+lang+' '+kind+' '+width;
     const geometry=await page.evaluate(()=>{
      const root=document.documentElement,f=document.querySelector('.bd-footer'),fr=f.getBoundingClientRect();
      return {viewport:root.clientWidth,scroll:root.scrollWidth,footer:[...f.querySelectorAll('a')].every(e=>{const r=e.getBoundingClientRect();return r.left>=fr.left-1&&r.right<=fr.right+1&&r.height>=30}),index:!!document.querySelector('.bd-page-index')};
     });
     assert.ok(geometry.scroll<=geometry.viewport+1,label+' horizontal overflow '+JSON.stringify(geometry));checks++;
     assert.ok(geometry.footer,label+' footer geometry');checks++;
     const headingFits=await page.evaluate(()=>{
      const h=document.querySelector('main h1'),r=h.getBoundingClientRect(),range=document.createRange();
      range.selectNodeContents(h);const b=range.getBoundingClientRect();
      return b.left>=r.left-2&&b.right<=r.right+2;
     });
     assert.ok(headingFits,label+' heading fits');checks++;
     if(kind==='apps'||kind==='mods'){
      const bounds=await page.evaluate(()=>{
       return [...document.querySelectorAll('.project')].filter(e=>e.getClientRects().length).flatMap(p=>{
        const r=p.getBoundingClientRect();
        return [...p.querySelectorAll('.project-art,.neposeda-art,.project-copy,.project-copy h2,.project-copy h3,.project-copy p,.project-copy .specs,.project-copy .actions a')].filter(e=>e.getClientRects().length).map(e=>{
         const b=e.getBoundingClientRect();
         const range=document.createRange();range.selectNodeContents(e);
         const t=range.getBoundingClientRect();
         return {className:e.className||e.tagName,fit:b.left>=r.left-2&&b.right<=r.right+2&&(t.width===0||t.right<=r.right+2),left:b.left,right:b.right,containerRight:r.right};
        });
       });
      });
      assert.ok(bounds.length>0&&bounds.every(b=>b.fit),label+' clipped catalogue content '+JSON.stringify(bounds.filter(b=>!b.fit)));checks++;
     }


     if(kind!=='neposeda'){assert.ok(geometry.index,label+' missing section index');checks++;}
     if(kind==='mods'){
      await page.locator('#tab-development').click();
      assert.equal(await page.locator('#tab-development').getAttribute('aria-selected'),'true');checks++;
      assert.equal(await page.locator('#development .bd-catalog-art:visible').count(),2);checks++;
      await page.locator('#tab-development').focus();await page.keyboard.press('ArrowLeft');
      assert.equal(await page.locator('#tab-published').getAttribute('aria-selected'),'true');checks++;
      await page.goto('http://127.0.0.1:'+server.address().port+route+'#forest-navigator');
      assert.ok(await page.locator('#forest-navigator').isVisible(),label+' deep link');checks++;
     }
     assert.deepEqual(errors,[],label+' runtime errors');checks++;
     if([320,1440].includes(width)){
      if(kind==='mods'){
       await page.goto('http://127.0.0.1:'+server.address().port+route+'#published');
       await page.evaluate(()=>window.scrollTo(0,0));
       await page.screenshot({path:'browser-check-output/shell-'+lang+'-mods-published-'+width+'.png',fullPage:true});
       await page.locator('#tab-development').click();
      }
      await page.evaluate(()=>window.scrollTo(0,0));
      await page.screenshot({path:'browser-check-output/shell-'+lang+'-'+kind+'-'+width+'.png',fullPage:true});
     }
     await page.close();
    }
   }
  }



  // The original display font must load (not just name a missing font).
  for(const lang of ['ru','en']){
   const page=await browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const route=(lang==='ru'?'/':'/en/')+'apps/';
   await page.goto('http://127.0.0.1:'+server.address().port+route);
   const typography=await page.evaluate(async()=>{
    const sample='ABCDEFGHIJKLMNOPQRSTUVWXYZ АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ 0123456789';
    const faces=await document.fonts.load('500 24px "PG Aperture Display"',sample);
    const h=document.querySelector('.section-intro h1'),r=h.getBoundingClientRect(),range=document.createRange();
    range.selectNodeContents(h);const b=range.getBoundingClientRect();
    return {loaded:faces.length>0&&faces.every(f=>f.status==='loaded'),family:getComputedStyle(h).fontFamily,fit:b.left>=r.left-2&&b.right<=r.right+2,scroll:document.documentElement.scrollWidth,viewport:document.documentElement.clientWidth};
   });
   assert.ok(typography.loaded,lang+' PG display font failed to load');checks++;
   assert.ok(typography.family.includes('PG Aperture Display'),lang+' display font not applied');checks++;
   assert.ok(typography.fit&&typography.scroll<=typography.viewport+1,lang+' display heading overflow '+JSON.stringify(typography));checks++;
   assert.deepEqual(errors,[],lang+' display typography errors');checks++;
   await page.close();
  }


  // Measure same-origin page resources with a fresh browser context.
  // This is a raw decoded-byte budget, not a Lighthouse score or network benchmark.
  {
   const origin='http://127.0.0.1:'+server.address().port;
   const reports=[];
   for(const route of ['/','/en/','/mods/','/apps/','/about/','/neposeda/']){
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
    const pending=[],resources=new Map(),errors=[];
    page.on('response',response=>{
     const url=response.url();
     if(!url.startsWith(origin+'/'))return;
     if(!response.ok()){errors.push(response.status()+' '+url);return;}
     pending.push(response.body().then(body=>{resources.set(url,{type:response.request().resourceType(),bytes:body.length})}));
    });
    await page.goto(origin+route,{waitUntil:'networkidle'});
    await page.evaluate(()=>document.fonts.ready);
    await Promise.all(pending);
    const entries=[...resources.values()];
    const sum=type=>entries.filter(e=>e.type===type).reduce((n,e)=>n+e.bytes,0);
    const report={route,requests:entries.length,html:sum('document'),css:sum('stylesheet'),js:sum('script'),font:sum('font'),images:sum('image'),total:entries.reduce((n,e)=>n+e.bytes,0)};
    reports.push(report);
    assert.deepEqual(errors,[],route+' resource errors');checks++;
    assert.ok(report.js<=180000,route+' JS budget '+report.js);checks++;
    assert.ok(report.css<=220000,route+' CSS budget '+report.css);checks++;
    assert.ok(report.font<=40000,route+' font budget '+report.font);checks++;
    await page.close();
   }
   await fs.writeFile('browser-check-output/resource-budget.json',JSON.stringify(reports,null,2));
   console.log('RC resource budget: '+JSON.stringify(reports));
  }
  // Audit local links and resources without contacting external services.
  {
   const origin='http://127.0.0.1:'+server.address().port;
   const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   const routes=['/','/en/','/mods/','/en/mods/','/apps/','/en/apps/','/news/','/en/news/','/about/','/en/about/','/neposeda/','/neposeda/en/'];
   const seen=new Set(),localLinks=new Set();
   for(const route of routes){
    await page.goto(origin+route);
    const urls=await page.evaluate(()=>[...document.querySelectorAll('a[href],link[href],script[src],img[src]')].map(e=>e.href||e.src).filter(u=>u&&u.startsWith(location.origin+'/')));
    for(const url of urls)localLinks.add(url);
    const ids=await page.evaluate(()=>[...document.querySelectorAll('[id]')].map(e=>e.id));
    assert.equal(new Set(ids).size,ids.length,route+' duplicate HTML IDs');checks++;
   }
   for(const url of localLinks){
    const u=new URL(url),anchor=decodeURIComponent(u.hash.slice(1));u.hash='';
    if(!seen.has(u.href)){
     const response=await page.request.get(u.href);
     assert.ok(response.ok(),u.href+' local resource '+response.status());checks++;
     await response.dispose();seen.add(u.href);
    }
    if(anchor&&routes.includes(u.pathname)){
     await page.goto(u.href);
     assert.ok(await page.evaluate(id=>!!document.getElementById(id),anchor),url+' broken anchor');checks++;
    }
   }
   console.log('Local link audit: '+seen.size+' unique resources');
   await page.close();
  }
  if(engine==='chromium'){
   const page=await browser.newPage({viewport:{width:320,height:900},reducedMotion:'reduce',forcedColors:'active'});
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   const colors=await page.evaluate(()=>{
    const h=document.querySelector('.wordmark span'),s=getComputedStyle(h);
    return {forced:matchMedia('(forced-colors: active)').matches,background:s.backgroundImage,color:s.color,fill:s.webkitTextFillColor};
   });
   assert.ok(colors.forced&&colors.background==='none'&&colors.color!=='rgba(0, 0, 0, 0)'&&colors.fill!=='rgba(0, 0, 0, 0)','high contrast wordmark '+JSON.stringify(colors));checks++;
   await page.screenshot({path:'browser-check-output/forced-colors-320.png',fullPage:true});
   await page.close();
  }
  // Cross-document navigation remains native with and without motion.
  for(const lang of ['ru','en']){
   for(const motion of ['reduce','no-preference']){
    const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:motion});
    const errors=[];page.on('pageerror',e=>errors.push(e.message));
    const base='http://127.0.0.1:'+server.address().port+(lang==='ru'?'/':'/en/');
    await page.goto(base);
    await page.locator('.site-nav a[href="'+(lang==='ru'?'/mods/':'/en/mods/')+'"]').click();
    await page.waitForURL(base+'mods/');
    assert.ok(await page.locator('.bd-section-art').isVisible(),lang+' mods section artwork');checks++;
    assert.equal(await page.locator('.site-nav a[aria-current="page"]').count(),1);checks++;
    await page.goBack();await page.waitForURL(base);
    assert.ok(await page.locator('.wordmark').isVisible(),lang+' native back navigation');checks++;
    await page.locator('.chapter-nav a[href="#project-neposeda"]').click();
    assert.ok(page.url().endsWith('#project-neposeda'),lang+' native hash navigation');checks++;
    assert.deepEqual(errors,[],lang+' page transition errors');checks++;
    await page.close();
   }
  }
  // Progressive WebGL enhancement: fallback, reduced motion and finite drawing.
  for(const lang of ['ru','en']){
   const url='http://127.0.0.1:'+server.address().port+(lang==='ru'?'/':'/en/');
   const fallback=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
   await fallback.addInitScript(()=>{
    const original=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...args){
     if(this.classList.contains('bd-optics-canvas')&&type==='webgl')return null;
     return original.call(this,type,...args);
    };
   });
   await fallback.goto(url);
   await fallback.waitForSelector('.bd-optics-canvas[data-optics="fallback"]',{state:'attached'});
   assert.ok(await fallback.locator('.bd-fold-svg').isVisible(),lang+' SVG fallback');checks++;
   assert.ok(!(await fallback.locator('.bd-optics-canvas').isVisible()),lang+' fallback canvas hidden');checks++;
   await fallback.close();
   const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.addInitScript(()=>{
    window.__pgDraws=0;
    const original=WebGLRenderingContext.prototype.drawArrays;
    WebGLRenderingContext.prototype.drawArrays=function(...args){
     if(this.canvas.classList.contains('bd-optics-canvas'))window.__pgDraws++;
     return original.apply(this,args);
    };
   });
   await page.goto(url);
   await page.waitForFunction(()=>['ready','fallback'].includes(document.querySelector('.bd-optics-canvas').dataset.optics));
   const state=await page.locator('.bd-optics-canvas').getAttribute('data-optics');
   console.log('Optics '+lang+': '+state);
   if(state==='ready'){
    const pixels=await page.locator('.bd-optics-canvas').evaluate(e=>e.width*e.height);
    assert.ok(pixels<=300000,lang+' pixel budget');checks++;
    assert.ok(await page.evaluate(()=>window.__pgDraws>0),lang+' GPU draws');checks++;
    await page.waitForTimeout(3000);
    const idle=await page.evaluate(()=>window.__pgDraws);
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(()=>window.__pgDraws),idle,lang+' idle GPU must stop');checks++;
    await page.screenshot({path:'browser-check-output/optics-'+lang+'.png'});
    // Exercise genuine context-loss and restore where the extension is exposed.
    if(lang==='ru'&&engine==='chromium'){
     const canLose=await page.evaluate(()=>{
      const gl=document.querySelector('.bd-optics-canvas').getContext('webgl');
      window.__pgLossExtension=gl&&gl.getExtension('WEBGL_lose_context');
      if(!window.__pgLossExtension)return false;
      window.__pgLossExtension.loseContext();return true;
     });
     if(canLose){
      await page.waitForFunction(()=>document.querySelector('.bd-optics-canvas').dataset.optics==='fallback');
      assert.ok(await page.locator('.bd-fold-svg').isVisible(),'SVG remains after context loss');checks++;
      await page.evaluate(()=>window.__pgLossExtension.restoreContext());
      await page.waitForFunction(()=>document.querySelector('.bd-optics-canvas').dataset.optics==='ready',{},{timeout:15000});
      assert.ok(await page.locator('.bd-optics-canvas').isVisible(),'GPU restored');checks++;
      console.log('Optics real context loss/restore: passed');
     }else console.log('Optics context loss extension unavailable');
    }
   }
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.bd-optics-canvas')).display==='none');
   const stopped=await page.evaluate(()=>window.__pgDraws);
   await page.waitForTimeout(150);
   assert.equal(await page.evaluate(()=>window.__pgDraws),stopped,lang+' reduced motion stops GPU');checks++;
   assert.deepEqual(errors,[],lang+' optics runtime errors');checks++;
   await page.close();
  }
  // Ensure the introductory canvas does not keep drawing while the page is idle.
  {
   const page=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
   await page.addInitScript(()=>{
    window.__orbitDraws=0;
    const original=CanvasRenderingContext2D.prototype.clearRect;
    CanvasRenderingContext2D.prototype.clearRect=function(...args){
     if(this.canvas.classList.contains('spatial-canvas'))window.__orbitDraws++;
     return original.apply(this,args);
    };
   });
   await page.goto('http://127.0.0.1:'+server.address().port+'/');
   await page.waitForSelector('.brand-stage.spatial-ready');
   assert.ok(await page.evaluate(()=>window.__orbitDraws>0),'orbital canvas drawn');checks++;
   await page.waitForTimeout(5100);
   const idle=await page.evaluate(()=>window.__orbitDraws);
   await page.waitForTimeout(400);
   assert.equal(await page.evaluate(()=>window.__orbitDraws),idle,'settled canvas must not draw indefinitely');checks++;
   await page.emulateMedia({reducedMotion:'reduce'});
   await page.waitForFunction(()=>getComputedStyle(document.querySelector('.spatial-canvas')).display==='none');
   const reduced=await page.evaluate(()=>window.__orbitDraws);
   await page.evaluate(()=>window.scrollTo(0,200));
   await page.waitForTimeout(200);
   assert.equal(await page.evaluate(()=>window.__orbitDraws),reduced,'reduced motion stops canvas');checks++;
   await page.close();
  }
  console.log('Passed '+checks+' browser assertions in '+engine);
 }finally{if(browser)await browser.close();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
