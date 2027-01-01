/* Index 17 — preserve section destinations in both locales. */
(()=>{
 'use strict';
 const links=[...document.querySelectorAll('.language-switch a[hreflang]')];
 if(!links.length)return;
 function sync(){
  let id=location.hash.slice(1);
  try{id=decodeURIComponent(id)}catch{}
  const target=id&&document.getElementById(id);
  const hash=target&&target.closest('main')?location.hash:'';
  for(const link of links)link.hash=hash;
 }
 addEventListener('hashchange',sync);
 addEventListener('popstate',sync);
 sync();
})();
