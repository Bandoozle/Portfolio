// Board coordinates are row-major, with a8 at zero. The worker receives a
// position snapshot and cannot change the board while the visitor is playing.
(()=>{
 'use strict';
 const start=()=>({b:[...'rnbqkbnrpppppppp'+' '.repeat(32)+'PPPPPPPPRNBQKBNR'],w:true,r:'KQkq',ep:-1,half:0});
 const white=p=>p>='A'&&p<='Z',file=n=>n%8,row=n=>Math.floor(n/8),coord=n=>'abcdefgh'[file(n)]+(8-row(n));
 const ray=[[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
 const jumps=[[2,1],[2,-1],[-2,1],[-2,-1],[1,2],[1,-2],[-1,2],[-1,-2]];
 function paths(ds,cap){
   return Array.from({length:64},(_,i)=>ds.map(([a,b])=>{
     const line=[];
     for(let k=1;k<=cap;k++){
       const r=row(i)+a*k,c=file(i)+b*k;
       if(r<0||r>7||c<0||c>7)break;
       line.push(r*8+c);
     }
     return line;
   }));
 }
 const rays=paths(ray,7),knights=paths(jumps,1).map(l=>l.flat());
 function attacked(b,s,by){
   for(const n of knights[s])if(b[n]===(by?'N':'n'))return true;
   for(let d=0;d<8;d++){
     const line=rays[s][d];
     for(let j=0;j<line.length;j++){
       const p=b[line[j]];
       if(p===' ')continue;
       if(white(p)===by){
         const type=p.toUpperCase();
         if(type==='Q'||type===(d<4?'R':'B')||(!j&&type==='K'))return true;
         if(!j&&type==='P'&&(by?d===4||d===5:d>=6))return true;
       }
       break;
     }
   }
   return false;
 }
 const checked=(s,w=s.w)=>attacked(s.b,s.b.indexOf(w?'K':'k'),!w);
 const corners={0:'q',7:'k',56:'Q',63:'K'};
 function apply(s,m){
   const {f,t,promo}=m,b=s.b.slice(),p=b[f],pawn=p.toUpperCase()==='P';
   let r=s.r;
   if(pawn&&t===s.ep)b[t+(s.w?8:-8)]=' ';
   if(p==='K'||p==='k'){
     r=r.replace(s.w?/[KQ]/g:/[kq]/g,'');
     if(Math.abs(t-f)===2){
       const h=t>f?f+3:f-4;
       b[(t+f)/2]=b[h];b[h]=' ';
     }
   }
   for(const n of [f,t])if(corners[n])r=r.replace(corners[n],'');
   b[f]=' ';b[t]=promo?(s.w?promo:promo.toLowerCase()):p;
   return {b,r,w:!s.w,ep:pawn&&Math.abs(f-t)===16?(t+f)/2:-1,half:pawn||m.take?0:s.half+1};
 }
 function legal(s){
   const {b,w}=s,res=[];
   function add(f,t,promo=''){
     const take=b[t]!==' '?b[t]:b[f].toUpperCase()==='P'&&t===s.ep?(w?'p':'P'):'';
     const m={f,t,take,promo};
     if(!checked(apply(s,m),w))res.push(m);
   }
   for(let f=0;f<64;f++){
     if(b[f]===' '||white(b[f])!==w)continue;
     const p=b[f].toUpperCase();
     if(p==='P'){
       const u=w?-8:8;
       for(const k of [0,-1,1]){
         const t=f+u+k;
         if(file(f)+k<0||file(f)+k>7||t<0||t>=64)continue;
         if(k===0?b[t]!==' ':t!==s.ep&&(b[t]===' '||white(b[t])===w))continue;
         if(row(t)===0||row(t)===7)for(const q of 'QRBN')add(f,t,q);
         else add(f,t);
         if(!k&&row(f)===(w?6:1)&&b[f+2*u]===' ')add(f,f+2*u);
       }
     }else if(p==='N'){
       for(const t of knights[f])if(b[t]===' '||white(b[t])!==w)add(f,t);
     }else{
       for(let d=p==='B'?4:0;d<(p==='R'?4:8);d++)for(const t of rays[f][d]){
         if(b[t]===' '||white(b[t])!==w)add(f,t);
         if(p==='K'||b[t]!==' ')break;
       }
       if(p==='K'&&f===(w?60:4)&&!checked(s)){
         for(const k of [1,-1]){
           const side=k>0?(w?'K':'k'):(w?'Q':'q');
           if(s.r.includes(side)&&b[f+(k>0?3:-4)]===(w?'R':'r')&&b[f+k]===' '&&b[f+2*k]===' '&&(k>0||b[f-3]===' ')&&!attacked(b,f+k,!w))add(f,f+2*k);
         }
       }
     }
   }
   return res;
 }
 function key(s,moves){
   const canPass=s.ep>=0&&moves.some(m=>m.t===s.ep&&s.b[m.f].toUpperCase()==='P');
   return s.b.join('')+s.r+s.w+(canPass?s.ep:-1);
 }
 function result(s,moves,positions){
   if(!moves.length)return checked(s)?'Checkmate. '+(s.w?'Black':'White')+' wins!':'Draw by stalemate';
   if(s.half>=100)return 'Draw by fifty-move rule';
   if(positions.filter(k=>k===positions.at(-1)).length>=3)return 'Draw by repetition';
   const pieces=s.b.join('').toUpperCase().replace(/[K ]/g,'');
   if(!pieces||/^[BN]$/.test(pieces))return 'Draw by insufficient material';
   if(/^B+$/.test(pieces)&&new Set(s.b.flatMap((p,i)=>p.toUpperCase()==='B'?[(row(i)+file(i))%2]:[])).size===1)return 'Draw by insufficient material';
   return '';
 }
 function notation(s,m,list,next){
   const p=s.b[m.f].toUpperCase(),dest=coord(m.t);
   let n='';
   if(p==='K'&&Math.abs(m.f-m.t)===2)n=m.t>m.f?'O-O':'O-O-O';
   else{
     if(p!=='P'){
       n=p;
       const alt=list.filter(o=>o.t===m.t&&o.f!==m.f&&s.b[o.f]===s.b[m.f]);
       if(alt.length)n+=!alt.some(o=>file(o.f)===file(m.f))?coord(m.f)[0]:!alt.some(o=>row(o.f)===row(m.f))?coord(m.f)[1]:coord(m.f);
     }else if(m.take)n=coord(m.f)[0];
     n+=(m.take?'x':'')+dest+(m.promo?'='+m.promo:'');
   }
   if(checked(next))n+=legal(next).length?'+':'#';
   return n;
 }
 const worth={P:100,N:313,B:330,R:508,Q:910,K:20000};
 function evaluate(s){
   let total=0;
   for(let i=0;i<64;i++){
     const pc=s.b[i];if(pc===' ')continue;
     const type=pc.toUpperCase(),w=white(pc),step=w?7-row(i):row(i),middle=7-Math.abs(3.5-row(i))-Math.abs(3.5-file(i));
     const bonus=type==='P'?step*6+middle*3:type==='N'||type==='B'?middle*7:type==='K'?(step===0&&[2,6].includes(file(i))?41:-middle*4):middle;
     total+=(w?1:-1)*(worth[type]+bonus);
   }
   return s.w?total:-total;
 }
 function think(s,limit=360){
   const end=performance.now()+limit;
   let visits=0;
   const rank=(state,list)=>{
     const priority=m=>(m.take?10*worth[m.take.toUpperCase()]-worth[state.b[m.f].toUpperCase()]:0)+(m.promo?worth[m.promo]:0);
     return list.sort((a,b)=>priority(b)-priority(a));
   };
   const timeUp={};
   function search(pos,depth,alpha,beta,ply){
     if((++visits&63)===0&&performance.now()>end)throw timeUp;
     const moves=legal(pos);
     if(!moves.length)return checked(pos)?-90000+ply:0;
     if(pos.half>=100)return 0;
     if(depth<=0){
       const score=evaluate(pos);
       if(depth<=-2||score>=beta)return score;
       alpha=Math.max(alpha,score);
     }
     for(const m of rank(pos,moves)){
       if(depth<=0&&!m.take&&!m.promo)continue;
       const v=-search(apply(pos,m),depth-1,-beta,-alpha,ply+1);
       if(v>=beta)return v;
       alpha=Math.max(alpha,v);
     }
     return alpha;
   }
   const choices=rank(s,legal(s));
   let best=choices[0];
   for(let depth=1;depth<=4;depth++){
     let chosen=best,top=-Infinity;
     try{
       for(const m of choices){
         const score=-search(apply(s,m),depth-1,-Infinity,-top+12,1)+Math.random()*8;
         if(score>top){top=score;chosen=m}
       }
     }catch(e){if(e===timeUp)break;throw e}
     best=chosen;choices.splice(choices.indexOf(best),1);choices.unshift(best);
     if(top>80000)break;
   }
   return best;
 }
 if(typeof window==='undefined'){
   self.onmessage=e=>self.postMessage(think(e.data));return;
 }
 const names={P:'pawn',R:'rook',B:'bishop',N:'knight',Q:'queen',K:'king'};
 // Original solid Staunton silhouettes, with an outline that works on either square.
 const shapes={
   P:'<path d="M15 37c.2-5 5.1-8.4 5-14a8 8 0 1 1 8 0c0 5.6 4.7 9 5 14Z"/>',
   N:'<path d="M11 37q1-7 10-11l4-6-10 5-6-4 5-10 10-6-1 4c10-1 16 9 14 28Z"/><path class="detail" fill="none" d="M26 11q9 6 7 17M16 18l2-1M10 20l3 1"/>',
   R:'<path d="M12 37l3-5V20l-4-4V8h6v5h4V8h6v5h4V8h6v8l-4 4v12l3 5z"/><path class="detail" d="M15 21h18M15 31h18"/>',
   B:'<circle cx="24" cy="7" r="3"/><path d="M16 29Q5 21 24 9q19 12 8 20l4 8H12Z"/><path class="detail" d="M31 15l-9 8m-6 6h16"/>',
   Q:'<path d="M14 33 8 14l10 9 6-14 6 14 10-9-6 19 2 4H12Z"/><circle cx="8" cy="13" r="3"/><circle cx="24" cy="8" r="3"/><circle cx="40" cy="13" r="3"/><path class="detail" d="M14 31h20"/>',
   K:'<path d="M24 3v10m-5-6h10" stroke-width="3"/><path d="M14 30C1 15 14 9 22 19c-5-10 9-10 4 0 8-10 21-4 8 11l2 7H12Z"/><path class="detail" d="M14 30h20M24 20v7"/>'
 };
 const piece=p=>p===' '?'':'<svg viewBox="0 0 48 48" class="man '+(white(p)?'ivory':'onyx')+'" aria-hidden="true">'+shapes[p.toUpperCase()]+'<path d="M11 36h26l2 5H9Z"/></svg>';
 const id=m=>coord(m.f)+coord(m.t)+m.promo;


 window.chessGame=(stage,{read,put,icon})=>{
   stage.innerHTML='<section class="table-game chess">'+
     '<div class="board chessboard" role="group" aria-label="Chessboard"></div>'+
     '<div class="game-heading"><h2>Chess</h2><button class="restart-game">New game</button></div>'+
     '<div class="game-settings choice"><button data-mode="solo">Computer</button><button data-mode="local">Two players</button></div>'+
     '<div class="game-status"><span class="chess-turn" role="status"></span><span class="move-no"></span></div>'+
     '<div class="move-panel"><h3>Moves</h3><div class="notation" tabindex="0"></div></div>'+
     '<div class="game-actions"><button class="action takeback">'+Postcards.glyph('undo')+'Undo</button><button class="action flip">'+icon('repeat')+'Flip board</button></div>'+
     '<dialog class="game-dialog"><h3></h3><div class="dialog-options"></div></dialog>'+
   '</section>';
   const $=sel=>stage.querySelector(sel),board=$('.board'),dialog=$('dialog'),turn=$('.chess-turn'),log=$('.notation');
   let mode='solo',flipped=false,timeline=[],moves,positions=[],s,ended,selected=-1,thinking=false,worker,delay,active=true,focus=52;
   const opts=stage.querySelectorAll('[data-mode]');
   const cells=Array.from({length:64},(_,n)=>{
     const cell=document.createElement('button');cell.className='square';cell.dataset.index=n;cell.dataset.quiet='';cell.draggable=false;board.append(cell);return cell;
   });
   const save=()=>put('chess-v1',JSON.stringify({mode,flipped,history:timeline.map(e=>id(e.move))}));
   function reset(){
     s=start();timeline=[];selected=-1;focus=52;moves=legal(s);positions=[key(s,moves)];
   }
   function advance(m){
     const next=apply(s,m);
     timeline.push({pre:s,move:m,n:notation(s,m,moves,next)});
     s=next;selected=-1;moves=legal(s);positions.push(key(s,moves));
   }
   reset();
   try{
     const load=JSON.parse(read('chess-v1','null'));
     if(load){
       flipped=!!load.flipped;mode=load.mode==='local'?'local':'solo';
       for(const code of load.history){
         const move=moves.find(m=>id(m)===code);if(!move)break;
         advance(move);
       }
     }
   }catch{reset()}
   function paint(){
     const last=timeline.at(-1)?.move,check=checked(s);
     for(let i=0;i<64;i++){
       const cell=cells[i],n=flipped?63-i:i,p=s.b[n],target=moves.some(m=>m.f===selected&&m.t===n);
       cell.dataset.index=n;cell.tabIndex=n===focus?0:-1;
       cell.className='square'+((row(n)+file(n))%2?' dusky':'')+(last&&(last.f===n||last.t===n)?' last':'')+(selected===n?' selected':'')+(target?(p===' '?' legal':' capture'):'')+(check&&p===(s.w?'K':'k')?' danger':'');
       cell.setAttribute('aria-label',coord(n)+(p===' '?' empty':(white(p)?' white ':' black ')+names[p.toUpperCase()])+(target?', legal move':''));
       cell.innerHTML=piece(p)+(i%8===0?'<small class="rank">'+(8-row(n))+'</small>':'')+(i>55?'<small class="file">'+coord(n)[0]+'</small>':'');
     }
   }
   function refresh(){
     ended=result(s,moves,positions);
     turn.textContent=ended||(thinking?'Thinking…':(s.w?'White':'Black')+' to move'+(checked(s)?' · Check':''));
     turn.classList.toggle('dark-piece',!s.w);
     $('.move-no').textContent=ended?'':'Move '+(Math.floor(timeline.length/2)+1);
     $('.takeback').disabled=!timeline.length;
     opts.forEach(btn=>btn.setAttribute('aria-pressed',String(mode===btn.dataset.mode)));
     log.innerHTML=timeline.length?timeline.map((item,i)=>(i%2===0?'<span>'+(i/2+1)+'.</span>':'')+'<b>'+item.n+'</b>').join(''):'<p>Choose a piece to see its moves.</p>';
     log.scrollTop=log.scrollHeight;
     save();paint();
   }
   function cancelBot(){clearTimeout(delay);worker?.terminate();worker=null;thinking=false}
   function robot(){
     if(mode!=='solo'||s.w||ended||!active)return;
     thinking=true;refresh();
     const current=s,begin=performance.now();
     const respond=m=>{
       if(!active||current!==s||!thinking)return;
       delay=setTimeout(()=>{
         if(!active||current!==s||!thinking)return;
         cancelBot();play(moves.find(o=>id(o)===id(m))||moves[0]);
       },Math.max(0,450-(performance.now()-begin)));
     };
     const fallback=()=>{worker?.terminate();worker=null;if(active&&current===s&&thinking)respond(think(current,80))};
     try{
       worker=new Worker('/after-hours/chess.js');worker.onmessage=e=>respond(e.data);
       worker.onerror=e=>{e.preventDefault();fallback()};worker.postMessage(current);
     }catch{fallback()}
   }
   function play(m){
     if(!m)return;
     const before=cells[flipped?63-m.f:m.f].getBoundingClientRect(),keyboard=board.contains(document.activeElement)&&document.activeElement.matches(":focus-visible");
     advance(m);focus=m.t;refresh();robot();
     feedback.play(ended?'win':m.take?'take':'move');
     const after=cells[flipped?63-m.t:m.t],r=after.getBoundingClientRect();
     if(keyboard)after.focus({preventScroll:true});
     if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
       after.querySelector('svg')?.animate([{transform:'translate('+(before.x-r.x)+'px,'+(before.y-r.y)+'px)'},{transform:'translate(0,0)'}],{duration:166,easing:'ease-out'});
     }
   }
   function ask(title,options){
     $('dialog h3').textContent=title;
     const wrap=$('.dialog-options');wrap.replaceChildren();
     for(const [label,action,symbol] of options){
       const btn=document.createElement('button');btn.className='action';btn.setAttribute('aria-label',label);
       if(symbol)btn.innerHTML=piece(symbol);else btn.textContent=label;
       btn.onclick=()=>{dialog.close();action?.()};wrap.append(btn);
     }
     dialog.showModal();
   }
   function choose(n){
     if(ended||thinking||dialog.open)return;
     focus=n;
     const candidates=moves.filter(m=>m.f===selected&&m.t===n);
     if(candidates.length>1){
       ask('Promote your pawn',candidates.map(m=>[names[m.promo],()=>play(m),s.w?m.promo:m.promo.toLowerCase()]).concat([['Cancel']]));
     }else if(candidates.length)play(candidates[0]);
     else{
       selected=selected!==n&&s.b[n]!==' '&&white(s.b[n])===s.w?n:-1;
       if(selected>=0)feedback.play('tick');
       paint();
     }
   }
   board.onclick=e=>{const cell=e.target.closest('button');if(cell)choose(+cell.dataset.index)};
   let drag;
   board.onpointerdown=e=>{
     const cell=e.target.closest('button');
     if(!cell||ended||thinking||e.button!==0)return;
     const n=+cell.dataset.index;
     if(s.b[n]!==' '&&white(s.b[n])===s.w){
       drag={n,x:e.clientX,y:e.clientY,cell};
       cell.setPointerCapture(e.pointerId);
     }
   };
   board.onpointermove=e=>{
     if(!drag)return;
     const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
     if(!drag.man&&Math.hypot(dx,dy)>7){
       selected=drag.n;paint();drag.man=drag.cell.querySelector('svg');drag.cell.classList.add('held');
     }
     if(drag.man)drag.man.style.transform='translate('+dx+'px,'+dy+'px)';
   };
   board.onpointerup=e=>{
     const moving=drag;drag=null;if(!moving?.man)return;
     const dest=document.elementFromPoint(e.clientX,e.clientY)?.closest('.square');
     const guard=ev=>{ev.preventDefault();ev.stopImmediatePropagation()};
     board.addEventListener('click',guard,{once:true,capture:true});
     setTimeout(()=>board.removeEventListener('click',guard,true),80);
     paint();if(dest&&dest!==moving.cell)choose(+dest.dataset.index);
   };
   board.onpointercancel=()=>{drag=null;paint()};
   board.onkeydown=e=>{
     const key={ArrowRight:1,ArrowLeft:-1,ArrowDown:8,ArrowUp:-8}[e.key];if(!key)return;
     e.preventDefault();
     const i=cells.indexOf(e.target),next=i+key;
     if(cells[next]&&(Math.abs(key)>1||row(i)===row(next))){
       focus=+cells[next].dataset.index;paint();cells[next].focus({preventScroll:true});
     }
   };
   $('.takeback').onclick=()=>{
     cancelBot();
     do{s=timeline.pop().pre;positions.pop()}while(mode==='solo'&&!s.w&&timeline.length);
     selected=-1;moves=legal(s);refresh();
   };
   $('.flip').onclick=()=>{flipped=!flipped;paint();save()};
   function newGame(next){
     const begin=()=>{cancelBot();mode=next;flipped=false;reset();refresh()};
     if(timeline.length&&!ended)ask('Start a new game?',[['Keep playing'],['New game',begin]]);
     else begin();
   }
   $('.restart-game').onclick=()=>newGame(mode);
   opts.forEach(b=>b.onclick=()=>{if(mode!==b.dataset.mode)newGame(b.dataset.mode)});
   refresh();robot();
   return ()=>{active=false;cancelBot();dialog.close()};
 };
})();
