(()=> {
  'use strict';
  const list=document.querySelector('[data-catalog-tabs]');
  if(!list)return;
  const tabs=Array.from(list.querySelectorAll('[data-catalog-tab]'));
  const panels=tabs.map(t=>document.getElementById(t.dataset.catalogTab));
  if(tabs.length<2||panels.some(p=>!p))return;
  list.setAttribute('role','tablist');
  tabs.forEach((tab,i)=>{
    tab.setAttribute('role','tab');
    tab.setAttribute('aria-controls',panels[i].id);
    panels[i].setAttribute('role','tabpanel');
    panels[i].setAttribute('aria-labelledby',tab.id);
    panels[i].tabIndex=0;
  });
  const fromHash=()=>{
    let id=location.hash.slice(1);
    try{id=decodeURIComponent(id)}catch{}
    const target=document.getElementById(id);
    return Math.max(0,panels.findIndex(p=>p===target||p.contains(target)));
  };
  let selected=-1;
  function select(index){
    if(index===selected)return;
    const animate=selected>=0;
    tabs.forEach((tab,i)=>{
      const active=i===index;
      tab.setAttribute('aria-selected',String(active));
      tab.tabIndex=active?0:-1;
      panels[i].removeAttribute('data-tab-enter');
      panels[i].hidden=!active;
      if(active&&animate)panels[i].setAttribute('data-tab-enter','');
    });
    selected=index;
  }
  function activate(index,focus){
    select(index);
    const hash='#'+panels[index].id;
    if(location.hash!==hash)history.pushState(null,'',hash);
    if(focus)tabs[index].focus();
  }
  tabs.forEach((tab,i)=>{
    tab.addEventListener('click',event=>{
      if(event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();
      activate(i,false);
    });
    tab.addEventListener('keydown',event=>{
      const next=event.key==='ArrowRight'?(i+1)%tabs.length:event.key==='ArrowLeft'?(i+tabs.length-1)%tabs.length:event.key==='Home'?0:event.key==='End'?tabs.length-1:-1;
      if(next>=0){event.preventDefault();activate(next,true);}
      else if(event.key===' '){event.preventDefault();activate(i,true);}
    });
  });
  function sync(){select(fromHash());}
  window.addEventListener('hashchange',sync);
  window.addEventListener('popstate',sync);
  document.querySelectorAll('.language-switch a[hreflang]').forEach(a=>a.addEventListener('click',()=>{
    a.hash=location.hash||'#published';
  }));
  sync();
  const target=document.getElementById(location.hash.slice(1));
  if(target&&panels.some(p=>p!==target&&p.contains(target)))requestAnimationFrame(()=>target.scrollIntoView({block:'start'}));
})();
