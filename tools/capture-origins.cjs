'use strict';
const fs=require('node:fs/promises'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process'),playwright=require('playwright');
const engine=process.env.ORIGINS_BROWSER||'chromium';
assert.ok(['chromium','firefox','webkit'].includes(engine),'Unsupported browser: '+engine);
const concepts=engine==='chromium'?['identity','worlds','signal','continuum']:['continuum'];
const root=path.resolve(__dirname,'..'),out=path.join(root,'design-concept-output');
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'application/javascript','.svg':'image/svg+xml','.webp':'image/webp','.png':'image/png','.json':'application/json','.woff2':'font/woff2'};
const server=http.createServer(async(req,res)=>{try{
 let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
 if(p!==root&&!p.startsWith(root+path.sep)){res.writeHead(403);return res.end();}
 if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(await fs.readFile(p));
}catch{res.writeHead(404);res.end('Not found')}});
(async()=>{await fs.mkdir(out,{recursive:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port,browser=await playwright[engine].launch();
const manifest={commit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),runId:process.env.GITHUB_RUN_ID||null,browser:engine,pages:[]};
try{
 for(const lang of ['ru','en'])for(const concept of concepts)for(const width of [320,375,761,1024,1440,1920]){
  const route='/origins/'+(lang==='en'?'en/':'')+concept+'/',page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  try{
   await page.goto(base+route);
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].map(i=>i.decode()))});
   const result=await page.evaluate(()=>({lang:document.documentElement.lang,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,projects:[...document.querySelectorAll('.project')].map(e=>({id:e.id,visible:e.getBoundingClientRect().height>0})),images:[...document.images].every(i=>i.complete&&i.naturalWidth>0),logo:document.querySelector('.brand img').getAttribute('src'),touch:[...document.querySelectorAll('.site-nav a,.language a,.project-actions a')].every(e=>e.getBoundingClientRect().height>=44),arrows:[...document.querySelectorAll('a')].some(a=>/[↗→↓↑←]/u.test(a.textContent))}));
   const entry={route,width,result,errors,files:[]};manifest.pages.push(entry);
   for(const fullPage of [false,true]){const n=lang+'-'+concept+'-'+width+(fullPage?'-full':'-viewport')+'.png';await page.screenshot({path:path.join(out,n),fullPage,animations:'disabled'});entry.files.push(n)}
   assert.ok(result.lang===lang&&result.overflow<=1&&result.projects.length===2&&result.projects.every(p=>p.visible)&&result.images&&result.logo==='/brand.webp'&&result.touch&&!result.arrows&&errors.length===0,JSON.stringify(entry));
   if(concept==='continuum'){
    const layout=await page.evaluate(()=>{
     const hero=document.querySelector('.hero'),logo=hero.querySelector('.emblem img'),projects=document.querySelector('.project-spread'),a=projects.children[0],b=projects.children[1],rect=e=>e.getBoundingClientRect();
     const ar=rect(a),br=rect(b),heading=rect(document.querySelector('.spread-heading')),links=[...projects.querySelectorAll('.project-actions .primary')].map(rect),mask=getComputedStyle(logo).maskImage;
     return {logoSrc:logo.getAttribute('src'),mask:mask!=='none',sideBySide:ar.right<=br.left+1&&Math.abs(ar.top-br.top)<2,stacked:ar.bottom<=br.top+1,headingBottom:heading.bottom,firstActions:links.map(x=>x.bottom),artFit:[...projects.querySelectorAll('.project')].every(p=>{const art=p.querySelector('.product-art'),copy=p.querySelector('.product-copy'),img=art.querySelector('img');return rect(art).bottom<=rect(copy).top+1&&getComputedStyle(img).objectFit===(p.classList.contains('freeride')?'cover':'contain')&&getComputedStyle(img).maskImage==='none'}),artSources:[...projects.querySelectorAll('.product-art > img,.map-plate > img.map')].map(img=>img.getAttribute('src')),wordLine:Math.abs(rect(hero.querySelector('.brand-word span:first-child')).top-rect(hero.querySelector('.brand-word span:last-child')).top)<2,fit:[...projects.querySelectorAll('.product-copy')].every(e=>{const r=rect(e),p=rect(e.closest('.project'));return r.left>=p.left-1&&r.right<=p.right+1&&r.top>=p.top-1&&r.bottom<=p.bottom+1})};
    });
    entry.layout=layout;
    const expectedFeatures=['freeride-feature-long','freeride-feature-up','freeride-feature-logs','feature-discover','feature-save','feature-plan'];
    const featureLinks=await page.evaluate(()=>Array.from(document.querySelectorAll('a[data-continuum-feature]'),a=>({key:a.getAttribute('data-continuum-feature'),href:a.getAttribute('href')})));
    entry.featureLinks=featureLinks;
    assert.deepEqual(featureLinks.map(a=>a.key),expectedFeatures,JSON.stringify(entry));
    const downloadLinks=await page.locator('.project-actions .heritage-download').evaluateAll(nodes=>nodes.map(a=>({href:a.getAttribute('href'),height:a.getBoundingClientRect().height})));
    assert.deepEqual(downloadLinks.map(a=>a.href),['https://psevdogroup.github.io/FreeRide-The-Forest-Zipline-Mod/'+(lang==='ru'?'ru/':''),'https://www.rustore.ru/catalog/app/ru.neposeda.app']);
    assert.ok(downloadLinks.every(a=>a.height>=44),JSON.stringify(downloadLinks));
    for(const key of expectedFeatures){
     const link=page.locator('a[data-continuum-feature="'+key+'"]');
     assert.equal(await link.getAttribute('href'),route+(key.startsWith('freeride-')?'mods/':'neposeda/')+'#'+key);
     assert.ok(await link.isVisible(),key+' not visible');
    }
    assert.ok(layout.logoSrc==='/brand.webp'&&layout.mask&&layout.fit&&layout.artFit&&layout.artSources.join()==='/forest-hero.svg,/origins/continuum-map.svg'&&(width>760?layout.sideBySide:layout.stacked),JSON.stringify(entry));
    if(width>=1440)assert.ok(layout.wordLine&&layout.firstActions.every(y=>y<=900),JSON.stringify(entry));
    const jumps=await page.locator('.intro-actions .heritage-jump').evaluateAll(nodes=>nodes.map(a=>({href:a.getAttribute('href'),height:a.getBoundingClientRect().height,bottom:a.getBoundingClientRect().bottom})));
    assert.deepEqual(jumps.map(a=>a.href),['#project-freeride','#project-neposeda']);
    assert.ok(jumps.every(a=>a.height>=44),JSON.stringify(jumps));
    if(width<=375)assert.ok(layout.headingBottom<=480&&layout.firstActions[0]<=850&&jumps.every(a=>a.bottom<=480),JSON.stringify(entry));
    if([320,1440].includes(width)){
     for(const [id,color] of [['project-freeride','rgb(128, 255, 0)'],['project-neposeda','rgb(200, 102, 255)']]){
      await page.goto(base+route);
      const jump=page.locator('.heritage-jump[href="#'+id+'"]');
      await jump.focus();
      await Promise.all([page.waitForURL(base+route+'#'+id),jump.press('Enter')]);
      const target=page.locator('#'+id+':target');
      assert.ok(await target.isVisible());
      await page.waitForFunction(({id,color})=>getComputedStyle(document.getElementById(id)).borderTopColor===color,{id,color});
      assert.equal(await target.evaluate(e=>document.activeElement===e),true,'Keyboard navigation must focus the selected project');
      const n=lang+'-heritage-'+width+'-selected-'+id+'.png';
      await page.screenshot({path:path.join(out,n),animations:'disabled'});entry.files.push(n);
     }
     await page.goto(base+route);
    }
   }
   if(width===1440){
    const links=await page.locator('a[href^="/"]').evaluateAll(nodes=>[...new Set(nodes.map(a=>a.getAttribute('href')))]);
    for(const url of links){
     const u=new URL(url,base);const response=await page.request.get(u.origin+u.pathname);assert.ok(response.ok(),url);
     if(u.hash){const body=await response.text();assert.ok(body.includes('id="'+u.hash.slice(1)+'"'),url+' missing anchor')}
    }
   }
  }finally{await page.close();await fs.writeFile(path.join(out,'concept-manifest.json'),JSON.stringify(manifest,null,2))}
 }
 // Connected Continuum interior routes: screenshots and actual navigation.
 for(const lang of ['ru','en'])for(const kind of ['mods','apps','neposeda','news','about'])for(const width of [320,375,761,1024,1440,1920]){
  const home='/origins/'+(lang==='en'?'en/':'')+'continuum/',route=home+kind+'/',page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
  page.on('pageerror',e=>errors.push(String(e)));
  page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400)errors.push(r.status()+' '+r.url())});
  await page.route('**/*',r=>r.request().url().startsWith(base+'/')?r.continue():r.abort());
  try{
   await page.goto(base+route);
   await page.evaluate(async()=>{await document.fonts.ready;await Promise.all([...document.images].filter(i=>i.loading!=='lazy').map(i=>i.decode()))});
   const result=await page.evaluate(()=>({lang:document.documentElement.lang,overflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,header:!!document.querySelector('.site-header'),rail:!!document.querySelector('.ix-rail'),touch:[...document.querySelectorAll('.site-nav a,.language a')].every(e=>e.getBoundingClientRect().height>=44),home:document.querySelector('.brand').getAttribute('href'),broken:[...document.images].filter(i=>i.complete&&!i.naturalWidth).map(i=>i.src)}));
   const entry={route,width,result,errors,files:[]};manifest.pages.push(entry);
   if([320,1440].includes(width))for(const fullPage of [false,true]){const n=lang+'-continuum-'+kind+'-'+width+(fullPage?'-full':'-viewport')+'.png';await page.screenshot({path:path.join(out,n),fullPage,animations:'disabled'});entry.files.push(n)}
   assert.ok(result.lang===lang&&result.overflow<=1&&result.header&&!result.rail&&result.touch&&result.home===home&&!result.broken.length&&!errors.length,JSON.stringify(entry));
   const github=page.locator('.site-header .heritage-github');
   assert.equal(await github.getAttribute('href'),'https://github.com/PsevdoGroup');
   assert.ok(await github.evaluate(a=>{const r=a.getBoundingClientRect();return r.height>=44&&r.left>=0&&r.right<=innerWidth}),'GitHub header link must fit and be reachable');
   if(kind==='mods')assert.equal(await page.locator('#freeride .continuum-catalog-art img').getAttribute('src'),'/forest-hero.svg','Catalog and home must use the same forest illustration');
   if(kind==='about')assert.equal(await page.locator('.identity-stage').evaluate(e=>getComputedStyle(e).backgroundImage),'none','About must not restore an opaque background gradient');
   if(kind==='about')assert.equal(await page.locator('.identity-stage').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)','About must blend with the studio background');
   if(kind==='mods'){
    const opening=await page.evaluate(()=>{const h=document.querySelector('#freeride .continuum-product-title'),primary=document.querySelector('#freeride .actions .primary'),specs=document.querySelector('#freeride .specs'),tabs=[...document.querySelectorAll('.catalog-tabs a')];return {title:h?.firstChild?.textContent,subtitle:!!h?.querySelector('small'),primaryBottom:primary.getBoundingClientRect().bottom+scrollY,actionsFirst:!!(primary.compareDocumentPosition(specs)&Node.DOCUMENT_POSITION_FOLLOWING),tabs:tabs.every(a=>getComputedStyle(a).backgroundColor==='rgba(0, 0, 0, 0)')}});
    entry.opening=opening;
    assert.ok(opening.title==='Free'&&opening.subtitle&&opening.actionsFirst&&opening.tabs,JSON.stringify(entry));
    if(width<=375)assert.ok(opening.primaryBottom<=900,JSON.stringify(entry));
   }
   if(['mods','apps','neposeda'].includes(kind)){
    const art=await page.evaluate(k=>{
     const root=document.querySelector(k==='mods'?'#freeride':k==='apps'?'#neposeda':'.hero');
     const figure=root.querySelector(k==='mods'?'.continuum-catalog-art':'.continuum-catalog-map');
     const field=k==='mods'?figure:figure.querySelector('.continuum-map-field');
     const img=field.querySelector(k==='mods'?'img':'.continuum-map-image');
     const f=field.getBoundingClientRect(),r=figure.getBoundingClientRect(),i=img.getBoundingClientRect(),p=root.getBoundingClientRect(),copy=root.querySelector('.project-copy,.hero-copy').getBoundingClientRect();
     const icon=k==='mods'?null:field.querySelector('.continuum-map-icon').getBoundingClientRect();
     return {figureWidth:r.width,fieldWidth:f.width,imageWidth:i.width,iconWidth:icon?.width??null,projectWidth:p.width,imageFit:getComputedStyle(img).objectFit,relative:getComputedStyle(figure).position==='relative',separated:r.right<=copy.left+1||copy.right<=r.left+1||r.bottom<=copy.top+1||copy.bottom<=r.top+1};
    },kind);
    entry.art=art;
    assert.ok(art.imageWidth>=art.fieldWidth*.97&&art.fieldWidth>=art.figureWidth*.97&&art.figureWidth>=art.projectWidth*(width>760?.36:.9)&&art.imageFit==='contain'&&art.relative&&art.separated&&(kind==='mods'||art.iconWidth/art.fieldWidth>=.18&&art.iconWidth/art.fieldWidth<=.26),JSON.stringify(entry));
   }
   if(kind==='mods'&&[320,1440].includes(width)){
    const demo=page.locator('[data-feature-explainer]');
    for(const mode of ['long','up','logs']){
     await demo.locator('button[data-feature="'+mode+'"]').click();
     await page.waitForFunction(m=>document.querySelector('[data-feature-explainer]').dataset.mode===m,mode);
     assert.ok(await demo.locator('[data-mode-caption="'+mode+'"]').isVisible());
     assert.ok(await demo.locator('.os-route-'+mode).isVisible());
     assert.ok(page.url().endsWith('#freeride-feature-'+mode));
     const n=lang+'-continuum-mode-'+width+'-'+mode+'.png';await demo.screenshot({path:path.join(out,n),animations:'disabled'});entry.files.push(n);
    }
    await page.locator('[data-catalog-tab="development"]').click();
    assert.ok(await page.locator('#development').isVisible());assert.ok(!(await page.locator('#published').isVisible()));
    const n=lang+'-continuum-development-'+width+'.png';await page.evaluate(()=>scrollTo(0,0));await page.screenshot({path:path.join(out,n),fullPage:true,animations:'disabled'});entry.files.push(n);
   }
   if(width===1440){
    const links=await page.locator('a[href^="/"]').evaluateAll(nodes=>[...new Set(nodes.map(a=>a.getAttribute('href')))]);
    for(const url of links){const u=new URL(url,base);const response=await page.request.get(u.origin+u.pathname);assert.ok(response.ok(),url);if(u.hash)assert.ok((await response.text()).includes('id="'+u.hash.slice(1)+'"'),url+' missing anchor')}
   }
  }finally{await page.close();await fs.writeFile(path.join(out,'concept-manifest.json'),JSON.stringify(manifest,null,2))}
 }
 for(const lang of ['ru','en']){
  const home='/origins/'+(lang==='en'?'en/':'')+'continuum/',other='/origins/'+(lang==='en'?'':'en/')+'continuum/',p=await browser.newPage({viewport:{width:375,height:900},reducedMotion:'reduce'});
  const go=async(locator,url)=>{await Promise.all([p.waitForURL(base+url),locator.click()])};
  try{
   await p.goto(base+home);
   await go(p.locator('.heritage-jump-app'),home+'#project-neposeda');
   assert.ok(await p.locator('#project-neposeda:target').isVisible());
   await p.waitForFunction(()=>document.querySelector('.language a[hreflang]')?.hash==='#project-neposeda');
   await go(p.locator('.language a[hreflang="'+(lang==='en'?'ru':'en')+'"]'),other+'#project-neposeda');
   assert.ok(await p.locator('#project-neposeda:target').isVisible());
   await p.goBack();await p.waitForURL(base+home+'#project-neposeda');
   assert.ok(await p.locator('#project-neposeda:target').isVisible());
   await p.goto(base+home);
   await go(p.locator('a[data-continuum-feature="freeride-feature-up"]'),home+'mods/#freeride-feature-up');
   await p.waitForFunction(()=>document.querySelector('[data-feature-explainer]').dataset.mode==='up');
   await go(p.locator('.language a[hreflang="'+(lang==='en'?'ru':'en')+'"]'),other+'mods/#freeride-feature-up');
   await p.waitForFunction(()=>document.querySelector('[data-feature-explainer]').dataset.mode==='up');
   await go(p.locator('.brand'),other);
   await go(p.locator('a[data-continuum-feature="feature-plan"]'),other+'neposeda/#feature-plan');
   assert.ok(await p.locator('#feature-plan:target').isVisible());
   await go(p.locator('.hero .actions a[href$="#support-neposeda"]'),other+'about/#support-neposeda');
   await go(p.locator('#support-neposeda a[href="'+other+'neposeda/"]'),other+'neposeda/');
  }finally{await p.close()}
 }
 console.log('Verified '+manifest.pages.length+' concept viewports in '+engine);
}finally{await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
