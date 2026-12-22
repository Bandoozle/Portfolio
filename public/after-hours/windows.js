(function windows(){
 'use strict';
 // On larger screens the Playground and the portfolio are windows that can sit side by side.
 // Phones keep the full-screen Playground and the full /portfolio page.
 const $=(q,scope=document)=>scope.querySelector(q);
 const root=document.documentElement,app=$('#app-window'),work=$('#work-window'),frame=$('.work-frame',work),layer=$('.launcher');
 const wide=matchMedia('(min-width:821px) and (min-height:561px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const icon=name=>`<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
 const shown=win=>!win.hidden&&!win.classList.contains('closing');
 let closing;

 function front(win){
   for(const w of [app,work])w.classList.toggle('front',w===win);
   fullscreen();
 }
 // A maximized window covers the whole screen. The system bar's controls ride along in its title bar.
 const bar=$('.system-bar'),audio=$('.audio-controls'),tray=$('.tray');
 function fullscreen(){
   const big=[work,app].filter(w=>shown(w)&&w.classList.contains('big')&&wide.matches);
   const host=big.find(w=>w.classList.contains('front'))||big[0];
   root.classList.toggle('maxed',!!host);
   if(host){
     const head=$('.win-head',host);
     if(audio.parentNode!==head){head.insertBefore(audio,$('.app-brand',head).nextSibling);head.insertBefore(tray,$('.win-buttons',head))}
   }else if(audio.parentNode!==bar){bar.prepend(audio);bar.append(tray)}
 }
 new MutationObserver(fullscreen).observe(app,{attributes:true,attributeFilter:['class','hidden']});
 new MutationObserver(fullscreen).observe(work,{attributes:true,attributeFilter:['class','hidden']});
 function sync(){
   root.classList.toggle('multi',wide.matches);
   if(shown(app))layer.inert=!wide.matches;
   if(!wide.matches)closeWork(true);
   fullscreen();
 }
 sync();
 wide.addEventListener('change',sync);

 function openWork(hash){
   clearTimeout(closing);
   if(!frame.getAttribute('src'))frame.src='/portfolio'+hash;
   else if(hash){
     try{frame.contentWindow.location.hash=hash}catch{frame.src='/portfolio'+hash}
   }
   if(!shown(work)){
     work.classList.remove('closing');work.hidden=false;
     work.style.translate=shown(app)?'36px 22px':'';
   }
   front(work);work.focus({preventScroll:true});
 }
 function closeWork(now=false){
   if(work.hidden)return;
   if(work.classList.contains('front')&&shown(app))front(app);
   if(now||reduced.matches){work.hidden=true;work.classList.remove('closing');return}
   feedback.play('close');
   work.classList.add('closing');
   closing=setTimeout(()=>{work.hidden=true;work.classList.remove('closing')},235);
 }
 window.deskWindows={raise:()=>front(app)};
 if(shown(app))front(app);

 // Portfolio links anywhere on the desktop, including Ask, open the window instead of leaving the page.
 document.addEventListener('click',e=>{
   if(!wide.matches||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
   const a=e.target.closest('a[href]');
   if(!a||a.target==='_blank')return;
   const url=new URL(a.href,location.href);
   if(url.origin!==location.origin||url.pathname.replace(/\/$/,'')!=='/portfolio')return;
   e.preventDefault();openWork(url.hash);
 },true);
 // The portfolio's own "Back to desktop" links close the window.
 addEventListener('message',e=>{
   if(e.origin===location.origin&&e.source===frame.contentWindow&&e.data?.type==='portfolio:close')closeWork();
 });
 $('.work-close',work).onclick=()=>closeWork();
 $('.work-resize',work).onclick=e=>{
   const big=work.classList.toggle('big'),b=e.currentTarget;
   b.innerHTML=icon(big?'shrink':'expand');
   b.title=big?'Restore window':'Maximize window';b.setAttribute('aria-label',b.title);
 };
 addEventListener('keydown',e=>{
   if(e.key!=='Escape'||!shown(work)||root.classList.contains('opening'))return;
   if(!work.classList.contains('front')&&shown(app))return;
   if(document.querySelector('.popover:not([hidden])'))return;
   e.stopPropagation();closeWork();
 },true);

 // Clicking into a window brings it forward. The iframe swallows its own clicks,
 // so focus moving into it is the signal for the portfolio window.
 for(const win of [app,work])win.addEventListener('pointerdown',()=>front(win),true);
 addEventListener('blur',()=>setTimeout(()=>{if(document.activeElement===frame)front(work)}));

 // Drag a window by its title bar. Keep the bar reachable below the system bar.
 const offset=win=>{
   const [x=0,y=0]=(win.style.translate||'').split(' ').map(parseFloat);
   return [x||0,y||0];
 };
 function limits(win,x,y){
   const r=win.getBoundingClientRect(),[ox,oy]=offset(win),top=$('.system-bar').getBoundingClientRect().bottom;
   const left=r.left-ox,upper=r.top-oy;
   return [
     Math.min(Math.max(x,96-r.width-left),innerWidth-96-left),
     Math.min(Math.max(y,top-upper),innerHeight-56-upper)
   ];
 }
 for(const win of [app,work]){
   const head=$('.win-head',win);
   head.addEventListener('pointerdown',e=>{
     if(!wide.matches||e.button||e.target.closest('button,a,input'))return;
     e.preventDefault();front(win);
     let [x0,y0]=offset(win),sx=e.clientX,sy=e.clientY,docked=win.classList.contains('big');
     try{head.setPointerCapture(e.pointerId)}catch{}
     win.classList.add('moving');
     const move=ev=>{
       // Pulling a maximized window restores it under the pointer, at the same spot along its title bar.
       if(docked){
         if(Math.hypot(ev.clientX-sx,ev.clientY-sy)<6)return;
         const along=sx/innerWidth,down=sy-win.getBoundingClientRect().top;
         win.style.translate='';
         $(win===app?'.resize':'.work-resize',win).click();
         const r=win.getBoundingClientRect();
         x0=ev.clientX-along*r.width-r.left;y0=ev.clientY-down-r.top;sx=ev.clientX;sy=ev.clientY;docked=false;
       }
       const [x,y]=limits(win,x0+ev.clientX-sx,y0+ev.clientY-sy);
       win.style.translate=x+'px '+y+'px';
     };
     const end=()=>{
       win.classList.remove('moving');
       head.removeEventListener('pointermove',move);head.removeEventListener('pointerup',end);head.removeEventListener('pointercancel',end);
     };
     head.addEventListener('pointermove',move);head.addEventListener('pointerup',end);head.addEventListener('pointercancel',end);
   });
   head.addEventListener('dblclick',e=>{
     if(!wide.matches||e.target.closest('button,a'))return;
     $(win===app?'.resize':'.work-resize',win).click();
   });
 }
 // Resize from any edge or corner. The opposite edge stays where it is.
 const smallest=win=>win===app?[720,560]:[420,320];
 function size(win,w,h){
   const [mw,mh]=smallest(win),top=$('.system-bar').getBoundingClientRect().bottom;
   w=Math.round(Math.min(Math.max(w,mw),innerWidth));h=Math.round(Math.min(Math.max(h,mh),innerHeight-top));
   win.style.setProperty('--w',w+'px');win.style.setProperty('--h',h+'px');win.classList.add('sized');
   return [w,h];
 }
 function place(win,left,top){
   const r=win.getBoundingClientRect(),[ox,oy]=offset(win);
   const [x,y]=limits(win,left-(r.left-ox),top-(r.top-oy));
   win.style.translate=x+'px '+y+'px';
 }
 for(const win of [app,work]){
   for(const edge of ['n','s','e','w','ne','nw','se','sw']){
     const grip=document.createElement('div');
     grip.className='grip';grip.dataset.edge=edge;grip.setAttribute('aria-hidden','true');
     win.append(grip);
     grip.addEventListener('pointerdown',e=>{
       if(!wide.matches||win.classList.contains('big')||e.button)return;
       e.preventDefault();e.stopPropagation();front(win);
       const r=win.getBoundingClientRect(),sx=e.clientX,sy=e.clientY,top=$('.system-bar').getBoundingClientRect().bottom;
       try{grip.setPointerCapture(e.pointerId)}catch{}
       win.classList.add('moving');
       const move=ev=>{
         let dx=ev.clientX-sx,dy=ev.clientY-sy;
         if(edge.includes('w'))dx=Math.max(dx,-r.left);
         if(edge.includes('e'))dx=Math.min(dx,innerWidth-r.right);
         if(edge.includes('n'))dy=Math.max(dy,top-r.top);
         if(edge.includes('s'))dy=Math.min(dy,innerHeight-r.bottom);
         const want=[r.width+(edge.includes('e')?dx:edge.includes('w')?-dx:0),r.height+(edge.includes('s')?dy:edge.includes('n')?-dy:0)];
         const [w,h]=size(win,...want);
         place(win,edge.includes('w')?r.right-w:r.left,edge.includes('n')?r.bottom-h:r.top);
       };
       const end=()=>{
         win.classList.remove('moving');
         grip.removeEventListener('pointermove',move);grip.removeEventListener('pointerup',end);grip.removeEventListener('pointercancel',end);
       };
       grip.addEventListener('pointermove',move);grip.addEventListener('pointerup',end);grip.addEventListener('pointercancel',end);
     });
   }
 }
 addEventListener('resize',()=>{
   for(const win of [app,work]){
     if(win.classList.contains('sized'))size(win,parseFloat(win.style.getPropertyValue('--w')),parseFloat(win.style.getPropertyValue('--h')));
     if(!win.style.translate)continue;
     const [x,y]=offset(win),[cx,cy]=limits(win,x,y);
     win.style.translate=cx+'px '+cy+'px';
   }
 });
})();
