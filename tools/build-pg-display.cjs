// Reproducible original PG display font. Run: node tools/build-pg-display.cjs
function buildFont(){
 // Each glyph is a set of centerline strokes on a 6 x 8 grid, with a shared bevel.
 const forms={
 A:"0,0 0,5 1,7 4,7 5,5 5,0;0,3 5,3",B:"0,0 0,7 4,7 5,6 5,5 4,4 0,4;4,4 5,3 5,1 4,0 0,0",C:"5,7 1,7 0,6 0,1 1,0 5,0",D:"0,0 0,7 3,7 5,5 5,2 3,0 0,0",E:"5,7 0,7 0,0 5,0;0,4 4,4",F:"5,7 0,7 0,0;0,4 4,4",G:"5,7 1,7 0,6 0,1 1,0 5,0 5,3 3,3",H:"0,0 0,7;5,0 5,7;0,4 5,4",I:"1,7 4,7;2.5,7 2.5,0;1,0 4,0",J:"5,7 5,1 4,0 1,0 0,1 0,2",K:"0,0 0,7;5,7 0,3;2,4.6 5,0",L:"0,7 0,0 5,0",M:"0,0 0,7 2.5,3 5,7 5,0",N:"0,0 0,7 5,0 5,7",O:"1,7 4,7 5,6 5,1 4,0 1,0 0,1 0,6 1,7",P:"0,0 0,7 4,7 5,6 5,5 4,4 0,4",Q:"1,7 4,7 5,6 5,1 4,0 1,0 0,1 0,6 1,7;3,2 5.4,-.4",R:"0,0 0,7 4,7 5,6 5,5 4,4 0,4;2.8,4 5,0",S:"5,7 1,7 0,6 0,5 1,4 4,3 5,2 5,1 4,0 0,0",T:"0,7 5,7;2.5,7 2.5,0",U:"0,7 0,1 1,0 4,0 5,1 5,7",V:"0,7 2.5,0 5,7",W:"0,7 1,0 2.5,4 4,0 5,7",X:"0,7 5,0;5,7 0,0",Y:"0,7 2.5,3.8 5,7;2.5,3.8 2.5,0",Z:"0,7 5,7 0,0 5,0",
 "Б":"5,7 0,7 0,0 4,0 5,1 5,3 4,4 0,4","Г":"0,0 0,7 5,7","Д":"0,-1 0,0 5,0 5,-1;0.7,0 1.6,7 4.3,7 4.3,0","Ж":"2.5,7 2.5,0;0,7 2.5,3.5 0,0;5,7 2.5,3.5 5,0","З":"0,7 4,7 5,6 5,5 4,4 2,4;4,4 5,3 5,1 4,0 0,0","И":"0,7 0,0 5,7 5,0","Й":"0,7 0,0 5,7 5,0;1.4,8.5 2,8 3,8 3.6,8.5","Л":"0,0 1.5,7 5,7 5,0","П":"0,0 0,7 5,7 5,0","У":"0,7 2.5,3 5,7;2.5,3 1,0 0,0","Ф":"2.5,7.5 2.5,-.5;2.5,6 1,6 0,5 0,2 1,1 4,1 5,2 5,5 4,6 2.5,6","Ц":"0,7 0,0 5,0 5,7;5,0 5.6,0 5.6,-1","Ч":"0,7 0,4 1,3 5,3;5,7 5,0","Ш":"0,7 0,0 5,0 5,7;2.5,7 2.5,0","Щ":"0,7 0,0 5,0 5,7;2.5,7 2.5,0;5,0 5.6,0 5.6,-1","Ъ":"0,7 1.5,7 1.5,0 4.2,0 5,1 5,3 4.2,4 1.5,4","Ы":"0,7 0,0 2.2,0 3,1 3,3 2.2,4 0,4;5,7 5,0","Ь":"0,7 0,0 4,0 5,1 5,3 4,4 0,4","Э":"0,7 4,7 5,6 5,1 4,0 0,0;2,4 5,4","Ю":"0,7 0,0;0,3.5 2,3.5;2,6 3,7 4,7 5,6 5,1 4,0 3,0 2,1 2,6","Я":"5,0 5,7 1,7 0,6 0,5 1,4 5,4;2.2,4 0,0",
 "0":"1,7 4,7 5,6 5,1 4,0 1,0 0,1 0,6 1,7;1,1 4,6","1":"1,5.5 2.5,7 2.5,0;1,0 4,0","2":"0,6 1,7 4,7 5,6 5,5 0,1 0,0 5,0","3":"0,7 4,7 5,6 5,5 4,4 2,4;4,4 5,3 5,1 4,0 0,0","4":"0,7 0,3 5,3;4,7 4,0","5":"5,7 0,7 0,4 4,4 5,3 5,1 4,0 0,0","6":"5,7 1,7 0,6 0,1 1,0 4,0 5,1 5,3 4,4 0,4","7":"0,7 5,7 2,0","8":"1,7 4,7 5,6 5,5 4,4 1,4 0,5 0,6 1,7;1,4 0,3 0,1 1,0 4,0 5,1 5,3 4,4","9":"5,3 1,3 0,4 0,6 1,7 4,7 5,6 5,1 4,0 0,0",
 "/":"0,0 5,7","-":"1,3 4,3",".":"2.5,0 2.6,0",":":"2.5,1 2.6,1;2.5,5 2.6,5","·":"2.5,3.5 2.6,3.5"
 };
 for(const [a,b] of Object.entries({"А":"A","В":"B","Е":"E","К":"K","М":"M","Н":"H","О":"O","Р":"P","С":"C","Т":"T","Х":"X"}))forms[a]=forms[b];
 forms["Ё"]=forms.E+";1,8.3 1.1,8.3;4,8.3 4.1,8.3";
 const chars=Object.keys(forms).concat(" ").sort((a,b)=>a.charCodeAt(0)-b.charCodeAt(0));
 const bytes=(...n)=>Uint8Array.from(n.map(x=>x&255));
 const u16=n=>bytes(n>>8,n),u32=n=>bytes(n>>>24,n>>>16,n>>>8,n);
 const join=(...arr)=>{const a=new Uint8Array(arr.reduce((n,x)=>n+x.length,0));let p=0;for(const x of arr){a.set(x,p);p+=x.length}return a};
 const txt=s=>bytes(...[...s].map(c=>c.charCodeAt(0)));
 const zero=n=>new Uint8Array(n),pad=a=>join(a,zero((4-a.length%4)%4));
 const sum=a=>{a=pad(a);let n=0;for(let i=0;i<a.length;i+=4)n=(n+((a[i]<<24)|(a[i+1]<<16)|(a[i+2]<<8)|a[i+3]))>>>0;return n};
 function glyph(form){
  if(!form)return {data:zero(10),n:0,c:0,b:[0,0,0,0]};
  const contours=[];
  // Chamfered, clockwise strokes. Overlapping contours share winding direction.
  for(const stroke of form.split(";")){
   const p=stroke.trim().split(" ").map(v=>v.split(",").map(Number));
   for(let i=1;i<p.length;i++){
    const [x,y]=p[i-1],[X,Y]=p[i],dx=X-x,dy=Y-y,l=Math.hypot(dx,dy);
    if(!l)continue;
    const a=dx/l,b=dy/l,r=.46,e=.23;
    const point=(along,across,atEnd)=>[Math.round(100*((atEnd?X:x)+a*along-b*across)+62),Math.round(100*((atEnd?Y:y)+b*along+a*across)+46)];
    contours.push([point(-e,r,false),point(0,r,false),point(0,r,true),point(e,r/2,true),point(e,-r/2,true),point(0,-r,true),point(0,-r,false),point(-e,-r/2,false)]);
   }
  }
  const p=contours.flat(),xs=p.map(x=>x[0]),ys=p.map(x=>x[1]),b=[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)];
  let n=0;const end=contours.map(c=>u16((n+=c.length)-1));
  let prev=0;const dx=xs.map(x=>{const d=x-prev;prev=x;return u16(d)});prev=0;const dy=ys.map(x=>{const d=x-prev;prev=x;return u16(d)});
  return {data:pad(join(u16(contours.length),...b.map(u16),...end,u16(0),bytes(...p.map(()=>1)),...dx,...dy)),n:p.length,c:contours.length,b};
 }
 const gs=[glyph(""),...chars.map(c=>glyph(forms[c]))],n=gs.length;
 let pos=0;const offsets=gs.map(g=>{const p=pos;pos+=g.data.length;return u32(p)});offsets.push(u32(pos));
 const glyphData=join(...gs.map(g=>g.data));
 const widths=gs.map((g,i)=>i===0?620:chars[i-1]===" "?340:Math.max(620,g.b[2]+65));
 const hmtx=join(...gs.map((g,i)=>join(u16(widths[i]),u16(g.b[0]))));
 const head=join(u32(0x00010000),u32(0x00010000),u32(0),u32(0x5f0f3cf5),u16(3),u16(1000),zero(16),u16(0),u16(-110),u16(680),u16(950),u16(0),u16(8),u16(2),u16(1),u16(0));
 const hhea=join(u32(0x10000),u16(1000),u16(-200),u16(0),u16(Math.max(...widths)),u16(0),u16(0),u16(680),u16(1),u16(0),u16(0),zero(8),u16(0),u16(n));
 const maxp=join(u32(0x10000),u16(n),u16(Math.max(...gs.map(g=>g.n))),u16(Math.max(...gs.map(g=>g.c))),u16(0),u16(0),u16(1),zero(14));
 const segments=chars.map((c,i)=>[c.charCodeAt(0),i+1]);segments.push([65535,0]);
 const seg=segments.length,pow=2**Math.floor(Math.log2(seg));
 const sub=join(u16(4),u16(16+seg*8),u16(0),u16(seg*2),u16(pow*2),u16(Math.log2(pow)),u16(seg*2-pow*2),...segments.map(a=>u16(a[0])),u16(0),...segments.map(a=>u16(a[0])),...segments.map(a=>u16(a[1]-a[0])),zero(seg*2));
 const cmap=join(u16(0),u16(1),u16(3),u16(1),u32(12),sub);
 const names=[[0,"Original PsevdoGroup display lettering. Concept 07."],[1,"PG Aperture Display"],[2,"Regular"],[3,"PsevdoGroup:PG-Aperture-Display:1.0"],[4,"PG Aperture Display"],[5,"Version 1.000"],[6,"PG-Aperture-Display"]];
 let no=0;const strs=names.map(([id,s])=>join(...[...s].map(c=>u16(c.charCodeAt(0)))));
 const name=join(u16(0),u16(names.length),u16(6+12*names.length),...names.map(([id],i)=>{const p=no;no+=strs[i].length;return join(u16(3),u16(1),u16(0x409),u16(id),u16(strs[i].length),u16(p))}),...strs);
 const os2=join(u16(0),u16(620),u16(500),u16(5),u16(0),u16(650),u16(650),u16(0),u16(75),u16(650),u16(650),u16(0),u16(350),u16(55),u16(280),u16(0),zero(10),u32(0x201),zero(12),txt("PGRP"),u16(0x40),u16(32),u16(0x451),u16(1000),u16(-200),u16(0),u16(1000),u16(200));
 const post=join(u32(0x30000),u32(0),u16(-80),u16(45),zero(20));
 const tables={"OS/2":os2,cmap,glyf:glyphData,head,hhea,hmtx,loca:join(...offsets),maxp,name,post};
 const tags=Object.keys(tables).sort(),k=tags.length,p=2**Math.floor(Math.log2(k));let at=12+16*k,headOffset=0;
 const rec=tags.map(tag=>{const a=tables[tag];if(tag==="head")headOffset=at;const r=join(txt(tag),u32(sum(a)),u32(at),u32(a.length));at+=pad(a).length;return r});
 const font=join(u32(0x10000),u16(k),u16(p*16),u16(Math.log2(p)),u16(k*16-p*16),...rec,...tags.map(t=>pad(tables[t])));
 font.set(u32((0xb1b0afba-sum(font))>>>0),headOffset+8);
 return {font,glyphCount:n,chars:chars.join("")};
}
const fs=require('node:fs');const path=require('node:path');const out=path.resolve(__dirname,'../assets/pg-aperture-display.ttf');fs.mkdirSync(path.dirname(out),{recursive:true});const result=buildFont();fs.writeFileSync(out,result.font);console.log(result.glyphCount+' glyphs, '+result.font.length+' bytes');
