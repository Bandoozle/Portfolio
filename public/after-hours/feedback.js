// Site effects sit on their own bus. Music started by the listener is independent.
const feedback=(()=>{
 'use strict';
 const Context=window.AudioContext||window.webkitAudioContext;
 const cue=document.querySelector('#intro-score'),toggle=document.querySelector('#effects'),optIn=document.querySelector('#intro-audio');
 const key='ms-interface-sound';
 let muted=false,ctx,out,burst,last=0,session=0;
 try{muted=localStorage.getItem(key)==='quiet'}catch{}
 const label=()=>{
   toggle.hidden=!Context;
   toggle.innerHTML='<svg aria-hidden="true" class="icon"><use href="#'+(muted?'quiet':'volume')+'"/></svg>';
   toggle.title=muted?'Enable sound effects':'Mute sound effects';
   toggle.setAttribute('aria-label',toggle.title);
 };
 label();
 function unlock(){
   if(!Context||muted||document.hidden)return;
   try{
     if(!ctx){
       ctx=new Context({latencyHint:'interactive'});
       out=ctx.createGain();out.gain.value=.62;out.connect(ctx.destination);
       burst=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*.075),ctx.sampleRate);
       const lane=burst.getChannelData(0);
       for(let i=0;i<lane.length;i++)lane[i]=Math.random()*2-1;
     }
     if(ctx.state!=='running')ctx.resume().catch(()=>{});
     return ctx;
   }catch{}
 }
 function ping(hz,level,duration,delay=0,end=hz){
   const t=ctx.currentTime+delay,osc=ctx.createOscillator(),amp=ctx.createGain();
   osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(end,t+duration);
   amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(level,t+.003);
   amp.gain.exponentialRampToValueAtTime(.00005,t+duration);
   osc.connect(amp).connect(out);osc.start(t);osc.stop(t+duration+.001);
 }
 function tick(hz=1780,level=.095,delay=0){
   const t=ctx.currentTime+delay,n=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),v=ctx.createGain();
   filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=.85;
   n.buffer=burst;v.gain.setValueAtTime(level,t);v.gain.exponentialRampToValueAtTime(.00005,t+.036);
   n.connect(filter).connect(v).connect(out);n.start(t);n.stop(t+.042);
 }
 function play(id='click',value=0){
   if(muted||document.hidden||!Context||!unlock())return;
   const now=performance.now();
   if(id==='click'&&now-last<36)return;
   last=now;
   switch(id){
     case 'open':ping(440,.105,.135,0,552);ping(659,.068,.175,.044,710);break;
     case 'close':ping(526,.087,.135,0,313);tick(1450,.075);break;
     case 'shift':tick(1900,.092);ping(385,.12,.094,0,295);break;
     case 'send':ping(520,.088,.134,0,860);ping(880,.045,.12,.061);break;
     case 'tick':tick(1550,.076);ping(602,.045,.065,0,445);break;
     case 'move':tick(1500,.22);ping(320,.21,.112,0,151);ping(686,.062,.067,.004,550);break;
     case 'take':tick(950,.21);ping(235,.18,.09,0,126);tick(1500,.17,.067);ping(403,.156,.119,.065,220);break;
     case 'number':tick(1540,.094);ping([330,370,415,494,554,659,740,831,988][value-1]||395,.084,.137);break;
     case 'brick':ping([330,392,440,494,587,659,784,880][value%8]||440,.109,.16);tick(2900,.072);break;
     case 'paddle':ping(279,.162,.116,0,143);tick(1150,.086);break;
     case 'error':ping(230,.106,.22,0,151);ping(180,.06,.15,.075,130);break;
     case 'win':[440,554.37,659.26,880,987.77].forEach((f,i)=>ping(f,.102,.54,.085*i));break;
     case 'on':ping(554,.085,.15);ping(830,.075,.2,.078);break;
     default:tick();ping(515,.082,.062,0,306);break;
   }
 }
 function stop(){
   session++;optIn.hidden=true;cue.pause();
   if(cue.readyState)cue.currentTime=0;
   soundtrack.duck(false);
 }
 function intro(){
   stop();
   if(muted)return;
   const playId=session,began=performance.now();
   const blocked=()=>{
     if(playId===session&&!muted&&document.documentElement.classList.contains('opening'))optIn.hidden=false;
   };
   try {
     const playing=cue.play();
     if(playing)playing.then(()=>{
       if(playId!==session)return;
       const elapsed=(performance.now()-began)/1000;
       if(elapsed>2.9||!document.documentElement.classList.contains('opening')){stop();return}
       if(elapsed-cue.currentTime>.12&&cue.seekable.length)cue.currentTime=elapsed;
       soundtrack.duck(true);
     }).catch(blocked);
   } catch{blocked()}
 }
 cue.addEventListener('ended',()=>soundtrack.duck(false));
 function applyMute(value){
   muted=value;label();
   if(ctx)out.gain.setTargetAtTime(muted?0:.62,ctx.currentTime,.006);
   if(muted)stop();
 }
 toggle.onclick=()=>{
   applyMute(!muted);
   try{localStorage.setItem(key,muted?'quiet':'on')}catch{}
   if(!muted)play('on');
 };
 window.addEventListener('storage',e=>{if(e.key===key)applyMute(e.newValue==='quiet')});
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){stop();if(ctx?.state==='running')ctx.suspend().catch(()=>{})}
 });
 addEventListener('pagehide',stop);
 // Listen at capture time so controls which replace their own view still sound once.
 document.addEventListener('click',e=>{
   const b=e.target.closest('button,a,.print');
   if(!b||b.matches('#effects,#opener,#intro-audio,.replay-intro,.pad,[data-quiet],:disabled'))return;
   if(b.matches('.close,.back'))play('close');
   else if(b.matches('.shortcut,.resize'))play('open');
   else if(b.matches('[data-view],.theme,.print,[data-preview],.song'))play('shift');
   else if(b.matches('.submit'))play('send');
   else if(b.matches('[data-panel]'))play(b.getAttribute('aria-expanded')==='true'?'close':'open');
   else play();
 },true);
 document.addEventListener('change',e=>{if(e.target.matches('input[type=range],select'))play('tick')});
 return {intro,stop,play,unlock};
})();
