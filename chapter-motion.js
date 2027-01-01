/* Native-anchor chapter navigation; does not intercept scrolling or navigation. */
(()=>{
'use strict';
const nav=document.querySelector('.chapter-nav');
if(!nav)return;
const links=[...nav.querySelectorAll('a[href^="#"]')],header=document.querySelector('.header');
const chapters=links.map(link=>{
 const target=document.getElementById(link.getAttribute('href').slice(1));
 return {link,section:target?.matches('h2,h3')?target.closest('section')||target:target};
}).filter(c=>c.section);
if(!chapters.length)return;
let frame=0,current=null;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function update(){
 frame=0;
 const h=window.innerHeight||1;
 if(header)nav.parentElement.style.setProperty('--site-header-height',header.getBoundingClientRect().height+'px');
 const bounds=nav.getBoundingClientRect(),sticky=getComputedStyle(nav).position==='sticky';
 nav.parentElement.style.setProperty('--chapter-nav-height',bounds.height+'px');
 const offset=Math.min(h*.45,Math.max(h*.24,sticky?bounds.bottom+28:0));
 const positions=chapters.map(c=>({c,r:c.section.getBoundingClientRect()}));
 const visible=positions.filter(p=>p.r.top<=offset&&p.r.bottom>offset);
 let active=visible.length?visible.reduce((a,b)=>a.r.top>=b.r.top?a:b).c:null;
 if(!active){
  const before=positions.filter(p=>p.r.top<=offset);
  active=before.length?before.reduce((a,b)=>a.r.top>=b.r.top?a:b).c:chapters[0];
 }
 // Development and news share a desktop row: use the explicit hash or focus
 // when the two sections are simultaneously at the same vertical position.
 const focused=chapters.find(c=>c.link===document.activeElement||c.section.contains(document.activeElement));
 const hash=chapters.find(c=>c.link.hash===location.hash);
 for(const candidate of [hash,focused]){
  if(candidate&&active&&Math.abs(candidate.section.getBoundingClientRect().top-active.section.getBoundingClientRect().top)<8)active=candidate;
 }
 if(current!==active){
  for(const c of chapters){if(c===active)c.link.setAttribute('aria-current','location');else c.link.removeAttribute('aria-current')}
  current=active;
 }
 const r=active.link.getBoundingClientRect();
 nav.style.setProperty('--cursor-x',(r.left-bounds.left-nav.clientLeft)+'px');
 nav.style.setProperty('--cursor-y',(r.top-bounds.top-nav.clientTop)+'px');
 nav.style.setProperty('--cursor-width',r.width+'px');
 nav.style.setProperty('--cursor-height',r.height+'px');
 const first=positions[0].r.top,last=Math.max(...positions.map(p=>p.r.bottom));
 nav.style.setProperty('--chapter-progress',clamp((offset-first)/Math.max(1,last-first-(h-offset)),0,1).toFixed(4));
 nav.setAttribute('data-ready','');
}
function schedule(){if(!frame)frame=requestAnimationFrame(update)}
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',schedule,{passive:true});
window.addEventListener('hashchange',schedule);
window.addEventListener('pageshow',schedule);
document.addEventListener('focusin',schedule);
if('ResizeObserver'in window){const ro=new ResizeObserver(schedule);ro.observe(nav);if(header)ro.observe(header);for(const c of chapters)ro.observe(c.section)}
schedule();
})();