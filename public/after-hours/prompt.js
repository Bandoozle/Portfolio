(()=>{
 'use strict';
 // The controls are small moving illustrations. Each moving part has its own pivot.
 const shapes={
   knight:'<ellipse class="knight-shadow" cx="12" cy="21.5" rx="8" ry="1.55" fill="currentColor" stroke="none" opacity="0"/><path class="knight-piece" d="m5 18 1-2q7-2 6-7l-6 4-3-2 4-7 6-2-.5 2C20 5 19 13 19 18H5ZM5 18l-1 3h16l-1-3M8 7h.2"/>',
   sudoku:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9 3v18m6-18v18M3 9h18M3 15h18"/><path class="unit" fill="currentColor" d="M9 9h6v6H9z"/>',
   bricks:'<g class="row"><rect x="2" y="3" width="9" height="4" rx="1"/><rect x="13" y="3" width="9" height="4" rx="1"/><rect x="7" y="9" width="10" height="4" rx="1"/></g><circle class="little-ball" cx="6" cy="16.5" r="1.2" fill="currentColor"/><path d="M4 21h12" stroke-width="2.6"/>',
   trace:'<rect x="3" y="3" width="18" height="18" rx="3.5"/><path class="trace-line" d="M8 16V8h8v8h-3.2"/><circle class="trace-dot" cx="8" cy="16" r="1.7" fill="currentColor" stroke="none"/>',
   chat:'<g class="chat-bubble"><path d="M3 19.8 4.2 16A9 9 0 1 1 8 20L4 21.1c-.8.2-1.3-.4-1-1.3Z"/><g class="chat-dots" fill="currentColor" stroke="none"><circle cx="8" cy="11.9" r="1.25"/><circle cx="12" cy="11.9" r="1.25"/><circle cx="16" cy="11.9" r="1.25"/></g></g>',
   compose:'<path d="M20 14v3a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8a4 4 0 0 1 4-4h3"/><g class="nib"><path d="m10 14 1-4 7-7a2 2 0 0 1 3 3l-7 7zM17 4l3 3"/></g><path class="ink" d="M8 17h7"/>',
   spin:'<g class="orbit"><ellipse cx="12" cy="12" rx="5" ry="10.7" transform="rotate(42 12 12)"/><ellipse cx="12" cy="12" rx="5" ry="10.7" transform="rotate(-42 12 12)"/></g><circle cx="12" cy="12" r="1"/>',
   waves:'<g class="equalizer"><path d="M3 9v6"/><path d="M7.5 5v14"/><path d="M12 3v18"/><path d="M16.5 6v12"/><path d="M21 9v6"/></g>',
   cube:'<g class="cube-lid"><path d="m12 2 9 5-9 5-9-5z"/></g><path class="cube-mid" d="m3 12 9 5 9-5"/><path d="m3 17 9 5 9-5"/>',
   camera:'<path d="M5 6h2l1.6-2.5h6.8L17 6h2a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z"/><circle class="lens" cx="12" cy="13" r="4"/><path class="flash-dot" d="M18 9h.15"/>',
   random:'<g class="tiles">'+[3,14].flatMap(x=>[3,14].map(y=>'<rect x="'+x+'" y="'+y+'" width="7" height="7" rx="1.8"/>')).join('')+'</g>',
   recent:'<path d="M3 6a2 2 0 0 1 2-2h5l3 3h5a2 2 0 0 1 2 2v2M3 6v12"/><path class="folder-lid" d="M3 18 5 11h17l-2 8a1.5 1.5 0 0 1-1.5 1h-14A1.5 1.5 0 0 1 3 18Z"/>',
   send:'<g class="arrow-up"><path d="M12 20V4m-7 7 7-7 7 7"/></g>',
   download:'<path class="arrow-down" d="M12 3v12m-6-6 6 6 6-6"/><path d="M3 15v3q0 3 3 3h12q3 0 3-3v-3"/>',
   share:'<path class="chain-a" d="m10 13.8-.25-.3a5 5 0 0 1 .25-6.8l3.1-3a5 5 0 0 1 7.2 7l-2 2"/><path class="chain-b" d="m14 10.2.25.3a5 5 0 0 1-.25 6.8l-3.1 3a5 5 0 0 1-7.2-7l2-2"/>',
   plus:'<path class="plus" d="M12 4v16M4 12h16"/>',
   muted:'<path d="M3 9v6h4l5 4V5L7 9zM16 10l5 5m-5 0 5-5"/>',
   undo:'<path d="M9 5 3 11l6 6M4 11h9q7 0 7 7v1"/>',
   redo:'<path d="m15 5 6 6-6 6M20 11h-9q-7 0-7 7v1"/>'
 };
 const glyph=id=>'<svg class="icon kinetic" viewBox="0 0 24 24" aria-hidden="true">'+shapes[id]+'</svg>';
 Postcards.glyph=glyph;
 const emblem=`<svg class="postmark" viewBox="0 0 160 110" aria-hidden="true">
  <g class="violet-card"><rect x="21" y="19" width="98" height="68" rx="8" fill="#6840ff"/><path d="M25 62q20-27 42-10t45-6" stroke="#b9a7ff" fill="none" stroke-width="8"/></g>
  <g class="orange-card"><rect x="41" y="19" width="98" height="68" rx="8" fill="#f15720"/><circle cx="118" cy="40" r="11" fill="#ffc83a"/></g>
  <g class="blue-card"><rect x="26" y="28" width="108" height="73" rx="7" fill="#fff9ed"/><rect x="32" y="34" width="96" height="54" rx="2" fill="#506cf2"/>
   <circle cx="96" cy="56" r="13" fill="#ffca43"/>
   <path d="m32 84 33-32 19 20 8-7 36 16v7H32Z" fill="#242052"/><path d="M32 79q22 7 49-2t47 3v8H32Z" fill="#ff7341"/>
   <path d="M116 90v9m-4.5-4.5h9m-7.7-3.2 6.4 6.4m0-6.4-6.4 6.4" stroke="#f15720" stroke-width="1.7"/>
  </g></svg>`;
 function ambience(spec){
   const ac=new (window.AudioContext||window.webkitAudioContext)(),master=ac.createGain();
   const rng=Postcards.random(spec.seed),root=[110,123.47,130.81,146.83,164.81][spec.seed%5];
   const notes=spec.light==='night'||spec.weather==='rain'?[0,3,7,10,14,19,22]:[0,4,7,9,14,19,21];
   master.connect(ac.destination);master.gain.value=.001;
   const noise=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate);
   const a=noise.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=rng()*2-1;
   const bed=ac.createBufferSource(),low=ac.createBiquadFilter(),level=ac.createGain();
   const rain=spec.weather==='rain';
   low.frequency.value=rain?3600:spec.scene==='coast'?660:330;level.gain.value=rain?.12:.082;
   bed.buffer=noise;bed.loop=true;bed.connect(low).connect(level).connect(master);bed.start();
   const swell=ac.createOscillator(),pulse=ac.createGain();swell.frequency.value=.105;pulse.gain.value=.048;
   swell.connect(pulse).connect(level.gain);swell.start();
   let tick=0,next=0;
   const run=()=>{
     if(document.hidden||ac.state==='closed')return;
     const now=ac.currentTime;
     if(next<now)next=now+.015;
     while(next<now+.18){
       const osc=ac.createOscillator(),v=ac.createGain(),base=tick%4===0;
       const step=base?(tick%8===0?0:2):Math.floor(rng()*6)+1;
       osc.frequency.value=root*2**(notes[step]/12)*(base?.5:1);
       osc.connect(v).connect(master);
       v.gain.setValueAtTime(.001,next);v.gain.exponentialRampToValueAtTime(base?.22:.135,next+.085);
       v.gain.exponentialRampToValueAtTime(.0001,next+(base?4.6:3.1));osc.start(next);osc.stop(next+5);
       tick++;next+=({slow:1.16,normal:.78,fast:.46})[spec.speed];
     }
   };
   ac.resume().catch(()=>{});master.gain.setTargetAtTime(.47,ac.currentTime,.21);
   const visible=()=>{if(document.hidden)ac.suspend().catch(()=>{});else ac.resume().catch(()=>{})};
   document.addEventListener('visibilitychange',visible);
   run();const timer=setInterval(run,110);
   return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',visible);master.gain.setTargetAtTime(.0001,ac.currentTime,.036);setTimeout(()=>ac.close().catch(()=>{}),180)};
 }
 const samples=['Rain in Vancouver','Jakarta at sunset','A lake under the aurora','Neon Tokyo by train','Sunrise in Bali','A snowy forest at dawn','Gold dunes under shooting stars','A sailboat on a pink sea','Violet mist in the Alps','A quiet midnight in Paris','Blue hour in New York'];
 let last=null,recent=[],draft='';
 window.promptStudio=(stage,{icon,reduced})=>{
   const {plan,encode,decode,paint,caption,direct}=Postcards;
   const sym=k=>shapes[k]?glyph(k):icon(k);
   const tool=(cls,k,label,text='')=>'<button type="button" class="'+cls+'" title="'+label+'" aria-label="'+label+'">'+sym(k)+(text?'<span>'+text+'</span>':'')+'</button>';
   stage.innerHTML=`<div class="prompt-space">
  <div class="glow day-glow" aria-hidden="true"></div>
  <div class="glow night-glow" aria-hidden="true"></div>
    <section class="composer">
     <div class="invitation">${emblem}<h2>Where to?</h2><p>Turn a place or a feeling into a moving postcard.</p></div>
     <div class="post-view" hidden>
       <div class="card-bar">
        ${tool('new-card','plus','New postcard','New')}${tool('undo','undo','Undo')}${tool('redo','redo','Redo')}
        <span class="spacer"></span>
        ${tool('playing-card','pause','Pause animation')}${tool('ambience','muted','Play sound')}
        ${tool('save-card','download','Save as PNG','PNG')}${tool('share-card','share','Copy link','Share')}
       </div>
       <figure class="souvenir"><canvas class="scene" role="img" aria-label="Moving postcard"></canvas></figure>
     </div>
     <form class="prompt-box">
       <textarea rows="2" maxlength="400" autocomplete="off" aria-label="Postcard prompt" placeholder="A night train through Tokyo in the rain…"></textarea>
       <div class="prompt-tools">
         ${tool('randomize','random','Surprise me')}${tool('past','recent','Recent postcards')}
         <span class="model-label">On device</span>
         <button class="submit" aria-label="Create postcard" disabled>${glyph('send')}</button>
       </div>
     </form>
     <div class="sample-list"></div>
     <div class="note" role="status"></div>
    </section></div>`;
   const $=q=>stage.querySelector(q),space=$('.prompt-space'),field=$('textarea'),form=$('form'),run=$('.submit'),list=$('.sample-list'),past=$('.past'),view=$('.post-view');
   const pause=$('.playing-card'),audio=$('.ambience'),notice=$('.note');
   const cardPath='#playground/card/',incoming=location.hash.startsWith(cardPath)&&decode(location.hash.slice(cardPath.length));
   let frames=incoming?[incoming]:last?.frames||[],index=incoming?0:last?.index??-1;
   let disposed=false,rendering=false,controller,frame,stampId=0,tipTimer,art,silence,elapsed=0,was=0,playing=!reduced.matches;
   let x=0,y=0,px=0,py=0;
   let spec=frames[index];
   const label=(b,i,title)=>{b.title=title;b.setAttribute('aria-label',title);b.innerHTML=sym(i)};
   const tell=text=>{clearTimeout(tipTimer);notice.textContent=text;notice.classList.toggle('visible',Boolean(text));tipTimer=setTimeout(()=>notice.classList.remove('visible'),2300)};
   const sync=()=>{
     run.disabled=rendering||!field.value.trim();draft=field.value;
     field.readOnly=rendering;past.disabled=rendering;$('.randomize').disabled=rendering;
     form.classList.toggle('working',rendering);
     run.setAttribute('aria-busy',String(rendering));
     form.setAttribute('aria-busy',String(rendering));
   };
   const fill=text=>{field.value=text;sync();field.focus({preventScroll:true});field.setSelectionRange(text.length,text.length)};
   function suggestions(showPast=false){
     past.setAttribute('aria-expanded',String(showPast));
     list.replaceChildren();
     if(showPast&&!recent.length){list.textContent='Your postcards will appear here.';return}
     const ideas=spec?[
       spec.weather==='snow'?'Clear the sky':'Make it snow',
       spec.transit==='train'?'Switch to birds':spec.transit==='birds'?'Switch to a train':'Add a train',
       spec.sky==='stars'?'Turn to dawn':'Shooting stars'
     ]:samples.slice(0,3);
     for(const item of showPast?recent.slice(0,3):ideas){
       const b=document.createElement('button');
       b.type='button';b.textContent=showPast?caption(item):item;
       b.onclick=()=>{if(!rendering){if(showPast){frames=[item];index=0;display()}else submit(item)}};
       list.append(b);
     }
   }
   function sound(enable){
     silence?.();silence=null;
     if(enable&&spec){
       if(soundtrack.playing)soundtrack.toggle();
       try{silence=ambience(spec)}catch{tell('Audio unavailable in this browser')}
     }
     label(audio,silence?'volume':'muted',silence?'Mute sound':'Play sound');
     audio.setAttribute('aria-pressed',String(!!silence));
   }
   function stopSound(){sound(false)}
   document.addEventListener('radio-start',stopSound);
   window.addEventListener('pagehide',stopSound);
   audio.hidden=!(window.AudioContext||window.webkitAudioContext);
   audio.onclick=()=>sound(!silence);
   const raf=now=>{
     if(!art||disposed)return;
     if(was)elapsed+=Math.min(80,now-was)*.001*({slow:.52,normal:1,fast:1.78})[spec.speed];
     was=now;px+=(x-px)*.075;py+=(y-py)*.075;
     art.draw(elapsed,px,py);
     if(playing)frame=requestAnimationFrame(raf);
   };
   pause.onclick=()=>{
     playing=!playing;was=0;
     if(playing)frame=requestAnimationFrame(raf);else cancelAnimationFrame(frame);
     label(pause,playing?'pause':'play-icon',playing?'Pause animation':'Play animation');
   };
   const element=$('.souvenir');
   element.onpointermove=e=>{
     if(reduced.matches||!playing)return;
     const r=element.getBoundingClientRect();x=(e.clientX-r.left)/r.width*2-1;y=(e.clientY-r.top)/r.height*2-1;
   };
   element.onpointerleave=()=>{x=0;y=0};
   function display(){
     controller?.abort();controller=null;rendering=false;stampId++;
     const rev=stampId,keepSound=!!silence;
     cancelAnimationFrame(frame);was=elapsed=x=y=px=py=0;art=null;
     spec=frames[index];
     last=spec?{frames,index}:null;
     const path=spec?cardPath+encode(spec):'#playground/postcards';
     stage.dataset.cardHash=path;
     if(location.hash!==path)history.replaceState(history.state,'',path);
     view.hidden=!spec;space.classList.toggle('composed',!!spec);
     $('.invitation').hidden=!!spec;
     run.setAttribute('aria-label',spec?'Edit postcard':'Create postcard');
     field.placeholder=spec?'Make it purple, slow it down…':'A night train through Tokyo in the rain…';
     field.rows=spec?1:2;
     $('.undo').disabled=index<=0;$('.redo').disabled=index>=frames.length-1;
     if(spec){
       const canvas=document.createElement('canvas');canvas.className='scene';canvas.setAttribute('role','img');
       canvas.setAttribute('aria-label',caption(spec)+'. '+[spec.scene,spec.light,spec.weather,spec.transit==='none'?'':spec.transit].filter(Boolean).join(', '));
       recent=[spec,...recent.filter(s=>encode(s)!==encode(spec))].slice(0,6);
       const old=$('.scene');old.replaceWith(canvas);
       art=paint(canvas,spec);art.draw(0);
       document.fonts.load('700 50px Pen').then(()=>{if(!disposed&&rev===stampId)art.stamp()}).catch(()=>{});
       label(pause,playing?'pause':'play-icon',playing?'Pause animation':'Play animation');
       if(playing)frame=requestAnimationFrame(raf);
     }
     sound(keepSound&&spec);
     field.value='';sync();suggestions();stage.scrollTop=0;
   }
   async function submit(s){
     if(!s||rendering)return;
     rendering=true;sync();field.blur();
     const request=controller=new AbortController();
     let timer;
     const guess=await Promise.race([
       direct(s,spec,request.signal).catch(()=>({})),
       new Promise(res=>{timer=setTimeout(()=>res({}),2700)})
     ]);
     clearTimeout(timer);request.abort();
     if(disposed||controller!==request)return;
     const next=plan(s,spec,guess);
     const same=spec&&encode(spec)===encode(next);
     if(same)next.seed=plan(s+' '+spec.seed).seed;
     frames=[...frames.slice(0,index+1),next].slice(-24);index=frames.length-1;
     display();
     if(same)tell('New variation. Try a color, weather or time of day.');
   }
   form.onsubmit=e=>{e.preventDefault();submit(field.value.trim())};
   field.oninput=sync;
   field.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing&&!e.shiftKey){e.preventDefault();if(!run.disabled)form.requestSubmit()}};
   past.onclick=()=>suggestions(past.getAttribute('aria-expanded')!=='true');
   $('.randomize').onclick=()=>{
     const ideas=samples.filter(s=>s!==field.value);fill(ideas[Math.floor(Math.random()*ideas.length)]);
   };
   $('.new-card').onclick=()=>{frames=[];index=-1;display()};
   $('.undo').onclick=()=>{if(index>0){index--;display()}};
   $('.redo').onclick=()=>{if(index<frames.length-1){index++;display()}};
   $('.save-card').onclick=()=>{
     const name=caption(spec).toLowerCase().replace(/[^a-z]+/g,'-');
     $('.scene').toBlob(blob=>{
       if(!blob){tell('Could not save image');return}
       const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name+'.png';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000);
     },'image/png');
   };
   $('.share-card').onclick=async()=>{
     const link=location.href.split('#')[0]+cardPath+encode(spec);
     try{await navigator.clipboard.writeText(link);if(!disposed)tell('Postcard link copied')}
     catch{if(!disposed)window.prompt('Copy this postcard link',link)}
   };
   const saved=draft;display();if(!incoming){field.value=saved;sync()}
   if(window.LanguageModel?.availability)LanguageModel.availability().then(status=>{
     if(!disposed&&status==='available')$('.model-label').textContent='Local AI';
   }).catch(()=>{});
   return ()=>{
     disposed=true;controller?.abort();cancelAnimationFrame(frame);clearTimeout(tipTimer);
     document.removeEventListener('radio-start',stopSound);window.removeEventListener('pagehide',stopSound);
     silence?.();art=null;
   };
 };
})();
