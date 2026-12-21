(()=>{
 'use strict';
 // The playfield uses a fixed width and a variable depth, so the same
 // physics and brick layouts fit the tall phone and wide desktop courts.
 const W=640,R=8,cols=10;
 const levels=[
   ['1111111111','1111111111','1111111111','1111111111','1111111111'],
   ['1100110011','1111111111','0111111110','0011111100','0111111110','1100000011'],
   ['0011001100','0111111110','1111111111','1111111111','0111111110','0011111100','0001111000','0000110000'],
   ['1111111111','1000000001','1011111101','1011001101','1011111101','1000000001','1111111111'],
   ['1110110111','1010110101','1111111111','0111001110','0011111100','0110110110','1100110011','1001001001']
 ];
 const palette=['#6d49ed','#455dea','#259bce','#1fba91','#f8b527','#ff783c','#ee476b','#bd4fcd'];
 const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
 function blockMap(level,H){
   const gap=6,h=clamp(H*.049,12,34),w=(W-40-(cols-1)*gap)/cols;
   const set=[];
   levels[level].forEach((line,y)=>[...line].forEach((k,x)=>{
     if(k==='1')set.push({x:20+x*(w+gap),y:H*.062+y*(h+gap),w,h,color:palette[(y+level)%palette.length]});
   }));
   return set;
 }
 // Closest point on the rectangle gives a diagonal normal at a corner.
 function bounce(ball,rect){
   const dx=ball.x-clamp(ball.x,rect.x,rect.x+rect.w),dy=ball.y-clamp(ball.y,rect.y,rect.y+rect.h);
   const len=Math.hypot(dx,dy);
   if(len>=R||!len)return false;
   const nx=dx/len,ny=dy/len,dot=ball.dx*nx+ball.dy*ny;
   if(dot>=0)return false;
   ball.dx-=2*dot*nx;ball.dy-=2*dot*ny;
   ball.x+=nx*(R-len+.01);ball.y+=ny*(R-len+.01);
   return true;
 }
 let savedRound=null;
 window.breakerGame=(stage,{read,put,reduced,icon})=>{
   stage.innerHTML='<section class="arcade"><div class="cabinet">'+
    '<div class="arcade-stats"><h2>Brick Breaker</h2><div class="scoreboard"><span>Score <b class="points">0</b></span><span>Best <b class="record">0</b></span></div></div>'+
    '<div class="court"><canvas tabindex="0" aria-label="Brick Breaker. Move the paddle with your pointer or arrow keys. Space starts or pauses the game."></canvas>'+
      '<div class="serve"><h3 role="status"></h3><button class="serve-action" data-quiet></button></div>'+
    '</div>'+
    '<div class="action-line"><div class="lives"></div><span class="level"></span><button class="arcade-pause" disabled>'+icon('pause')+'Pause</button></div>'+
   '</div></section>';
   const $=q=>stage.querySelector(q),court=$('.court'),canvas=$('canvas'),ctx=canvas.getContext('2d'),panel=$('.serve'),button=$('.serve-action'),pause=$('.arcade-pause');
   let H=560,scale=1,score=0,lives=3,stageNo=0,mode='ready',frame,clock=0,balls=[],bricks=[],particles=[],left=false,right=false;
   let best=Number(read('brick-record','0'))||0;
   const pad={x:320,width:123,y:0},ball={x:320,y:0,dx:0,dy:0};
   let dark;
   const speed=()=>clamp(418*(H/535)**.65,340,590)+stageNo*36;
   function scoreText(){
     if(score>best){best=score;put('brick-record',best)}
     $('.record').textContent=best;$('.points').textContent=score;
     $('.level').textContent='Level '+(stageNo+1)+' / '+levels.length;
     $('.lives').setAttribute('aria-label',lives+' lives left');
     $('.lives').innerHTML=[0,1,2].map(i=>'<svg class="'+(i>=lives?'gone':'')+'" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21 3 12C-3 4 7-1 12 6c5-7 15-2 9 6Z"/></svg>').join('');
   }
   function show(value){
     mode=value;scoreText();
     const text={
       ready:['Move with your mouse, touch or arrow keys.','Start game'],
       next:['Level '+(stageNo+1),'Play next level'],
       lost:['Ball lost','Serve again'],
       paused:['Paused','Resume'],
       over:['Game over · '+score+' points','Play again'],
       won:['All five levels cleared!','Play again']
     }[mode];
     const running=mode==='play';
     panel.hidden=running;pause.disabled=!running&&mode!=='paused';
     pause.innerHTML=mode==='paused'?icon('repeat')+'Restart':icon('pause')+'Pause';
     if(text){
       $('h3').textContent=text[0];button.innerHTML=icon('play-icon')+text[1];
     }
     cancelAnimationFrame(frame);clock=0;
     draw();
     if(running)frame=requestAnimationFrame(loop);
   }
   function dock(){
     pad.width=125-stageNo*6;pad.x=W/2;pad.y=H-43;
     ball.x=pad.x;ball.y=pad.y-10;balls=[];particles=[];
   }
   function createLevel(){bricks=blockMap(stageNo,H);dock()}
   function start(){
     if(mode==='play')return;
     feedback.unlock();
     if(mode==='over'||mode==='won'){score=0;stageNo=0;lives=3;createLevel()}
     if(mode!=='paused'){
       const k=(Math.random()<.5?-1:1)*(.31+Math.random()*.2);
       ball.dx=speed()*k;ball.dy=-speed()*Math.sqrt(1-k*k);
       feedback.play('paddle');
     }
     left=right=false;
     show('play');canvas.focus({preventScroll:true});
   }
   function stop(){left=right=false;if(mode==='play')show('paused')}
   function toggle(){if(mode==='play')stop();else start()}
   function move(x){pad.x=clamp(x,pad.width/2+3,W-pad.width/2-3)}
   function bump(x,y,color,count){
     if(reduced.matches)return;
     for(let i=0;i<count;i++){
       const a=Math.random()*Math.PI*2,v=45+Math.random()*110;
       particles.push({x,y,dx:Math.cos(a)*v,dy:Math.sin(a)*v-50,color,t:.24+Math.random()*.19});
     }
   }
   function update(dt){
     if(left||right)move(pad.x+dt*(Number(right)-Number(left))*760);
     const b=ball;
     b.x+=b.dx*dt;b.y+=b.dy*dt;
     if(b.x<R||b.x>W-R){
       b.x=clamp(b.x,R,W-R);b.dx*=-1;feedback.play('tick');
     }
     if(b.y<R){b.y=R;b.dy=Math.abs(b.dy);feedback.play('tick')}
     if(b.dy>0&&b.y>=pad.y-R&&b.y<pad.y+11&&Math.abs(b.x-pad.x)<pad.width/2+R*.72){
       const offset=clamp((b.x-pad.x)/(pad.width/2),-1,1),angle=offset*1.12;
       b.y=pad.y-R;b.dx=Math.sin(angle)*speed();b.dy=-Math.cos(angle)*speed();
       if(Math.abs(b.dx)<38)b.dx=b.dx<0?-38:38;
       feedback.play('paddle');bump(b.x,b.y,dark?'#d9ddff':'#726ed3',5);
     }
     if(b.y>H+R){
       lives--;feedback.play('error');dock();show(lives?'lost':'over');return;
     }
     for(const brick of bricks){
       if(brick.dead||!bounce(b,brick))continue;
       brick.dead=true;score+=10+stageNo*5;scoreText();bump(b.x,b.y,brick.color,11);
       // Keep shallow hits from becoming an endless horizontal rally.
       if(Math.abs(b.dy)<speed()*.29){
         b.dy=(b.dy<0?-1:1)*speed()*.29;b.dx=Math.sign(b.dx)*speed()*Math.sqrt(1-.29**2);
       }
       feedback.play('brick',Math.floor(score/10));
       if(bricks.every(r=>r.dead)){
         feedback.play('win');
         if(stageNo===levels.length-1)show('won');
         else{stageNo++;createLevel();show('next')}
       }
       break;
     }
     for(const p of particles){p.x+=p.dx*dt;p.y+=p.dy*dt;p.dy+=dt*340;p.t-=dt}
     particles=particles.filter(p=>p.t>0);
   }
   function loop(t){
     if(mode!=='play')return;
     let dt=clock?Math.min(.04,(t-clock)/1000):0;clock=t;
     while(dt>0&&mode==='play'){const step=Math.min(dt,1/180);update(step);dt-=step}
     if(mode!=='play')return;
     if(!reduced.matches&&(!balls.length||t-balls.at(-1).time>10)){
       balls.push({x:ball.x,y:ball.y,time:t});if(balls.length>8)balls.shift();
     }
     draw();frame=requestAnimationFrame(loop);
   }
   function rect(x,y,w,h,r,color){
     ctx.fillStyle=color;ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fill();
   }
   function circle(x,y,r,color){
     ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
   }
   function draw(){
     ctx.setTransform(scale,0,0,scale,0,0);ctx.clearRect(0,0,W,H);
     const tone=dark?'#f5f3ff':'#202030';
     for(const b of bricks){
       if(b.dead)continue;
       rect(b.x,b.y,b.w,b.h,Math.min(7,b.h*.32),b.color);
       rect(b.x+5,b.y+2.2,b.w-10,2,1,'#ffffff38');
     }
     for(const p of particles){
       ctx.globalAlpha=Math.min(1,p.t*5);
       rect(p.x,p.y,5.7,5.7,1.7,p.color);
     }
     balls.forEach((p,i)=>{ctx.globalAlpha=(i+1)*.046;circle(p.x,p.y,R*(i+1)/9,'#7f6bf0')});
     ctx.globalAlpha=1;circle(ball.x,ball.y,R,tone);
     rect(pad.x-pad.width*.5,pad.y,pad.width,14,7,tone);
     rect(pad.x-12,pad.y+5,24,4,2,dark?'#39374c':'#fff');
   }
   function resize(){
     const {clientWidth:w,clientHeight:h}=canvas;
     if(!w||!h)return;
     const old=H,dpr=Math.min(devicePixelRatio||1,2.5);
     canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
     scale=canvas.width/W;H=canvas.height/scale;
     const next=blockMap(stageNo,H);
     bricks.forEach((brick,i)=>{next[i].dead=brick.dead});bricks=next;
     if(mode==='play'||mode==='paused'){
       ball.y=clamp(ball.y/old*H,R,H-51);pad.y=H-43;
       const ratio=speed()/Math.hypot(ball.dy,ball.dx);ball.dx*=ratio;ball.dy*=ratio;
       balls=[];particles=[];
       if(Math.abs(old-H)>50)stop();
     }else dock();
     draw();
   }
   function theme(){dark=document.documentElement.dataset.theme==='dark';draw()}
   canvas.onpointerdown=e=>{
     if(mode!=='play'){start();return}
     canvas.setPointerCapture(e.pointerId);move(e.offsetX/canvas.clientWidth*W);
   };
   canvas.onpointermove=e=>{
     if(mode==='play'&&(e.pointerType==='mouse'||canvas.hasPointerCapture(e.pointerId)))move(e.offsetX/canvas.clientWidth*W);
   };
   canvas.ondblclick=e=>e.preventDefault();
   function key(e){
     if(e.target.closest('textarea,input,.popover')||document.querySelector('.popover:not([hidden])')||e.ctrlKey||e.metaKey||e.altKey)return;
     if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
       e.preventDefault();if(e.key==='ArrowLeft')left=true;else right=true;
     }else if((e.code==='Space'||e.key.toLowerCase()==='p')&&!e.repeat){
       if(e.code==='Space'&&e.target.closest('button,a'))return;
       e.preventDefault();toggle();
     }
   }
   function up(e){if(e.key==='ArrowLeft')left=false;if(e.key==='ArrowRight')right=false}
   pause.onclick=()=>{
     if(mode==='paused'){score=0;stageNo=0;lives=3;createLevel();show('ready')}
     else stop();
   };
   button.onclick=start;
   const ro=new ResizeObserver(resize);
   createLevel();
   if(savedRound){
     ({score,stageNo,lives,H,mode,bricks}=savedRound);
     Object.assign(pad,savedRound.pad);Object.assign(ball,savedRound.ball);
     savedRound=null;
   }
   theme();resize();show(mode);ro.observe(court);
   const menus=new MutationObserver(()=>{if(document.querySelector('.popover:not([hidden])'))stop()});
   document.querySelectorAll('.popover').forEach(el=>menus.observe(el,{attributes:true,attributeFilter:['hidden']}));
   document.addEventListener('desktopthemechange',theme);
   document.addEventListener('visibilitychange',stop);
   window.addEventListener('blur',stop);window.addEventListener('keydown',key);window.addEventListener('keyup',up);
   return ()=>{
     cancelAnimationFrame(frame);ro.disconnect();menus.disconnect();
     savedRound={score,stageNo,lives,H,mode:mode==='play'?'paused':mode,bricks,ball,pad};
     document.removeEventListener('desktopthemechange',theme);document.removeEventListener('visibilitychange',stop);
     window.removeEventListener('blur',stop);window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)
   };
 };
})();
