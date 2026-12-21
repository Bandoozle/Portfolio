(()=>{
  'use strict';
  const {random}=Postcards;
  const {floor,cos,sin,PI,min,max}=Math,tau=PI*2;
  const palettes={
    morning:['#619fd1','#ffd5b2','#ff976a','#fff6c6','#c77977','#60537e','#312e56','#221e40'],
    day:['#1787e4','#8ee4f0','#fdebae','#fff6c7','#6caaba','#287b94','#14466f','#142649'],
    sunset:['#46348b','#ff735f','#ffb737','#fff398','#d95252','#853760','#3a2367','#191535'],
    night:['#10142f','#343e96','#f98876','#fff8d4','#5551aa','#343479','#1d204b','#0a102c']
  };
  const inks={purple:['#4213b7','#ac78ff','#f5b7ff'],pink:['#a53892','#fa7fa8','#ffd196'],orange:['#b53832','#ff671f','#ffb348'],
    gold:['#8a4215','#eba02d','#fff79c'],blue:['#161b90','#147bd4','#6eeaff'],green:['#00506b','#18bb9b','#dbf68e'],red:['#6f1632','#ee3938','#ff9861']};
  function mix(a,b,k){
    const p=parseInt(a.slice(1),16),q=parseInt(b.slice(1),16);
    return '#'+[16,8,0].map(n=>Math.round(((p>>n)&255)*(1-k)+((q>>n)&255)*k).toString(16).padStart(2,'0')).join('');
  }
  function colors({light,weather,tint}){
    const ramp=inks[tint],night=light==='night';
    return palettes[light].map((v,i)=>{
      if(ramp&&i!==3){
        const mapped=i<3?ramp[i]:mix(ramp[i===4?1:0],'#070919',[.18,.47,.71,.89][i-4]);
        v=mix(v,mapped,night&&i<2?.45:.76);
      }
      if(weather!=='clear')v=mix(v,weather==='snow'?'#eaf2fd':weather==='rain'?'#5678ae':'#cec5cb',(i===3?.15:i<3?.37:.15)*(night?.52:1));
      if(tint==='mono'){
        const n=parseInt(v.slice(1),16);
        const g=Math.round(.3*(n>>16)+.59*((n>>8)&255)+.11*(n&255));
        v='#'+g.toString(16).padStart(2,'0').repeat(3);
      }
      return v;
    });
  }
  function layer(){
    const b=document.createElement('canvas');b.width=1200;b.height=680;return b;
  }
  function caption(d){
    const location=d.place||({city:'City lights',coast:'The coast',harbour:'The harbour',mountains:'The mountains',forest:'The pines',desert:'The dunes'})[d.scene];
    const detail=d.sky==='aurora'?'northern lights':d.sky==='stars'?'shooting stars':d.weather==='rain'?'in the rain':d.weather==='snow'?'first snow':d.weather==='mist'?'in the mist':
      ({morning:'at dawn',day:'in daylight',sunset:'at sunset',night:'after dark'})[d.light];
    return location+(/^(in |at |after )/.test(detail)?' ':', ')+detail;
  }
  // Print-sized cached plates. Only the sky, glints, traffic and weather move each frame.
  function paint(canvas,d){
    const w=1200,h=680,shore=438,night=d.light==='night',lights=night||d.light==='sunset';
    const desert=d.scene==='desert',sea=d.scene==='coast',metro=d.scene==='city'||d.scene==='harbour',trees=d.scene==='forest';
    const [top,mid,horizon,sun,far,near,land,front]=colors(d);
    const base=layer(),hills=layer(),frame=layer(),paper='#fffaf0';
    let rand=random(d.seed);const range=(a,b)=>a+rand()*(b-a);
    const ux=rand()<.5?range(260,475):range(725,932),uy=night?range(113,180):d.light==='day'?174:range(234,319),sr=night?range(46,72):range(87,133);
    let c=base.getContext('2d');
    const box=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b)};
    const circle=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
    const line=(pts,col,size=2,fill=false)=>{
      c.beginPath();for(let j=0;j<pts.length;j+=2)c.lineTo(pts[j],pts[j+1]);
      if(fill){c.closePath();c.fillStyle=col;c.fill()}else{c.strokeStyle=col;c.lineWidth=size;c.stroke()}
    };
    const poly=(pts,col)=>line(pts,col,1,true);
    function gradient(y1,y2,...cols){
      const g=c.createLinearGradient(0,y1,0,y2);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;
    }
    const sky=gradient(0,shore,top,mid,horizon);box(0,0,w,shore,sky);
    const glow=c.createRadialGradient(ux,uy,0,ux,uy,sr*2.8);
    glow.addColorStop(0,sun+'65');glow.addColorStop(1,sun+'00');
    box(0,0,w,shore,glow);
    circle(ux,uy,sr,sun);
    if(night&&rand()>.56)circle(ux+sr*.35,uy-sr*.18,sr*.79,sky);
    if(!night&&lights)for(let i=0;i<4;i++)box(ux-sr,uy+sr*(.27+i*.18),sr*2,3+i*1.45,sky);
    rand=random(d.seed^350);const stars=Array.from({length:d.sky==='stars'?200:105},()=>[rand()*w,rand()*321,range(.7,2.4),rand()*12]);
    const clouds=Array.from({length:12},()=>[rand()*1650,range(54,312),range(68,261),range(4,16),range(2,6)]);
    rand=random(d.seed^30);c=hills.getContext('2d');
    const pine=(x,y,z,color)=>{
      box(x-z*.024,y-z,z*.048,z,color);
      for(let j=0;j<5;j++){
        const r=z*(.067+j*.032),ty=y-z+z*j*.148;
        poly([x,ty-7,x+r,ty+z*.29,x-r,ty+z*.29],color);
      }
    };
    function ridge(y,amp,fill,rough,pines){
      let n=0;
      const phase=rand()*tau,peaks=[];
      for(let x=-64;x<=1270;x+=8){
        n=n*.87+range(-1,1)*rough;
        const v=y+amp*(.64*sin(x*.008+phase)+.29*cos(x*.017+phase)+.12*sin(x*.029))+n;
        peaks.push(x,v);
        if(pines)pine(x,v+5,range(8,37),fill);
      }
      poly([...peaks,1270,700,-64,700],fill);
    }
    if(desert){
      for(let i=0;i<5;i++){
        const y=364+i*75,amp=range(30,85),phase=rand()*tau,pts=[];
        for(let x=-64;x<1300;x+=10)pts.push(x,y+amp*sin(phase+x*.005)+18*cos(x*.012));
        poly([...pts,1300,680,-64,680],gradient(y-amp,y+120,[far,near,land,front,front][i],front));
      }
    }else{
      if(!sea){
        ridge(metro?328:275,metro?67:122,far,7,false);
        ridge(metro?379:352,metro?35:85,near,5,trees);
      }
      if(metro){
        function buildings(y,height,color,spaced){
          for(let x=-60;x<w+55;){
            const bw=floor(range(21,spaced?77:53)),bh=floor(range(26,height)*(1-.48*Math.exp(-((x-ux)**2)/30200))),ty=y-bh;
            box(x,ty,bw,bh+8,color);box(x+bw*.73,ty,bw*.27,bh+8,mix(color,front,.34));
            if(rand()>.47)box(x+bw*.23,ty-6,bw*.52,8,color);
            if(rand()>.72)box(x+bw*.52,ty-22,2,22,color);
            const ww=rand()>.48?7:3;
            for(let ay=ty+9;ay<y-3;ay+=8)for(let ax=x+5;ax<x+bw-5;ax+=ww+5){
              if(rand()<.32)box(ax,ay,ww,rand()<.33?4:2,lights?(rand()<.35?sun:horizon)+'c9':horizon+'66');
            }
            x+=bw+range(-3,spaced?35:8);
          }
        }
        buildings(422,163,mix(near,land,.5),false);
        const lx=ux<600?865:338;
        if(['Tokyo','Paris'].includes(d.place)){
          const red=mix(land,'#ff5026',.67);
          line([lx-65,430,lx-17,274,lx,131,lx+17,274,lx+65,430],red,10);
          for(let i=0;i<8;i++){const y=190+i*29,r=(y-131)*.145;line([lx-r,y,lx+r,y,lx-r-6,y+29,lx+r+6,y+29,lx-r,y],red,3)}
          box(lx-25,240,50,12,sun);box(lx-2,94,4,75,red);
        }else if(d.place==='Jakarta'){
          poly([lx-19,401,lx-8,178,lx+8,178,lx+19,401],land);
          poly([lx-24,166,lx+24,166,lx+14,182,lx-14,182],land);
          poly([lx-12,165,lx-9,142,lx+5,114,lx+6,137,lx+13,148,lx+11,165],sun);
          box(lx-60,347,120,12,land);
        }else{
          box(lx-8,181,16,229,land);box(lx-2,113,4,78,land);
          poly([lx-43,162,lx+43,162,lx+20,195,lx-20,195],land);
          box(lx-39,169,78,7,sun);box(lx-25,155,50,8,land);circle(lx,112,4,horizon);
        }
        buildings(436,124,land,true);
        box(-64,425,1330,20,front);
        for(let i=0;i<160;i++)box(rand()*w,range(427,437),range(1,6),2,sun);
      }else if(sea){
        for(const f of [1,-1]){
          c.save();if(f<0){c.translate(w,0);c.scale(-1,1)}
          poly([-44,336,89,374,187,386,217,412,357,430,357,456,-44,456],near);
          poly([-40,370,63,382,108,407,176,414,245,438,-40,461],land);
          c.restore();
        }
      }else ridge(412,29,land,1.8,trees||d.scene==='mountains');
      c.clearRect(0,shore,w,h-shore);
      c.save();c.translate(0,shore*2);c.scale(1,-1);c.drawImage(base,0,0);c.drawImage(hills,0,0,w,shore,0,0,w,shore);c.restore();
      box(0,shore,w,h-shore,gradient(shore,h,near+'55',front+'d9'));
      box(0,shore,w,1.8,horizon);
    }
    rand=random(d.seed^62);const glints=Array.from({length:152},(_,i)=>{
      const x=i>90?ux+range(-1,1)*(i-30):range(0,w);
      return [x,range(shore+3,h),range(5,68),range(1,4.5),rand()*tau,i>90?sun:i%2?horizon:front];
    });
    const drops=Array.from({length:210},()=>[rand()*1400,rand()*760,range(.5,1.45)]);
    c=frame.getContext('2d');
    if(d.transit==='train'){
      box(0,547,w,20,front);box(0,573,w,8,front);
      for(let x=0;x<=w;x+=110)line([x,555,x+53,579,x+110,555],front,8);
      for(let x=76;x<w;x+=333){
        poly([x,576,x+55,576,x+43,700,x+12,700],front);
        box(x+16,340,8,220,front);box(x-6,358,49,5,front);
        c.beginPath();c.moveTo(x-317,352);c.quadraticCurveTo(x-137,402,x+16,352);c.strokeStyle=front;c.lineWidth=2;c.stroke();
      }
      line([0,351,w,351],front,1.8);
    }else if(!desert){
      poly([0,590,120,626,205,636,410,678,672,659,900,638,1200,562,1200,680,0,680],front);
      if(!metro&&!sea){
        for(let j=0;j<88;j++){
          const x=rand()*w,y=667-84*((x-578)/600)**2;
          pine(x,y+range(10,68),range(24,80)+((x-578)/600)**4*range(50,trees?395:224),front);
        }
      }else if(sea){
        for(const [x,y,k] of [[92,619,1],[8,670,.69],[1103,674,.8]]){
          c.save();c.translate(x,y);c.scale(x>600?-k:k,k);
          c.beginPath();c.moveTo(0,10);c.quadraticCurveTo(20,-90,60,-174);c.strokeStyle=front;c.lineWidth=13;c.stroke();
          for(let i=0;i<8;i++){
            const angle=(i/8)*tau,tx=cos(angle)*113,ty=sin(angle)*60;
            c.beginPath();c.moveTo(60,-172);c.quadraticCurveTo(60+tx*.5,-220+ty,60+tx,-129+ty);
            c.quadraticCurveTo(60+tx*.5,-185+ty,60,-172);c.fillStyle=front;c.fill();
          }
          c.restore();
        }
      }
    }
    // Give each illustration a subtle, stationary offset-print texture.
    const grain=layer(),gc=grain.getContext('2d'),noise=gc.createImageData(w,h);
    for(let i=0;i<noise.data.length;i+=4){
      const k=rand()<.5?0:255;
      noise.data[i]=noise.data[i+1]=noise.data[i+2]=k;noise.data[i+3]=rand()*16;
    }
    gc.putImageData(noise,0,0);
    canvas.width=1248;canvas.height=802;
    c=canvas.getContext('2d',{alpha:false,desynchronized:true});
    box(0,0,1248,802,paper);
    const label=caption(d);
    function stamp(){
      box(0,704,1248,98,paper);
      c.fillStyle='#252036';c.font='700 50px Pen, sans-serif';c.fillText(label,36,768,956);
      c.lineWidth=2;c.strokeStyle='#33234a';
      for(let i=0;i<3;i++){
        const y=741+i*11;
        c.beginPath();c.moveTo(1028,y);c.bezierCurveTo(1050,y-18,1072,y+16,1094,y);c.bezierCurveTo(1116,y-16,1138,y+18,1160,y);c.stroke();
      }
      c.beginPath();c.arc(1187,751,32,0,tau);c.stroke();
      for(let i=0;i<4;i++){
        const dx=19*sin(i*PI/4),dy=19*cos(i*PI/4);
        line([1187-dx,751-dy,1187+dx,751+dy],'#f15720',8);
      }
    }
    stamp();
    function draw(t,px=0,py=0){
      c.save();c.translate(24,24);c.beginPath();c.rect(0,0,w,h);c.clip();
      c.drawImage(base,0,0);
      if(night&&d.sky==='aurora'){
        c.save();c.globalCompositeOperation='screen';
        for(let j=0;j<3;j++){
          c.beginPath();
          for(let i=0;i<=w;i+=10)c.lineTo(i,129+30*j+66*sin(i*.006+t*.53+j*.6)+32*cos(i*.012+t*.31));
          c.lineTo(w,0);c.lineTo(0,0);c.closePath();c.fillStyle=gradient(0,305,'#11447700',['#23ffaa72','#74b2ff66','#bd64fe55'][j],'#412bd000');c.fill();
        }
        c.restore();
      }
      if(night){
        for(const [x,y,r,phase] of stars){
          if((x-ux)**2+(y-uy)**2<sr*sr*1.2)continue;
          c.globalAlpha=.62+.35*sin(t*1.65+phase);circle(x+px*3,y+py*2,r,paper);
        }
        c.globalAlpha=1;
        if(d.sky==='stars'){
          for(let i=0;i<2;i++){
            const a=(t*.36+.075+.44*i)%1;if(a>.35)continue;
            const x=962-i*413-a*1420,y=25+i*36+a*680;
            c.globalAlpha=sin(a*PI/.35);
            const trail=c.createLinearGradient(x,y,x+134,y-64);trail.addColorStop(0,paper);trail.addColorStop(1,paper+'00');
            poly([x,y-2,x+134,y-64,x,y+2],trail);circle(x,y,3,paper);
          }
        }
      }
      c.globalAlpha=d.weather==='rain'?.25:night?.11:.33;
      for(const [x,y,a,b,speed] of clouds){
        const u=(x+t*speed+550+px*11)%1650-385;
        c.fillStyle=d.weather==='rain'?land:sun;c.beginPath();c.roundRect(u,y,a,b,b);c.fill();
        box(u+a*.17,y+b+4,a*.48,2,c.fillStyle);
      }
      c.globalAlpha=1;
      c.drawImage(hills,-8+px*8,-4+py*4,w+16,h+8);
      if(d.weather==='mist')box(0,80,w,460,gradient(80,540,paper+'00',paper+'90',paper+'00'));
      if(!desert)for(const [x,y,len,s,phase,color] of glints){
        const v=t*(.86+phase*.18)+phase;
        c.globalAlpha=.31+.24*sin(v);box(x+16*cos(v)+px*6,y+sin(v)*1.6,len*(1+.52*cos(v)),s,color);
      }
      c.globalAlpha=1;
      if(d.transit==='sailboat'){
        const x=(t*33+1560-ux)%1500-75,y=524+2*sin(t*2);
        const sail=night?sun:paper;
        poly([x-39,y,x+43,y,x+30,y+12,x-22,y+12],front);
        box(x-2,y-91,3,91,front);
        poly([x+5,y-90,x+5,y-6,x+41,y-6],sail);
        poly([x-6,y-60,x-34,y-6,x-6,y-6],sail);
        box(x-65,y+13,95,2.3,paper+'aa');
      }else if(d.transit==='train'){
        const head=(t*162+838)%2440-40;
        for(let i=0;i<6;i++){
          const x=head-180-i*184,y=487;
          c.fillStyle=paper;c.beginPath();c.roundRect(x,y,180,55,[7,i===0?34:7,5,5]);c.fill();
          box(x,y+39,180,7,'#f15720');box(x+8,y+54,164,5,front);
          for(let m=0;m<6;m++)box(x+m*26+9,y+10,20,21,m%3===2&&lights?'#ffb54b':land);
          if(i===0)circle(x+174,y+34,4,sun);
        }
      }else if(d.transit==='birds'){
        for(let i=0;i<7;i++){
          const x=(t*37+295+i*43)%1300-50,y=151+Math.abs(i-3)*18+15*cos(i*8+t);
          const up=8*cos(3.75*t+i);
          line([x-10,y+up,x,y+3,x+10,y+up],night?sun:front,3);
        }
      }
      c.drawImage(frame,-19+px*19,-10+py*10,w+38,h+20);
      const rain=d.weather==='rain';
      if(rain||d.weather==='snow'){
        for(const [x,y,k] of drops){
          const sx=(x+(rain?-t*142*k:25*cos(t+k*7))+48*px)%1400;
          const u=(sx+1400)%1400-60,v=(y+t*(rain?850:58)*k)%760-40;
          if(rain)line([u,v,u-3*k,v+21*k],paper+'80',k*1.6);
          else circle(u,v,k*2.75,paper+'df');
        }
      }
      c.drawImage(grain,0,0);c.restore();
    }
    return {draw,stamp};
  }
  Object.assign(Postcards,{paint,caption});
})();
