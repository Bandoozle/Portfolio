(function twist(){
 'use strict'
 // The model stores sticker centres and outward normals in integer grid units.
 // CSS and the model share axes, so the finished rotation snaps without drift.
 const faces=[
  ['Red','#ff4e2d',2,1],['Yellow','#ffcb34',0,1],['Blue','#3262ff',1,-1],
  ['Orange','#ff932d',2,-1],['White','#fff7db',0,-1],['Green','#40d890',1,1]
 ];
 function make(){
  const stickers=[];
  faces.forEach(([name,color,axis,side],face)=>{
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
    const p=[0,0,0],n=[0,0,0];
    p[axis]=n[axis]=side;p[(axis+1)%3]=i;p[(axis+2)%3]=j;
    stickers.push({face,color,p,n})
   }
  });
  return stickers;
 }
 const plane=(s)=>faces.findIndex(([l,c,a,d])=>s.n[a]===d);
 const solved=stickers=>stickers.every(s=>s.face===plane(s));
 function rotate(stickers,face,dir){
  const [, ,a,d]=faces[face],u=(a+1)%3,v=(a+2)%3;
  stickers.forEach(s=>{
    if(s.p[a]!==d)return;
    for(const vector of [s.p,s.n]){
      const k=vector[u];vector[u]=-vector[v]*dir*d;vector[v]=k*dir*d;
    }
  })
 }
 const turns=['rotateZ(0deg)','rotateY(90deg)','rotateX(90deg)','rotateY(180deg)','rotateY(-90deg)','rotateX(-90deg)'];
 let model=make(),trail=[],yaw=-34,pitch=-24,started=false;
 window.labCube=function labCube(stage,{icon,reduced}){
  const $=s=>stage.querySelector(s);
  stage.innerHTML=`<div class="puzzle">
   <div class="puzzle-head"><span class="moves" role="status"></span><div class="controls">
    <button class="action shuffle">${icon('die')}Scramble</button><button class="action undo">Undo</button><button class="action reset">Reset</button>
   </div></div>
   <div class="arena" tabindex="0" aria-label="Drag the cube or use arrow keys to rotate the view. Tap a side to turn it.">
    <div class="puzzle-3d"><div class="slice"></div><div class="static"></div></div>
   </div>
   <div class="cube-controls"><div class="face-keys" role="group" aria-label="Turn a face">
    ${faces.map(([tone,c],i)=>`<button class="colour-key" aria-label="Turn ${tone.toLowerCase()} face" title="Turn ${tone.toLowerCase()} face" data-face="${i}" style="--sticker:${c}"></button>`).join('')}
   </div><button class="reverse action" aria-pressed="false">${icon('repeat')}Reverse</button></div>
   <span class="help centre">Drag to look around. Tap a face or a colour to turn it.</span>
  </div>`;
  const slice=$('.slice'),rest=$('.static'),cube=$('.puzzle-3d'),arena=$('.arena'),counter=$('.moves'),undo=$('.undo');
  let busy=false,direction=1,drag=null,animation;
  const elements=Array.from({length:54},()=>{
   const el=document.createElement('div');el.className='sticker';el.setAttribute('aria-hidden','true');return el
  });
  function layout(){
    slice.style.transform='none';
    model.forEach((s,i)=>{
     const f=plane(s),el=elements[i];
     el.style.setProperty('--sticker',s.color);el.dataset.index=String(f);
     el.style.transform=`translate3d(${s.p.map((p,k)=>`calc(var(--unit) * ${p+.5*s.n[k]})`).join(',')}) ${turns[f]}`;
     rest.append(el);
    });
    const success=started&&solved(model);
    const count=trail.length;
    counter.textContent=(success?'Solved · ':'')+count+(count===1?' move':' moves');
    counter.classList.toggle('success',success);undo.disabled=count===0;
    cube.style.transform=`rotateX(${pitch}deg) rotateY(${yaw}deg)`;
  }
  function move(f,dir,record=true){
    if(busy)return;
    if(record)trail.push([f,dir]);
    const [,,axis,side]=faces[f];
    if(!reduced.matches)model.forEach((s,i)=>{if(s.p[axis]===side)slice.append(elements[i])});
    rotate(model,f,dir);
    if(reduced.matches){layout();return}
    busy=true;
    animation=slice.animate([{transform:'rotate'+'XYZ'[axis]+'(0deg)'},{transform:`rotate${'XYZ'[axis]}(${dir*90*side}deg)`}],{duration:217,easing:'cubic-bezier(.21,.85,.31,1)',fill:'forwards'});
    animation.onfinish=()=>{animation.cancel();busy=false;layout()};
  }
  function reset(){
    if(animation)animation.cancel();
    busy=false;model=make();trail=[];started=false;pitch=-24;yaw=-34;
  }
  $('.shuffle').onclick=()=>{
    reset();let last=-1;
    for(let i=0;i<18;i++){
      let f;do{f=Math.floor(6*Math.random())}while(f===last);
      last=f;rotate(model,f,Math.random()>.5?1:-1);
    }
    started=true;layout();
  };
  undo.onclick=()=>{if(!busy&&trail.length){const [face,d]=trail.pop();move(face,-d,false)}};
  $('.reset').onclick=()=>{reset();layout()};
  $('.reverse').onclick=e=>{direction*=-1;e.currentTarget.setAttribute('aria-pressed',String(direction<0))};
  stage.querySelectorAll('[data-face]').forEach(el=>el.onclick=e=>move(Number(el.dataset.face),e.shiftKey?-direction:direction));
  const look=(dx,dy)=>{
    yaw+=dx;pitch=Math.min(87,Math.max(-87,pitch-dy));
    cube.style.transform=`rotateX(${pitch}deg) rotateY(${yaw}deg)`;
  };
  arena.onkeydown=e=>{
    const dir={ArrowLeft:[-20,0],ArrowRight:[20,0],ArrowUp:[0,20],ArrowDown:[0,-20]}[e.key];
    if(dir){e.preventDefault();look(...dir)}
  };
  arena.onpointerdown=e=>{
    if(!e.isPrimary)return;
    drag={x:e.clientX,y:e.clientY,total:0,face:e.target.closest('.sticker')?.dataset.index};
    arena.setPointerCapture(e.pointerId);
  };
  arena.onpointermove=e=>{
    if(!drag||!arena.hasPointerCapture(e.pointerId))return;
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
    drag.total+=Math.abs(dx)+Math.abs(dy);
    if(drag.total>4)look(dx*.62,dy*.62);
    drag.x=e.clientX;drag.y=e.clientY;
  };
  arena.onpointerup=e=>{
    if(drag&&drag.total<6&&drag.face!==undefined&&e.isPrimary)move(Number(drag.face),e.shiftKey?-direction:direction);
    drag=null;
  };
  arena.onlostpointercapture=()=>{drag=null};
  layout();
  return ()=>animation?.cancel();
 };
})();
