(()=>{
 'use strict';
 const row=i=>Math.floor(i/9),col=i=>i%9,box=i=>Math.floor(row(i)/3)*3+Math.floor(col(i)/3);
 const related=(i,j)=>row(i)===row(j)||col(i)===col(j)||box(i)===box(j);
 const seq=n=>Array.from({length:n},(_,i)=>i);
 function shuffle(list){
   for(let i=list.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1));[list[i],list[j]]=[list[j],list[i]];
   }
   return list;
 }
 // Count only up to two completions. Remove a clue only when the rest pin
 // down a single answer. Stop on a time budget and keep the last valid grid.
 function unique(puzzle){
   const rows=new Int32Array(9),cols=new Int32Array(9),blocks=new Int32Array(9),empty=[];
   for(let i=0;i<81;i++){
     if(!puzzle[i]){empty.push(i);continue}
     const bit=1<<puzzle[i];rows[row(i)]|=bit;cols[col(i)]|=bit;blocks[box(i)]|=bit;
   }
   let count=0;
   function visit(index){
     if(index===empty.length){count++;return}
     let best=10,at=index,mask;
     for(let k=index;k<empty.length;k++){
       const i=empty[k],options=1022&~(rows[row(i)]|cols[col(i)]|blocks[box(i)]);
       if(!options)return;
       let n=0,bits=options;while(bits){n++;bits&=bits-1}
       if(n<best){best=n;at=k;mask=options;if(n===1)break}
     }
     const i=empty[at],r=row(i),c=col(i),g=box(i);
     empty[at]=empty[index];empty[index]=i;
     while(mask&&count<2){
       const bit=mask&-mask;mask^=bit;
       rows[r]|=bit;cols[c]|=bit;blocks[g]|=bit;visit(index+1);
       rows[r]^=bit;cols[c]^=bit;blocks[g]^=bit;
     }
     empty[index]=empty[at];empty[at]=i;
   }
   visit(0);return count===1;
 }
 function generate(level){
   const bands=()=>shuffle(seq(3)).flatMap(b=>shuffle(seq(3)).map(i=>b*3+i));
   const numbers=shuffle(seq(9)),x=bands(),y=bands();
   const answer=seq(81).map(k=>1+numbers[(Math.floor(y[row(k)]/3)+3*y[row(k)]+x[col(k)])%9]);
   const puzzle=answer.slice(),goal={Easy:39,Medium:48,Hard:55}[level],begin=performance.now();
   let removed=0;
   for(const i of shuffle(seq(81))){
     puzzle[i]=0;
     if(!unique(puzzle))puzzle[i]=answer[i];else removed++;
     if(removed>=goal||performance.now()-begin>100)break;
   }
   return {puzzle,answer,level,values:puzzle.slice(),notes:seq(81).fill(0),seconds:0,hints:0,history:[]};
 }
 window.sudokuGame=(stage,{icon,read,put})=>{
   const symbols=Postcards.glyph;
   stage.innerHTML='<section class="table-game sudoku">'+
    '<div class="board number-board" role="group" aria-label="Sudoku board"></div>'+
    '<div class="game-heading"><h2>Sudoku</h2><button class="restart-game">New puzzle</button></div>'+
    '<div class="game-settings choice">'+['Easy','Medium','Hard'].map(k=>'<button data-level="'+k+'">'+k+'</button>').join('')+'</div>'+
    '<div class="game-status"><span class="progress" role="status"></span><time class="clock"></time></div>'+
    '<div class="pencils">'+seq(9).map(i=>'<button data-digit="'+(i+1)+'" data-quiet>'+ (i+1)+'</button>').join('')+'</div>'+
    '<div class="game-actions">'+
      '<button class="action undo">'+symbols('undo')+'Undo</button>'+
      '<button class="action erase"><svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m7 20-4-4q-1-1 0-2L14 3q1-1 2 0l5 5q1 1 0 2L11 20zm1-11 8 8m-5 3h10"/></svg>Erase</button>'+
      '<button class="action pencil" aria-pressed="false">'+symbols('compose')+'Notes</button>'+
      '<button class="action hint" data-quiet>'+icon('bulb')+'Hint</button>'+
    '</div><p class="sudoku-help">Use each number once per row, column and 3 × 3 box.</p>'+
    '<dialog class="game-dialog"><h3>Start a new puzzle?</h3><div class="dialog-options"><button class="action cancel">Keep playing</button><button class="action confirm">New puzzle</button></div></dialog>'+
    '</section>';
   const $=q=>stage.querySelector(q),board=$('.number-board'),dialog=$('dialog'),nums=stage.querySelectorAll('[data-digit]');
   let game,notesMode=false,selected,solved=false;
   try{game=JSON.parse(read('sudoku-v1','null'))}catch{}
   if(!game||game.values?.length!==81||game.puzzle?.length!==81||game.answer?.length!==81)game=generate('Easy');
   selected=Math.max(0,game.values.indexOf(0));
   const save=()=>put('sudoku-v1',JSON.stringify(game));
   const buttons=seq(81).map(i=>{
     const cell=document.createElement('button');
     cell.className='number';cell.dataset.quiet='';
     cell.onclick=()=>{selected=i;feedback.play('tick');paint()};
     board.append(cell);return cell;
   });
   function tick(){
     const seconds=game.seconds;
     $('.clock').textContent=[Math.floor(seconds/60),seconds%60].map(i=>String(i).padStart(2,'0')).join(':');
   }
   const timer=setInterval(()=>{
     if(!document.hidden&&!solved&&!dialog.open){game.seconds++;tick();if(game.seconds%10===0)save()}
   },1000);
   function paint(){
     const {puzzle,answer,values,notes,history}=game;
     const open=values.filter(x=>!x).length;
     solved=values.every((v,i)=>v===answer[i]);
     let conflicts=0;
     buttons.forEach((el,i)=>{
       const v=values[i],fixed=!!puzzle[i];
       const bad=!!v&&!fixed&&values.some((w,j)=>i!==j&&v===w&&related(i,j));
       if(bad)conflicts++;
       const active=selected===i;
       el.className='number'+(fixed?' clue':'')+(related(i,selected)?' related':'')+(v&&v===values[selected]?' same':'')+(active?' chosen':'')+(bad?' invalid':'');
       el.tabIndex=active?0:-1;
       el.setAttribute('aria-pressed',String(active));
       let label='Row '+(row(i)+1)+', column '+(col(i)+1)+', '+(v||'empty')+(fixed?', given':'')+(bad?', conflict':'');
       if(!v&&notes[i]){
         const tiny=seq(9).map(n=>notes[i]&(1<<(n+1))?n+1:'');
         el.innerHTML='<span class="candidates">'+tiny.map(n=>'<i>'+n+'</i>').join('')+'</span>';
         label+=', notes '+tiny.filter(Boolean).join(' ');
       }else el.textContent=v||'';
       el.setAttribute('aria-label',label);
     });
     $('.progress').textContent=solved?'Solved!'+(game.hints?' · '+game.hints+' hint'+(game.hints>1?'s':''):''):conflicts?'Check highlighted cells':open+' cells left';
     $('.progress').classList.toggle('won',solved);
     $('.progress').classList.toggle('conflict',!!conflicts);
     $('.pencil').setAttribute('aria-pressed',String(notesMode));
     $('.pencil').disabled=solved;
     $('.undo').disabled=!history.length||solved;
     $('.erase').disabled=solved||!!puzzle[selected]||(!values[selected]&&!notes[selected]);
     $('.hint').disabled=solved;
     nums.forEach(b=>{
       const n=Number(b.dataset.digit);
       b.disabled=solved||!!puzzle[selected];
       b.classList.toggle('complete',values.filter(v=>n===v).length===9);
       b.setAttribute('aria-pressed',String(notesMode?!!(notes[selected]&(1<<n)):values[selected]===n));
     });
     for(const b of stage.querySelectorAll('[data-level]'))b.setAttribute('aria-pressed',String(b.dataset.level===game.level));
     tick();
   }
   function input(n,hint=false){
     if(solved||game.puzzle[selected]||dialog.open)return;
     const {values,notes,history}=game;
     if(n&&notesMode&&!hint&&values[selected])return;
     history.push({values:values.slice(),notes:notes.slice(),selected});if(history.length>150)history.shift();
     if(n&&notesMode&&!hint)notes[selected]^=1<<n;
     else{
       values[selected]=n;notes[selected]=0;
       if(n)for(let i=0;i<81;i++)if(related(i,selected))notes[i]&=~(1<<n);
     }
     paint();save();
     feedback.play(solved?'win':buttons[selected].classList.contains('invalid')?'error':n?'number':'tick',n);
   }
   $('.hint').onclick=()=>{
     if(game.values[selected]===game.answer[selected])selected=game.values.findIndex((v,i)=>v!==game.answer[i]);
     if(selected<0)return;
     game.hints++;input(game.answer[selected],true);
   };
   $('.undo').onclick=()=>{
     const last=game.history.pop();if(!last)return;
     game.values=last.values;game.notes=last.notes;selected=last.selected;paint();save();
   };
   $('.erase').onclick=()=>input(0);
   $('.pencil').onclick=()=>{notesMode=!notesMode;paint()};
   nums.forEach(b=>b.onclick=()=>input(Number(b.dataset.digit)));
   function newPuzzle(level){
     const start=()=>{
       dialog.close();game=generate(level);notesMode=false;selected=game.values.indexOf(0);paint();save();
     };
     if(!game.history.length||solved){start();return}
     $('.confirm').onclick=start;$('.cancel').onclick=()=>dialog.close();
     dialog.showModal();
   }
   $('.restart-game').onclick=()=>newPuzzle(game.level);
   for(const b of stage.querySelectorAll('[data-level]'))b.onclick=()=>{if(game.level!==b.dataset.level)newPuzzle(b.dataset.level)};
   function keyboard(e){
     if(dialog.open||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,textarea,.popover')||document.querySelector('.popover:not([hidden])'))return;
     const k=e.key,dir={ArrowLeft:-1,ArrowRight:1,ArrowDown:9,ArrowUp:-9}[k];
     if(dir){
       const dest=selected+dir;
       if(buttons[dest]&&(Math.abs(dir)>1||row(dest)===row(selected)))selected=dest;
       paint();buttons[selected].focus({preventScroll:true});
     }else if(/^\d$/.test(k))input(+k);
     else if(k==='Backspace'||k==='Delete')input(0);
     else if(k.toLowerCase()==='n')$('.pencil').click();
     else return;
     e.preventDefault();
   }
   paint();save();window.addEventListener('keydown',keyboard);window.addEventListener('pagehide',save);
   return ()=>{save();clearInterval(timer);window.removeEventListener('keydown',keyboard);window.removeEventListener('pagehide',save);dialog.close()};
 };
})();
