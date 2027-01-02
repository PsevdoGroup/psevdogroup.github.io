/* Finite path-following illustration, not gameplay footage. */
(()=>{
 'use strict';
 for(const section of document.querySelectorAll('[data-feature-explainer]')){
  const options=section.querySelector('.os-feature-options');
  const buttons=[...options.querySelectorAll('button[data-feature]')];
  const captions=[...section.querySelectorAll('[data-mode-caption]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0,scene=null;
  // Geometry is immutable. Reuse its length rather than recalculating it per frame.
  const geometry=new WeakMap();
  function place(route,fraction){
   if(!route)return;
   let g=geometry.get(route);
   if(!g){
    const path=route.querySelector('[data-travel-path]'),carrier=route.querySelector('.os-carrier');
    if(!path||!carrier)return;
    const length=path.getTotalLength();
    if(!length)return;
    g={path,carrier,length};geometry.set(route,g);
   }
   const {path,carrier,length}=g;
   const point=path.getPointAtLength(length*fraction);
   carrier.setAttribute('transform','translate('+point.x.toFixed(3)+' '+point.y.toFixed(3)+')');
  }
  function finish(){
   cancelAnimationFrame(frame);frame=0;
   if(scene)place(scene,scene.hasAttribute('data-reverse')?.25:.75);
   section.classList.remove('is-changing');
  }
  function select(mode,animate){
   if(!buttons.some(b=>b.dataset.feature===mode))return;
   finish();
   section.dataset.mode=mode;
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.feature===mode)));
   captions.forEach(c=>c.hidden=c.dataset.modeCaption!==mode);
   scene=section.querySelector('.os-route-'+mode);
   if(!scene)return;
   const reverse=scene.hasAttribute('data-reverse'),end=reverse?.25:.75,start=reverse?.86:.14;
   if(!animate||reduced.matches||document.hidden){place(scene,end);return}
   place(scene,start);
   section.classList.add('is-changing');
   let begin;
   function step(now){
    if(begin===undefined)begin=now;
    const t=Math.min(1,(now-begin)/1050),eased=t*t*(3-2*t);
    place(scene,start+(end-start)*eased);
    if(t<1)frame=requestAnimationFrame(step);else finish();
   }
   frame=requestAnimationFrame(step);
  }
  // Stable feature URLs preserve the selected illustration through language
  // changes and browser history, without forcing a scroll on button clicks.
  const defaultMode=section.dataset.mode;
  const deepLinks=captions.every(c=>c.id);
  function modeFromHash(){
   return deepLinks&&captions.find(c=>'#'+c.id===location.hash)?.dataset.modeCaption;
  }
  function syncMode(){
   const mode=modeFromHash();
   if(mode&&section.dataset.mode!==mode)select(mode,false);
   else if(!mode&&(!location.hash||['#freeride','#published','#freeride-features-title'].includes(location.hash))&&section.dataset.mode!==defaultMode)select(defaultMode,false);
  }
  buttons.forEach(b=>b.addEventListener('click',()=>{
   select(b.dataset.feature,true);
   const target=captions.find(c=>c.dataset.modeCaption===b.dataset.feature);
   if(deepLinks&&target&&location.hash!=='#'+target.id){
    history.pushState(null,'','#'+target.id);
    // Keep the catalog's language links synchronized with pushState.
    window.dispatchEvent(new Event('hashchange'));
   }
  }));
  if(deepLinks){
   window.addEventListener('hashchange',syncMode);
   window.addEventListener('popstate',syncMode);
  }
  const onPreference=()=>{if(reduced.matches)finish()};
  if(reduced.addEventListener)reduced.addEventListener('change',onPreference);else reduced.addListener(onPreference);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
  if('IntersectionObserver' in window){
   const observer=new IntersectionObserver(entries=>{
    if(frame&&entries.some(e=>!e.isIntersecting))finish();
   });
   observer.observe(section);
  }
  select(modeFromHash()||defaultMode,false);options.hidden=false;
 }
})();
