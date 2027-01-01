/* Native section links, enhanced with a passive reading-position indicator.
   Scroll never changes the hash, history, focus or selected project. */
(()=>{
 'use strict';
 const links=[...document.querySelectorAll('.ix-context-track a,.ix-chapter-index a')];
 const byId=new Map();
 for(const link of links){
  const id=link.hash.slice(1),target=document.getElementById(id);
  if(!target)continue;
  if(!byId.has(id))byId.set(id,{target,links:[]});
  byId.get(id).links.push(link);
 }
 const sections=[...byId.values()].sort((a,b)=>a.target.compareDocumentPosition(b.target)&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
 if(!sections.length)return;
 let active=null,frame=0;
 function update(){
  frame=0;
  let next=sections[0];
  const threshold=Math.min(innerHeight*.32,240);
  for(const section of sections)if(section.target.getBoundingClientRect().top<=threshold)next=section;
  const root=document.documentElement;
  if(root.scrollHeight-innerHeight>4&&scrollY+innerHeight>=root.scrollHeight-4)next=sections[sections.length-1];
  if(next===active)return;
  active=next;
  for(const section of sections)for(const link of section.links){
   if(section===active)link.setAttribute('aria-current','location');
   else link.removeAttribute('aria-current');
  }
 }
 function schedule(){if(!frame)frame=requestAnimationFrame(update)}
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule,{passive:true});
 addEventListener('hashchange',schedule);
 addEventListener('pageshow',schedule);
 if('ResizeObserver' in window){
  const observer=new ResizeObserver(schedule);
  for(const section of sections)observer.observe(section.target.closest('section')||section.target);
 }
 if(document.fonts)document.fonts.ready.then(schedule);
 update();
})();
