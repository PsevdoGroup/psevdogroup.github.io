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
   const layout=await page.evaluate(()=>{const root=document.documentElement,h=document.querySelector('h1'),r=h.getBoundingClientRect();return {w:root.clientWidth,s:root.scrollWidth,colors:[...h.children].map(e=>getComputedStyle(e).color),title:[...h.children].every(e=>{const b=e.getBoundingClientRect();return b.left>=r.left-1&&b.right<=r.right+1}),project:[...document.querySelectorAll('.os-project')].every(e=>{const p=e.getBoundingClientRect();return [...e.querySelectorAll('h3,p,a,.os-app-visual')].every(n=>{const b=n.getBoundingClientRect();return b.left>=p.left-1&&b.right<=p.right+1})}),images:[...document.images].filter(e=>e.loading!=='lazy').every(e=>e.complete&&e.naturalWidth>0),sections:document.querySelectorAll('main>section').length,mark:!!document.querySelector('.bd-aperture')}});
   assert.ok(layout.s<=layout.w+1,lang+' '+width+' overflow '+JSON.stringify(layout));checks++;
   assert.ok(layout.title&&layout.project,lang+' '+width+' clipped content');checks++;
   assert.deepEqual(layout.colors,['rgb(128, 255, 0)','rgb(200, 102, 255)']);checks++;
   assert.ok(layout.images&&layout.sections===4&&!layout.mark);checks++;
   assert.deepEqual(errors,[]);checks++;
   const layout2=await page.evaluate(()=>{
    const forest=document.querySelector('.os-forest'),app=document.querySelector('.os-app'),r=forest.getBoundingClientRect(),ar=app.getBoundingClientRect();
    const arrows=/[↗→↓↑←]/u;
    return {fullBleed:Math.abs(r.left)<2&&Math.abs(r.right-document.documentElement.clientWidth)<2&&Math.abs(ar.left)<2&&Math.abs(ar.right-document.documentElement.clientWidth)<2,index:document.querySelectorAll('.os-index a').length,arrowLinks:[...document.querySelectorAll('a')].filter(a=>arrows.test(a.textContent)).length,brandSrc:document.querySelector('.header .brand img').getAttribute('src'),originalMark:document.querySelectorAll('.bd-aperture').length===0};
   });
   assert.ok(layout2.fullBleed&&layout2.index===3,lang+' '+width+' full-bleed project layout');checks++;
   assert.equal(layout2.arrowLinks,0,lang+' '+width+' decorative arrows');checks++;
   assert.ok(layout2.brandSrc==='/brand.webp'&&layout2.originalMark);checks++;
   assert.equal(await page.locator('.os-app-field img').count(),1);checks++;
   const art=await page.locator('.os-app-field').evaluate(e=>{
    const pseudo=getComputedStyle(e,'::before');
    const icon=e.querySelector('img');
    return {scene:pseudo.backgroundImage.includes('editorial-landscape.svg'),motion:pseudo.animationName,icon:icon.getAttribute('src'),radius:getComputedStyle(icon).borderTopLeftRadius};
   });
   assert.ok(art.scene&&art.motion==='none'&&art.icon==='/neposeda/assets/icon.svg'&&parseFloat(art.radius)>0,lang+' '+width+' product scene');checks++;
   assert.equal(await page.locator('.os-lab-title').count(),2);checks++;
   const masthead=await page.evaluate(()=>{
    const hero=document.querySelector('.os-hero').getBoundingClientRect(),h=document.querySelector('.os-name').getBoundingClientRect(),m=document.querySelector('.os-hero-mark img'),r=m.getBoundingClientRect();
    const info=document.querySelector('.os-hero-info').getBoundingClientRect();
    return {original:m.getAttribute('src')==='/brand.webp'&&m.complete&&m.naturalWidth>0,fit:r.left>=hero.left&&r.right<=hero.right&&h.right<=r.left+2&&info.left>=hero.left&&info.right<=hero.right,animation:getComputedStyle(m).animationName};
   });
   assert.ok(masthead.original&&masthead.fit&&masthead.animation==='none',lang+' '+width+' masthead '+JSON.stringify(masthead));checks++;


   assert.equal(await page.locator('.os-app-number,.os-app-number-label').count(),0);checks++;
   assert.ok(!(await page.locator('#project-neposeda').innerText()).match(/\b110\b/));checks++;

   const polish=await page.evaluate(()=>{
    const logo=document.querySelector('.os-footer .brand').getBoundingClientRect(),footer=document.querySelector('.os-footer').getBoundingClientRect();
    const art=getComputedStyle(document.querySelector('.os-forest'),'::before');
    return {footer:Math.abs(logo.left-footer.left)<2,motion:art.animationName,orbit:!!document.querySelector('.os-app-orbit'),labLinks:document.querySelectorAll('.os-lab-project h3 a').length};
   });
   assert.ok(polish.footer&&polish.motion==='none'&&!polish.orbit&&polish.labLinks===2,lang+' '+width+' polish '+JSON.stringify(polish));checks++;

   if([320,721,1440].includes(width))await page.screenshot({path:'browser-check-output/open-studio-'+lang+'-'+width+'.png',fullPage:true});
   await page.close();
  }
  const page=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});await page.goto(base+route);
  const menu=page.locator('.nav-toggle');await menu.click();assert.equal(await menu.getAttribute('aria-expanded'),'true');checks++;
  await page.keyboard.press('Escape');assert.equal(await menu.getAttribute('aria-expanded'),'false');checks++;
  await page.locator('.os-index a[href="#projects"]').click();assert.ok(page.url().endsWith('#projects'));checks++;
  await page.waitForFunction(()=>document.querySelector('[data-chapters] a[aria-current="location"]')?.hash==='#projects');
  assert.equal(await page.locator('[data-chapters] a[aria-current="location"]').count(),1);checks++;
  // Anchors intentionally leave space above the destination; scroll into the chapter before testing sticking.
  await page.evaluate(()=>window.scrollBy(0,160));
  await page.waitForFunction(()=>Math.abs(document.querySelector('[data-chapters]').getBoundingClientRect().top)<2);
  const sticky=await page.locator('[data-chapters]').evaluate(e=>({position:getComputedStyle(e).position,top:e.getBoundingClientRect().top}));
  assert.ok(sticky.position==='sticky'&&Math.abs(sticky.top)<2,'chapter navigation sticks');checks++;

  const demo=page.locator('[data-feature-explainer]');
  for(const mode of ['up','logs','long']){
   await demo.locator('button[data-feature="'+mode+'"]').click();
   assert.equal(await demo.getAttribute('data-mode'),mode);checks++;
   assert.equal(await demo.locator('button[aria-pressed="true"]').count(),1);checks++;
   assert.ok(await demo.locator('[data-mode-caption="'+mode+'"]').isVisible());checks++;
   assert.equal(await demo.locator('[data-mode-caption]:visible').count(),1);checks++;
   assert.ok(!(await demo.evaluate(e=>e.classList.contains('is-changing'))),'reduced motion');checks++;
   const cable=await demo.evaluate((e)=>{
    const route=e.querySelector('.os-route-'+e.dataset.mode),p=route.querySelector('[data-travel-path]'),c=route.querySelector('.os-carrier');
    const end=p.getPointAtLength(p.getTotalLength()*(route.hasAttribute('data-reverse')?.25:.75)),m=c.transform.baseVal.consolidate().matrix;
    return Math.hypot(m.e-end.x,m.f-end.y)<.02;
   });
   assert.ok(cable,'carrier remains on cable');checks++;

  }

  await page.close();
  const moving=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
  await moving.goto(base+route);
  const scene=moving.locator('[data-feature-explainer]');
  await scene.locator('button[data-feature="up"]').click();
  await moving.waitForFunction(()=>document.querySelector('[data-feature-explainer]').classList.contains('is-changing'));
  await moving.waitForFunction(()=>!document.querySelector('[data-feature-explainer]').classList.contains('is-changing'));
  const uphill=await scene.evaluate(e=>{const r=e.querySelector('.os-route-up'),p=r.querySelector('[data-travel-path]'),m=r.querySelector('.os-carrier').transform.baseVal.consolidate().matrix;const start=p.getPointAtLength(p.getTotalLength()*.86),end=p.getPointAtLength(p.getTotalLength()*.25);return end.y<start.y&&Math.hypot(m.e-end.x,m.f-end.y)<.02});
  assert.ok(uphill,'uphill finite animation follows cable');checks++;
  await scene.locator('button[data-feature="logs"]').click();
  await moving.emulateMedia({reducedMotion:'reduce'});
  await moving.waitForFunction(()=>!document.querySelector('[data-feature-explainer]').classList.contains('is-changing'));
  assert.equal(await scene.getAttribute('data-mode'),'logs');checks++;
  await moving.close();
  for(const motion of ['reduce','no-preference']){
   const nav=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:motion});
   const errors=[];nav.on('pageerror',e=>errors.push(e.message));
   await nav.goto(base+route);
   await nav.locator('.site-nav a[href="'+route+'mods/"]').click();
   await nav.waitForURL(base+route+'mods/');
   assert.ok(await nav.locator('main h1').isVisible());checks++;
   await nav.goBack();await nav.waitForURL(base+route); 
   assert.ok(await nav.locator('.os-name').isVisible());checks++;
   assert.deepEqual(errors,[]);checks++;
   await nav.close();
  }
  const nojs=await browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false,reducedMotion:'reduce'});await nojs.goto(base+route);assert.equal(await nojs.locator('.site-nav a:visible').count(),5);checks++;assert.ok(await nojs.locator('[data-mode-caption="long"]').isVisible());checks++;assert.ok(!(await nojs.locator('.os-feature-options').isVisible()));checks++;await nojs.close();
  const chapters=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await chapters.goto(base+route);
  await chapters.locator('[data-chapters] a[href="#home-news"]').click();
  await chapters.waitForFunction(()=>document.querySelector('[data-chapters] a[aria-current="location"]')?.hash==='#home-news');
  assert.equal(await chapters.locator('[data-chapters] a[aria-current="location"]').count(),1);checks++;
  await chapters.locator('[data-chapters] a[href="#projects"]').click();
  await chapters.waitForFunction(()=>document.querySelector('[data-chapters] a[aria-current="location"]')?.hash==='#projects');
  assert.ok(chapters.url().endsWith('#projects'));checks++;
  await chapters.close();
  // Synthetic response tests exercise the gallery loader, not published screenshots.
  const galleryPage=await browser.newPage({viewport:{width:375,height:900}});
  await galleryPage.route('**/neposeda/assets/gallery.json',r=>r.fulfill({contentType:'application/json',body:JSON.stringify(['gallery-02.webp','../bad.webp','gallery-02.webp','gallery-03.webp'])}));
  await galleryPage.route('**/gallery-02.webp',r=>r.fulfill({contentType:'image/png',body:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jf2kAAAAASUVORK5CYII=','base64')}));
  await galleryPage.route('**/gallery-03.webp',r=>r.fulfill({status:404}));
  await galleryPage.goto(base+'/neposeda/'+(lang==='en'?'en/':''));
  await galleryPage.waitForFunction(()=>document.querySelector('.os-gallery-section').hidden===false);
  assert.equal(await galleryPage.locator('.neposeda-gallery figure:visible').count(),1);checks++;
  assert.equal(await galleryPage.locator('.neposeda-gallery img:visible').getAttribute('alt'),lang==='en'?'Save your favorites':'Сохраняй любимые идеи');checks++;
  assert.ok(await galleryPage.locator('.os-store-link').isVisible());checks++;
  await galleryPage.close();
  for(const kind of ['mods','apps','news','about','neposeda']){
   const dest=kind==='neposeda'?'/neposeda/'+(lang==='en'?'en/':''):route+kind+'/';
   for(const width of [320,375,721,1440]){
    const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().includes('favicon'))errors.push(r.url())});
    const response=await p.goto(base+dest);assert.ok(response.ok());checks++;
    const label=lang+' '+kind+' '+width;
    const geo=await p.evaluate(()=>{
     const root=document.documentElement,h=document.querySelector('main h1'),r=h.getBoundingClientRect();
     const failures=[...document.querySelectorAll('main h1,main h2,main h3,main p,main .actions a')].filter(e=>e.getClientRects().length&&!e.closest('.sr-only,[hidden]')).flatMap(e=>{const box=e.getBoundingClientRect(),range=document.createRange();range.selectNodeContents(e);const b=range.getBoundingClientRect();return b.left>=box.left-2&&b.right<=box.right+2&&box.left>=-1&&box.right<=root.clientWidth+1?[]:[{tag:e.tagName,text:e.textContent.slice(0,80),box:[box.left,box.right],textBounds:[b.left,b.right]}]});
     return {shell:document.body.classList.contains('os-inner'),title:r.width>0,overflow:root.scrollWidth>root.clientWidth+1,fit:failures.length===0,failures,arrows:[...document.querySelectorAll('a')].filter(a=>/[↗→↓↑←]/u.test(a.textContent)).length,brand:document.querySelector('.header .brand img').src.endsWith('/brand.webp')};
    });
    assert.ok(geo.shell&&geo.title&&geo.brand,label+' shell');checks++;
    assert.ok(!geo.overflow&&geo.fit,label+' clipped content '+JSON.stringify(geo));checks++;
    assert.equal(geo.arrows,0,label+' arrow links');checks++;
    assert.deepEqual(errors,[],label+' resource errors');checks++;
    if(kind==='apps'||kind==='neposeda'){
     assert.equal(await p.locator('[data-project-value="neposeda.version"]').count(),1);checks++;
     const productArt=await p.locator(kind==='apps'?'.neposeda-art':'.hero-logo').evaluate(e=>getComputedStyle(e,'::before').backgroundImage);
     assert.ok(productArt.includes('editorial-landscape.svg'),label+' consistent app art');checks++;

     assert.ok(!/\b110\b/.test(await p.locator('main').innerText()),label+' no stale count');checks++;
    }
    if(kind==='mods'){assert.equal(await p.locator('.catalog-tabs .count').count(),0);checks++;}
    if(kind==='neposeda'){
     await p.waitForLoadState('networkidle');
     assert.ok(await p.locator('.os-gallery-section').isHidden(),label+' empty gallery must be absent');checks++;
     assert.ok(await p.locator('.os-store-link').isVisible(),label+' store link retained');checks++;
     assert.ok(await p.locator('.os-app-privacy').isVisible(),label+' privacy content retained');checks++;
     const featureLayout=await p.evaluate(()=>{
      const heading=document.getElementById('features-title'),range=document.createRange();range.selectNodeContents(heading);
      const lead=document.querySelector('.os-feature-lead'),list=document.querySelector('.os-feature-list');
      const a=lead.getBoundingClientRect(),b=list.getBoundingClientRect();
      return {oneLine:range.getClientRects().length===1,ordered:a.right<=b.left+1||a.bottom<=b.top+1,valid:list.querySelectorAll('.neposeda-feature').length>0};
     });
     assert.ok(featureLayout.oneLine&&featureLayout.ordered&&featureLayout.valid,label+' feature hierarchy '+JSON.stringify(featureLayout));checks++;
     if(width===1440){
      const extra=await p.locator('.os-feature-list').evaluate(list=>{
       const clone=list.lastElementChild.cloneNode(true);list.append(clone);
       const bounds=[...list.children].map(e=>e.getBoundingClientRect());
       clone.remove();return bounds.every((b,i)=>i===0||b.top>=bounds[i-1].bottom-1);
      });
      assert.ok(extra,label+' future feature fits without changing layout');checks++;
     }

    }


    if(kind==='about'){
     const details=p.locator('.support-notes details'),summary=details.locator('summary');
     await summary.focus();await p.keyboard.press('Enter');
     assert.ok(await details.evaluate(e=>e.open),label+' accessible support disclosure');checks++;
     await p.keyboard.press('Enter');assert.ok(!(await details.evaluate(e=>e.open)));checks++;
     assert.equal(await p.locator('.brand-stage img').getAttribute('src'),'/brand.webp');checks++;
    }
    if([320,1440].includes(width))await p.screenshot({path:'browser-check-output/inner-'+lang+'-'+kind+'-'+width+'.png',fullPage:true});
    if(kind==='mods'){
     await p.locator('#tab-development').click();
     assert.equal(await p.locator('#tab-development').getAttribute('aria-selected'),'true');checks++;
     assert.ok(await p.locator('#forest-navigator').isVisible());checks++;
     const editorial=await p.locator('.development-entry').evaluateAll(entries=>entries.every(e=>{
      const a=e.querySelector('h3').getBoundingClientRect(),b=e.querySelector('.development-description').getBoundingClientRect();
      return a.right<=b.left+1||a.bottom<=b.top+1;
     }));
     assert.ok(editorial,label+' development layout');checks++;

     if([320,1440].includes(width))await p.screenshot({path:'browser-check-output/inner-'+lang+'-development-'+width+'.png',fullPage:true});
     await p.locator('#tab-development').focus();await p.keyboard.press('ArrowLeft');
     assert.equal(await p.locator('#tab-published').getAttribute('aria-selected'),'true');checks++;
     await p.goto(base+dest+'#forest-unlimited-inventory');assert.ok(await p.locator('#forest-unlimited-inventory').isVisible());checks++;
    }
    await p.close();
   }
  }
 }
 console.log('Open Studio: '+checks+' assertions passed in '+engine);
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
