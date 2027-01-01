/* Observe location without intercepting native links. */
(()=>{
 'use strict';
 const nav=document.querySelector('[data-chapters]');
 if(!nav)return;
 const items=[...nav.querySelectorAll('a[href^="#"]')].map(link=>({link,target:document.getElementById(link.hash.slice(1))})).filter(item=>item.target);
 if(!items.length)return;
 let pending=0,active=null;
 function update(){
  pending=0;
  const edge=Math.max(nav.getBoundingClientRect().bottom,0)+64;
  let next=items[0];
  for(const item of items)if(item.target.getBoundingClientRect().top<=edge)next=item;
  const root=document.documentElement;
  if(window.scrollY>0&&window.scrollY+window.innerHeight>=root.scrollHeight-4)next=items[items.length-1];
  if(next!==active){
   for(const item of items){if(item===next)item.link.setAttribute('aria-current','location');else item.link.removeAttribute('aria-current')}
   active=next;
  }
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(update)}
 addEventListener('scroll',schedule,{passive:true});addEventListener('resize',schedule,{passive:true});addEventListener('hashchange',schedule);addEventListener('pageshow',schedule);
 if(typeof ResizeObserver==='function'){const observer=new ResizeObserver(schedule);observer.observe(document.querySelector('main'));observer.observe(nav)}
 update();
})();
