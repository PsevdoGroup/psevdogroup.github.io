/* Progressive project index: native anchors without JS, selectable exhibition with JS. */
(()=>{
 'use strict';
 const links=[...document.querySelectorAll('[data-project]')];
 const entries=links.map(link=>({link,panel:document.getElementById(link.dataset.project)})).filter(e=>e.panel);
 if(!entries.length)return;
 const exhibition=document.querySelector('.ix-exhibition');
 let active;
 function select(entry,animate){
  if(!entry||entry===active)return;
  for(const item of entries){
   item.panel.hidden=item!==entry;
   item.panel.classList.remove('ix-enter');
   if(item===entry)item.link.setAttribute('aria-current','true');else item.link.removeAttribute('aria-current');
  }
  active=entry;
  if(exhibition)exhibition.dataset.active=entry.panel.id;
  if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches)entry.panel.classList.add('ix-enter');
 }
 function fromHash(){return entries.find(e=>('#'+e.panel.id)===location.hash)}
 for(const item of entries){
  item.link.addEventListener('click',event=>{
   if(event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
   event.preventDefault();
   select(item,true);
   if(location.hash!==item.link.hash)history.pushState(null,'',item.link.hash);
  });
 }
 addEventListener('popstate',()=>select(fromHash()||entries[0],false));
 addEventListener('hashchange',()=>{const item=fromHash();if(item)select(item,false)});
 const languageLinks=[...document.querySelectorAll('.ix-language a[hreflang]')];
 for(const link of languageLinks)link.addEventListener('click',()=>{if(active)link.hash=active.link.hash});
 select(fromHash()||entries[0],false);
})();
