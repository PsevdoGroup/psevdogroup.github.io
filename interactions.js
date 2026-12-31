(()=>{
  'use strict';
  const header=document.querySelector('.studio-site .header');
  const nav=header?.querySelector('.site-nav');
  if(!nav || !window.matchMedia)return;
  const mobile=matchMedia('(max-width:720px)');
  const ru=document.documentElement.lang.toLowerCase().startsWith('ru');
  const button=document.createElement('button');
  button.type='button';
  button.className='nav-toggle';
  nav.id=nav.id||'studio-navigation';
  button.setAttribute('aria-controls',nav.id);
  button.innerHTML='<span class="nav-toggle-label"></span><span class="nav-toggle-icon" aria-hidden="true"></span>';
  const label=button.querySelector('.nav-toggle-label');
  nav.before(button);
  function setOpen(open,restoreFocus=false){
    const expanded=mobile.matches&&open;
    button.setAttribute('aria-expanded',String(expanded));
    label.textContent=expanded?(ru?'Закрыть меню':'Close menu'):(ru?'Меню':'Menu');
    nav.hidden=mobile.matches&&!expanded;
    if(restoreFocus)button.focus();
  }
  function sync(){
    const wasInNav=nav.contains(document.activeElement);
    const wasButton=document.activeElement===button;
    setOpen(false,mobile.matches&&wasInNav);
    if(!mobile.matches&&wasButton)(nav.querySelector('[aria-current]')||nav.querySelector('a'))?.focus();
  }
  header.classList.add('nav-enhanced');
  sync();
  if(mobile.addEventListener)mobile.addEventListener('change',sync);else mobile.addListener(sync);
  button.addEventListener('click',()=>setOpen(button.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&button.getAttribute('aria-expanded')==='true'){event.preventDefault();setOpen(false,header.contains(document.activeElement));}
  });
  document.addEventListener('pointerdown',event=>{
    if(button.getAttribute('aria-expanded')==='true'&&!header.contains(event.target))setOpen(false,nav.contains(document.activeElement));
  });
  window.addEventListener('pageshow',event=>{if(event.persisted)sync();});
})();
