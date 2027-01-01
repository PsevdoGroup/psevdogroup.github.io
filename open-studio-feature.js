/* A small product explainer, not a simulator or gameplay footage. */
(()=>{
 'use strict';
 for(const section of document.querySelectorAll('[data-feature-explainer]')){
  const options=section.querySelector('.os-feature-options');
  const buttons=[...options.querySelectorAll('button[data-feature]')];
  const captions=[...section.querySelectorAll('[data-mode-caption]')];
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let timer=0;
  function select(mode,animate){
   if(!buttons.some(b=>b.dataset.feature===mode))return;
   section.dataset.mode=mode;
   buttons.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.feature===mode)));
   captions.forEach(c=>c.hidden=c.dataset.modeCaption!==mode);
   clearTimeout(timer);
   section.classList.remove('is-changing');
   if(animate&&!reduced.matches){
    void section.offsetWidth;
    section.classList.add('is-changing');
    timer=setTimeout(()=>section.classList.remove('is-changing'),900);
   }
  }
  buttons.forEach(b=>b.addEventListener('click',()=>select(b.dataset.feature,true)));
  const onPreference=()=>{if(reduced.matches){clearTimeout(timer);section.classList.remove('is-changing')}};
  if(reduced.addEventListener)reduced.addEventListener('change',onPreference);else reduced.addListener(onPreference);
  select(section.dataset.mode,false);
  options.hidden=false;
 }
})();
