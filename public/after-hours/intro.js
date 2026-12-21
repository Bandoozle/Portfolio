(()=>{
 'use strict';
 // A single, continuous shot clock. All lengths below are in 1000 units per short edge.
 const root=document.documentElement,button=document.querySelector('#opener'),replay=document.querySelector('.replay-intro'),shell=document.querySelector('.desktop-shell');
 const canvas=button.querySelector('canvas'),c=canvas.getContext('2d',{alpha:false,desynchronized:true});
 const {cos,sin,PI,min,max,hypot}=Math,turn=PI*2;
 const clamp=x=>max(0,min(x,1));
 const out=u=>1-(1-u)**3,ease=x=>x*x*(3-2*x);
 const spring=x=>1-(1-x)**3*cos(5.1*x);
 const white='#fff',black='#201d1d',coral='#f15720',gold='#ffc83a',violet='#6840ff',blue='#3658d9';
 let W,H,S,dark,ink,paper,startTime,frame,timer,returnFocus,boxW,boxH;
 function size(){
   boxW=button.clientWidth;boxH=button.clientHeight;
   const w=boxW||innerWidth,h=boxH||innerHeight;
   const r=min(devicePixelRatio||1,2,Math.sqrt(3400000/(w*h)));
   canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);
   S=min(canvas.width,canvas.height)/1000;W=canvas.width/S;H=canvas.height/S;
   dark=root.dataset.theme==='dark';paper=dark?'#0d0d0d':white;ink=dark?white:black;
 }
 function at(x,y,z,angle,draw){
   if(z<=.0001)return;
   c.save();c.translate(x,y);c.rotate(angle);c.scale(z,z);draw();c.restore();
 }
 function rect(x,y,w,h,r,fill){
   c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();
 }
 function dot(x,y,r,color){
   if(r<=0)return;
   c.beginPath();c.arc(x,y,r,0,turn);c.fillStyle=color;c.fill();
 }
 function stroke(d,width,color,cap='round'){
   c.lineWidth=width;c.lineCap=cap;c.lineJoin='round';c.strokeStyle=color;
   if(d)c.stroke(typeof d==='string'?new Path2D(d):d);else c.stroke();
 }
 const starPath=new Path2D('M-50 0H50 M0-50V50 M-35.355-35.355L35.355 35.355 M-35.355 35.355L35.355-35.355');
 function star(x,y,size,angle,color){
   at(x,y,size/100,angle,()=>stroke(starPath,19.5,color,'butt'));
 }
 function pointer(x,y,z,angle){
   at(x,y,z,angle,()=>{
     const p=new Path2D('M0 0L21 73 33 49 52 79 65 70 45 41 72 39Z');
     stroke(p,8,white);c.fillStyle=black;c.fill(p);
   });
 }
 // Each end describes one lobe. Opposing waves hit the exact same pixel on the downbeat.
 function overture(t,p){
   const pull=ease(p(-.04,.445)),curl=p(0,.64),extent=hypot(W,H)*.55;
   const gradient=c.createLinearGradient(-500,0,0,0);
   gradient.addColorStop(0,'#ff915b');gradient.addColorStop(1,coral);
   for(let i=0;i<2;i++){
     at(0,0,1,PI*i+(H>W?PI/2:0)-.25+curl*.56,()=>{
       const end=-(1-pull)*min(351,extent*.44);
       const y=-(1-pull)*78,bend=1+.27*sin(turn*curl);
       c.translate(end,y);
       c.beginPath();c.moveTo(-extent-800,-132);
       c.bezierCurveTo(-1075,-250,-965,314*bend,-722,302*bend);
       c.bezierCurveTo(-433,288*bend,-291,-453*bend,0,0);
       stroke(null,123-18*curl,i?violet:gradient);
       c.globalAlpha=.67*(1-pull);
       c.beginPath();c.moveTo(-393,-16);c.bezierCurveTo(-328,-121,-252,-194,-174,-184);
       stroke(null,8,i?violet:coral);
     });
   }
   const z=1+.1*sin(t*15)+.39*(1-out(p(0,.23)))-.25*p(.28,.39);
   star(0,0,139*z,-1.9*(1-out(p(-.1,.44)))+.7*pull,ink);
   if(t<.33){
     const r=out(p(0,.34));
     for(let i=0;i<8;i++)at(0,0,1,turn*(i+.5)/8+r*.32,()=>{
       const x=126+r*140;
       stroke('M'+x+' 0h'+(42*(1-r)),9*(1-r)+1,ink);
     });
   }
 }
 function camera(){
   rect(-61,-30,122,78,12,black);rect(-31,-45,48,24,6,black);
   dot(0,8,28,white);dot(0,8,20,black);dot(6,2,6,white);
   dot(43,-15,5,coral);rect(-48,-37,17,9,2,gold);
 }
 function folder(){
   rect(-58,-47,51,44,9,gold);rect(-58,-34,116,64,8,gold);
   rect(-54,-26,108,54,5,white);rect(-61,-19,122,65,11,coral);star(35,21,29,0,white);
 }
 function coffee(){
   stroke('M-24-20H-45a18 18 0 0 0 0 36h14',11,coral);
   rect(-37,-38,74,76,[3,3,17,17],coral);star(0,1,33,0,white);
 }
 function album(){
   dot(0,0,54,black);
   for(const r of [33,40,47]){c.beginPath();c.arc(0,0,r,.4,1.68);c.moveTo(r*cos(PI+.4),r*sin(PI+.4));c.arc(0,0,r,PI+.4,PI+1.68);stroke(null,1.5,'#ffffff55')}
   dot(0,0,22,gold);dot(0,0,5,black);
 }
 function keys(){
   rect(-60,-41,120,82,14,white);
   stroke('M-23-13l-14 13 14 13M21-13l14 13-14 13M6-21-7 21',7,violet);
 }
 function cube(){
   rect(-46,-46,92,92,6,black);
   const faces=[coral,gold,white,gold,blue,blue,white,coral,gold];
   faces.forEach((f,i)=>rect(-43+i%3*29,-43+Math.floor(i/3)*29,27,27,3,f));
 }
 const contents=[folder,camera,cube,keys,album,coffee];
 function orbit(t,p){
   const enter=spring(p(.41,1.03)),exit=p(1.08,1.51)**2;
   const a=min(.365*W,720),b=min(.31*H,535);
   const spin=-2.32*(1-out(p(.37,1.34)))+.88*(t-.72)+exit*1.76;
   const radius=max(0,enter*(1-exit));
   at(0,0,radius,-.255+.1*sin(t*6),()=>{
     c.beginPath();c.ellipse(0,0,a,b,0,0,turn);stroke(null,2,'#fff9');
     c.setLineDash([2,14]);c.beginPath();c.ellipse(0,0,a+33,b+33,0,0,turn);stroke(null,2,'#ffffff99');c.setLineDash([]);
     for(let j=0;j<2;j++){
       const end=spin+j*PI;
       c.beginPath();c.ellipse(0,0,a,b,0,end-1.85,end-.08);
       stroke(null,40+11*sin(t*9+j),j?'#b099ff':'#ff7842');
     }
   });
   contents.forEach((draw,i)=>{
     const theta=spin+i*turn/contents.length;
     const r=spring(p(.425+i*.022,.91+i*.04))*(1-p(1.1+i*.026,1.415+i*.022)**2);
     const depth=1+.22*sin(theta);
     at(0,0,1,-.255+.1*sin(t*6),()=>at(a*r*cos(theta),b*r*sin(theta),r*depth*1.28,
        .51*sin(theta*2.2+t*3)+.17-1.05*(1-r)+(i===4?t*6:0),draw));
   });
 }

 // The two long paths borrow the loop and the sinusoidal rhythm of the portfolio.
 const lower=new Path2D('M-2000 150 C-1400 20-990 420-719 124 C-554 -59-363 29-435 145 C-485 221-604 87-393 44 C-231 11-220 155 50 90 S560-123 848 157 S1220 0 2000-120');
 const upper=new Path2D('M-1800 190 C-1100 177-918-192-632-121 S-433 143-106 59 S312-293 531-172 S385 9 462-140 S900-162 1100-226 S1560 95 1860 35');
 const foot=new Path2D('M-17 62h34v35q0 6 7 6h22a5.5 5.5 0 0 1 0 11h-92a5.5 5.5 0 0 1 0-11h22q7 0 7-6Z');
 function furniture(t,p){
   const z=spring(p(1.43,1.92)),q=ease(p(2.36,2.9)),portrait=H>W;
   const unit=min(W/638,H/445,2.76);
   const f=portrait?.72:1, b=ease(p(1.43,1.96)),sweep=p(1.43,2.76);
   at(0,0,1,portrait?-.7:-.1,()=>{
     at(154*(1-sweep),-555*(1-b)-955*q,f*b,-.08*cos(6*sweep),()=>stroke(upper,56+11*sin(sweep*5),'#ff854e'));
     at(-166*(1-sweep),565*(1-b)+930*q,f*b,.06*sin(sweep*6),()=>stroke(lower,63+11*cos(sweep*5),violet));
   });
   at(0,0,unit,0,()=>{
     at(0,114,z,0,()=>rect(-450,-1,900,3,1.5,ink));
     at(0,126,spring(p(1.78,2.12)),0,()=>{
       const path=new Path2D('M-75 0H75L87 13H-87Z');
       c.fillStyle=ink;c.fill(path);rect(100,0,27,13,7,ink);
     });
     const arm=spring(p(1.47,1.95));
     at(0,0,arm,0,()=>{
       c.fillStyle=blue;c.fill(foot);
       stroke('M61-62Q61-99 33-99H12',5,ink);
       rect(-77,-104,161,8,4,ink);rect(-73,-99,151,2,1,gold);
     });
     const hinge=spring(p(1.57,2.05));
     at(209+(1-hinge)*125,113,hinge,0,()=>{
       rect(-71,-8,142,8,4,ink);
       c.transform(1,0,.39*(1-hinge),hinge,0,0);
       rect(-59,-82,118,76,7,black);
       stroke('M-15-53l-10 10 10 10M15-53l10 10-10 10M5-57-5-29',4,gold);
     });
     const mug=spring(p(1.62,2.1));
     at(-178-(1-mug)*65,114-20*mug-105*(1-mug),.53*mug,-.5*(1-mug),coffee);
     for(let j=0;j<2;j++){
       const u=p(1.91+j*.08,2.64+j*.08);
       c.globalAlpha=.6*sin(PI*u);
       at(-183+j*11,68-u*15,1,0,()=>stroke('M0 0q-5-6 0-12t0-12',2.5,ink));
       c.globalAlpha=1;
     }
     const roll=spring(p(1.71,2.17));
     at(-250-145*(1-roll),114-17*roll-28*sin(PI*roll),.37*roll,-(1-roll)*3,cube);
   });
 }
 function smile(t,p){
   const appear=spring(p(1.51,1.92)),wink=1-.95*sin(PI*p(2.09,2.275));
   const see=ease(p(1.9,2.22))*(1-p(2.41,2.61));
   at(6*see,3*see,appear,-.06*see,()=>{
     for(const j of [-1,1]){
       const h=8*(j>0?wink:1);stroke('M'+(23*j)+' '+(-17-h)+'v'+(h*2),10,white);
     }
     c.beginPath();c.moveTo(-36,11);c.quadraticCurveTo(0,11+47*spring(p(1.59,1.99)),36,11);
     stroke(null,10,white);
   });
 }
 function shot(t){
   const p=(a,b)=>clamp((t-a)/(b-a));
   c.setTransform(S,0,0,S,canvas.width/2,canvas.height/2);
   c.fillStyle=paper;c.fillRect(-W/2-1,-H/2-1,W+2,H+2);
   if(t<.68)overture(t,p);
   const iris=hypot(W,H)*.53;
   if(t>=.38&&t<.74)dot(0,0,iris*ease(p(.38,.64)),coral);
   if(t>=.43&&t<1.445)dot(0,0,iris*ease(p(.43,.725)),violet);
   if(t>.45&&t<1.555)orbit(t,p);
   if(t>=1.27){
     const snap=p(1.27,1.445);
     if(t<1.445)dot(0,0,iris*snap**3,blue);
     const pull=1-out(p(1.445,2.012));
     const unit=min(W/638,H/445,2.76);
     const fit=max(W/230,H/150);
     const punch=ease(p(2.26,2.44));
     const dive=p(2.41,2.99);
     const zoom=1-.066*punch+(fit/unit*1.75)*(dive**3.7);
     const scale=unit*(1-.074*sin(PI*p(1.595,1.99)))+pull*(fit-unit);
     if(t>=1.445)at(0,0,zoom,0,()=>{
       if(t<2.93)furniture(t,p);
       at(0,0,scale,0,()=>{
         rect(-127,-84,254,168,22,blue);
         smile(t,p);
         const click=p(2.34,2.6),pop=sin(PI*p(2.27,2.43)),move=out(p(1.91,2.34));
         const x=48+158*(1-move),y=31+108*(1-move)-57*sin(PI*move);
         if(click>0&&click<1)for(let i=0;i<7;i++)at(x,y,1,i*turn/7,()=>{
           stroke('M'+(12+out(click)*23)+' 0h'+(14*(1-click)),3.25*(1-click),gold);
         });
         pointer(x,y,.42*spring(p(1.91,2.21))*(1-.38*pop)*(1-ease(p(2.42,2.56))),.13-.6*sin(PI*move));
         // The crescent itself opens up the white field, carrying the grin into the desktop.
         const flash=p(2.585,2.97);
         if(flash){
           const wave=new Path2D('M-36 11q36 47 72 0');
           c.globalAlpha=flash*.48;
           stroke(wave,10+225*flash**2,white);
           c.globalAlpha=1;
           stroke(wave,10+280*flash**3.4,white);
         }
       });
     });
   }
   if(t>.386&&t<1.63){
     const u=out(p(.386,.8)),g=ease(p(1.41,1.59));
     star(0,0,(128+32*sin(u*PI)+28*sin(p(1.18,1.48)*PI))*(1-g),.7+PI*u+t*.64+g*1.6,white);
   }
   if(dark&&t>2.935){c.globalAlpha=ease(p(2.935,3.075));c.fillStyle=paper;c.fillRect(-W/2,-H/2,W,H);c.globalAlpha=1}
 }
 const optIn=document.querySelector('#intro-audio');
 function finish(natural=false){
   if(!root.classList.contains('opening'))return;
   if(natural!==true)feedback.stop();
   optIn.hidden=true;
   clearTimeout(timer);cancelAnimationFrame(frame);
   root.classList.remove('opening');shell.inert=false;
   root.classList.add('arrive');timer=setTimeout(()=>root.classList.remove('arrive'),780);
   if(returnFocus)replay.focus({preventScroll:true});
   canvas.width=canvas.height=1;
 }
 function run(now){
   startTime??=now;
   const t=(now-startTime)*.001;
   if(t>=(dark?3.08:2.985))return finish(true);
   // Mobile Safari can settle the viewport after the first frame without firing resize.
   if(button.clientWidth!==boxW||button.clientHeight!==boxH)size();
   try{
     shot(t);
     if(t<2.49){
       const d=canvas.width/(button.clientWidth||innerWidth);
       c.setTransform(d,0,0,d,0,0);
       c.font='550 14px DM, Arial, sans-serif';c.textAlign='right';
       c.fillStyle=t>.56&&t<1.56?white:ink;
       c.globalAlpha=.8*clamp((2.49-t)/.24);
       c.fillText('Skip intro',canvas.width/d-24,canvas.height/d-24);
       c.globalAlpha=1;
     }
     frame=requestAnimationFrame(run);
   }catch{finish()}
 }
 function start(replaying){
   clearTimeout(window.introWatchdog);clearTimeout(timer);returnFocus=replaying;
   root.classList.remove('arrive');root.classList.add('opening');shell.inert=true;
   timer=setTimeout(finish,4100);
   if(!c||!c.roundRect)return finish();
   cancelAnimationFrame(frame);
   size();shot(0);feedback.intro();startTime=null;frame=requestAnimationFrame(run);
   if(replaying)button.focus({preventScroll:true});
 }
 addEventListener('resize',()=>{if(root.classList.contains('opening'))size()});
 replay.onclick=()=>start(true);button.onclick=finish;
 optIn.onclick=()=>start(true);
 document.addEventListener('keydown',e=>{if(root.classList.contains('opening')&&e.key!=='Tab'&&!(e.target===optIn&&['Enter',' '].includes(e.key))){e.preventDefault();e.stopImmediatePropagation();finish()}},true);
 addEventListener('hashchange',finish);addEventListener('pagehide',finish);
 if(root.classList.contains('opening'))start(false);
})();
