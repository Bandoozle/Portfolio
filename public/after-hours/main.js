(function desktop(){
 'use strict'
 const $=(q,scope=document)=>scope.querySelector(q);
 const all=(q,scope=document)=>Array.from(scope.querySelectorAll(q));
 const root=document.documentElement,layer=$('.launcher'),app=$('.window'),stage=$('#stage'),shade=$('#shade');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const icon=(name)=>`<svg class="icon" aria-hidden="true"><use href="#${name}"/></svg>`;
 function initSymbols(parent=document){
  all('[data-icon]',parent).forEach(el=>el.innerHTML=icon(el.dataset.icon));
  all('[data-icon-text]',parent).forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.iconText)));
 }
 initSymbols();
 // A cold Back navigation should return to the desktop without replaying the intro.
 $('.shortcut.folder').addEventListener('click',event=>{
   if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey||event.defaultPrevented)return;
   if(!location.hash||location.hash==='#home')history.replaceState(history.state,'','#desktop');
 });
 const read=(key,def)=>{try{return localStorage.getItem('ms-play-'+key)??def}catch{return def}};
 const put=(key,v)=>{try{localStorage.setItem('ms-play-'+key,v)}catch{}};
 const van={timeZone:'America/Vancouver'},date=new Intl.DateTimeFormat('en-CA',{...van,weekday:'short',month:'short',day:'numeric'}),time=new Intl.DateTimeFormat('en-US',{...van,hour:'numeric',minute:'2-digit',hour12:true});
 function tick(){
  const d=new Date(),s=time.format(d);
  $('#clock').innerHTML=`<span class="date">${date.format(d).replaceAll(',','')}</span>${s}`;
  $('#clock').setAttribute('aria-label','Vancouver, '+s);
  $('#clock').dateTime=d.toISOString();
 }
 tick(); setInterval(tick,10000);
 const themeButtons=all('.theme');
 function updateThemeButtons(){
   const dark=root.dataset.theme==='dark',label=dark?'Light mode':'Dark mode';
   for(const button of themeButtons){
     button.innerHTML=icon(dark?'sun':'night')+(button.closest('.desktop-controls')?'<span>'+label+'</span>':'');
     button.setAttribute('aria-label',label);
     if(button.closest('.win-buttons'))button.title=label;
   }
 }
 updateThemeButtons();
 document.addEventListener('desktopthemechange',updateThemeButtons);
 // Only the background moves. Shortcuts and window controls remain tappable.
 function toggleTheme(event){
   const dark=root.dataset.theme!=='dark';
   desktopTheme.set(dark?'dark':'light');
   if(reduced.matches||!Element.prototype.animate)return;
   const box=event.currentTarget.getBoundingClientRect();
   for(const layer of all('.night-glow')){
     const r=layer.getBoundingClientRect();
     if(!r.width||!r.height)continue;
     const x=box.left+Math.min(21,box.width/2)-r.left,y=box.top+box.height/2-r.top;
     const radius=Math.hypot(Math.max(x,r.width-x),Math.max(y,r.height-y));
     const circle=n=>'circle('+n+'px at '+x+'px '+y+'px)';
     layer.getAnimations().forEach(animation=>animation.cancel());
     layer.animate({clipPath:[circle(dark?0:radius),circle(dark?radius:0)]},
       {duration:460,easing:'cubic-bezier(.44,.1,.19,1)'});
   }
 }
 themeButtons.forEach(button=>button.addEventListener('click',toggleTheme));
 const face=$('.smiley');
 window.addEventListener('pointermove',e=>{
   if(!app.hidden||e.pointerType==='touch'||reduced.matches||root.classList.contains('opening'))return;
   face.style.setProperty('--mx', `${(e.clientX/innerWidth-.57)*11}px`);
   face.style.setProperty('--my', `${(e.clientY/innerHeight-.46)*9}px`);
 },{passive:true});
 let menu=null,menuButton;
 function hideMenu(focus=false){
  if(!menu)return;
  menu.hidden=true;menu=null;
  all('[data-panel]').forEach(b=>b.setAttribute('aria-expanded','false'));
  if(focus&&menuButton?.isConnected) menuButton.focus({preventScroll:true});
  menuButton=null;
 }
 function showMenu(id,button){
  if(menu?.id===id){hideMenu(true);return}
  hideMenu();menu=document.getElementById(id);menuButton=button;
  button.setAttribute('aria-expanded','true');
  menu.hidden=false;
  if(id==='radio')displayRadio();
  if(button.matches(':focus-visible'))$('button,a',menu)?.focus({preventScroll:true});
 }
 document.addEventListener('pointerdown',e=>{if(menu&&!menu.contains(e.target)&&!e.target.closest('[data-panel]'))hideMenu()});
 document.addEventListener('focusin',e=>{if(menu&&!menu.contains(e.target)&&menuButton!==e.target&&!e.target.closest('[data-panel]'))hideMenu()});
 const tracks=[['base','Blue hour',74,'blue'],['noon','Window seat',86,'seat'],['rain','Midnight rain',64,'rain']];
 $('#tracks').innerHTML=tracks.map(([id,name,bpm,art])=>`<button data-song="${id}" class="song"><img src="/after-hours/assets/radio/${art}.svg" alt=""><span class="track-name">${name}<small>${bpm} BPM</small></span><span class="pick"></span></button>`).join('');
 function displayRadio(){
  const active=soundtrack.playing;
  const [,title,,art]=tracks.find(t=>t[0]===soundtrack.scene);
  $('.song-label').textContent=title;
  $('.cover').src=`/after-hours/assets/radio/${art}.svg`;
  $('.tuner-label').textContent=active?title:'Studio radio';
  all('.radio-play').forEach(b=>{
    b.innerHTML=icon(active?'pause':'play-icon');
    b.setAttribute('aria-label',(active?'Pause':'Play')+' studio radio');
  });
  all('[data-song]').forEach(b=>{
    const chosen=soundtrack.scene===b.dataset.song;
    b.setAttribute('aria-pressed',String(chosen));
    $('.pick',b).innerHTML=chosen?icon(active?'waves':'check'):'';
  });
 }
 document.addEventListener('playstate',displayRadio);
 document.addEventListener('beat-start',()=>{if(soundtrack.playing)soundtrack.toggle()});
 $('#radio-volume').oninput=e=>{soundtrack.volume=Number(e.target.value)/100};
 displayRadio();
 const sections=[
  ['desk','Ask Marco','chat','Ask'],['chess','Chess','knight','Chess'],
  ['sudoku','Sudoku','sudoku','Sudoku'],['breaker','Brick Breaker','bricks','Breaker'],['oneline','One Line','trace','Line'],['photos','Photos','camera','Photos']
 ];
 const other=new Map([['postcards','Postcards'],['motion','Motion lab'],['beats','Beat maker'],['cube','Puzzle cube']]);
 const name=id=>other.get(id)||sections.find(t=>t[0]===id)?.[1];
 const href=id=>id==='desk'?'#playground':'#playground/'+id;
 $('.sections').innerHTML=sections.map(([id,label,ico,short])=>`<a href="${href(id)}" aria-label="${label}" data-view="${id}">${Postcards.glyph(ico)}<span>${label}</span><span class="short">${short}</span></a>`).join('');
 // Let a tap play to completion even when the pointer has already left.
 // Reuse the same gesture if hover, keyboard focus and activation overlap.
 function gesture(tab){
   if(reduced.matches||!tab||tab.classList.contains('gesture'))return;
   tab.classList.add('gesture');
 }
 const animatedTabs=all('.sections a:is([data-view=desk],[data-view=chess])');
 for(const tab of animatedTabs){
   tab.addEventListener('pointerenter',event=>{if(event.pointerType!=='touch')gesture(tab)});
   tab.addEventListener('focus',()=>{if(tab.matches(':focus-visible'))gesture(tab)});
   tab.addEventListener('click',()=>gesture(tab));
   const finish=event=>{
     if(event.animationName==='knight-hop'||event.animationName==='talk')tab.classList.remove('gesture');
   };
   tab.addEventListener('animationend',finish);
   tab.addEventListener('animationcancel',finish);
 }
 let current=null,unmount=()=>{},closing;
 const photos=[
  ['3','Victoria, BC','At the BC Parliament Buildings'],['1','Tulip season','At a tulip field beneath the mountains'],
  ['5','At the marina','Looking out at the water at sunset'],['2','A day in red','In a red sweatshirt outside a shop'],['4','In the trees','At a forest lookout']
 ];
 let photo=0;
 function roll(stage){
  stage.innerHTML=`<div class="album">
    <div class="stack">${photos.map(([id,loc,alt],i)=>`<figure class="print" data-index="${i}"><img src="/after-hours/assets/photos/${id}.webp" alt="${alt}"><figcaption>${loc}</figcaption></figure>`).join('')}</div>
    <div class="strip">${photos.map(([id,loc],i)=>`<button aria-label="View photo, ${loc}" data-preview="${i}"><img src="/after-hours/assets/photos/${id}.webp" alt=""></button>`).join('')}</div>
    <div class="roll-tools"><button class="action prev">Previous</button><span class="count" aria-live="polite"></span><button class="action next">Next</button></div>
  </div>`;
  function select(index){
   photo=(index+photos.length)%photos.length;
   all('.print',stage).forEach((card,i)=>{
    const pos=(i-photo+photos.length)%photos.length;
    card.dataset.pos=String(pos);
    card.setAttribute('aria-hidden',String(pos!==0));
    card.onclick=()=>select(photo+1);
   });
   $('.count',stage).textContent=`${photo+1} / ${photos.length}`;
   all('[data-preview]',stage).forEach((el,i)=>{
    el.setAttribute('aria-pressed',String(i===photo));
    el.onclick=()=>select(i);
   });
  }
  select(photo);
  $('.prev',stage).onclick=()=>select(photo-1);
  $('.next',stage).onclick=()=>select(photo+1);
  const handle=e=>{
    if(menu)return;
    if(e.key==='ArrowLeft')select(photo-1);
    if(e.key==='ArrowRight')select(photo+1);
  };
  window.addEventListener('keydown',handle);
  const pile=$('.stack',stage);
  let start=0;
  pile.addEventListener('touchstart',e=>{start=e.touches[0].clientX},{passive:true});
  pile.addEventListener('touchend',e=>{
   const d=e.changedTouches[0].clientX-start;
   if(Math.abs(d)>38){e.preventDefault();select(photo+(d<0?1:-1))}
  },{passive:false});
  return ()=>window.removeEventListener('keydown',handle);
 }
 // One photo library, with its own scroll area for the postcard editor.
 function gallery(id,options){
  const tabs=[['photos','Camera roll','camera'],['postcards','Postcards','compose']];
  const nav=tabs.map(([key,label,ico])=>
    '<a href="'+href(key)+'" data-view="'+key+'" '+(id===key?'aria-current="page"':'')+'>'+Postcards.glyph(ico)+label+'</a>'
  ).join('');
  stage.innerHTML='<nav class="photo-switch" aria-label="Photos">'+nav+'</nav><div class="photo-body"></div>';
  const mount=id==='photos'?roll:window.promptStudio;
  return mount($('.photo-body',stage),options);
 }
 function visit(id){
  clearTimeout(closing);
  if(!name(id))id='desk';
  const first=app.hidden||app.classList.contains('closing');
  if(!first&&current===id&&(id!=='postcards'||location.hash===$('.photo-body',stage)?.dataset.cardHash))return;
  hideMenu();unmount();app.classList.remove('closing');
  layer.inert=!root.classList.contains('multi');root.classList.add('inside');shade.hidden=false;app.hidden=false;
  window.deskWindows?.raise();
  current=stage.dataset.view=id;document.title=`${name(id)} | Marco’s Playground`;
  $('.window-name').textContent=name(id);
  all('.sections a').forEach(a=>{if(a.dataset.view===(id==='postcards'?'photos':id))a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')});
  gesture(animatedTabs.find(tab=>tab.dataset.view===id));
  stage.replaceChildren();stage.scrollTop=0;
  const options={icon,reduced,read,put};
  const mount={desk:window.askMarco,chess:window.chessGame,sudoku:window.sudokuGame,breaker:window.breakerGame,oneline:window.oneLineGame,motion:window.labMotion,beats:window.labBeats,cube:window.labCube}[id];
  unmount=mount?mount(stage,options):gallery(id,options);
  if(first)app.focus({preventScroll:true});
  else if(!app.contains(document.activeElement))stage.focus({preventScroll:true});
 }
 function restore(){
   if(app.hidden||app.classList.contains('closing'))return;
   hideMenu();unmount();unmount=()=>{};
   current=null;root.classList.remove('inside');layer.inert=false;
   document.title='Marco Suteja | Desktop';
   $('.playground').focus({preventScroll:true});
   if(!reduced.matches)app.classList.add('closing');
   closing=setTimeout(()=>{
     app.hidden=true;app.classList.remove('closing');shade.hidden=true;stage.replaceChildren();
   },reduced.matches?0:235);
 }
 function route(){
   const [top,id]=location.hash.slice(1).split('/');
   if(top==='playground')visit(id==='card'?'postcards':id);
   else restore();
 }
 function close(){
   if(!current)return;
   if(history.state?.fromDesktop)history.back();
   else{history.replaceState(null,'','#desktop');restore()}
 }
 function open(id){
   if(!current)history.pushState({fromDesktop:true},'',href(id));
   else history.replaceState(history.state,'',href(id));
   visit(id);
 }
 addEventListener('popstate',route);
 addEventListener('hashchange',route);
 document.addEventListener('click',e=>{
   const b=e.target.closest('button,a');if(!b)return;
   const {panel,song,view}=b.dataset;
   if(panel){showMenu(panel,b);return}
   if(song||b.classList.contains('radio-play')){
    const before=soundtrack.scene;
    if(song)soundtrack.change(song);
    if(!song||!soundtrack.playing||song===before){
      if(!soundtrack.playing)document.dispatchEvent(new Event('radio-start'));
      soundtrack.toggle();
    }
    return;
   }
   if(view||b.classList.contains('playground')){
    if(e.ctrlKey||e.metaKey||e.shiftKey)return;
    e.preventDefault(); open(view||'desk');
   }else if(b.matches('.back,.close'))close();
   else if(b.matches('.resize')){
    const big=app.classList.toggle('big');
    b.innerHTML=icon(big?'shrink':'expand');
    b.title=big?'Restore window':'Maximize window';b.setAttribute('aria-label',b.title);
   }
 });
 document.addEventListener('keydown',e=>{
  if(root.classList.contains('opening')||$('dialog[open]',stage))return;
  if(e.key==='Escape'){
    if(menu)hideMenu(true);
    else if(current)close();
  }
  if(!current&&!menu&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
   e.preventDefault();$(e.key==='ArrowLeft'?'.folder':'.playground').focus();
  }
 });
 route();
})();
