/* An empty or invalid gallery never occupies a public section. */
(()=>{
 'use strict';
 const root=document.querySelector('[data-neposeda-gallery]');
 if(!root)return;
 const section=root.closest('.os-gallery-section');
 const base=new URL(root.dataset.neposedaGallery,document.baseURI);
 const captions=document.documentElement.lang==='en'?['Discover unusual activities','Save your favorites','Plan and track your trips','History and backups']:['Выбирай необычный досуг','Сохраняй любимые идеи','Планируй и отмечай','Моё: история и сохранность'];
 const update=()=>{const visible=!!root.querySelector('figure:not([hidden])');root.hidden=!visible;if(section)section.hidden=!visible};
 fetch(new URL('gallery.json',base)).then(r=>r.ok?r.json():[]).then(files=>{
  if(!Array.isArray(files))return;
  for(const name of [...new Set(files)].slice(0,4)){
   if(typeof name!=='string'||!/^gallery-0[1-4]\.webp$/.test(name))continue;
   const captionText=captions[Number(name.charAt(9))-1];
   const figure=document.createElement('figure'),a=document.createElement('a'),img=document.createElement('img'),caption=document.createElement('figcaption');
   const src=new URL(name,base).href;
   figure.hidden=true;a.href=src;img.alt=captionText;img.width=941;img.height=1672;caption.textContent=captionText;
   a.append(img);figure.append(a,caption);root.append(figure);
   img.addEventListener('load',()=>{figure.hidden=false;update()},{once:true});
   img.addEventListener('error',()=>{figure.remove();update()},{once:true});
   img.src=src;
  }
 }).catch(()=>{});
})();
