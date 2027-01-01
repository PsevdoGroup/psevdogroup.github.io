/* Scroll-responsive ambient color, with no autonomous animation loop. */
(()=>{
'use strict';
const layer=document.querySelector('.site-atmosphere');
if(!layer)return;
const scenes=['.future-hero','#project-freeride','#project-neposeda','.secondary-zone'].map(q=>document.querySelector(q)).filter(Boolean);
if(!scenes.length)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const weights=[.12,.28,.92,.35];
let pending=0;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function render(){
 pending=0;
 if(document.hidden||reduced.matches)return;
 const anchor=(window.innerHeight||1)*.48;
 const centers=scenes.map((node,i)=>{const r=node.getBoundingClientRect();return {position:(r.top+r.bottom)/2,weight:weights[i]??.35}});
 let green=centers[0].weight;
 if(anchor>=centers[centers.length-1].position)green=centers[centers.length-1].weight;
 else if(anchor>centers[0].position){
  for(let i=1;i<centers.length;i++){
   const a=centers[i-1],b=centers[i];
   if(anchor<=b.position){
    let t=clamp((anchor-a.position)/Math.max(1,b.position-a.position),0,1);
    t=t*t*(3-2*t);
    green=a.weight+(b.weight-a.weight)*t;
    break;
   }
  }
 }
 layer.style.setProperty('--green-light',green.toFixed(3));
 layer.style.setProperty('--violet-light',(1-green*.68).toFixed(3));
}
function schedule(){
 if(!pending&&!document.hidden&&!reduced.matches)pending=requestAnimationFrame(render);
}
function reset(){
 if(pending)cancelAnimationFrame(pending);pending=0;
 layer.style.removeProperty('--green-light');layer.style.removeProperty('--violet-light');
}
function preference(){if(reduced.matches)reset();else schedule()}
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',schedule,{passive:true});
window.addEventListener('pageshow',schedule);
document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();else schedule()});
if(reduced.addEventListener)reduced.addEventListener('change',preference);else reduced.addListener(preference);
if('ResizeObserver'in window){const ro=new ResizeObserver(schedule);for(const node of scenes)ro.observe(node)}
preference();
})();