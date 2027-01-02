const {chromium,firefox,webkit}=require('playwright');
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs/promises'),path=require('node:path');
const root=process.cwd(),engine=process.env.BROWSER||'chromium';
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml','.webp':'image/webp','.json':'application/json','.png':'image/png','.ttf':'font/ttf','.woff2':'font/woff2'};
// Diagnostic contrast scan: composited CSS background colors, not pixel sampling.
 // Gradients, images and shadows are reported separately for manual review.
 async function contrastReport(page,file){
  const report=await page.evaluate(()=>{
   const rgb=s=>(s.match(/[\d.]+/g)||[]).map(Number);
   const lin=x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4;
   const lum=c=>.2126*lin(c[0])+.7152*lin(c[1])+.0722*lin(c[2]);
   const mix=(a,b)=>a.slice(0,3).map((x,i)=>x*(a[3]??1)+b[i]*(1-(a[3]??1)));
   const ratio=(a,b)=>{const l=[lum(a),lum(b)].sort((x,y)=>y-x);return (l[0]+.05)/(l[1]+.05)};
   const entries=[];
   for(const e of document.querySelectorAll('body *')){
    if(!e.getClientRects().length||e.closest('[hidden],svg,[aria-hidden="true"]')||!Array.from(e.childNodes).some(t=>t.nodeType===3&&t.textContent.trim()))continue;
    const s=getComputedStyle(e),r=e.getBoundingClientRect();
    if(s.visibility==='hidden'||s.opacity==='0'||r.width<1||r.height<1)continue;
    let background=[255,255,255],layers=[],complex=false;
    for(let n=e;n;n=n.parentElement){const a=getComputedStyle(n);layers.unshift(rgb(a.backgroundColor));if(a.backgroundImage!=='none'||a.opacity!=='1')complex=true;}
    for(const a of layers)if(a.length>=3)background=mix(a,background);
    const foreground=mix(rgb(s.color),background);
    const threshold=parseFloat(s.fontSize)>=24||parseFloat(s.fontSize)>=18.66&&parseFloat(s.fontWeight)>=700?3:4.5;
    const contrast=ratio(foreground,background);
    entries.push({text:e.textContent.trim().slice(0,120),selector:e.tagName+'.'+e.className,foreground:s.color,background:background.map(Math.round),contrast:Math.round(contrast*100)/100,threshold,complex,below:contrast<threshold});
   }
   return {page:location.pathname+location.hash,width:innerWidth,method:'CSS solid background estimate; gradients/images require visual review',checked:entries.length,below:entries.filter(e=>e.below),solidBelow:entries.filter(e=>e.below&&!e.complex),entries};
  });
  await fs.writeFile(file,JSON.stringify(report,null,2));
  return report;
 }
 async function capture(page,file,fullPage=true){
 await page.evaluate(async()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();window.scrollTo(0,0);await document.fonts.ready});
 await page.screenshot({path:file,fullPage,animations:'disabled'});
}
const server=http.createServer(async(req,res)=>{try{
 let p=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
 if(!p.startsWith(root+path.sep)&&p!==root){res.writeHead(403);return res.end()}
 if((await fs.stat(p)).isDirectory())p=path.join(p,'index.html');
 res.writeHead(200,{'Content-Type':mime[path.extname(p)]||'application/octet-stream'});res.end(await fs.readFile(p));
}catch{res.writeHead(404);res.end('Not found')}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+server.address().port;let browser,checks=0;
 try{browser=await ({chromium,firefox,webkit}[engine]).launch();await fs.mkdir('browser-check-output',{recursive:true});
 const [staticForest,interactiveForest]=await Promise.all(['landscape','interactive'].map(name=>fs.readFile(path.join(root,'assets','index-freeride-'+name+'.svg'),'utf8')));
 const cable='<path d="M-30 440Q480 271 952 99"';
 assert.ok(staticForest.includes(cable)&&interactiveForest.includes(cable));checks++;
 assert.equal(staticForest.split(cable)[0],interactiveForest.split(cable)[0]);checks++;
 assert.equal((staticForest.match(/<use href="#fir[012]"/g)||[]).length,145);checks++;
 assert.ok(['distant-firs','middle-firs','near-firs','foreground-firs'].every(id=>staticForest.includes('id="'+id+'"')));checks++;

 for(const lang of ['ru','en']){
  const route=lang==='ru'?'/':'/en/';
  for(const width of [320,375,720,761,850,1024,1440,1920,2560]){
   const page=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'}),errors=[];
   page.on('pageerror',e=>errors.push(e.message));page.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().includes('favicon'))errors.push(r.url())});
   const fontResponses=[];
   page.on('response',r=>{if(/\/assets\/type\/[^?]+\.(?:woff2|ttf)(?:\?|$)/.test(r.url()))fontResponses.push({url:new URL(r.url()).pathname,status:r.status()})});
   await page.goto(base+route);await page.evaluate(()=>document.fonts.ready);
   const label=lang+' '+width;
   assert.equal(await page.locator('link[href^="/studio-index-atmosphere.css"]').getAttribute('href'),'/studio-index-atmosphere.css?v=11');checks++;

   const atmosphere=await page.evaluate(()=>{
    const body=getComputedStyle(document.body),art=getComputedStyle(document.querySelector('.ix-dev-art')),foot=getComputedStyle(document.querySelector('.ix-colophon'));
    return {base:body.backgroundColor,text:body.color,art:art.borderTopLeftRadius,footer:foot.borderTopLeftRadius};
   });
   assert.ok(atmosphere.base==='rgb(32, 27, 42)'&&atmosphere.text==='rgb(252, 250, 255)'&&atmosphere.art==='0px'&&atmosphere.footer!=='0px',label+' atmosphere '+JSON.stringify(atmosphere));checks++;

   const navAudit=await page.evaluate(()=>{
    const nav=document.querySelector('.ix-main-nav'),skip=document.querySelector('.ix-skip'),rect=nav.getBoundingClientRect();
    return {skipHidden:getComputedStyle(skip).opacity==='0',navHeight:rect.height,touch:[...nav.querySelectorAll('a')].every(a=>a.getBoundingClientRect().height>=44)};
   });
   assert.ok(navAudit.skipHidden&&navAudit.touch&&(width>480||navAudit.navHeight<=100),label+' compact navigation '+JSON.stringify(navAudit));checks++;
   if(width===1440){
    const cover=await page.locator('.ix-masthead').evaluate(e=>e.getBoundingClientRect().height);
    assert.ok(cover<=410,label+' cover height '+cover);checks++;
    await page.locator('.ix-skip').focus();
    assert.equal(await page.locator('.ix-skip').evaluate(e=>getComputedStyle(e).opacity),'1');checks++;
    await page.locator('.ix-skip').evaluate(e=>e.blur());
   }
   if(width===1440){
    const type=await page.evaluate(async()=>{
     const [a,b]=await Promise.all([document.fonts.load('400 16px "Golos Text"','Привет Hello'),document.fonts.load('400 28px "Lora"','Проекты Projects')]);
     return {loaded:[a,b].every(v=>v.length>0&&v.every(f=>f.status==='loaded')),body:getComputedStyle(document.body).fontFamily,title:getComputedStyle(document.querySelector('.ix-masthead-info h1')).fontFamily,brand:getComputedStyle(document.querySelector('.ix-masthead-word')).fontFamily};
    });
    assert.ok(type.loaded&&type.body.includes('Golos Text')&&type.title.includes('Lora')&&!type.brand.includes('Golos Text'),label+' type system '+JSON.stringify(type));checks++;
    assert.ok(['/assets/type/golos-text.woff2','/assets/type/lora.woff2'].every(url=>fontResponses.some(f=>f.url===url&&f.status===200))&&!fontResponses.some(f=>f.url.endsWith('.ttf')),label+' optimized font requests '+JSON.stringify(fontResponses));checks++;
    const resources=await page.evaluate(()=>performance.getEntriesByType('resource').map(e=>({path:new URL(e.name).pathname,bytes:e.encodedBodySize,durationMs:Math.round(e.duration)})));
    const fontTimingBytes=resources.filter(e=>e.path.endsWith('.woff2')).reduce((n,e)=>n+e.bytes,0);
    const fontFiles=await Promise.all(['golos-text.woff2','lora.woff2'].map(async name=>({name,bytes:(await fs.stat(path.join(root,'assets/type',name))).size})));
    const fontBytes=fontFiles.reduce((n,f)=>n+f.bytes,0);
    assert.equal(fontBytes,161844,label+' exact webfont file budget');checks++;
    // Resource Timing may report slightly different byte counts across engines.
    // Keep the observed number for diagnostics, not as the exact file-size assertion.
    await fs.writeFile('browser-check-output/index-'+lang+'-resources.json',JSON.stringify({engine,lang,width,fontBytes,fontTimingBytes,fontFiles,resources},null,2));

   }
   assert.equal(await page.locator('.ix-panel:visible').count(),1);checks++;
   assert.ok(await page.locator('#project-freeride').isVisible());checks++;
   assert.equal(await page.locator('.ix-exhibition').getAttribute('data-active'),'project-freeride');checks++;
   assert.equal(await page.locator('.ix-exhibition').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(16, 24, 26)');checks++;
   const continuity=await page.evaluate(()=>{
    const cover=document.querySelector('.ix-masthead'),ex=document.querySelector('.ix-exhibition'),lower=document.querySelector('.ix-lower'),summary=document.querySelector('.ix-news-summary');
    const coverStyle=getComputedStyle(cover),exStyle=getComputedStyle(ex),r=summary.getBoundingClientRect(),news=summary.closest('.ix-news').getBoundingClientRect();
    return {tone:getComputedStyle(document.body).getPropertyValue('--ix-scene').trim(),gradient:coverStyle.backgroundImage.includes('gradient'),edge:exStyle.borderTopLeftRadius,fade:getComputedStyle(ex,'::after').backgroundImage.includes('gradient'),divider:getComputedStyle(lower,'::before').display,summary:summary.textContent.trim().length,fit:r.left>=news.left-1&&r.right<=news.right+1&&r.bottom<=news.bottom+1};
   });
   assert.ok(continuity.tone==='#10181a'&&continuity.gradient&&continuity.edge==='0px'&&continuity.fade&&continuity.divider==='none'&&continuity.summary>30&&continuity.fit,label+' continuous editorial scene '+JSON.stringify(continuity));checks++;
   assert.equal(await page.locator('[data-project][aria-current=true]').count(),1);checks++;
   const layout=await page.evaluate(()=>{const root=document.documentElement,r=document.querySelector('.ix-rail').getBoundingClientRect(),m=document.querySelector('main').getBoundingClientRect();return {w:root.clientWidth,s:root.scrollWidth,original:document.querySelector('.ix-brand img').getAttribute('src'),old:document.querySelectorAll('.os-hero,.os-chapters,.os-feature').length,rail:getComputedStyle(document.querySelector('.ix-rail')).position,fit:innerWidth>760?r.right<=m.left+1:r.bottom<=m.top+1}});
   assert.ok(layout.s<=layout.w+1&&layout.fit,label+' '+JSON.stringify(layout));checks++;
   assert.equal(layout.rail,width>760?'fixed':'static');checks++;
   assert.equal(layout.original,'/brand.webp');checks++;
   assert.equal(layout.old,0);checks++;
   const masthead=await page.locator('.ix-masthead').evaluate(e=>{
    const word=e.querySelector('.ix-masthead-word'),info=e.querySelector('.ix-masthead-info'),r=e.getBoundingClientRect(),b=info.getBoundingClientRect();
    const range=document.createRange();range.selectNodeContents(word);
    const rects=[...range.getClientRects()];
    return {visible:getComputedStyle(word).display!=='none',fit:rects.every(x=>x.left>=r.left-1&&x.right<=r.right+1&&x.bottom<=r.bottom+1)&&b.left>=r.left-1&&b.right<=r.right+1,colors:[...word.children].map(c=>getComputedStyle(c).color),title:info.querySelector('h1').textContent};
   });
   assert.ok(masthead.visible===(width>760)&&masthead.fit&&masthead.title.length>0,label+' masthead '+JSON.stringify(masthead));checks++;
   assert.deepEqual(masthead.colors,['rgb(128, 255, 0)','rgb(200, 102, 255)']);checks++;
   const identitySpread=await page.locator('.ix-masthead').evaluate(e=>{
    const word=e.querySelector('.ix-masthead-word'),info=e.querySelector('.ix-masthead-info');
    return {stacked:word.getBoundingClientRect().bottom<=info.getBoundingClientRect().top+1,infoFit:info.scrollWidth<=info.clientWidth+1};
   });
   assert.ok(identitySpread.infoFit&&(width<=760||identitySpread.stacked),label+' identity spread '+JSON.stringify(identitySpread));checks++;
   if(width>=1101){
    const opening=await page.evaluate(()=>{
     const cover=document.querySelector('.ix-masthead'),word=cover.querySelector('.ix-masthead-word'),chapter=cover.querySelector('.ix-chapter-index'),info=cover.querySelector('.ix-masthead-info'),cta=document.querySelector('#project-freeride .ix-primary');
     const c=cover.getBoundingClientRect(),w=word.getBoundingClientRect(),n=chapter.getBoundingClientRect(),i=info.getBoundingClientRect(),action=cta.getBoundingClientRect();
     return {height:c.height,side:n.left>=Math.max(w.right,i.right)-1,fit:n.right<=c.right+1&&n.bottom<=c.bottom+1,rows:[...chapter.querySelectorAll('a')].map(e=>e.getBoundingClientRect().top),ctaBottom:action.bottom};
    });
    assert.ok(opening.side&&opening.fit&&opening.rows.every((y,i,a)=>i===0||y>a[i-1]),label+' compact asymmetric opening '+JSON.stringify(opening));checks++;
    if(width===1440){assert.ok(opening.height<=260&&opening.ctaBottom<=900,label+' project-first viewport '+JSON.stringify(opening));checks++;}
   }
   if(width<=480){
    const narrow=await page.locator('.ix-colophon-links').evaluate(e=>{
     const a=e.firstElementChild.getBoundingClientRect(),b=e.getBoundingClientRect();
     return {span:Math.abs(a.width-b.width)<2,wrap:e.scrollWidth<=e.clientWidth+1};
    });
    assert.ok(narrow.span&&narrow.wrap,label+' readable narrow footer '+JSON.stringify(narrow));checks++;
   }



   const actionOrder=await page.locator('#project-freeride .ix-panel-copy').evaluate(e=>{
    const a=e.querySelector('.ix-actions'),b=e.querySelector('.ix-ride-control');
    return !!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
   });
   assert.ok(actionOrder,label+' primary actions before optional ride demo');checks++;
   if(width>=1101){
    const rows=await page.locator('#project-freeride .ix-actions a').evaluateAll(nodes=>{const r=nodes.map(e=>e.getBoundingClientRect());return r[0].bottom<=r[1].top+1&&Math.abs(r[1].top-r[2].top)<2&&r.every(a=>a.height>=44)});
    assert.ok(rows,label+' balanced FreeRide action group');checks++;
   }
   const selector=await page.locator('.ix-project-index').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.closest('.ix-exhibition').getBoundingClientRect();return {width:a.width,exhibition:b.width}});
   assert.ok(selector.width>=selector.exhibition*.7,label+' full-width project selector '+JSON.stringify(selector));checks++;
   const choices=await page.locator('.ix-project-index a').evaluateAll(nodes=>nodes.map(a=>{
    const b=a.getBoundingClientRect(),purpose=a.querySelector('.ix-project-purpose'),r=purpose.getBoundingClientRect(),glyph=a.querySelector('.ix-choice-glyph');
    return {project:a.dataset.project,purpose:purpose.textContent.trim(),fit:r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1,touch:b.height>=44,glyph:getComputedStyle(glyph).display!=='none',decorative:glyph.getAttribute('aria-hidden')==='true'};
   }));
   assert.ok(choices.length===2&&choices.every(x=>x.purpose.length>5&&x.fit&&x.touch&&x.decorative&&x.glyph===(width>1100)),label+' purpose-led choices '+JSON.stringify(choices));checks++;
   assert.deepEqual(choices.map(x=>x.project),['project-freeride','project-neposeda']);checks++;

   const imprint=await page.locator('.ix-colophon').evaluate(e=>{
    const b=e.getBoundingClientRect(),brand=e.querySelector('.ix-colophon-brand a'),links=[...e.querySelectorAll('.ix-colophon-links a')];
    return {fit:[brand,...links].every(n=>{const r=n.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1}),links:links.length,colors:[...brand.children].map(n=>getComputedStyle(n).color),touch:links.every(n=>n.getBoundingClientRect().height>=44)};
   });
   assert.ok(imprint.fit&&imprint.links===4&&imprint.touch&&imprint.colors.join('|')==='rgb(128, 255, 0)|rgb(200, 102, 255)',label+' closing imprint '+JSON.stringify(imprint));checks++;
   const chapter=await page.locator('.ix-chapter-index').evaluate(e=>{
    const b=e.getBoundingClientRect();return [...e.querySelectorAll('a')].map(a=>{const r=a.getBoundingClientRect();return {hash:a.hash,exists:!!document.getElementById(a.hash.slice(1)),fit:r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1,touch:r.height>=44}});
   });
   assert.deepEqual(chapter.map(a=>a.hash),['#projects','#home-development','#home-news']);checks++;
   assert.ok(chapter.every(a=>a.exists&&a.fit&&a.touch),label+' functional cover index '+JSON.stringify(chapter));checks++;
   if(width===1440){
    await page.locator('.ix-chapter-index a[href="#home-development"]').click();
    assert.ok(page.url().endsWith('#home-development'));checks++;
    assert.ok(await page.locator('.ix-language a[hreflang]').evaluateAll(a=>a.every(e=>e.hash==='#home-development')));checks++;
    await page.goBack();
    await page.waitForFunction(()=>!location.hash);
   }
   const mapArt=await page.locator('.ix-app-route').evaluate(e=>({layers:e.querySelectorAll('.ix-route-land > path').length,glow:!!e.querySelector('#ix-map-glow'),nodes:e.querySelectorAll('[data-route-art]').length,oldPaper:!!e.querySelector('.ix-route-land [fill="#f2f7e9"]')}));
   assert.ok(mapArt.layers>=4&&mapArt.glow&&mapArt.nodes===3&&!mapArt.oldPaper,label+' dark cartographic app art '+JSON.stringify(mapArt));checks++;
   const studies=await page.locator('.ix-dev-art').evaluateAll(nodes=>nodes.map(e=>({art:getComputedStyle(e).backgroundImage,rect:e.getBoundingClientRect().width,hidden:e.getAttribute('aria-hidden')})));
   assert.ok(studies.length===2&&studies[0].art.includes('index-navigator-study.svg')&&studies[1].art.includes('index-inventory-study.svg')&&studies.every(e=>e.rect>0&&e.hidden==='true'),label+' project studies');checks++;
   assert.equal(await page.locator('.ix-study-caption').count(),2);checks++;
   assert.ok(await page.locator('.ix-dev-art').evaluateAll(a=>a.every(e=>getComputedStyle(e).maskImage==='none')),label+' complete technical diagrams');checks++;
   if(width===1440){
    const graphics=await page.evaluate(async()=>{
     return await Promise.all(['navigator','inventory'].map(async name=>{
      const img=new Image();img.src='/assets/index-'+name+'-study.svg?v=3';await img.decode();
      const canvas=document.createElement('canvas');canvas.width=640;canvas.height=420;
      const ctx=canvas.getContext('2d');ctx.drawImage(img,0,0,640,420);
      const data=ctx.getImageData(0,0,640,420).data;let transparent=0,light=0;
      for(let i=0;i<data.length;i+=4){if(data[i+3]<8)transparent++;if(data[i+3]>200&&Math.min(data[i],data[i+1],data[i+2])>200)light++;}
      return {name,transparent:transparent/(640*420),light:light/(640*420),corners:[0,639,640*419,640*420-1].every(i=>data[i*4+3]<8)};
     }));
    });
    assert.ok(graphics.every(g=>g.corners&&g.transparent>.15&&g.light<.01),label+' open dark diagrams '+JSON.stringify(graphics));checks++;
   }


   const editorial=await page.locator('.ix-dev-entry').evaluateAll(entries=>entries.every(e=>{
    const a=e.getBoundingClientRect(),b=e.querySelector('.ix-dev-art').getBoundingClientRect(),r=e.querySelector('h3').getBoundingClientRect();
    return b.width>0&&b.left>=a.left-1&&b.right<=a.right+1&&r.left>=a.left-1&&r.right<=a.right+1&&r.bottom<=a.bottom+1;
   }));
   assert.ok(editorial,label+' open editorial study bounds');checks++;
   const spread=await page.locator('.ix-dev-spread').evaluate(e=>{
    const a=e.querySelector('.ix-dev-nav').getBoundingClientRect(),b=e.querySelector('.ix-dev-inventory').getBoundingClientRect();
    const font=getComputedStyle(document.getElementById('home-development')).fontFamily;
    return {sideBySide:a.right<=b.left+1,stagger:b.top>=a.top,stacked:a.bottom<=b.top+1,editorial:font.includes('Lora')};
   });
   assert.ok(spread.editorial&&(width>760?spread.sideBySide&&spread.stagger:spread.stacked),label+' asymmetric spread '+JSON.stringify(spread));checks++;
   if(width===1440){
    const future=await page.locator('.ix-dev-spread').evaluate(e=>{
     const node=e.lastElementChild.cloneNode(true);e.append(node);
     const rect=node.getBoundingClientRect(),parent=e.getBoundingClientRect();
     const fit=rect.left>=parent.left-1&&rect.right<=parent.right+1&&rect.bottom<=parent.bottom+1;
     node.remove();return fit;
    });
    assert.ok(future,label+' additional project fits');checks++;
   }

   const stage=await page.locator('#project-freeride .ix-visual-composition').evaluate(e=>{
    const a=e.querySelector('.ix-art'),h=e.querySelector('h3'),copy=e.querySelector('.ix-panel-copy'),b=e.getBoundingClientRect(),hr=h.getBoundingClientRect();
    return {art:getComputedStyle(a).backgroundImage.includes('index-freeride-landscape.svg'),fits:hr.left>=b.left-1&&hr.right<=b.right+1&&hr.bottom<=b.bottom+1,copy:!!copy.closest('.ix-story'),horizontal:getComputedStyle(document.querySelector('.ix-project-index')).flexDirection==='row'};
   });
   assert.ok(stage.art&&stage.fits&&stage.copy&&stage.horizontal,label+' stage '+JSON.stringify(stage));checks++;
   const ride=page.locator('#ix-ride-position');
   await ride.waitFor({state:'visible'});
   assert.ok(await page.locator('[data-ix-ride-scene]').isVisible(),label+' interactive illustration');checks++;
   const rider=page.locator('[data-ix-rider]');
   const start=await rider.getAttribute('transform');
   await ride.focus();await page.keyboard.press('End');
   const end=await rider.getAttribute('transform');
   assert.ok(start!==end&&await ride.inputValue()==='100',label+' rider follows keyboard slider');checks++;
   await page.keyboard.press('Home');
   const first=await rider.getAttribute('transform');
   assert.ok(first!==end&&await ride.inputValue()==='0',label+' reverse movement');checks++;
   await ride.evaluate(e=>{e.value='65';e.dispatchEvent(new Event('input',{bubbles:true}));e.blur()});
   assert.equal(await rider.getAttribute('transform'),start);checks++;
   assert.deepEqual(await page.locator('.ix-freeride-feature-links a').evaluateAll(nodes=>nodes.map(a=>a.getAttribute('href'))),['long','up','logs'].map(key=>route+'mods/#freeride-feature-'+key));checks++;


   assert.equal(await page.locator('a').evaluateAll(a=>a.filter(e=>/[↗→↓↑←]/u.test(e.textContent)).length),0);checks++;
   if([320,1440].includes(width)){
    await contrastReport(page,'browser-check-output/contrast-'+lang+'-'+width+'-freeride.json');
    await capture(page,'browser-check-output/index-'+lang+'-'+width+'-freeride.png');
    await capture(page,'browser-check-output/index-'+lang+'-'+width+'-freeride-viewport.png',false);
   }
   await page.locator('[data-project="project-neposeda"]').click();
   assert.ok(await page.locator('#project-neposeda').isVisible());checks++;
   assert.equal(await page.locator('.ix-exhibition').getAttribute('data-active'),'project-neposeda');checks++;
   assert.equal(await page.locator('.ix-exhibition').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(32, 60, 50)');checks++;
   assert.equal(await page.evaluate(()=>getComputedStyle(document.body).getPropertyValue('--ix-scene').trim()),'#203c32');checks++;

   assert.ok(await page.locator('#project-neposeda .ix-story .ix-panel-copy').isVisible());checks++;
   const appCover=await page.locator('#project-neposeda .ix-visual-composition').evaluate(e=>{
    const a=e.querySelector('.ix-app-art'),s=e.querySelector('.ix-story'),img=a.querySelector('img');
    const ar=a.getBoundingClientRect(),sr=s.getBoundingClientRect(),er=e.getBoundingClientRect();
    return {artLeft:ar.right<=sr.left+1,storyFirst:sr.bottom<=ar.top+1,artFirst:ar.bottom<=sr.top+1,legacyGlow:getComputedStyle(a,'::before').display,fit:[ar,sr].every(r=>r.left>=er.left-1&&r.right<=er.right+1&&r.bottom<=er.bottom+1),icon:img.getAttribute('src')==='/neposeda/assets/icon.svg'&&img.complete&&img.naturalWidth>0};
   });
   assert.ok(appCover.fit&&appCover.icon&&appCover.legacyGlow==='none'&&(width>760?appCover.artLeft:width<=480?appCover.artFirst:appCover.storyFirst),label+' distinct app cover '+JSON.stringify(appCover));checks++;
   const appActionOrder=await page.locator('#project-neposeda .ix-panel-copy').evaluate(e=>{
    const a=e.querySelector('.ix-actions'),b=e.querySelector('.ix-route-control');
    return !!(a.compareDocumentPosition(b)&Node.DOCUMENT_POSITION_FOLLOWING);
   });
   assert.ok(appActionOrder,label+' app actions before optional route demo');checks++;
   if(width<=480){
    const mobile=await page.evaluate(()=>{
     const rail=document.querySelector('.ix-rail').getBoundingClientRect(),art=document.querySelector('#project-neposeda .ix-app-art').getBoundingClientRect(),actions=[...document.querySelectorAll('#project-neposeda .ix-actions a')].map(e=>e.getBoundingClientRect());
     return {railHeight:rail.height,artBottom:art.bottom+scrollY,rows:actions[0].bottom<=actions[1].top+1&&Math.abs(actions[1].top-actions[2].top)<2,touch:actions.every(r=>r.height>=44)};
    });
    assert.ok(mobile.railHeight<=150&&mobile.artBottom<=900&&mobile.rows&&mobile.touch,label+' compact app opening '+JSON.stringify(mobile));checks++;
   }
   const routeControl=page.locator('[data-ix-route-control]');
   assert.ok(await routeControl.isVisible());checks++;
   for(const step of ['discover','save','plan']){
    const button=routeControl.locator('[data-route-choice="'+step+'"]');
    await button.focus();await page.keyboard.press('Enter');
    assert.equal(await page.locator('#project-neposeda').getAttribute('data-route-active'),step);checks++;
    assert.equal(await button.getAttribute('aria-pressed'),'true');checks++;
    assert.equal(await routeControl.locator('[data-route-detail]:visible').count(),1);checks++;
    assert.ok(await routeControl.locator('[data-route-detail="'+step+'"]').isVisible());checks++;
    const more=routeControl.locator('[data-route-detail="'+step+'"] .ix-route-more');
    assert.equal(await more.getAttribute('href'),(lang==='ru'?'/neposeda/':'/neposeda/en/')+'#feature-'+step);checks++;
    assert.ok(await more.evaluate(e=>e.getBoundingClientRect().height>=44));checks++;
    assert.ok(await page.locator('[data-route-art="'+step+'"]').isVisible());checks++;
   }
   await routeControl.locator('[data-route-choice="discover"]').click();

   assert.ok(await page.locator('.ix-language a[hreflang]').evaluateAll(a=>a.every(e=>e.hash==='#project-neposeda')),label+' language URLs preserve selected app before click');checks++;

   assert.ok(await page.locator('#ix-app-title').evaluate(e=>{const a=e.getBoundingClientRect(),b=e.parentElement.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1&&a.bottom<=b.bottom+1}));checks++;
   assert.ok(await page.locator('#project-freeride').isHidden());checks++;
   assert.ok(page.url().endsWith('#project-neposeda'));checks++;
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),label+' app overflow');checks++;
   if([320,1440].includes(width)){
    await contrastReport(page,'browser-check-output/contrast-'+lang+'-'+width+'-neposeda.json');
    await capture(page,'browser-check-output/index-'+lang+'-'+width+'-neposeda.png');
    await capture(page,'browser-check-output/index-'+lang+'-'+width+'-neposeda-viewport.png',false);
   }
   await page.goBack();await page.waitForFunction(()=>!document.getElementById('project-freeride').hidden);
   assert.ok(await page.locator('#project-freeride').isVisible());checks++;
   assert.ok(await page.locator('.ix-language a[hreflang]').evaluateAll(a=>a.every(e=>e.hash==='#project-freeride')),label+' language URLs restored after back');checks++;
   assert.deepEqual(errors,[]);checks++;
   await page.close();
  }
  const languagePage=await browser.newPage({viewport:{width:1024,height:500},reducedMotion:'reduce'});
  const localized=[['mods/','#forest-navigator'],['apps/','#neposeda'],['news/','#site-structure-2026-12-31'],['about/','#support-neposeda'],['/neposeda/'+(lang==='en'?'en/':''),'#features']];
  for(const [path,hash] of localized){
   await languagePage.goto(base+(path.startsWith('/')?path:route+path)+hash);
   const other=languagePage.locator('.ix-language a[hreflang="'+(lang==='ru'?'en':'ru')+'"]');
   await languagePage.waitForFunction(h=>[...document.querySelectorAll('.ix-language a[hreflang]')].every(e=>e.hash===h),hash);checks++;
   const target=await other.evaluate(a=>a.href);
   await Promise.all([languagePage.waitForURL(target,{waitUntil:'domcontentloaded'}),other.click()]);
   assert.equal(languagePage.url(),target,path+' language destination');checks++;
   await languagePage.locator(hash).waitFor({state:'visible'});
   assert.ok(await languagePage.locator(hash).isVisible(),path+' '+hash+' translated section');checks++;
  }
  await languagePage.close();
  const journal=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await journal.goto(base+route);
  await Promise.all([journal.waitForURL(base+route+'news/#site-structure-2026-12-31',{waitUntil:'domcontentloaded'}),journal.locator('.ix-news-story h3 a').click()]);
  assert.equal(journal.url(),base+route+'news/#site-structure-2026-12-31');checks++;
  await journal.locator('#site-structure-2026-12-31').waitFor({state:'visible'});
  assert.ok(await journal.locator('#site-structure-2026-12-31').isVisible());checks++;
  await Promise.all([journal.waitForURL(base+route+'mods/',{waitUntil:'domcontentloaded'}),journal.locator('.ix-news-related a').first().click()]);
  assert.equal(journal.url(),base+route+'mods/');checks++;
  await journal.close();
  // Follow real internal links through both product journeys, not just individual pages.
  for(const width of [375,1440]){
   const journey=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});
   const go=async(locator,destination)=>{
    await Promise.all([journey.waitForURL(base+destination,{waitUntil:'domcontentloaded'}),locator.click()]);
    assert.equal(journey.url(),base+destination);checks++;
   };
   await journey.goto(base+route);
   await go(journey.locator('#project-freeride .ix-primary'),route+'mods/#freeride');
   await journey.locator('#freeride').waitFor({state:'visible'});checks++;
   await journey.locator('#freeride .actions a[href="#freeride-features-title"]').click();
   await journey.waitForURL(base+route+'mods/#freeride-features-title');checks++;
   assert.ok(await journey.locator('.ix-next-step a[href^="https://psevdogroup.github.io/FreeRide-The-Forest-Zipline-Mod/"]').count()===1);checks++;
   await go(journey.locator('.ix-next-step a[href$="#support-freeride"]'),route+'about/#support-freeride');
   await go(journey.locator('#support-freeride a[href$="mods/#freeride"]'),route+'mods/#freeride');
   await go(journey.locator('.ix-location a').first(),route);
   await go(journey.locator('.ix-freeride-feature-links a[href$="#freeride-feature-up"]'),route+'mods/#freeride-feature-up');
   await journey.waitForFunction(()=>document.querySelector('[data-feature-explainer]').dataset.mode==='up');checks++;
   assert.ok(await journey.locator('#freeride-feature-up').isVisible());checks++;
   assert.ok(await journey.locator('.ix-language a[hreflang]').evaluateAll(a=>a.every(e=>e.hash==='#freeride-feature-up')));checks++;
   await go(journey.locator('.ix-location a').first(),route);
   await journey.locator('[data-project="project-neposeda"]').click();
   const appPath=lang==='ru'?'/neposeda/':'/neposeda/en/';
   await go(journey.locator('#project-neposeda .ix-primary'),appPath);
   assert.equal(await journey.locator('.ix-location a').count(),2);checks++;
   assert.ok(await journey.locator('.hero .button.primary[href^="https://www.rustore.ru/"]').isVisible());checks++;
   await go(journey.locator('.hero a[href$="#support-neposeda"]'),route+'about/#support-neposeda');
   await go(journey.locator('#support-neposeda a[href="'+appPath+'"]'),appPath);
   await go(journey.locator('.ix-location a').nth(1),route+'apps/#neposeda');
   await journey.locator('#neposeda').waitFor({state:'visible'});checks++;
   await go(journey.locator('#neposeda .actions a[href="'+appPath+'#features"]'),appPath+'#features');
   await journey.locator('#features').waitFor({state:'visible'});checks++;
   await journey.goto(base+route+'#project-neposeda');
   await journey.locator('[data-route-choice="plan"]').click();
   await go(journey.locator('[data-route-detail="plan"] .ix-route-more'),appPath+'#feature-plan');
   assert.equal(await journey.locator('.neposeda-feature:target').getAttribute('id'),'feature-plan');checks++;
   await journey.waitForFunction(()=>[...document.querySelectorAll('.ix-language a[hreflang]')].every(e=>e.hash==='#feature-plan'));checks++;
   await journey.close();
  }
  // Page compass follows scroll without modifying the URL or browser history.
  for(const path of [route,lang==='ru'?'/neposeda/':'/neposeda/en/']){
   const compass=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
   await compass.goto(base+path);
   await compass.locator('.ix-context-nav').waitFor({state:'visible'});
   assert.equal(await compass.locator('.ix-context-track a').count(),3);checks++;
   await compass.waitForFunction(()=>document.querySelectorAll('.ix-context-track a[aria-current="location"]').length===1);checks++;
   assert.ok(await compass.locator('.ix-context-track a').evaluateAll(a=>a.every(n=>n.getBoundingClientRect().height>=44)));checks++;
   const original=compass.url();
   await compass.evaluate(()=>scrollTo(0,document.documentElement.scrollHeight));
   await compass.waitForFunction(()=>document.querySelector('.ix-context-track a:last-child').getAttribute('aria-current')==='location');checks++;
   assert.equal(compass.url(),original);checks++;
   await compass.evaluate(()=>scrollTo(0,0));
   await compass.waitForFunction(()=>document.querySelector('.ix-context-track a:first-child').getAttribute('aria-current')==='location');checks++;
   const middle=compass.locator('.ix-context-track a').nth(1),hash=await middle.getAttribute('href');
   await middle.click();await compass.waitForURL(base+path+hash);checks++;
   await compass.locator(hash).waitFor({state:'visible'});checks++;
   await compass.setViewportSize({width:375,height:812});
   assert.ok(await compass.locator('.ix-context-nav').isHidden());checks++;
   await compass.setViewportSize({width:1024,height:500});
   assert.ok(await compass.locator('.ix-context-nav').isHidden());checks++;
   await compass.close();
  }
  const modFallback=await browser.newPage({viewport:{width:375,height:812},javaScriptEnabled:false});
  await modFallback.goto(base+route+'mods/');
  assert.equal(await modFallback.locator('.os-feature-caption:visible').count(),3);checks++;
  assert.equal(await modFallback.locator('.ix-feature-fallback:visible').count(),3);checks++;
  assert.ok(await modFallback.locator('.os-feature-options').isHidden());checks++;
  await modFallback.close();
  const keys=await browser.newPage({viewport:{width:1440,height:900},reducedMotion:'reduce'});
  await keys.goto(base+route);
  await keys.locator('[data-project="project-freeride"]').focus();
  await keys.keyboard.press('ArrowRight');
  assert.ok(await keys.locator('#project-neposeda').isVisible());checks++;
  assert.equal(await keys.evaluate(()=>document.activeElement.dataset.project),'project-neposeda');checks++;
  await keys.keyboard.press('Home');
  assert.ok(await keys.locator('#project-freeride').isVisible());checks++;
  await keys.close();
  const fallback=await browser.newPage({viewport:{width:320,height:900},javaScriptEnabled:false});
  await fallback.goto(base+route);assert.equal(await fallback.locator('.ix-panel:visible').count(),2);checks++;assert.ok(await fallback.locator('[data-ix-ride-control]').isHidden());checks++;assert.ok(await fallback.locator('[data-ix-ride-scene]').isHidden());checks++;assert.ok(await fallback.locator('[data-ix-route-control]').isHidden());checks++;assert.ok(await fallback.locator('.ix-app-route').isVisible());checks++;
  await fallback.locator('[data-project="project-neposeda"]').click();assert.ok(fallback.url().endsWith('#project-neposeda'));checks++;await fallback.close();
  const deep=await browser.newPage({viewport:{width:1440,height:900}});await deep.goto(base+route+'#project-neposeda');assert.ok(await deep.locator('#project-neposeda').isVisible());checks++;
  const opposite=lang==='ru'?'/en/':'/';
  await Promise.all([deep.waitForURL(base+opposite+'#project-neposeda',{waitUntil:'domcontentloaded'}),deep.locator('.ix-language a[hreflang="'+(lang==='ru'?'en':'ru')+'"]').click()]);
  await deep.waitForFunction(()=>location.hash==='#project-neposeda'&&document.querySelector('.ix-exhibition').dataset.active==='project-neposeda');
  assert.equal(await deep.locator('#project-neposeda').isVisible(),true);checks++;
  await deep.goto(base+route+'#home-news');
  assert.ok(await deep.locator('.ix-language a[hreflang]').evaluateAll(a=>a.every(e=>e.hash==='#home-news')));checks++;
  await Promise.all([deep.waitForURL(base+opposite+'#home-news',{waitUntil:'domcontentloaded'}),deep.locator('.ix-language a[hreflang="'+(lang==='ru'?'en':'ru')+'"]').click()]);
  await deep.locator('#home-news').waitFor({state:'visible'});checks++;
  await deep.goto(base+route+'#ix-app-title');
  await deep.locator('#project-neposeda').waitFor({state:'visible'});checks++;
  assert.ok(await deep.locator('.ix-language a[hreflang]').evaluateAll(a=>a.every(e=>e.hash==='#ix-app-title')));checks++;
  await deep.close();
  const touch=await browser.newPage({viewport:{width:375,height:812},hasTouch:true,reducedMotion:'no-preference'});
  await touch.goto(base+route);
  await touch.locator('[data-project="project-neposeda"]').tap();
  await touch.locator('[data-route-choice="plan"]').tap();
  assert.equal(await touch.locator('#project-neposeda').getAttribute('data-route-active'),'plan');checks++;
  assert.equal(await touch.locator('[data-route-choice="plan"]').getAttribute('aria-pressed'),'true');checks++;
  await touch.locator('#project-neposeda').evaluate(async e=>{await Promise.all(e.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{})))});
  assert.ok(await touch.locator('[data-route-detail="plan"]').isVisible());checks++;
  await capture(touch,'browser-check-output/index-'+lang+'-touch-motion.png');
  await touch.close();
  const fontFallback=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
  await fontFallback.route('**/assets/type/*.woff2',r=>r.abort());
  await fontFallback.goto(base+route);
  const fallbackFonts=await fontFallback.evaluate(async()=>{
   const [a,b]=await Promise.all([document.fonts.load('400 16px "Golos Text"','Привет Hello'),document.fonts.load('400 28px "Lora"','Проекты Projects')]);
   return [a,b].every(v=>v.length>0&&v.every(f=>f.status==='loaded'));
  });
  assert.ok(fallbackFonts,lang+' TTF font fallback');checks++;
  await fontFallback.close();
  const deferred=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
  const rideRequests=[];
  deferred.on('request',r=>{if(new URL(r.url()).pathname==='/assets/index-freeride-interactive.svg')rideRequests.push(r.url())});
  await deferred.goto(base+route+'#project-neposeda');
  assert.equal(rideRequests.length,0,lang+' no hidden interactive asset requests');checks++;
  assert.equal(await deferred.locator('[data-ix-ride-scene] image').getAttribute('href'),null);checks++;
  await deferred.locator('[data-project="project-freeride"]').click();
  await deferred.locator('[data-ix-ride-control]').waitFor({state:'visible'});
  assert.ok(rideRequests.length>0,lang+' asset fetched on demand');checks++;
  assert.equal(await deferred.locator('[data-ix-ride-scene] image').getAttribute('href'),'/assets/index-freeride-interactive.svg?v=2');checks++;
  const requestCount=rideRequests.length;
  await deferred.locator('[data-project="project-neposeda"]').click();
  await deferred.locator('[data-project="project-freeride"]').click();
  assert.ok(await deferred.locator('[data-ix-ride-control]').isVisible());checks++;
  assert.equal(rideRequests.length,requestCount,lang+' retained interactive asset');checks++;
  await deferred.close();
  const missing=await browser.newPage({viewport:{width:375,height:812},reducedMotion:'reduce'});
  await missing.route(url=>url.pathname==='/assets/index-freeride-interactive.svg',r=>r.abort());
  await missing.goto(base+route);
  assert.ok(await missing.locator('[data-ix-ride-control]').isHidden());checks++;
  assert.ok(await missing.locator('.ix-forest-art').isVisible());checks++;
  await missing.close();
  for(const kind of ['mods','apps','news','about','neposeda']){
   const dest=kind==='neposeda'?'/neposeda/'+(lang==='en'?'en/':''):route+kind+'/';
   for(const width of [320,375,761,1024,1440,1920]){
    const p=await browser.newPage({viewport:{width,height:900},reducedMotion:'reduce'});const errors=[];
    p.on('pageerror',e=>errors.push(e.message));p.on('response',r=>{if(r.url().startsWith(base)&&r.status()>=400&&!r.url().includes('favicon'))errors.push(r.url())});
    assert.ok((await p.goto(base+dest)).ok());checks++;
    await p.evaluate(()=>document.fonts.ready);
    assert.ok(await p.locator('main h1').isVisible());checks++;
    const shell=await p.evaluate(()=>{const rail=document.querySelector('.ix-rail'),main=document.querySelector('main'),r=rail.getBoundingClientRect(),m=main.getBoundingClientRect();return {logo:rail.querySelector('img').getAttribute('src'),nav:rail.querySelectorAll('.ix-main-nav a').length,active:rail.querySelectorAll('.ix-main-nav a[aria-current]').length,fit:innerWidth>760?r.right<=m.left+1:r.bottom<=m.top+1,legacy:[...document.querySelectorAll('link[rel=stylesheet]')].some(l=>l.href.includes('/open-studio'))}});
    assert.ok(shell.logo==='/brand.webp'&&shell.nav===5&&shell.active===1&&shell.fit&&!shell.legacy,dest+' shell '+JSON.stringify(shell));checks++;
    assert.equal(await p.locator('link[href^="/studio-index.css"]').getAttribute('href'),'/studio-index.css?v=16');checks++;
    assert.equal(await p.locator('link[href^="/studio-index-inner.css"]').getAttribute('href'),'/studio-index-inner.css?v=15');checks++;
    const locationNav=await p.locator('.ix-location').evaluate(e=>{
     const b=e.getBoundingClientRect();return {current:e.querySelectorAll('[aria-current="page"]').length,home:e.querySelector('a').getAttribute('href'),fit:[...e.children].every(n=>{const r=n.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1}),touch:[...e.querySelectorAll('a')].every(n=>n.getBoundingClientRect().height>=44)};
    });
    assert.ok(locationNav.current===1&&locationNav.home===route&&locationNav.fit&&locationNav.touch,dest+' location trail '+JSON.stringify(locationNav));checks++;

    assert.equal(await p.locator('link[href^="/studio-index-atmosphere.css"]').getAttribute('href'),'/studio-index-atmosphere.css?v=11');checks++;
    const atmosphere=await p.evaluate(()=>{const s=getComputedStyle(document.body);return {background:s.backgroundColor,color:s.color,footer:getComputedStyle(document.querySelector('.ix-colophon')).borderTopLeftRadius}});
    assert.ok(atmosphere.background==='rgb(32, 27, 42)'&&atmosphere.color==='rgb(252, 250, 255)'&&atmosphere.footer!=='0px',dest+' dark editorial shell '+JSON.stringify(atmosphere));checks++;

    const closing=await p.locator('.ix-colophon').evaluate(e=>{
     const b=e.getBoundingClientRect(),brand=e.querySelector('.ix-colophon-brand a'),links=[...e.querySelectorAll('.ix-colophon-links a')];
     return {fit:[brand,...links].every(n=>{const r=n.getBoundingClientRect();return r.left>=b.left-1&&r.right<=b.right+1&&r.bottom<=b.bottom+1}),home:brand.getAttribute('href'),links:links.length,touch:links.every(n=>n.getBoundingClientRect().height>=44),colors:[...brand.children].map(n=>getComputedStyle(n).color),privacy:links[0].getAttribute('href'),top:links.some(n=>n.hash==='#main-content')};
    });
    assert.ok(closing.fit&&closing.touch&&closing.home===route&&closing.links===4&&closing.top&&closing.colors.join('|')==='rgb(128, 255, 0)|rgb(200, 102, 255)',dest+' closing imprint '+JSON.stringify(closing));checks++;
    assert.ok(kind==='neposeda'?closing.privacy===(lang==='en'?'../privacy.html':'./privacy.html'):closing.privacy.includes('/PRIVACY.md'),dest+' original privacy destination');checks++;
    if(width<=760){
     const privacy=await p.locator('.ix-colophon-links').evaluate(e=>{
      const a=e.firstElementChild,b=a.getBoundingClientRect(),r=e.getBoundingClientRect(),s=getComputedStyle(a);
      return {full:Math.abs(b.width-r.width)<2,wrap:s.overflowWrap,wordBreak:s.wordBreak,fit:e.scrollWidth<=e.clientWidth+1};
     });
     assert.ok(privacy.full&&privacy.fit&&privacy.wrap==='normal'&&privacy.wordBreak==='normal',dest+' readable footer '+JSON.stringify(privacy));checks++;
    }

    assert.equal(await p.locator('a').evaluateAll(a=>a.filter(e=>/[↗→↓↑←]/u.test(e.textContent)).length),0);checks++;

    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=document.documentElement.clientWidth+1),dest+' overflow');checks++;
    if(kind==='mods'){
     const demo=p.locator('[data-feature-explainer]');
     assert.equal(await demo.locator('.fr-shared-terrain use[href^="#fir"]').count(),145);checks++;
     if([320,1440].includes(width))await demo.screenshot({path:'browser-check-output/index-mode-'+lang+'-'+width+'-long.png',animations:'disabled'});
     await demo.locator('button[data-feature="up"]').click();assert.equal(await demo.getAttribute('data-mode'),'up');checks++;
     const scene=await demo.evaluate(e=>{
      const r=e.getBoundingClientRect(),svg=e.querySelector('.os-route-scene'),v=svg.getBoundingClientRect(),copy=e.querySelector('.os-feature-copy').getBoundingClientRect();
      return {fit:[v,copy].every(x=>x.left>=r.left-1&&x.right<=r.right+1&&x.bottom<=r.bottom+1),open:getComputedStyle(e).backgroundColor==='rgba(0, 0, 0, 0)'&&getComputedStyle(svg).borderTopLeftRadius==='0px',mask:!!svg.querySelector('g[mask="url(#fr-open-landscape)"]'),captions:[...e.querySelectorAll('[data-mode-caption]')].filter(n=>!n.hidden).map(n=>n.dataset.modeCaption),pressed:e.querySelectorAll('button[aria-pressed="true"]').length};
     });
     assert.ok(scene.fit&&scene.open&&scene.mask&&scene.pressed===1&&scene.captions.join()==='up',dest+' continuous interactive landscape '+JSON.stringify(scene));checks++;
     if([320,1440].includes(width))await demo.screenshot({path:'browser-check-output/index-mode-'+lang+'-'+width+'-up.png',animations:'disabled'});
     await demo.locator('button[data-feature="logs"]').click();
     assert.equal(await demo.getAttribute('data-mode'),'logs');checks++;
     assert.ok(await demo.locator('.os-route-logs').isVisible());checks++;
     if([320,1440].includes(width))await demo.screenshot({path:'browser-check-output/index-mode-'+lang+'-'+width+'-logs.png',animations:'disabled'});
     assert.ok(p.url().endsWith('#freeride-feature-logs'));checks++;
     assert.ok(await p.locator('.ix-language a[hreflang]').evaluateAll(nodes=>nodes.every(a=>a.hash==='#freeride-feature-logs')));checks++;
     await p.goBack();await p.waitForURL(base+dest+'#freeride-feature-up');
     await p.waitForFunction(()=>document.querySelector('[data-feature-explainer]').dataset.mode==='up');checks++;

     await p.locator('#tab-development').click();assert.ok(await p.locator('#forest-navigator').isVisible());checks++;
     assert.ok(await p.locator('.ix-language a[hreflang]').evaluateAll(a=>a.every(e=>e.hash==='#development')),dest+' language URLs updated before click');checks++;
     await p.evaluate(()=>{location.hash='#forest-navigator'});
     await p.waitForFunction(()=>[...document.querySelectorAll('.ix-language a[hreflang]')].every(e=>e.hash==='#forest-navigator'));checks++;
     assert.ok(await p.locator('#forest-navigator .ix-dev-art').isVisible());checks++;
     assert.ok(await p.locator('#forest-unlimited-inventory .ix-dev-art').isVisible());checks++;
     const figures=await p.locator('.ix-study-figure').evaluateAll(async a=>{await Promise.all(a.map(async f=>{const img=f.querySelector('img');img.loading='eager';await img.decode()}));return a.map(f=>{const img=f.querySelector('img');const r=img.getBoundingClientRect();return {mask:getComputedStyle(f).maskImage,aspect:r.width/r.height,loaded:img.naturalWidth>0,caption:f.querySelector('figcaption').textContent.length>0}})});
     assert.ok(figures.length===2&&figures.every(f=>f.mask==='none'&&Math.abs(f.aspect-640/420)<.03&&f.loaded&&f.caption),dest+' uncropped diagrams '+JSON.stringify(figures));checks++;
     const devBounds=await p.evaluate(()=>{
      const root=document.documentElement;
      const out=[...document.querySelectorAll('.development-entry,.development-entry .ix-dev-art,.development-entry h3')].map(e=>{
       const b=e.getBoundingClientRect();return {className:e.className,id:e.id,width:b.width,right:b.right,left:b.left};
      });
      return {viewport:root.clientWidth,scroll:root.scrollWidth,out};
     });
     assert.ok(devBounds.scroll<=devBounds.viewport+1&&devBounds.out.every(e=>e.left>=-1&&e.right<=devBounds.viewport+1),dest+' '+width+' development bounds '+JSON.stringify(devBounds));checks++;
     const alternating=await p.locator('.development-entry').evaluateAll(nodes=>nodes.map(e=>{
      const a=e.querySelector('.ix-dev-art').getBoundingClientRect(),c=e.querySelector('.ix-dev-copy').getBoundingClientRect();
      return {left:a.right<=c.left+1,right:c.right<=a.left+1,below:c.bottom<=a.top+1};
     }));
     assert.ok(width>760?alternating[0].right&&alternating[1].left:alternating.every(x=>x.below),dest+' '+width+' alternating studies '+JSON.stringify(alternating));checks++;



    }
    if(kind==='apps'){
     const art=await p.locator('.neposeda-card').evaluate(e=>{
      const a=e.querySelector('.neposeda-art').getBoundingClientRect(),c=e.querySelector('.project-copy').getBoundingClientRect(),b=e.getBoundingClientRect(),i=e.querySelector('img');
      return {left:a.right<=c.left+1,below:c.bottom<=a.top+1,above:a.bottom<=c.top+1,artBottom:a.bottom+scrollY,caption:e.querySelectorAll('.neposeda-art small').length,fit:[a,c].every(x=>x.left>=b.left-1&&x.right<=b.right+1&&x.bottom<=b.bottom+1),icon:i.getAttribute('src')==='/neposeda/assets/icon.svg'&&i.complete&&i.naturalWidth>0,route:e.querySelectorAll('.ix-catalog-route').length};
     });
     assert.ok(art.fit&&art.icon&&art.route===1&&art.caption===0&&(width>760?art.left:width<=480?art.above&&art.artBottom<=900:art.below),dest+' '+width+' app catalog spread '+JSON.stringify(art));checks++;
     assert.equal(await p.locator('#neposeda').evaluate(e=>getComputedStyle(e).backgroundColor),'rgba(0, 0, 0, 0)');checks++;
     assert.equal(await p.locator('.neposeda-art').evaluate(e=>getComputedStyle(e,'::before').display),'none');checks++;
     if(width<=480||width>=1101){
      const actions=await p.locator('#neposeda .actions a').evaluateAll(nodes=>{
       const r=nodes.map(e=>e.getBoundingClientRect());return {rows:r[0].bottom<=r[1].top+1&&r.slice(1).every(a=>Math.abs(a.top-r[1].top)<2),touch:r.every(a=>a.height>=44),primaryBottom:r[0].bottom+scrollY};
      });
      assert.ok(actions.rows&&actions.touch&&(width>480||actions.primaryBottom<=900),dest+' balanced catalog actions '+JSON.stringify(actions));checks++;
     }
    }
    if(kind==='mods'||kind==='apps'){
     const intro=await p.locator('.section-intro').evaluate(e=>{
      const a=e.querySelector('h1').getBoundingClientRect(),b=e.querySelector('p').getBoundingClientRect(),r=e.getBoundingClientRect();return [a,b].every(x=>x.left>=r.left-1&&x.right<=r.right+1&&x.bottom<=r.bottom+1);
     });
     assert.ok(intro,dest+' '+width+' catalog heading fits');checks++;
    }
    if(kind==='neposeda'){
     assert.ok(await p.locator('.os-gallery-section').isHidden());checks++;
     const product=await p.locator('.hero').evaluate(e=>{
      const c=e.querySelector('.hero-copy').getBoundingClientRect(),a=e.querySelector('.hero-logo').getBoundingClientRect(),b=e.getBoundingClientRect(),img=e.querySelector('.hero-logo img');
      return {right:c.right<=a.left+1,below:c.bottom<=a.top+1,fit:[c,a].every(x=>x.left>=b.left-1&&x.right<=b.right+1&&x.bottom<=b.bottom+1),route:!!e.querySelector('.ix-product-route'),icon:img.complete&&img.naturalWidth>0&&img.getAttribute('src').endsWith('assets/icon.svg')};
     });
     assert.ok(product.fit&&product.route&&product.icon&&(width>760?product.right:product.below),dest+' '+width+' product cover '+JSON.stringify(product));checks++;
     const spacing=await p.evaluate(()=>{
      const hero=document.querySelector('.hero'),priv=document.querySelector('.os-app-privacy').getBoundingClientRect(),footer=document.querySelector('.ix-colophon').getBoundingClientRect();
      return {bg:getComputedStyle(hero).backgroundColor,gradient:getComputedStyle(hero).backgroundImage,gap:footer.top-priv.bottom};
     });
     assert.ok(spacing.bg==='rgba(0, 0, 0, 0)'&&spacing.gradient.includes('radial-gradient')&&spacing.gap<=34,dest+' continuous product atmosphere '+JSON.stringify(spacing));checks++;
     assert.equal(await p.locator('.ix-adventure-story .neposeda-feature').count(),4);checks++;
     assert.equal(await p.locator('.ix-adventure-story .ix-adventure-glyph').count(),4);checks++;
     const story=await p.locator('.ix-adventure-story').evaluate(e=>{const b=e.getBoundingClientRect();return [...e.querySelectorAll('h3,.ix-adventure-glyph')].every(x=>{const a=x.getBoundingClientRect();return a.left>=b.left-1&&a.right<=b.right+1&&a.bottom<=b.bottom+1})});
     assert.ok(story,dest+' adventure story fit');checks++;
     const journeyLayout=await p.locator('.ix-journey').evaluate(e=>{
      const nodes=[...e.querySelectorAll('article')].map(a=>{const r=a.getBoundingClientRect();return {x:r.x,y:r.y,right:r.right,bottom:r.bottom}});
      return {nodes,route:getComputedStyle(e.querySelector('.ix-journey-line')).display,background:[...e.querySelectorAll('article')].every(a=>getComputedStyle(a).backgroundColor==='rgba(0, 0, 0, 0)')};
     });
     const n=journeyLayout.nodes;
     assert.ok(n.length===4&&journeyLayout.background&&(width>=1250?n.every((v,i)=>!i||v.x>=n[i-1].right-1)&&journeyLayout.route!=='none':width<=760?n.every((v,i)=>!i||v.y>=n[i-1].bottom-1)&&journeyLayout.route==='none':n[1].x>n[0].x&&n[2].y>=n[0].bottom-1),dest+' sequential adventure route '+JSON.stringify(journeyLayout));checks++;
     assert.equal(await p.locator('.ix-journey-finish .button.primary').getAttribute('href'),'https://www.rustore.ru/catalog/app/ru.neposeda.app');checks++;
     const anchors=await p.locator('.ix-journey article').evaluateAll(nodes=>nodes.map(e=>({id:e.id,title:e.querySelector('h3').id,label:e.getAttribute('aria-labelledby')})));
     assert.deepEqual(anchors,['discover','save','plan','memories'].map(k=>({id:'feature-'+k,title:'feature-'+k+'-title',label:'feature-'+k+'-title'})));checks++;

     await p.locator('.hero a[href="#features"]').click();assert.ok(p.url().endsWith('#features'));checks++;
     assert.ok(await p.locator('.os-app-privacy').isVisible());checks++;
    }
    if(kind==='news'){
     const entry=p.locator('#site-structure-2026-12-31');
     assert.ok(await entry.isVisible());checks++;
     assert.equal(await entry.locator('time').getAttribute('datetime'),'2026-12-31');checks++;
     assert.equal(await entry.locator('.ix-news-related a').count(),3);checks++;
     const edition=await entry.evaluate(e=>{
      const h=e.querySelector('.ix-news-headline'),a=h.querySelector('h3').getBoundingClientRect(),m=h.querySelector('.news-meta').getBoundingClientRect(),b=h.getBoundingClientRect(),c=e.querySelector('.news-copy').getBoundingClientRect();
      return {fit:[a,m].every(x=>x.left>=b.left-1&&x.right<=b.right+1&&x.bottom<=b.bottom+1),below:b.bottom<=c.top+1,background:getComputedStyle(h).backgroundColor};
     });
     assert.ok(edition.fit&&edition.below&&edition.background==='rgba(0, 0, 0, 0)',dest+' open news edition '+JSON.stringify(edition));checks++;
     const destinations=await entry.locator('.ix-news-destinations a').evaluateAll(a=>a.map(e=>({path:e.getAttribute('href'),touch:e.getBoundingClientRect().height>=44})));
     assert.deepEqual(destinations,[{path:route+'mods/',touch:true},{path:route+'apps/',touch:true},{path:route+'about/#support',touch:true}]);checks++;
     assert.ok(await entry.locator('.ix-edition-mark').isVisible());checks++;

     if(width===1440){
      const archive=await entry.evaluate(e=>{
       const clone=e.cloneNode(true);clone.removeAttribute('id');clone.removeAttribute('aria-labelledby');clone.querySelector('h3').removeAttribute('id');e.after(clone);
       const rect=clone.getBoundingClientRect(),feed=e.parentElement.getBoundingClientRect();
       const fit=rect.left>=feed.left-1&&rect.right<=feed.right+1&&rect.top>=e.getBoundingClientRect().bottom-1;
       const notCover=getComputedStyle(clone.querySelector('.ix-edition-mark')).display==='none';
       clone.remove();return fit&&notCover;
      });
      assert.ok(archive,dest+' expanding archive');checks++;
     }
    }
    if(kind==='about'){
     const art=await p.locator('.ix-identity-art').evaluate(e=>{const r=e.getBoundingClientRect(),img=e.querySelector('img'),range=document.createRange();range.selectNodeContents(e.querySelector('.ix-identity-name'));return {original:img.getAttribute('src')==='/brand.webp'&&img.complete&&img.naturalWidth>0,fit:[...range.getClientRects()].every(b=>b.left>=r.left-1&&b.right<=r.right+1&&b.bottom<=r.bottom+1)}});
     assert.ok(art.original&&art.fit,dest+' '+width+' identity '+JSON.stringify(art));checks++;
     const portrait=await p.locator('.identity-stage').evaluate(e=>{
      const a=e.querySelector('.ix-identity-art').getBoundingClientRect(),c=e.querySelector('.hero-copy').getBoundingClientRect();
      return a.bottom<=c.top+1&&c.left>=a.left&&c.right<=a.right+1;
     });
     assert.ok(portrait,dest+' '+width+' editorial portrait');checks++;

     const support=await p.locator('.support-hub').evaluate(e=>{
      const a=e.querySelector('#support-freeride').getBoundingClientRect(),b=e.querySelector('#support-neposeda').getBoundingClientRect(),r=e.getBoundingClientRect();
      return {fit:[a,b].every(x=>x.left>=r.left-1&&x.right<=r.right+1&&x.bottom<=r.bottom+1),split:a.right<=b.left+1,stacked:a.bottom<=b.top+1,channels:e.querySelectorAll('.ix-contact-channel').length,actions:[...e.querySelectorAll('.actions a')].every(x=>x.getBoundingClientRect().height>=44)};
     });
     assert.ok(support.fit&&support.channels===2&&support.actions&&support.stacked,dest+' open support directory '+JSON.stringify(support));checks++;
     const contact=await p.locator('.support-hub').evaluate(e=>{
      const rows=[...e.querySelectorAll('.support-entry')];
      return rows.map(a=>{const c=a.firstElementChild.getBoundingClientRect(),b=a.querySelector('.actions').getBoundingClientRect();return {links:a.querySelectorAll('.actions a').length,side:c.right<=b.left+1,below:c.bottom<=b.top+1}});
     });
     assert.ok(contact.every(x=>x.links===3&&(width>1000?x.side:x.below)),dest+' project-specific help choices '+JSON.stringify(contact));checks++;
     const shortcuts=await p.locator('.ix-support-shortcuts a').evaluateAll(a=>a.map(e=>({hash:e.hash,touch:e.getBoundingClientRect().height>=44})));
     assert.deepEqual(shortcuts,[{hash:'#support-freeride',touch:true},{hash:'#support-neposeda',touch:true}]);checks++;
     await p.locator('.ix-support-shortcuts a[href="#support-neposeda"]').click();
     await p.waitForURL(base+dest+'#support-neposeda');checks++;
     assert.equal(await p.locator('.support-entry:target').getAttribute('id'),'support-neposeda');checks++;

     const flush=await p.locator('.identity-stage').evaluate(e=>Math.abs(e.getBoundingClientRect().top-document.querySelector('main').getBoundingClientRect().top)<2);
     assert.ok(flush,dest+' flush identity cover');checks++;
     const d=p.locator('.support-notes details');await d.locator('summary').focus();await p.keyboard.press('Enter');assert.ok(await d.evaluate(e=>e.open));checks++;assert.equal(await d.locator('.ix-support-checklist li:visible').count(),3);checks++;}
    if([320,1440].includes(width)){
     await p.goto(base+dest);await p.evaluate(()=>{if(document.activeElement instanceof HTMLElement)document.activeElement.blur();window.scrollTo(0,0)});
     await contrastReport(p,'browser-check-output/contrast-'+lang+'-'+width+'-'+kind+'.json');
     await p.screenshot({path:'browser-check-output/index-inner-'+lang+'-'+kind+'-'+width+'.png',fullPage:true});
     if(kind==='mods'){await p.locator('#tab-development').click();await p.evaluate(()=>{document.activeElement.blur();window.scrollTo(0,0)});await contrastReport(p,'browser-check-output/contrast-'+lang+'-'+width+'-development.json');await p.screenshot({path:'browser-check-output/index-inner-'+lang+'-development-'+width+'.png',fullPage:true});}
    }
    assert.deepEqual(errors,[]);checks++;await p.close();
   }
  }
 }
 console.log('Studio Index: '+checks+' assertions passed in '+engine);
 }finally{if(browser)await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
