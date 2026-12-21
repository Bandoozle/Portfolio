(function instruments(){
 'use strict'
 const q=(scope)=>(selector)=>scope.querySelector(selector);
 const tau=Math.PI*2, {sin,cos}=Math;
 const panels=(labels,which)=>labels.map((text,i)=>`<button data-index="${i}" aria-pressed="${which===i}">${text}</button>`).join('');
 let model=0,color=0,speed=75;
 const modes=['Sphere','Ribbon','Bloom'];
 const palettes=[['Ivory','#fff2cd','#8eaaa9'],['Cobalt','#6ca1ff','#183eff'],['Ember','#ffbb76','#ff420c']];
 const daylight=[['Graphite','#181a29','#718092'],['Cobalt','#1235cc','#609bff'],['Ember','#c82b04','#ff9630']];
 const dots=40,cols=96;
 const makeRamp=colors=>colors.map(([,near,far])=>Array.from({length:32},(_,index)=>{
   const rgb=[1,3,5].map(i=>Math.round(parseInt(far.slice(i,i+2),16)*(31-index)/31 + parseInt(near.slice(i,i+2),16)*index/31));
   return `rgba(${rgb.join(',')},${.16+index*.027})`;
 }));
 const ramps={dark:makeRamp(palettes),light:makeRamp(daylight)};
 window.labMotion=function labMotion(stage,{icon,reduced}){
  if(window.nextMotion){
    ({model,color,speed}=window.nextMotion);window.nextMotion=null;
  }
  stage.innerHTML=`<div class="lab">
    <div class="motion-bar">
      <div class="switcher" aria-label="Shape">${panels(modes,model)}</div>
      <div class="tints" aria-label="Colour">${palettes.map(([label,near,far],i)=>`<button data-color="${i}" style="--tint:linear-gradient(135deg,${near},${far})" aria-label="${label}" title="${label}" aria-pressed="${i===color}"></button>`).join('')}</div>
    </div>
    <div class="model"><canvas tabindex="0" aria-label="Drag or use the arrow keys to turn a three-dimensional point sculpture"></canvas></div>
    <div class="motion-controls"><span class="help">Drag to spin</span>
      <button class="action freeze"></button><label class="speed">Speed<input type="range" min="15" max="220" value="${speed}" step="1"></label>
    </div>
  </div>`;
  const $=q(stage),canvas=$('canvas'),ctx=canvas.getContext('2d');
  const freeze=$('.freeze');
  let w=0,h=0,scale=1,r=1;
  let yaw=.83,pitch=-.29,t=.3,velocity=0,vert=0,pointer=null,moving=!reduced.matches,anim,last=0,pending=false,destroyed=false;
  const pts=new Float32Array(cols*dots*3);
  let blend=1,origin;
  let colorRamp;
  function recolor(){
    const theme=document.documentElement.dataset.theme;
    colorRamp=ramps[theme];
    const colors=theme==='light'?daylight:palettes;
    stage.querySelectorAll('[data-color]').forEach((button,i)=>{
      const [label,near,far]=colors[i];
      button.title=label;button.setAttribute('aria-label',label);
      button.style.setProperty('--tint','linear-gradient(135deg,'+near+','+far+')');
    });
    schedule();
  }
  document.addEventListener('desktopthemechange',recolor);
  recolor();
  function draw(now){
   if(destroyed)return;
   pending=false;
   const dt=last?Math.min(.04,(now-last)/1000):0;
   last=now;
   ctx.clearRect(0,0,w,h);
   if(!pointer&&moving){
    t+=dt*speed/74;
    yaw+=dt*(.22*speed/75+velocity);
    pitch+=dt*vert;
    velocity*=Math.exp(-dt*3.45);vert*=Math.exp(-dt*3.45);
   }
   const ct=cos(yaw),st=sin(yaw),ca=cos(pitch),sa=sin(pitch);
   if(blend<1)blend=reduced.matches?1:Math.min(1,blend+dt*1.5);
   const zeta=blend*blend*(3-2*blend);
   const palette=colorRamp[color];
   let idx=0;
   for(let row=0;row<dots;row++){
    const lat=(row+.5)/dots,phi=lat*Math.PI;
    const b=sin(phi),a=cos(phi);
    for(let c=0;c<cols;c++){
     const theta=tau*(c+row*.12)/cols,s=sin(theta),k=cos(theta);
     let x,y,z;
     if(model===0){
       const ripple=1+.052*sin(3*theta+phi*6-t*1.3)*b+.066*cos(phi*7+t)*b;
       x=b*k*ripple;y=a*ripple;z=b*s*ripple;
     }else if(model===1){
       const p=theta*1.5+t*.49,strip=(lat-.5)*1.14;
       const rad=.877+strip*cos(p)*.72;
       x=rad*k;z=rad*s;y=strip*sin(p)+.14*sin(theta*3+t*.8);
     }else{
       const rad=(1+.21*sin(theta*6+t*.5)*b)*b;
       x=rad*k;z=rad*s;y=.57*a+.29*b*cos(theta*6+t*.5)+.26*sin(3*phi+t);
     }
     if(zeta<1){
      x=origin[idx]+(x-origin[idx])*zeta;y=origin[idx+1]+(y-origin[idx+1])*zeta;z=origin[idx+2]+(z-origin[idx+2])*zeta;
     }
     pts[idx++]=x;pts[idx++]=y;pts[idx++]=z;
     const rx=ct*x-st*z,rz=st*x+ct*z,ry=ca*y-sa*rz,depth=sa*y+ca*rz;
     const size=r*4/(4-depth),u=w*.5+rx*size,v=h*.5+ry*size;
     const ix=Math.max(0,Math.min(31,Math.round(15.5+depth*15.2)));
     const radius=(.0039+ix*.00017)*size+.12*scale;
     ctx.fillStyle=palette[ix];ctx.beginPath();ctx.arc(u,v,radius,0,tau);ctx.fill();
    }
   }
   if((moving&&!pointer)||blend<1)schedule();
  }
  function schedule(){
   if(!pending&&!destroyed){pending=true;anim=requestAnimationFrame(draw)}
  }
  const watcher=new ResizeObserver(()=>{
    scale=Math.min(2,devicePixelRatio||1);w=canvas.width=Math.round(canvas.clientWidth*scale);h=canvas.height=Math.round(canvas.clientHeight*scale);
    r=Math.min(w,h)*.373;schedule();
  });
  watcher.observe(canvas);
  const update=()=>{freeze.innerHTML=icon(moving?'pause':'play-icon')+(moving?'Pause':'Play')};
  update();freeze.onclick=()=>{moving=!moving;velocity=vert=0;update();schedule()};
  $('.speed input').oninput=e=>{speed=Number(e.target.value);schedule()};
  for(let b of stage.querySelectorAll('[data-index]'))b.onclick=()=>{
    model=Number(b.dataset.index);origin=pts.slice();blend=0;
    stage.querySelectorAll('[data-index]').forEach(e=>e.setAttribute('aria-pressed',e===b));
    schedule();
  };
  for(let b of stage.querySelectorAll('[data-color]'))b.onclick=()=>{
    color=Number(b.dataset.color);
    stage.querySelectorAll('[data-color]').forEach(e=>e.setAttribute('aria-pressed',e===b));schedule();
  };
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pointer={x:e.clientX,y:e.clientY};velocity=vert=0};
  canvas.onpointermove=e=>{
   if(!pointer||!canvas.hasPointerCapture(e.pointerId))return;
   const dx=(e.clientX-pointer.x)*.011,dy=(e.clientY-pointer.y)*.011;
   yaw-=dx;pitch-=dy;velocity=Math.min(7,Math.max(-7,-dx*30));vert=Math.min(7,Math.max(-7,-dy*30));
   pointer={x:e.clientX,y:e.clientY};schedule();
  };
  canvas.onlostpointercapture=()=>{pointer=null;schedule()};
  canvas.onkeydown=e=>{
   const delta={ArrowUp:[0,.14],ArrowDown:[0,-.14],ArrowLeft:[.14,0],ArrowRight:[-.14,0]}[e.key];
   if(!delta)return;
   e.preventDefault();yaw+=delta[0];pitch+=delta[1];schedule();
  };
  schedule();
  return ()=>{destroyed=true;document.removeEventListener('desktopthemechange',recolor);cancelAnimationFrame(anim);watcher.disconnect()};
 };
 const sounds=['Bell','Keys','Bass','Hat','Snare','Kick'];
 const tones=['#e7aeff','#8698ff','#60c6ee','#f3d085','#ff9367','#fb5e42'];
 const seed=['00100001','10000100','10001010','01110101','00100010','10011000'];
 const chars=8;
 let audio,noise,volume,tempo=94;
 function startAudio(){
   if(!audio){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return false;
    audio=new Audio();
    noise=audio.createBuffer(1,audio.sampleRate*.32,audio.sampleRate);
    const signal=noise.getChannelData(0);
    for(let j=0;j<signal.length;j++)signal[j]=Math.random()*2-1;
    volume=audio.createGain();volume.gain.value=.48;
    const limiter=audio.createDynamicsCompressor();volume.connect(limiter);limiter.connect(audio.destination);
   }
   if(audio.state==='suspended')audio.resume().catch(()=>{});
   return true;
 }
 function note(row,col,time){
  const amp=audio.createGain();
  let source,duration;
  if(row===3||row===4){
   source=audio.createBufferSource();source.buffer=noise;
   const filter=audio.createBiquadFilter();
   filter.type=row===3?'highpass':'bandpass';filter.frequency.value=row===3?7200:2100;
   source.connect(filter);filter.connect(amp);duration=row===3?.067:.194;
  }else{
   source=audio.createOscillator();source.connect(amp);
   const freq=[659,783.99,587.33,523.25,659,880,493.88,587.33][col];
   source.type=row===1?'triangle':'sine';
   source.frequency.setValueAtTime([freq,freq*.5,col<4?65.41:55,0,0,147][row],time);
   if(row===5)source.frequency.exponentialRampToValueAtTime(43,time+.095);
   duration=[.63,.57,.32,0,0,.31][row];
  }
  amp.gain.setValueAtTime(0,time);
  amp.gain.linearRampToValueAtTime([.116,.125,.45,.17,.38,.73][row],time+.005);
  amp.gain.exponentialRampToValueAtTime(.0001,time+duration);
  amp.connect(volume);source.start(time);source.stop(time+duration+.01);
 }
 window.labBeats=function labBeats(stage,{icon,read,put}){
  let pattern;
  try{const raw=JSON.parse(read('beat','null'));if(Array.isArray(raw)&&raw.length===6&&raw.every(row=>/^[01]{8}$/.test(row)))pattern=raw}catch{}
  const draft=window.nextBeat,oldTempo=tempo;window.nextBeat=null;
  if(draft){pattern=draft.pattern;tempo=draft.tempo}
  pattern??=seed.slice();
  const $=q(stage);
  stage.innerHTML=`<div class="sequencer"><div class="instrument">
    <div class="transport">
      <button class="action start"></button>
      <label class="tempo"><input type="range" min="62" max="158" value="${tempo}" aria-label="Tempo"><output>${tempo} BPM</output></label>
    </div>
    <div class="pads">
     <span class="cursor"></span>${Array.from({length:chars},(_,i)=>`<span class="step">${i+1}</span>`).join('')}
    ${sounds.map((label,row)=>`<span class="voice">${label}</span>`+Array.from({length:chars},(_,col)=>`<button class="pad" data-row="${row}" data-col="${col}" style="--tone:${tones[row]}" aria-label="${label} step ${col+1}"></button>`).join('')).join('')}
    </div>
    <div class="seq-foot"><span class="help">${draft?'Prompt preview · Tap Play':'Tap the pads to build a loop.'}</span><div class="controls"><button class="action mixup">${icon('die')}Shuffle</button><button class="action clear">Clear</button><button class="action reset">Reset</button></div></div>
   </div></div>`;
  const play=$('.start'),keys=Array.from(stage.querySelectorAll('.pad')),markers=stage.querySelectorAll('.step');
  let live=false,tick,when,next=0,timers=new Set();
  function render(){
   keys.forEach(k=>k.setAttribute('aria-pressed',String(pattern[k.dataset.row][k.dataset.col]==='1')));
   if(!draft)put('beat',JSON.stringify(pattern));
  }
  function turn(i){
   markers.forEach((el,j)=>el.classList.toggle('playing-now',j===i));
   keys.forEach(k=>k.classList.toggle('hit',Number(k.dataset.col)===i));
  }
  function cycle(){
   if(!live)return;
   if(when<audio.currentTime-.16)when=audio.currentTime+.022;
   while(when<audio.currentTime+.084){
    const index=next;
    for(let i=0;i<sounds.length;i++)if(pattern[i][index]==='1')note(i,index,when);
    const id=setTimeout(()=>{timers.delete(id);if(live)turn(index)},Math.max(0,(when-audio.currentTime)*1000));
    timers.add(id);next=(index+1)%chars;when+=30/tempo;
   }
  }
  const label=()=>play.innerHTML=live?icon('pause')+'Pause':icon('play-icon')+'Play';
  function stop(){
    clearInterval(tick);timers.forEach(clearTimeout);timers.clear();
    turn(-1);live=false;label();
  }
  function onVisibility(){if(document.hidden)stop()}
  document.addEventListener('radio-start',stop);
  document.addEventListener('visibilitychange',onVisibility);
  function hit(){
    if(!startAudio()){play.textContent='Audio unavailable';return false}
    document.dispatchEvent(new Event('beat-start'));return true;
  }
  play.onclick=()=>{
    if(live){stop();return}
    if(!hit())return;
    live=true;next=0;when=audio.currentTime+.03;label();cycle();tick=setInterval(cycle,30);
  };
  keys.forEach(b=>b.onclick=()=>{
    const i=Number(b.dataset.row),j=Number(b.dataset.col),str=pattern[i],active=str[j]!=='1';
    pattern[i]=str.slice(0,j)+(active?'1':'0')+str.slice(j+1);
    if(active&&!live&&hit())note(i,j,audio.currentTime+.01);
    render();
  });
  $('.tempo input').oninput=e=>{tempo=Number(e.target.value);$('output').textContent=tempo+' BPM'};
  $('.clear').onclick=()=>{stop();pattern=pattern.map(()=>'00000000');render()};
  $('.reset').onclick=()=>{pattern=seed.slice();tempo=94;$('.tempo input').value=tempo;$('output').textContent='94 BPM';render()};
  $('.mixup').onclick=()=>{
    pattern=pattern.map((unused,row)=>Array.from({length:chars},(_,i)=>{
      if(row===4)return i%4===2?'1':'0';
      if(row===5&&i===0)return '1';
      return Math.random()<[.26,.36,.26,.65,0,.26][row]?'1':'0'
    }).join(''));render();
  };
  render();label();
  return ()=>{stop();if(draft)tempo=oldTempo;document.removeEventListener('radio-start',stop);document.removeEventListener('visibilitychange',onVisibility)};
 };
})();
