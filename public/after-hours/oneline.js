(()=>{
 'use strict';
 // Every level is the trace of a random walk, so it always has at least one answer.
 // The same level number always builds the same board.
 const G=.14,P=1+G,M=.42,MAX_CELL=78,SWEEP=65;
 const dirs=[[1,0],[-1,0],[0,1],[0,-1]];
 function random(seed){
   return ()=>{
     seed=seed+0x6D2B79F5|0;
     let t=Math.imul(seed^seed>>>15,1|seed);
     t=t+Math.imul(t^t>>>7,61|t)^t;
     return((t^t>>>14)>>>0)/4294967296;
   };
 }
 function build(level){
   const rand=random(level*7919+13);
   const cols=Math.min(6,3+Math.floor((level+1)/4)),rows=Math.min(8,3+Math.floor(level/3));
   const goal=Math.max(4,Math.floor(cols*rows*(.72+rand()*.16)));
   let best=[];
   for(let attempt=0;attempt<400&&best.length<goal;attempt++){
     const seen=new Set(),walk=[[Math.floor(rand()*cols),Math.floor(rand()*rows)]];
     seen.add(walk[0]+'');
     const free=([x,y])=>dirs.map(([dx,dy])=>[x+dx,y+dy]).filter(([a,b])=>a>=0&&b>=0&&a<cols&&b<rows&&!seen.has(a+','+b));
     while(walk.length<goal){
       const next=free(walk.at(-1));
       if(!next.length)break;
       let pick;
       if(rand()<.55){
         const low=Math.min(...next.map(c=>free(c).length));
         const quiet=next.filter(c=>free(c).length===low);
         pick=quiet[Math.floor(rand()*quiet.length)];
       }else pick=next[Math.floor(rand()*next.length)];
       seen.add(pick+'');walk.push(pick);
     }
     if(walk.length>best.length)best=walk;
   }
   const minX=Math.min(...best.map(c=>c[0])),minY=Math.min(...best.map(c=>c[1]));
   const path=best.map(([x,y])=>[x-minX,y-minY]);
   return {
     cols:Math.max(...path.map(c=>c[0]))+1,rows:Math.max(...path.map(c=>c[1]))+1,
     cells:path.map(c=>c.join(',')).sort(),solution:path.map(c=>c.join(','))
   };
 }
 const at=key=>key.split(',').map(Number);
 const centre=key=>{const [x,y]=at(key);return [x*P+.5,y*P+.5]};
 const touching=(a,b)=>{const [x,y]=at(a),[u,v]=at(b);return Math.abs(x-u)+Math.abs(y-v)===1};
 const svg=(tag,attrs={})=>{
   const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const k in attrs)el.setAttribute(k,attrs[k]);
   return el;
 };
 const chevron=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';

 window.oneLineGame=(stage,{read,put,reduced})=>{
   stage.innerHTML='<section class="oneline">'+
    '<header class="ol-head">'+
      '<button class="ol-prev" aria-label="Previous level">'+chevron('M15 4.5 7.5 12l7.5 7.5')+'</button>'+
      '<h2 class="ol-title"></h2>'+
      '<div class="ol-right">'+
        '<button class="ol-next" aria-label="Next level" hidden>'+chevron('m9 4.5 7.5 7.5L9 19.5')+'</button>'+
        '<button class="ol-restart" aria-label="Restart level" title="Restart (R)"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 4.5v5h5"/><path d="M5.2 9.5A7.6 7.6 0 1 1 4.6 14"/></svg></button>'+
      '</div>'+
    '</header>'+
    '<div class="ol-field"><svg class="ol-board" tabindex="0" role="application" aria-describedby="ol-help"></svg></div>'+
    '<div class="ol-tools"><button class="ol-hint" data-quiet aria-label="Hint" title="Hint (H)">'+
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="bulb" d="M9 18.5v-1.4c0-1.2-.6-2-1.5-2.9a6.5 6.5 0 1 1 9 0c-.9.9-1.5 1.7-1.5 2.9v1.4Z"/><path class="base" d="M9.6 21.5h4.8"/><path class="bolt" d="m12.9 6.6-2.6 4.3h3.4l-2.6 4.3"/></svg>'+
      '<b class="ol-badge"></b></button></div>'+
    '<footer class="ol-foot"><i></i>One Line<i></i></footer>'+
    '<p class="sr-only" id="ol-help">Draw one line through every tile without lifting. Drag from the glowing tile, or use the arrow keys. Backspace steps back, R restarts and H gives a hint.</p>'+
    '<p class="sr-only ol-status" role="status"></p>'+
    '<div class="ol-win" hidden><canvas class="ol-confetti" aria-hidden="true"></canvas><div class="ol-rays" aria-hidden="true"></div><div class="ol-stars" aria-hidden="true"></div>'+
      '<button class="ol-ribbon" data-quiet><span class="ol-tail"></span><span class="ol-band">Next Puzzle</span><span class="ol-tail"></span></button></div>'+
    '</section>';
   const $=q=>stage.querySelector(q),board=$('.ol-board'),field=$('.ol-field'),win=$('.ol-win');
   let saved={};
   try{saved=JSON.parse(read('oneline-v1','{}'))||{}}catch{}
   let level=Math.max(1,saved.level|0),best=Math.max(level,saved.best|0),hints=Number.isFinite(saved.hints)?saved.hints:3;
   let puzzle,path,rects=new Map(),line,node,halo,sweepLayer,crown,done=false,drag=null,timers=[],frame=0;
   const later=(fn,ms)=>{const t=setTimeout(fn,ms);timers.push(t);return t};
   const save=()=>put('oneline-v1',JSON.stringify({level,best,hints,path:done?null:path}));

   function setup(fresh){
     timers.forEach(clearTimeout);timers=[];cancelAnimationFrame(frame);
     done=false;drag=null;win.hidden=true;win.classList.remove('show');field.classList.remove('finished');
     puzzle=build(level);
     path=[puzzle.solution[0]];
     if(!fresh&&Array.isArray(saved.path)&&saved.path[0]===path[0]&&saved.path.every((k,i)=>puzzle.cells.includes(k)&&(!i||touching(k,saved.path[i-1]))))path=saved.path.slice();
     saved={};
     const w=puzzle.cols*P-G,h=puzzle.rows*P-G;
     board.setAttribute('viewBox',[-M,-M,w+2*M,h+2*M].join(' '));
     board.style.maxWidth=(w+2*M)*MAX_CELL+'px';board.style.maxHeight=(h+2*M)*MAX_CELL+'px';
     board.replaceChildren();rects=new Map();
     const cells=svg('g',{class:'ol-cells'});
     for(const key of puzzle.cells){
       const [x,y]=at(key);
       const r=svg('rect',{x:x*P,y:y*P,width:1,height:1,rx:.15,class:'ol-cell'});
       r.style.setProperty('--d',(x+y)*28+'ms');
       cells.append(r);rects.set(key,r);
     }
     sweepLayer=svg('g',{class:'ol-sweep'});
     line=svg('path',{class:'ol-line'});
     const [sx,sy]=centre(path[0]);
     node=svg('circle',{class:'ol-node',cx:sx,cy:sy,r:.3});
     halo=svg('circle',{class:'ol-halo',r:.8,cx:sx,cy:sy});
     crown=svg('g',{class:'ol-crown'});
     crown.innerHTML='<g class="ol-crown-pop"><circle r=".62"/><path d="M-.27.15-.31-.17l.16.13L0-.25l.15.21.16-.13-.04.32Z"/><rect x="-.27" y=".19" width=".54" height=".08" rx=".03"/></g>';
     board.append(cells,line,node,sweepLayer,halo,crown);
     board.classList.toggle('arrive',!reduced.matches);
     rects.get(path[0]).classList.add('start');
     $('.ol-title').textContent='Level '+level;
     $('.ol-prev').disabled=level<=1;
     $('.ol-next').hidden=level>=best;
     board.setAttribute('aria-label','One Line, level '+level);
     paint();save();
     if(!reduced.matches)later(()=>board.classList.remove('arrive'),900);
   }
   function paint(popKey){
     const set=new Set(path),head=path.at(-1);
     for(const [key,r] of rects){
       r.classList.toggle('on',set.has(key));
       r.classList.toggle('head',key===head&&path.length>1);
     }
     if(popKey&&!reduced.matches){
       const r=rects.get(popKey);r.classList.remove('pop');void r.getBBox();r.classList.add('pop');
     }
     line.setAttribute('d',path.length>1?'M'+path.map(k=>centre(k).join(' ')).join('L'):'');
     $('.ol-badge').textContent=hints;
     $('.ol-hint').disabled=done||hints<1;
     $('.ol-hint').setAttribute('aria-label','Hint, '+hints+' left');
     $('.ol-restart').disabled=done||path.length<2;
     $('.ol-status').textContent=done?'Level '+(level-1)+' complete':path.length+' of '+puzzle.cells.length+' tiles';
   }
   function step(key){
     if(done||!key)return false;
     const head=path.at(-1);
     if(key===head)return false;
     if(path.length>1&&key===path.at(-2)){
       path.pop();paint();feedback.play('tick');return true;
     }
     if(!rects.has(key)||path.includes(key)||!touching(key,head))return false;
     path.push(key);paint(key);
     feedback.play('brick',path.length);
     if(path.length===puzzle.cells.length)finish();
     return true;
   }
   function point(e){
     const m=board.getScreenCTM();
     if(!m)return null;
     const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m.inverse());
     return [p.x,p.y];
   }
   const keyAt=([x,y])=>{
     const cx=Math.floor(x/P),cy=Math.floor(y/P);
     if(x-cx*P>1+G/2||y-cy*P>1+G/2)return null;
     return cx+','+cy;
   };
   board.addEventListener('pointerdown',e=>{
     if(done||e.button>0)return;
     feedback.unlock();
     const p=point(e);if(!p)return;
     const key=keyAt(p);
     if(!rects.has(key))return;
     const i=path.indexOf(key);
     if(i>=0){
       if(i<path.length-1){path.length=i+1;paint();feedback.play('tick')}
     }else if(!step(key))return;
     e.preventDefault();
     try{board.setPointerCapture(e.pointerId)}catch{}
     drag={id:e.pointerId,last:p};
     field.classList.add('dragging');moveHalo(p);
   });
   board.addEventListener('pointermove',e=>{
     if(!drag||e.pointerId!==drag.id)return;
     const p=point(e);if(!p)return;
     // Walk the segment in small steps so a fast swipe still visits each tile.
     const [x0,y0]=drag.last,dist=Math.hypot(p[0]-x0,p[1]-y0),n=Math.max(1,Math.ceil(dist/.2));
     for(let i=1;i<=n;i++)step(keyAt([x0+(p[0]-x0)*i/n,y0+(p[1]-y0)*i/n]));
     drag.last=p;moveHalo(p);
   });
   const release=e=>{
     if(!drag||e.pointerId!==drag.id)return;
     drag=null;field.classList.remove('dragging');save();
   };
   board.addEventListener('pointerup',release);
   board.addEventListener('pointercancel',release);
   function moveHalo([x,y]){halo.setAttribute('cx',x);halo.setAttribute('cy',y)}

   function hint(){
     if(done||hints<1)return;
     const sol=puzzle.solution;
     let keep=1;
     while(keep<path.length&&path[keep]===sol[keep])keep++;
     path.length=keep;
     hints--;feedback.play('shift');
     const add=sol.slice(keep,keep+3);
     add.forEach((key,i)=>later(()=>step(key),reduced.matches?0:i*110));
     paint();later(save,400);
   }
   function finish(){
     done=true;drag=null;field.classList.remove('dragging');
     const solved=level;
     best=Math.max(best,solved+1);
     if(solved%3===0)hints=Math.min(9,hints+1);
     level=solved+1;
     paint();save();
     feedback.play('win');
     const quick=reduced.matches,end=path.at(-1),[ex,ey]=centre(end);
     crown.setAttribute('transform','translate('+ex+' '+ey+')');
     if(quick){crown.classList.add('show');later(celebrate,500);return}
     const glows=path.map(k=>{
       const [x,y]=at(k);
       return svg('rect',{x:x*P-.04,y:y*P-.04,width:1.08,height:1.08,rx:.18});
     });
     glows.forEach(g=>sweepLayer.append(g));
     for(let i=0;i<path.length+3;i++){
       later(()=>{
         path.forEach((k,j)=>{
           const lit=j<=i&&j>i-3;
           rects.get(k).classList.toggle('lit',lit);
           glows[j].classList.toggle('lit',lit);
         });
       },i*SWEEP);
     }
     const after=(path.length+3)*SWEEP;
     later(()=>crown.classList.add('show'),after);
     later(()=>field.classList.add('finished'),after+750);
     later(celebrate,after+1050);
   }
   function celebrate(){
     win.hidden=false;void win.offsetWidth;win.classList.add('show');
     $('.ol-ribbon').focus({preventScroll:true});
     if(!reduced.matches){stars();confetti()}
     later(next,reduced.matches?1600:2600);
   }
   function next(){
     if(!done)return;
     setup(true);board.focus({preventScroll:true});
   }
   function stars(){
     const host=$('.ol-stars');host.replaceChildren();
     for(let i=0;i<12;i++){
       const s=document.createElement('i'),a=i/12*Math.PI*2+Math.random()*.4,d=90+Math.random()*90;
       s.style.cssText='--x:'+Math.cos(a)*d+'px;--y:'+Math.sin(a)*d*.75+'px;--r:'+(Math.random()*360-180)+'deg;--s:'+(.55+Math.random()*.7)+';--t:'+(i%3)*40+'ms';
       host.append(s);
     }
   }
   function confetti(){
     const c=$('.ol-confetti'),ctx=c.getContext('2d'),dpr=Math.min(devicePixelRatio||1,2);
     const w=c.clientWidth,h=c.clientHeight;
     c.width=w*dpr;c.height=h*dpr;ctx.scale(dpr,dpr);
     const colours=['#5dfce5','#ffd23a','#ff5d73','#a78bfa','#4ade80','#ffffff','#ff8a3d'];
     const bits=Array.from({length:90},()=>({
       x:w/2+(Math.random()-.5)*w*.3,y:h*.45,vx:(Math.random()-.5)*520,vy:-180-Math.random()*420,
       r:Math.random()*6,spin:(Math.random()-.5)*12,s:4+Math.random()*5,c:colours[Math.floor(Math.random()*colours.length)]
     }));
     let last=performance.now(),age=0;
     const tick=t=>{
       const dt=Math.min(.04,(t-last)/1000);last=t;age+=dt;
       ctx.clearRect(0,0,w,h);
       for(const b of bits){
         b.vy+=520*dt;b.vx*=.985;b.x+=b.vx*dt;b.y+=b.vy*dt;b.r+=b.spin*dt;
         ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.r);ctx.globalAlpha=Math.max(0,Math.min(1,3-age));
         ctx.fillStyle=b.c;ctx.fillRect(-b.s/2,-b.s/4,b.s,b.s/2);ctx.restore();
       }
       if(age<3)frame=requestAnimationFrame(tick);
     };
     frame=requestAnimationFrame(tick);
   }

   function key(e){
     if(e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,textarea,.popover')||document.querySelector('.popover:not([hidden])'))return;
     if(done){
       if(e.key==='Enter'||e.key===' '){if(!win.hidden){e.preventDefault();next()}}
       return;
     }
     const d={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
     if(d){
       if(e.target.closest('button')&&e.target!==board)return;
       const [x,y]=at(path.at(-1));
       step((x+d[0])+','+(y+d[1]));save();
     }else if(e.key==='Backspace'||e.key.toLowerCase()==='z'){
       if(path.length>1){path.pop();paint();feedback.play('tick');save()}
     }else if(e.key.toLowerCase()==='r')restart();
     else if(e.key.toLowerCase()==='h')hint();
     else return;
     e.preventDefault();
   }
   function restart(){if(done||path.length<2)return;path.length=1;paint();save()}
   $('.ol-restart').onclick=restart;
   $('.ol-hint').onclick=hint;
   $('.ol-prev').onclick=()=>{if(level>1){level--;setup(true)}};
   $('.ol-next').onclick=()=>{if(level<best){level++;setup(true)}};
   $('.ol-ribbon').onclick=next;
   window.addEventListener('keydown',key);window.addEventListener('pagehide',save);
   setup(false);
   return ()=>{
     timers.forEach(clearTimeout);cancelAnimationFrame(frame);save();
     window.removeEventListener('keydown',key);window.removeEventListener('pagehide',save);
   };
 };
})();
