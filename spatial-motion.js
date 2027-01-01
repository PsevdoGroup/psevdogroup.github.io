/* A lightweight, perspective-projected orbital scene. No external runtime. */
(()=>{
'use strict';
const stage=document.querySelector('.home-page .brand-stage'),canvas=stage?.querySelector('canvas'),hero=document.querySelector('.future-hero');
if(!stage||!canvas||!hero)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)'),fine=matchMedia('(hover:hover) and (pointer:fine)'),ctx=canvas.getContext('2d');
if(!ctx)return;
const panels=[...document.querySelectorAll('.product-panel')];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const tracks=[
 {r:1,tilt:.97,rot:-.52,color:'198,102,255',speed:.95,phase:.2},
 {r:.91,tilt:1.04,rot:.38,color:'128,255,0',speed:-.74,phase:2.1},
 {r:.73,tilt:.86,rot:1.13,color:'198,102,255',speed:.48,phase:4.4}
];
let width=0,height=0,frame=0,start=0,last=0,visible=true,dirty=true,played=false;
let x=0,y=0,targetX=0,targetY=0,scroll=0,targetScroll=0,measurePending=true;
function reset(){
 cancelAnimationFrame(frame);frame=0;last=0;
 stage.classList.remove('spatial-ready');
 for(const el of panels)el.style.removeProperty('--art-shift');
 stage.style.removeProperty('--brand-scale');
}
function size(){
 const r=stage.getBoundingClientRect();
 width=r.width;height=r.height;
 if(!width||!height)return false;
 const dpr=Math.min(devicePixelRatio||1,2,Math.sqrt(1500000/(width*height)));
 canvas.width=Math.max(1,Math.round(width*dpr));canvas.height=Math.max(1,Math.round(height*dpr));
 ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0);dirty=false;return true;
}
// One projection setup per track per frame, rather than one per point.
function projector(track){
 const rad=Math.min(width*.43,height*.56)*track.r;
 const ryScale=rad*Math.cos(track.tilt),zScale=rad*Math.sin(track.tilt);
 const angle=track.rot+x*.13,cos=Math.cos(angle),sin=Math.sin(angle);
 const shift=scroll*.44,depth=Math.max(width,height)*2.5,cx=width*.5+x*8,cy=height*.5+y*7;
 return t=>{
  const a=t+shift,s=Math.sin(a),rx=Math.cos(a)*rad,ry=s*ryScale,z=s*zScale,k=1+z/depth;
  return {x:cx+(rx*cos-ry*sin)*k,y:cy+(rx*sin+ry*cos)*k,z,k};
 };
}
function draw(time){
 ctx.clearRect(0,0,width,height);
 const tau=Math.PI*2;
 for(let i=0;i<36;i++){
  const a=i*2.39996323,r=Math.sqrt((i+.5)/36),px=width*.5+Math.cos(a)*width*.46*r,py=height*.5+Math.sin(a)*height*.44*r;
  const pulse=.15+.17*(1+Math.sin(time*.7+i))/2;
  ctx.fillStyle='rgba('+ (i%3===0?'128,255,0':'198,102,255')+','+pulse+')';
  ctx.beginPath();ctx.arc(px,py,i%7===0?1.6:.85,0,tau);ctx.fill();
 }
 for(const track of tracks){
  const project=projector(track);
  ctx.beginPath();
  for(let i=0;i<=100;i++){const p=project(i/100*tau);if(i===0)ctx.moveTo(p.x,p.y);else ctx.lineTo(p.x,p.y)}
  ctx.strokeStyle='rgba('+track.color+',.28)';ctx.lineWidth=1;ctx.stroke();
  const head=time*track.speed+track.phase+scroll*.85;
  for(let i=0;i<22;i++){
   const p=project(head-i*.035*Math.sign(track.speed));
   const alpha=(1-i/22)*.86;
   ctx.fillStyle='rgba('+track.color+','+alpha+')';
   ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.5,(2.3-i*.075)*p.k),0,tau);ctx.fill();
  }
  const p=project(head);
  const glow=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,13);
  glow.addColorStop(0,'rgba('+track.color+',.55)');glow.addColorStop(1,'rgba('+track.color+',0)');
  ctx.fillStyle=glow;ctx.fillRect(p.x-13,p.y-13,26,26);
  ctx.fillStyle='#fcfaff';ctx.beginPath();ctx.arc(p.x,p.y,1.9,0,tau);ctx.fill();
 }
}
function measure(){
 const r=hero.getBoundingClientRect(),h=innerHeight||1;
 targetScroll=clamp(-r.top/Math.max(1,r.height),0,1);
 for(const panel of panels){
  const b=panel.getBoundingClientRect();
  if(b.bottom>0&&b.top<h)panel.style.setProperty('--art-shift',(clamp((h*.5-(b.top+b.height*.5))/h,-.5,.5)*16).toFixed(2)+'px');
  else panel.style.removeProperty('--art-shift');
 }
}
function tick(now){
 frame=0;if(reduced.matches||document.hidden)return;
 if(measurePending){measurePending=false;measure()}
 if(visible&&dirty&&!size())return;
 if(!start)start=now;
 const dt=last?Math.min(50,now-last):16;last=now;
 const a=1-Math.exp(-dt/105);
 x+=(targetX-x)*a;y+=(targetY-y)*a;scroll+=(targetScroll-scroll)*a;
 const intro=played?4.6:Math.min(4.6,(now-start)/1000);
 if(intro>=4.6)played=true;
 if(visible){
  draw(intro+scroll*2.2);stage.classList.add('spatial-ready');
  stage.style.setProperty('--brand-scale',(1-scroll*.055).toFixed(4));
 }
 const moving=Math.abs(targetX-x)+Math.abs(targetY-y)+Math.abs(targetScroll-scroll)>.004;
 if(visible&&(!played||moving))frame=requestAnimationFrame(tick);
}
function wake(){if(reduced.matches||document.hidden||frame)return;last=0;frame=requestAnimationFrame(tick)}
function onScroll(){if(reduced.matches)return;measurePending=true;wake()}
function onResize(){dirty=true;if(reduced.matches)return;measurePending=true;wake()}
stage.addEventListener('pointermove',ev=>{
 if(reduced.matches||ev.pointerType==='touch'||!fine.matches)return;
 const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
 targetX=clamp((ev.clientX-r.left)/r.width*2-1,-1,1);targetY=clamp((ev.clientY-r.top)/r.height*2-1,-1,1);wake();
});
function leave(){targetX=targetY=0;wake()}
stage.addEventListener('pointerleave',leave);stage.addEventListener('pointercancel',leave);
 fine.addEventListener?.('change',leave);
window.addEventListener('scroll',onScroll,{passive:true});window.addEventListener('resize',onResize,{passive:true});
if('ResizeObserver'in window)new ResizeObserver(onResize).observe(stage);
if('IntersectionObserver'in window)new IntersectionObserver(entries=>{
 visible=entries[0].isIntersecting;
 if(visible){measure();wake()}else{cancelAnimationFrame(frame);frame=0;last=0;}
},{threshold:0}).observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(frame);frame=0;last=0}else{measure();wake()}});
function preference(){if(reduced.matches)reset();else{dirty=true;measure();wake()}}
if(reduced.addEventListener)reduced.addEventListener('change',preference);else reduced.addListener(preference);
preference();
})();