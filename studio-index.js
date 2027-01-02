/* Progressive project index: native anchors without JS, selectable exhibition with JS. */
(()=>{
 'use strict';
 const links=[...document.querySelectorAll('[data-project]')];
 const entries=links.map(link=>({link,panel:document.getElementById(link.dataset.project)})).filter(e=>e.panel);
 if(!entries.length)return;
 const exhibition=document.querySelector('.ix-exhibition');
 const languageLinks=[...document.querySelectorAll('.ix-language a[hreflang]')];
 let active,prepareRide=()=>{};
 function select(entry,animate){
  if(!entry||entry===active)return;
  for(const item of entries){
   item.panel.hidden=item!==entry;
   item.panel.classList.remove('ix-enter');
   if(item===entry)item.link.setAttribute('aria-current','true');else item.link.removeAttribute('aria-current');
  }
  active=entry;
  syncLanguage();
  if(exhibition)exhibition.dataset.active=entry.panel.id;
  if(entry.panel.id==='project-freeride')prepareRide();
  if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)entry.panel.classList.add('ix-enter');
 }
 function fromHash(){
  let id=location.hash.slice(1);
  try{id=decodeURIComponent(id)}catch{}
  const target=id&&document.getElementById(id);
  return target&&entries.find(e=>e.panel===target||e.panel.contains(target));
 }
 function syncLanguage(){
  if(!active)return;
  let id=location.hash.slice(1);
  try{id=decodeURIComponent(id)}catch{}
  const target=id&&document.getElementById(id);
  const panel=fromHash();
  const hash=target&&target.closest('main')&&(!panel||panel===active)?location.hash:active.link.hash;
  for(const link of languageLinks)link.hash=hash;
 }
 for(const item of entries){
  item.link.addEventListener('click',event=>{
   if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   select(item,true);
   if(location.hash!==item.link.hash)history.pushState(null,'',item.link.hash);
   syncLanguage();
  });
 }
 // Optional keyboard shortcuts for the existing project links.
 // Ordinary Tab and Enter navigation remains available.
 for(const item of entries)item.link.addEventListener('keydown',event=>{
  if(event.altKey||event.ctrlKey||event.metaKey||event.shiftKey)return;
  const index=entries.indexOf(item);
  const next=event.key==='ArrowRight'?(index+1)%entries.length:event.key==='ArrowLeft'?(index+entries.length-1)%entries.length:event.key==='Home'?0:event.key==='End'?entries.length-1:-1;
  if(next<0)return;
  event.preventDefault();
  entries[next].link.focus();
  entries[next].link.click();
 });
 function syncHash(){
  const item=fromHash();
  if(item)select(item,false);
  else if(!location.hash)select(entries[0],false);
  syncLanguage();
 }
 addEventListener('popstate',syncHash);
 addEventListener('hashchange',syncHash);
 // Initial selection is applied after the illustration handlers are ready.

 // The existing illustrated cable is a quadratic Bezier. Change the
 // rider's position directly (no autoplay or animation loop).
 const scene=document.querySelector('[data-ix-ride-scene]');
 const control=document.querySelector('[data-ix-ride-control]');
 const slider=control&&control.querySelector('input[type="range"]');
 const rider=scene&&scene.querySelector('[data-ix-rider]');
 if(scene&&slider&&rider){
  function position(){
   // Show the central segment of the illustration across viewport crops.
   const t=.46+.30*(Number(slider.value)/100),u=1-t;
   const x=u*u*(-30)+2*u*t*480+t*t*952;
   const y=u*u*440+2*u*t*271+t*t*99;
   rider.setAttribute('transform','translate('+x.toFixed(2)+' '+y.toFixed(2)+')');
  }
  slider.addEventListener('input',position);
  // Do not request the optional scene until its project is selected.
  const picture=scene.querySelector('image[data-src]');
  let requested=false;
  prepareRide=()=>{
   if(requested||!picture)return;
   requested=true;
   const asset=new Image();
   asset.onload=()=>{
    picture.setAttribute('href',picture.dataset.src);
    position();
    scene.removeAttribute('hidden');
    control.hidden=false;
   };
   asset.onerror=()=>{requested=false};
   asset.src=picture.dataset.src;
  };
 }
 // A conceptual route through the app's documented features.
 const app=document.getElementById('project-neposeda');
 const route=app&&app.querySelector('[data-ix-route-control]');
 if(route){
  const buttons=[...route.querySelectorAll('[data-route-choice]')];
  const details=[...route.querySelectorAll('[data-route-detail]')];
  function choose(button){
   const key=button.dataset.routeChoice;
   app.dataset.routeActive=key;
   for(const b of buttons)b.setAttribute('aria-pressed',String(b===button));
   for(const detail of details)detail.hidden=detail.dataset.routeDetail!==key;
  }
  for(const button of buttons)button.addEventListener('click',()=>choose(button));
  if(buttons.length){choose(buttons[0]);route.hidden=false;}
 }
 select(fromHash()||entries[0],false);
 syncLanguage();
})();
