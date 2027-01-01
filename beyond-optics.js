/* PG / Aperture: bounded WebGL optical field. SVG remains visible underneath.
   No dependencies; no perpetual animation; progressive enhancement only. */
(()=>{
'use strict';
const stage=document.querySelector('.home-page .brand-stage');
const canvas=stage?.querySelector('.bd-optics-canvas');
if(!stage||!canvas)return;
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const fine=matchMedia('(hover:hover) and (pointer:fine)');
const vertex=`
attribute vec2 a_position;
varying vec2 v_uv;
void main(){v_uv=a_position*.5+.5;gl_Position=vec4(a_position,0.,1.);}
`;
const fragment=`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v_uv;
uniform vec2 u_size;
uniform vec2 u_pointer;
uniform float u_phase;
float sdBox(vec2 p,vec2 b){
 vec2 q=abs(p)-b;
 return length(max(q,0.))+min(max(q.x,q.y),0.);
}
mat2 rot(float a){float s=sin(a),c=cos(a);return mat2(c,-s,s,c);}
void main(){
 vec2 p=(v_uv-.5)*vec2(u_size.x/u_size.y,1.);
 vec2 q=rot(-.62)*p;
 vec2 m=u_pointer*.075;
 float a=sdBox(q-vec2(-.105,.075),vec2(.24,.105));
 float b=sdBox(q-vec2(.105,-.075),vec2(.24,.105));
 float d=min(abs(a),abs(b));
 float edge=exp(-d*85.);
 float glow=exp(-d*19.);
 float radius=length(p-m);
 float halo=exp(-radius*radius*18.);
 float scan=sin((q.x+q.y*.5)*37.+u_phase*2.7)*.5+.5;
 float split=smoothstep(-.095,.095,q.x+q.y*.55);
 vec3 purple=vec3(.78,.4,1.);
 vec3 green=vec3(.50,1.,.04);
 vec3 tint=mix(purple,green,split);
 float spec=pow(max(0.,1.-length(p-m-vec2(.06,.09))*2.4),5.);
 float ring=exp(-abs(length(p*vec2(1.,1.2))-.37)*105.);
 float aperture=smoothstep(.018,.09,abs(q.y+q.x*.14));
 float alpha=(glow*.19+edge*.32*scan+halo*.08+ring*.08+spec*.12)*aperture;
 alpha*=1.-smoothstep(.40,.59,length(p));
 vec3 rgb=mix(tint,vec3(.99,.97,1.),clamp(spec*.72+edge*.15,0.,1.));
 gl_FragColor=vec4(rgb,clamp(alpha,0.,.70));
}
`;
let gl=null,program=null,buffer=null,loc=null,raf=0,visible=true,dirty=true,lost=false,unsupported=false;
let tx=0,ty=0,x=0,y=0,last=0,elapsed=0,phase=0;
const cap=(n,a,b)=>Math.max(a,Math.min(b,n));
const status=s=>{canvas.dataset.optics=s;};
function stop(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;}
function release(){
 if(gl&&!lost){if(buffer)gl.deleteBuffer(buffer);if(program)gl.deleteProgram(program);}
 program=null;buffer=null;loc=null;
}
function shader(type,source){
 const s=gl.createShader(type);
 if(!s)return null;
 gl.shaderSource(s,source);gl.compileShader(s);
 if(!gl.getShaderParameter(s,gl.COMPILE_STATUS)){gl.deleteShader(s);return null;}
 return s;
}
function init(){
 if(unsupported||lost)return false;
 try{
  gl=gl||canvas.getContext('webgl',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:false,preserveDrawingBuffer:false,powerPreference:'low-power'});
  if(!gl){unsupported=true;status('fallback');return false;}
  const vs=shader(gl.VERTEX_SHADER,vertex),fs=shader(gl.FRAGMENT_SHADER,fragment);
  if(!vs||!fs){if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);throw Error('shader');}
  program=gl.createProgram();
  if(!program){gl.deleteShader(vs);gl.deleteShader(fs);throw Error('program');}
  gl.attachShader(program,vs);gl.attachShader(program,fs);gl.linkProgram(program);
  gl.deleteShader(vs);gl.deleteShader(fs);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link');
  buffer=gl.createBuffer();if(!buffer)throw Error('buffer');
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);
  loc={position:gl.getAttribLocation(program,'a_position'),size:gl.getUniformLocation(program,'u_size'),pointer:gl.getUniformLocation(program,'u_pointer'),phase:gl.getUniformLocation(program,'u_phase')};
  if(loc.position<0||loc.size===null||loc.pointer===null||loc.phase===null)throw Error('location');
  dirty=true;return true;
 }catch(e){release();unsupported=true;status('fallback');return false;}
}
function size(){
 const r=stage.getBoundingClientRect();
 if(!r.width||!r.height)return false;
 // Cap fragment workload even at extreme device pixel ratios.
 const dpr=Math.min(devicePixelRatio||1,1.5,Math.sqrt(300000/(r.width*r.height)));
 canvas.width=Math.max(1,Math.floor(r.width*dpr));canvas.height=Math.max(1,Math.floor(r.height*dpr));
 gl.viewport(0,0,canvas.width,canvas.height);dirty=false;return true;
}
function draw(){
 gl.useProgram(program);gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
 gl.enableVertexAttribArray(loc.position);gl.vertexAttribPointer(loc.position,2,gl.FLOAT,false,0,0);
 gl.uniform2f(loc.size,canvas.width,canvas.height);
 gl.uniform2f(loc.pointer,x,y);gl.uniform1f(loc.phase,phase);
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
 status('ready');
}
function tick(now){
 raf=0;
 if(reduced.matches||document.hidden||!visible||lost||unsupported){last=0;return;}
 if(!program&&!init())return;
 if(dirty&&!size()){last=0;return;}
 const dt=last?Math.min(50,now-last):16;last=now;
 elapsed=Math.min(1750,elapsed+dt);phase=elapsed/1000;
 const k=1-Math.exp(-dt/110);x+=(tx-x)*k;y+=(ty-y)*k;
 try{draw();}catch(e){stop();release();unsupported=true;status('fallback');return;}
 if(elapsed<1750||Math.abs(tx-x)+Math.abs(ty-y)>.004)raf=requestAnimationFrame(tick);
 else last=0;
}
function wake(){if(!raf&&!reduced.matches&&!document.hidden&&visible&&!lost&&!unsupported)raf=requestAnimationFrame(tick);}
function resetPointer(){tx=ty=0;wake();}
stage.addEventListener('pointermove',ev=>{
 if(reduced.matches||!fine.matches||ev.pointerType==='touch')return;
 const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
 tx=cap((ev.clientX-r.left)/r.width*2-1,-1,1);
 ty=cap(1-(ev.clientY-r.top)/r.height*2,-1,1);wake();
},{passive:true});
stage.addEventListener('pointerleave',resetPointer);
stage.addEventListener('pointercancel',resetPointer);
fine.addEventListener?.('change',resetPointer);
function resize(){dirty=true;wake();}
window.addEventListener('resize',resize,{passive:true});
if('ResizeObserver'in window)new ResizeObserver(resize).observe(stage);
if('IntersectionObserver'in window)new IntersectionObserver(es=>{
 visible=es[0].isIntersecting;
 if(visible)wake();else stop();
},{threshold:0}).observe(stage);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();else wake();});
canvas.addEventListener('webglcontextlost',ev=>{
 ev.preventDefault();lost=true;stop();program=null;buffer=null;loc=null;status('fallback');
});
canvas.addEventListener('webglcontextrestored',()=>{
 lost=false;unsupported=false;dirty=true;wake();
});
function preference(){
 if(reduced.matches){stop();status('reduced');tx=ty=x=y=0;}
 else{dirty=true;wake();}
}
if(reduced.addEventListener)reduced.addEventListener('change',preference);else reduced.addListener(preference);
preference();
})();
